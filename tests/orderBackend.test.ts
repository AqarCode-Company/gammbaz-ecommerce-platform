import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { INITIAL_COUPONS, INITIAL_PRODUCTS, INITIAL_SITE_SETTINGS } from '../src/data/gammbazCatalog.ts';
import { OrderValidationError, priceOrder } from '../functions/_lib/orderLogic.ts';
import { createOrder, listOrders, lookupOrder, readStock, updateOrderStatus } from '../functions/_lib/orderStoreD1.ts';
import { createD1 } from './d1Shim.ts';

const schema = readFileSync(new URL('../schema.sql', import.meta.url), 'utf8');
const product = INITIAL_PRODUCTS[0];
const customer = {
  name: 'Nour Hassan',
  email: 'nour@example.com',
  phone: '+20 100 123 4567',
  city: 'Cairo',
  address: '12 Nile Street, Zamalek',
};

function fresh() {
  return createD1(schema).db;
}

function priceFor(quantity: number, city = 'Cairo', couponCode?: string) {
  return priceOrder({
    lines: [{ productId: product.id, quantity }],
    products: INITIAL_PRODUCTS,
    settings: INITIAL_SITE_SETTINGS,
    coupons: INITIAL_COUPONS,
    city,
    couponCode,
  });
}

test('prices come from the catalog, not the client', () => {
  const priced = priceFor(2);
  const unit = product.salePriceEgp != null && product.salePriceEgp < product.priceEgp ? product.salePriceEgp : product.priceEgp;
  assert.equal(priced.items[0].unitPriceEgp, unit);
  assert.equal(priced.subtotalEgp, unit * 2);
  assert.equal(priced.shippingFeeEgp, INITIAL_SITE_SETTINGS.cairoShippingEgp);
  assert.equal(priced.totalEgp, priced.subtotalEgp + priced.shippingFeeEgp);
});

test('coupons apply server side and unknown codes are rejected', () => {
  const coupon = INITIAL_COUPONS.find((entry) => entry.discountType === 'percentage' && entry.active)!;
  const priced = priceFor(3, 'Cairo', coupon.code.toLowerCase());
  assert.equal(priced.couponCode, coupon.code);
  assert.equal(priced.discountEgp, Math.floor((priced.subtotalEgp * coupon.value) / 100));
  assert.throws(() => priceFor(1, 'Cairo', 'NOT-A-CODE'), OrderValidationError);
});

test('shipping is free above the threshold and higher outside Cairo', () => {
  const free = priceOrder({
    lines: [{ productId: product.id, quantity: 1 }],
    products: INITIAL_PRODUCTS,
    settings: { ...INITIAL_SITE_SETTINGS, freeShippingThresholdEgp: 1 },
    coupons: INITIAL_COUPONS,
    city: 'Cairo',
  });
  assert.equal(free.shippingFeeEgp, 0);
  assert.equal(priceFor(1, 'Alexandria').shippingFeeEgp, INITIAL_SITE_SETTINGS.otherGovShippingEgp);
});

test('an order stores the server total and decrements stock once', async () => {
  const db = fresh();
  const created = await createOrder({
    db,
    input: { customer, items: [{ productId: product.id, quantity: 2 }] },
    products: INITIAL_PRODUCTS,
    settings: INITIAL_SITE_SETTINGS,
    coupons: INITIAL_COUPONS,
    now: new Date('2026-12-13T00:00:00Z'),
    random: () => 0.5,
  });

  assert.match(created.orderNumber, /^GMB-[0-9]{6}$/);
  const stock = await readStock(db, INITIAL_PRODUCTS);
  assert.equal(stock.get(product.id), product.stock - 2);

  const stored = await db
    .prepare('SELECT total_egp, item_count, payment_method, status FROM orders WHERE order_number = ?')
    .bind(created.orderNumber)
    .first<{ total_egp: number; item_count: number; payment_method: string; status: string }>();
  assert.equal(Number(stored!.total_egp), created.order.totalEgp);
  assert.equal(Number(stored!.item_count), 2);
  assert.equal(stored!.payment_method, 'cod');
  assert.equal(stored!.status, 'pending');
});

test('stock cannot be oversold and the whole order rolls back', async () => {
  const db = fresh();
  await db.prepare('INSERT INTO inventory (product_id, stock, updated_at) VALUES (?, ?, ?)').bind(product.id, 1, 'x').run();
  await assert.rejects(
    createOrder({
      db,
      input: { customer, items: [{ productId: product.id, quantity: 3 }] },
      products: INITIAL_PRODUCTS,
      settings: INITIAL_SITE_SETTINGS,
      coupons: INITIAL_COUPONS,
    }),
    (error: unknown) => error instanceof OrderValidationError && Boolean(error.fields[product.id]),
  );
  const stock = await readStock(db, INITIAL_PRODUCTS);
  assert.equal(stock.get(product.id), 1);
  const orders = await db.prepare('SELECT COUNT(*) AS n FROM orders').first<{ n: number }>();
  assert.equal(Number(orders!.n), 0);
});

test('two orders compete for the last unit and only one wins', async () => {
  const db = fresh();
  await db.prepare('INSERT INTO inventory (product_id, stock, updated_at) VALUES (?, ?, ?)').bind(product.id, 1, 'x').run();
  const first = await createOrder({
    db,
    input: { customer, items: [{ productId: product.id, quantity: 1 }] },
    products: INITIAL_PRODUCTS,
    settings: INITIAL_SITE_SETTINGS,
    coupons: INITIAL_COUPONS,
    random: () => 0.1,
  });
  assert.match(first.orderNumber, /^GMB-/);
  await assert.rejects(
    createOrder({
      db,
      input: { customer, items: [{ productId: product.id, quantity: 1 }] },
      products: INITIAL_PRODUCTS,
      settings: INITIAL_SITE_SETTINGS,
      coupons: INITIAL_COUPONS,
      random: () => 0.2,
    }),
    OrderValidationError,
  );
  const stock = await readStock(db, INITIAL_PRODUCTS);
  assert.equal(stock.get(product.id), 0);
});

test('lookup needs the matching contact', async () => {
  const db = fresh();
  const created = await createOrder({
    db,
    input: { customer, items: [{ productId: product.id, quantity: 1 }] },
    products: INITIAL_PRODUCTS,
    settings: INITIAL_SITE_SETTINGS,
    coupons: INITIAL_COUPONS,
    random: () => 0.75,
  });

  const byEmail = await lookupOrder({ db, orderNumber: created.orderNumber.toLowerCase(), contact: 'NOUR@example.com' });
  assert.ok(byEmail);
  assert.equal(byEmail!.status, 'pending');
  assert.equal(byEmail!.items.length, 1);

  const byPhone = await lookupOrder({ db, orderNumber: created.orderNumber, contact: '+201001234567' });
  assert.ok(byPhone);

  assert.equal(await lookupOrder({ db, orderNumber: created.orderNumber, contact: 'someone@else.com' }), null);
  assert.equal(await lookupOrder({ db, orderNumber: 'GMB-000000', contact: 'nour@example.com' }), null);
});

test('cancelling restores stock exactly once and admin listing works', async () => {
  const db = fresh();
  const created = await createOrder({
    db,
    input: { customer, items: [{ productId: product.id, quantity: 2 }] },
    products: INITIAL_PRODUCTS,
    settings: INITIAL_SITE_SETTINGS,
    coupons: INITIAL_COUPONS,
    random: () => 0.9,
  });

  const listed = await listOrders({ db });
  assert.equal(listed.length, 1);
  assert.equal(listed[0].orderNumber, created.orderNumber);

  const cancelled = await updateOrderStatus({ db, orderNumber: created.orderNumber, status: 'cancelled' });
  assert.equal(cancelled.restocked, true);
  assert.equal((await readStock(db, INITIAL_PRODUCTS)).get(product.id), product.stock);

  const again = await updateOrderStatus({ db, orderNumber: created.orderNumber, status: 'cancelled' });
  assert.equal(again.restocked, false);
  assert.equal((await readStock(db, INITIAL_PRODUCTS)).get(product.id), product.stock);

  const delivered = await updateOrderStatus({ db, orderNumber: created.orderNumber, status: 'delivered' });
  assert.equal(delivered.paymentStatus, 'paid');
  const row = await db.prepare('SELECT status, payment_status FROM orders WHERE order_number = ?').bind(created.orderNumber).first<{ status: string; payment_status: string }>();
  assert.equal(row!.status, 'delivered');
  assert.equal(row!.payment_status, 'paid');
});
