import type { CouponRecord, OrderStatus, PaymentStatus, Product, SiteSettings } from '../../src/types/ecommerce.ts';
import {
  OrderValidationError,
  orderNumberFrom,
  priceOrder,
  stockShortfalls,
  validateCustomer,
  validateLines,
  type CustomerInput,
  type PricedOrder,
} from './orderLogic.ts';
import type { D1Database } from './d1.ts';

export interface CreateOrderInput {
  customer: Partial<CustomerInput>;
  items: unknown;
  couponCode?: string;
}

export interface CreatedOrder {
  orderNumber: string;
  order: PricedOrder;
  deliveryEstimate: string;
  returnWindowDays: number;
  createdAtIso: string;
}

const MAX_ATTEMPTS = 4;

interface InventoryRow {
  product_id: string;
  stock: number;
}

interface OrderRow {
  order_number: string;
  customer_name: string;
  customer_email: string;
  customer_email_norm: string;
  customer_phone: string;
  customer_phone_norm: string;
  city: string;
  address: string;
  status: string;
  payment_method: string;
  payment_status: string;
  subtotal_egp: number;
  discount_egp: number;
  shipping_fee_egp: number;
  total_egp: number;
  coupon_code: string | null;
  item_count: number;
  restocked: number;
  created_at: string;
  updated_at: string;
}

interface ItemRow {
  product_id: string;
  product_name: string;
  sku: string;
  quantity: number;
  unit_price_egp: number;
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function normalizePhone(phone: string): string {
  return phone.replace(/[^\d+]/g, '');
}

export async function readStock(db: D1Database, products: Product[]): Promise<Map<string, number>> {
  const { results } = await db
    .prepare('SELECT product_id, stock FROM inventory')
    .all<InventoryRow>();
  const stored = new Map((results ?? []).map((row) => [row.product_id, Number(row.stock)]));
  const stock = new Map<string, number>();
  for (const product of products) stock.set(product.id, stored.get(product.id) ?? product.stock);
  return stock;
}

export async function createOrder(params: {
  db: D1Database;
  input: CreateOrderInput;
  products: Product[];
  settings: SiteSettings;
  coupons: CouponRecord[];
  now?: Date;
  random?: () => number;
}): Promise<CreatedOrder> {
  const { db, products, settings, coupons } = params;
  const now = params.now ?? new Date();
  const random = params.random ?? Math.random;

  const customer = validateCustomer(params.input.customer ?? {});
  const lines = validateLines(params.input.items);
  const priced = priceOrder({
    lines,
    products,
    settings,
    coupons,
    city: customer.city,
    couponCode: params.input.couponCode,
  });

  const isoNow = now.toISOString();
  let lastError: unknown = null;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const orderNumber = orderNumberFrom(random);
    const statements = [];

    for (const item of priced.items) {
      const product = products.find((entry) => entry.id === item.productId);
      statements.push(
        db
          .prepare('INSERT INTO inventory (product_id, stock, updated_at) VALUES (?, ?, ?) ON CONFLICT(product_id) DO NOTHING')
          .bind(item.productId, product ? product.stock : 0, isoNow),
      );
      statements.push(
        db
          .prepare('UPDATE inventory SET stock = stock - ?, updated_at = ? WHERE product_id = ?')
          .bind(item.quantity, isoNow, item.productId),
      );
    }

    statements.push(
      db
        .prepare(
          `INSERT INTO orders (order_number, customer_name, customer_email, customer_email_norm,
             customer_phone, customer_phone_norm, city, address, notes, payment_method, payment_status,
             status, subtotal_egp, discount_egp, shipping_fee_egp, total_egp, coupon_code, item_count,
             restocked, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'cod', 'pending', 'pending', ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
        )
        .bind(
          orderNumber,
          customer.name,
          customer.email,
          normalizeEmail(customer.email),
          customer.phone,
          normalizePhone(customer.phone),
          customer.city,
          customer.address,
          customer.notes ?? null,
          priced.subtotalEgp,
          priced.discountEgp,
          priced.shippingFeeEgp,
          priced.totalEgp,
          priced.couponCode ?? null,
          priced.itemCount,
          isoNow,
          isoNow,
        ),
    );

    for (const item of priced.items) {
      statements.push(
        db
          .prepare(
            `INSERT INTO order_items (order_number, product_id, product_name, sku, quantity, unit_price_egp)
             VALUES (?, ?, ?, ?, ?, ?)`,
          )
          .bind(orderNumber, item.productId, item.productName, item.sku, item.quantity, item.unitPriceEgp),
      );
    }

    try {
      await db.batch(statements);
      return {
        orderNumber,
        order: priced,
        deliveryEstimate: settings.deliveryEstimate,
        returnWindowDays: settings.returnWindowDays,
        createdAtIso: isoNow,
      };
    } catch (error) {
      lastError = error;
      const message = error instanceof Error ? error.message : String(error);
      if (/insufficient_stock/i.test(message)) {
        const stock = await readStock(db, products);
        const shortfalls = stockShortfalls(priced.items, stock);
        if (shortfalls.length > 0) {
          throw new OrderValidationError(
            'Some items are not available in the requested quantity.',
            Object.fromEntries(
              shortfalls.map((item) => [
                item.productId,
                `${item.productName}: only ${item.available} left (you asked for ${item.requested}).`,
              ]),
            ),
          );
        }
        continue;
      }
      if (/UNIQUE constraint failed: orders\.order_number/i.test(message)) continue;
      throw error;
    }
  }

  throw new OrderValidationError(
    'This order could not be placed because stock changed. Please review your cart and try again.',
    {},
    );
}

export interface OrderLookupResult {
  orderNumber: string;
  status: OrderStatus;
  paymentMethod: string;
  paymentStatus: PaymentStatus;
  city: string;
  itemCount: number;
  totalEgp: number;
  createdAtIso: string;
  updatedAtIso?: string;
  items: Array<{ productName: string; quantity: number; unitPriceEgp: number }>;
}

export async function lookupOrder(params: {
  db: D1Database;
  orderNumber: string;
  contact: string;
}): Promise<OrderLookupResult | null> {
  const orderNumber = params.orderNumber.trim().toUpperCase();
  if (!/^GMB-[0-9]{6}$/.test(orderNumber)) return null;

  const order = await params.db
    .prepare('SELECT * FROM orders WHERE order_number = ?')
    .bind(orderNumber)
    .first<OrderRow>();
  if (!order) return null;

  const contact = params.contact.trim().toLowerCase();
  const emailMatch = contact.includes('@') && contact === order.customer_email_norm;
  const phoneMatch = !contact.includes('@') && normalizePhone(contact) === order.customer_phone_norm;
  if (!emailMatch && !phoneMatch) return null;

  const { results } = await params.db
    .prepare('SELECT product_id, product_name, sku, quantity, unit_price_egp FROM order_items WHERE order_number = ?')
    .bind(orderNumber)
    .all<ItemRow>();

  return {
    orderNumber: order.order_number,
    status: order.status as OrderStatus,
    paymentMethod: order.payment_method,
    paymentStatus: order.payment_status as PaymentStatus,
    city: order.city,
    itemCount: Number(order.item_count),
    totalEgp: Number(order.total_egp),
    createdAtIso: order.created_at,
    updatedAtIso: order.updated_at,
    items: (results ?? []).map((row) => ({
      productName: row.product_name,
      quantity: Number(row.quantity),
      unitPriceEgp: Number(row.unit_price_egp),
    })),
  };
}

const ORDER_STATUSES: OrderStatus[] = ['pending', 'confirmed', 'preparing', 'shipped', 'delivered', 'cancelled'];
const PAYMENT_STATUSES: PaymentStatus[] = ['pending', 'awaiting_verification', 'paid', 'refunded'];

export function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === 'string' && ORDER_STATUSES.includes(value as OrderStatus);
}

export function isPaymentStatus(value: unknown): value is PaymentStatus {
  return typeof value === 'string' && PAYMENT_STATUSES.includes(value as PaymentStatus);
}

export interface AdminOrderSummary {
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  city: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  totalEgp: number;
  itemCount: number;
  createdAtIso: string;
}

export async function listOrders(params: {
  db: D1Database;
  status?: OrderStatus;
  limit?: number;
}): Promise<AdminOrderSummary[]> {
  const limit = Math.min(params.limit ?? 50, 100);
  const statement = params.status
    ? params.db
        .prepare('SELECT * FROM orders WHERE status = ? ORDER BY created_at DESC LIMIT ?')
        .bind(params.status, limit)
    : params.db.prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT ?').bind(limit);
  const { results } = await statement.all<OrderRow>();
  return (results ?? []).map((row) => ({
    orderNumber: row.order_number,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    customerPhone: row.customer_phone,
    city: row.city,
    status: row.status as OrderStatus,
    paymentStatus: row.payment_status as PaymentStatus,
    totalEgp: Number(row.total_egp),
    itemCount: Number(row.item_count),
    createdAtIso: row.created_at,
  }));
}

export async function updateOrderStatus(params: {
  db: D1Database;
  orderNumber: string;
  status: OrderStatus;
  paymentStatus?: PaymentStatus;
  now?: Date;
}): Promise<{ orderNumber: string; status: OrderStatus; paymentStatus: PaymentStatus; restocked: boolean }> {
  const orderNumber = params.orderNumber.trim().toUpperCase();
  const db = params.db;
  const order = await db
    .prepare('SELECT * FROM orders WHERE order_number = ?')
    .bind(orderNumber)
    .first<OrderRow>();
  if (!order) throw new OrderValidationError('That order does not exist.');

  const paymentStatus: PaymentStatus =
    params.paymentStatus ?? ((params.status === 'delivered' ? 'paid' : order.payment_status) as PaymentStatus);
  const isoNow = (params.now ?? new Date()).toISOString();
  const shouldRestock = params.status === 'cancelled' && Number(order.restocked) === 0;

  const statements = [];
  if (shouldRestock) {
    const { results } = await db
      .prepare('SELECT product_id, quantity FROM order_items WHERE order_number = ?')
      .bind(orderNumber)
      .all<{ product_id: string; quantity: number }>();
    for (const item of results ?? []) {
      statements.push(
        db
          .prepare('UPDATE inventory SET stock = stock + ?, updated_at = ? WHERE product_id = ?')
          .bind(Number(item.quantity), isoNow, item.product_id),
      );
    }
  }

  statements.push(
    db
      .prepare(
        `UPDATE orders SET status = ?, payment_status = ?, restocked = CASE WHEN ? = 1 THEN 1 ELSE restocked END,
           updated_at = ? WHERE order_number = ?`,
      )
      .bind(params.status, paymentStatus, shouldRestock ? 1 : 0, isoNow, orderNumber),
  );

  await db.batch(statements);
  return { orderNumber, status: params.status, paymentStatus, restocked: shouldRestock };
}
