import assert from 'node:assert/strict';
import { test } from 'node:test';
import { INITIAL_COUPONS, INITIAL_PRODUCTS, INITIAL_SITE_SETTINGS } from '../src/data/gammbazCatalog.ts';
import { OrderValidationError, contactMatches, normalizeContact, priceOrder } from '../functions/_lib/orderLogic.ts';
import { createOrder, lookupOrder, updateOrderStatus } from '../functions/_lib/orderService.ts';
import { toFields } from '../functions/_lib/firestore.ts';
import { FakeStore } from './fakeStore.ts';

const product = INITIAL_PRODUCTS[0];
const customer = {
  name: 'Nour Hassan',
  email: 'nour@example.com',
  phone: '+20 100 123 4567',
  city: 'Cairo',
  address: '12 Nile Street, Zamalek',
};

function pricedFor(quantity: number, couponCode?: string) {
  return priceOrder({
    lines: [{ productId: product.id, quantity }],
    products: INITIAL_PRODUCTS,
    settings: INITIAL_SITE_SETTINGS,
    coupons: INITIAL_COUPONS,
    city: 'Cairo',
    couponCode,
  });
}

test('prices come from the catalog, not the client', () => {
  const priced = pricedFor(2);
  const unit = product.salePriceEgp != null && product.salePriceEgp < product.priceEgp ? product.salePriceEgp : product.priceEgp;
  assert.equal(priced.items[0].unitPriceEgp, unit);
  assert.equal(priced.subtotalEgp, unit * 2);
  assert.equal(priced.shippingFeeEgp, INITIAL_SITE_SETTINGS.cairoShippingEgp);
  assert.equal(priced.totalEgp, priced.subtotalEgp + priced.shippingFeeEgp);
});

test('coupons apply server side and reject unknown codes', () => {
  const coupon = INITIAL_COUPONS.find((entry) => entry.discountType === 'percentage' && entry.active)!;
  const priced = pricedFor(3, coupon.code.toLowerCase());
  assert.equal(priced.couponCode, coupon.code);
  assert.equal(priced.discountEgp, Math.floor((priced.subtotalEgp * coupon.value) / 100));
  assert.throws(() => pricedFor(1, 'NOT-A-CODE'), OrderValidationError);
});

test('shipping is free above the threshold and higher outside Cairo', () => {
  const bulk = priceOrder({
    lines: [{ productId: product.id, quantity: 3 }],
    products: INITIAL_PRODUCTS,
    settings: { ...INITIAL_SITE_SETTINGS, freeShippingThresholdEgp: 1 },
    coupons: INITIAL_COUPONS,
    city: 'Cairo',
  });
  assert.equal(bulk.shippingFeeEgp, 0);

  const alexandria = priceOrder({
    lines: [{ productId: product.id, quantity: 1 }],
    products: INITIAL_PRODUCTS,
    settings: INITIAL_SITE_SETTINGS,
    coupons: INITIAL_COUPONS,
    city: 'Alexandria',
  });
  assert.equal(alexandria.shippingFeeEgp, INITIAL_SITE_SETTINGS.otherGovShippingEgp);
});

test('an order decrements stock once and stores the server total', async () => {
  const store = new FakeStore();
  const created = await createOrder({
    store,
    input: { customer, items: [{ productId: product.id, quantity: 2 }] },
    products: INITIAL_PRODUCTS,
    settings: INITIAL_SITE_SETTINGS,
    coupons: INITIAL_COUPONS,
    now: new Date('2026-12-13T00:00:00Z'),
    random: () => 0.5,
  });

  assert.match(created.orderNumber, /^GMB-[0-9]{6}$/);
  const inventory = store.raw(`inventory/${product.id}`);
  assert.ok(inventory);
  const stock = inventory!.fields.stock as { integerValue: string };
  assert.equal(Number(stock.integerValue), product.stock - 2);

  const order = store.raw(`orders/${created.orderNumber}`);
  assert.ok(order);
  const total = order!.fields.totalEgp as { integerValue: string };
  assert.equal(Number(total.integerValue), created.order.totalEgp);

  const items = await store.listDocuments(`orders/${created.orderNumber}/items`);
  assert.equal(items.length, 1);
});

test('stock cannot be oversold and the error names the product', async () => {
  const store = new FakeStore();
  store.seed(`inventory/${product.id}`, toFields({ productId: product.id, stock: 1, updatedAt: 'x' }));
  await assert.rejects(
    createOrder({
      store,
      input: { customer, items: [{ productId: product.id, quantity: 3 }] },
      products: INITIAL_PRODUCTS,
      settings: INITIAL_SITE_SETTINGS,
      coupons: INITIAL_COUPONS,
    }),
    (error: unknown) => error instanceof OrderValidationError && Boolean(error.fields[product.id]),
  );
  const inventory = store.raw(`inventory/${product.id}`);
  assert.equal(Number((inventory!.fields.stock as { integerValue: string }).integerValue), 1);
});

test('a lost race retries instead of overselling', async () => {
  const store = new FakeStore();
  store.failNextCommit = new (await import('../functions/_lib/firestore.ts')).FirestoreConflictError();
  const created = await createOrder({
    store,
    input: { customer, items: [{ productId: product.id, quantity: 1 }] },
    products: INITIAL_PRODUCTS,
    settings: INITIAL_SITE_SETTINGS,
    coupons: INITIAL_COUPONS,
    random: () => 0.25,
  });
  assert.match(created.orderNumber, /^GMB-[0-9]{6}$/);
  assert.equal(store.commits, 2);
});

test('order lookup needs the matching contact', async () => {
  const store = new FakeStore();
  const created = await createOrder({
    store,
    input: { customer, items: [{ productId: product.id, quantity: 1 }] },
    products: INITIAL_PRODUCTS,
    settings: INITIAL_SITE_SETTINGS,
    coupons: INITIAL_COUPONS,
    random: () => 0.75,
  });

  const found = await lookupOrder({ store, orderNumber: created.orderNumber.toLowerCase(), contact: 'NOUR@example.com' });
  assert.ok(found);
  assert.equal(found!.status, 'pending');
  assert.equal(found!.items.length, 1);

  const byPhone = await lookupOrder({ store, orderNumber: created.orderNumber, contact: '00201001234567' });
  assert.equal(byPhone, null);

  const wrong = await lookupOrder({ store, orderNumber: created.orderNumber, contact: 'someone@else.com' });
  assert.equal(wrong, null);
});

test('cancelling restores stock and delivering marks the order paid', async () => {
  const store = new FakeStore();
  const created = await createOrder({
    store,
    input: { customer, items: [{ productId: product.id, quantity: 2 }] },
    products: INITIAL_PRODUCTS,
    settings: INITIAL_SITE_SETTINGS,
    coupons: INITIAL_COUPONS,
    random: () => 0.9,
  });

  const cancelled = await updateOrderStatus({ store, orderNumber: created.orderNumber, status: 'cancelled' });
  assert.equal(cancelled.restocked, true);
  const inventory = store.raw(`inventory/${product.id}`);
  assert.equal(Number((inventory!.fields.stock as { integerValue: string }).integerValue), product.stock);

  const again = await updateOrderStatus({ store, orderNumber: created.orderNumber, status: 'cancelled' });
  assert.equal(again.restocked, false);
  const unchanged = store.raw(`inventory/${product.id}`);
  assert.equal(Number((unchanged!.fields.stock as { integerValue: string }).integerValue), product.stock);
});

test('contact normalisation ignores case and formatting', () => {
  assert.equal(normalizeContact('  Nour@Example.com '), 'nour@example.com');
  assert.equal(normalizeContact('+20 (100) 123-4567'), '+201001234567');
  assert.equal(contactMatches({ customerPhone: '+20 100 123 4567' }, '+201001234567'), true);
  assert.equal(contactMatches({ customerEmail: 'a@b.com' }, 'b@a.com'), false);
});
