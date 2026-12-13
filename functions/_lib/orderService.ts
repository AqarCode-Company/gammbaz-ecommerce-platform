import type { CouponRecord, OrderStatus, PaymentStatus, Product, SiteSettings } from '../../src/types/ecommerce.ts';
import {
  contactMatches,
  OrderValidationError,
  orderNumberFrom,
  priceOrder,
  stockShortfalls,
  validateCustomer,
  validateLines,
  type CustomerInput,
  type OrderLineInput,
  type PricedOrder,
} from './orderLogic.ts';
import { decodeFields, FirestoreConflictError, toFields, type DocumentSnapshot, type Write } from './firestore.ts';

export interface OrderStore {
  getDocument(path: string): Promise<DocumentSnapshot | null>;
  listDocuments(collectionPath: string, pageSize?: number): Promise<DocumentSnapshot[]>;
  commit(writes: Write[]): Promise<void>;
}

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

const MAX_WRITE_ATTEMPTS = 4;

function inventoryPath(productId: string): string {
  return `inventory/${productId}`;
}

function orderPath(orderNumber: string): string {
  return `orders/${orderNumber}`;
}

async function currentStock(
  store: OrderStore,
  product: Product,
): Promise<{ stock: number; updateTime: string | null }> {
  const doc = await store.getDocument(inventoryPath(product.id));
  if (!doc) return { stock: product.stock, updateTime: null };
  const decoded = decodeFields(doc.fields);
  const stock = Number(decoded.stock);
  return { stock: Number.isFinite(stock) ? stock : 0, updateTime: doc.updateTime };
}

export async function readStock(store: OrderStore, products: Product[]): Promise<Map<string, number>> {
  const entries = await Promise.all(
    products.map(async (product) => {
      const state = await currentStock(store, product);
      return [product.id, state.stock] as const;
    }),
  );
  return new Map(entries);
}

export async function createOrder(params: {
  store: OrderStore;
  input: CreateOrderInput;
  products: Product[];
  settings: SiteSettings;
  coupons: CouponRecord[];
  now?: Date;
  random?: () => number;
}): Promise<CreatedOrder> {
  const { store, products, settings, coupons } = params;
  const now = params.now ?? new Date();
  const random = params.random ?? Math.random;

  const customer = validateCustomer(params.input.customer ?? {});
  const lines: OrderLineInput[] = validateLines(params.input.items);
  const priced = priceOrder({
    lines,
    products,
    settings,
    coupons,
    city: customer.city,
    couponCode: params.input.couponCode,
  });

  const byId = new Map(products.map((product) => [product.id, product]));

  for (let attempt = 0; attempt < MAX_WRITE_ATTEMPTS; attempt += 1) {
    const stockStates = new Map<string, { stock: number; updateTime: string | null }>();
    for (const item of priced.items) {
      const product = byId.get(item.productId);
      if (!product) throw new OrderValidationError('One of the products is no longer available.');
      stockStates.set(item.productId, await currentStock(store, product));
    }

    const available = new Map([...stockStates.entries()].map(([id, state]) => [id, state.stock]));
    const shortfalls = stockShortfalls(priced.items, available);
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

    const orderNumber = orderNumberFrom(random);
    const isoNow = now.toISOString();
    const writes: Write[] = [];

    for (const item of priced.items) {
      const state = stockStates.get(item.productId);
      if (!state) continue;
      const remaining = state.stock - item.quantity;
      const fields = toFields({
        productId: item.productId,
        stock: remaining,
        updatedAt: new Date(isoNow),
      });
      writes.push(
        state.updateTime
          ? {
              update: { name: inventoryPath(item.productId), fields },
              updateMask: { fieldPaths: ['productId', 'stock', 'updatedAt'] },
              currentDocument: { updateTime: state.updateTime },
            }
          : {
              update: { name: inventoryPath(item.productId), fields },
              currentDocument: { exists: false },
            },
      );
    }

    writes.push({
      update: {
        name: orderPath(orderNumber),
        fields: toFields({
          orderNumber,
          userId: 'guest',
          customerName: customer.name,
          customerEmail: customer.email,
          customerPhone: customer.phone,
          city: customer.city,
          address: customer.address,
          ...(customer.notes ? { notes: customer.notes } : {}),
          paymentMethod: 'cod',
          paymentStatus: 'pending',
          status: 'pending',
          subtotalEgp: priced.subtotalEgp,
          shippingFeeEgp: priced.shippingFeeEgp,
          discountEgp: priced.discountEgp,
          totalEgp: priced.totalEgp,
          ...(priced.couponCode ? { couponCode: priced.couponCode } : {}),
          itemCount: priced.itemCount,
          createdAt: new Date(isoNow),
          updatedAt: new Date(isoNow),
        }),
      },
      currentDocument: { exists: false },
    });

    for (const item of priced.items) {
      writes.push({
        update: {
          name: `${orderPath(orderNumber)}/items/${item.productId}`,
          fields: toFields({
            orderId: orderNumber,
            productId: item.productId,
            productName: item.productName,
            sku: item.sku,
            quantity: item.quantity,
            unitPriceEgp: item.unitPriceEgp,
          }),
        },
        currentDocument: { exists: false },
      });
    }

    try {
      await store.commit(writes);
      return {
        orderNumber,
        order: priced,
        deliveryEstimate: settings.deliveryEstimate,
        returnWindowDays: settings.returnWindowDays,
        createdAtIso: isoNow,
      };
    } catch (error) {
      if (error instanceof FirestoreConflictError) continue;
      throw error;
    }
  }

  throw new OrderValidationError('This order could not be placed because stock changed. Please review your cart and try again.');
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

function readString(fields: Record<string, unknown>, key: string): string {
  const value = fields[key];
  return typeof value === 'string' ? value : '';
}

export async function lookupOrder(params: {
  store: OrderStore;
  orderNumber: string;
  contact: string;
}): Promise<OrderLookupResult | null> {
  const orderNumber = params.orderNumber.trim().toUpperCase();
  if (!/^GMB-[0-9]{6}$/.test(orderNumber)) return null;

  const doc = await params.store.getDocument(orderPath(orderNumber));
  if (!doc) return null;

  const decoded = decodeFields(doc.fields);

  if (!contactMatches({ customerEmail: readString(decoded, 'customerEmail'), customerPhone: readString(decoded, 'customerPhone') }, params.contact)) {
    return null;
  }

  const itemDocs = await params.store.listDocuments(`${orderPath(orderNumber)}/items`, 50);
  const items = itemDocs.map((itemDoc) => {
    const item = decodeFields(itemDoc.fields);
    return {
      productName: readString(item, 'productName') || 'Candle',
      quantity: Number(item.quantity ?? 1),
      unitPriceEgp: Number(item.unitPriceEgp ?? 0),
    };
  });

  return {
    orderNumber: readString(decoded, 'orderNumber') || orderNumber,
    status: (readString(decoded, 'status') || 'pending') as OrderStatus,
    paymentMethod: readString(decoded, 'paymentMethod') || 'cod',
    paymentStatus: (readString(decoded, 'paymentStatus') || 'pending') as PaymentStatus,
    city: readString(decoded, 'city'),
    itemCount: Number(decoded.itemCount ?? 1),
    totalEgp: Number(decoded.totalEgp ?? 0),
    createdAtIso: readString(decoded, 'createdAt'),
    updatedAtIso: readString(decoded, 'updatedAt') || undefined,
    items,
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
  store: OrderStore;
  status?: OrderStatus;
  limit?: number;
}): Promise<AdminOrderSummary[]> {
  const docs = await params.store.listDocuments('orders', Math.min(params.limit ?? 50, 100));
  const orders = docs.map((doc) => {
    const fields = decodeFields(doc.fields);
    return {
      orderNumber: readString(fields, 'orderNumber'),
      customerName: readString(fields, 'customerName'),
      customerEmail: readString(fields, 'customerEmail'),
      customerPhone: readString(fields, 'customerPhone'),
      city: readString(fields, 'city'),
      status: (readString(fields, 'status') || 'pending') as OrderStatus,
      paymentStatus: (readString(fields, 'paymentStatus') || 'pending') as PaymentStatus,
      totalEgp: Number(fields.totalEgp ?? 0),
      itemCount: Number(fields.itemCount ?? 1),
      createdAtIso: readString(fields, 'createdAt'),
    };
  });
  const filtered = params.status ? orders.filter((order) => order.status === params.status) : orders;
  return filtered.sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
}

export async function updateOrderStatus(params: {
  store: OrderStore;
  orderNumber: string;
  status: OrderStatus;
  paymentStatus?: PaymentStatus;
  now?: Date;
}): Promise<{ orderNumber: string; status: OrderStatus; paymentStatus: PaymentStatus; restocked: boolean }> {
  const orderNumber = params.orderNumber.trim().toUpperCase();
  const store = params.store;

  for (let attempt = 0; attempt < MAX_WRITE_ATTEMPTS; attempt += 1) {
    const doc = await store.getDocument(orderPath(orderNumber));
    if (!doc) throw new OrderValidationError('That order does not exist.');

    const currentFields = decodeFields(doc.fields);
    const currentStatus = (typeof currentFields.status === 'string' ? currentFields.status : 'pending') as OrderStatus;
    const currentPayment = (typeof currentFields.paymentStatus === 'string' ? currentFields.paymentStatus : 'pending') as PaymentStatus;
    const paymentStatus = params.paymentStatus ?? (params.status === 'delivered' ? 'paid' : currentPayment);
    const restock = params.status === 'cancelled' && currentStatus !== 'cancelled';

    const writes: Write[] = [];
    if (restock) {
      const itemDocs = await store.listDocuments(`${orderPath(orderNumber)}/items`, 50);
      for (const itemDoc of itemDocs) {
        const itemFields = decodeFields(itemDoc.fields);
        const productId = typeof itemFields.productId === 'string' ? itemFields.productId : '';
        const quantity = Number(itemFields.quantity ?? 0);
        if (!productId || quantity <= 0) continue;
        const inventoryDoc = await store.getDocument(inventoryPath(productId));
        const currentStock = inventoryDoc ? Number(decodeFields(inventoryDoc.fields).stock ?? 0) : 0;
        const fields = toFields({
          productId,
          stock: currentStock + quantity,
          updatedAt: new Date(params.now ?? new Date()),
        });
        writes.push(
          inventoryDoc
            ? {
                update: { name: inventoryPath(productId), fields },
                updateMask: { fieldPaths: ['productId', 'stock', 'updatedAt'] },
                currentDocument: { updateTime: inventoryDoc.updateTime },
              }
            : { update: { name: inventoryPath(productId), fields }, currentDocument: { exists: false } },
        );
      }
    }

    writes.push({
      update: {
        name: orderPath(orderNumber),
        fields: toFields({
          status: params.status,
          paymentStatus,
          updatedAt: new Date(params.now ?? new Date()),
        }),
      },
      updateMask: { fieldPaths: ['status', 'paymentStatus', 'updatedAt'] },
      currentDocument: { updateTime: doc.updateTime },
    });

    try {
      await store.commit(writes);
      return { orderNumber, status: params.status, paymentStatus, restocked: restock };
    } catch (error) {
      if (error instanceof FirestoreConflictError) continue;
      throw error;
    }
  }

  throw new OrderValidationError('The order changed while it was being updated. Please retry.');
}
