import { auth } from '../lib/firebase.ts';
import type { OrderStatus, PaymentStatus } from '../types/ecommerce.ts';

export interface PlaceOrderCustomer {
  name: string;
  email: string;
  phone: string;
  city: string;
  address: string;
  notes?: string;
}

export interface PlaceOrderRequest {
  customer: PlaceOrderCustomer;
  items: Array<{ productId: string; quantity: number }>;
  couponCode?: string;
}

export interface PlacedOrder {
  orderNumber: string;
  status: OrderStatus;
  paymentMethod: string;
  paymentStatus: PaymentStatus;
  subtotalEgp: number;
  discountEgp: number;
  shippingFeeEgp: number;
  totalEgp: number;
  itemCount: number;
  createdAtIso: string;
  deliveryEstimate: string;
  returnWindowDays: number;
}

export interface TrackedOrder {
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

export interface AdminOrderRow {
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

export class OrderApiError extends Error {
  readonly fields: Record<string, string>;
  constructor(message: string, fields: Record<string, string> = {}) {
    super(message);
    this.name = 'OrderApiError';
    this.fields = fields;
  }
}

async function readJson<T>(response: Response): Promise<T> {
  const payload = (await response.json().catch(() => ({}))) as { error?: string; fields?: Record<string, string> } & T;
  if (!response.ok) {
    throw new OrderApiError(payload.error || 'That request could not be completed.', payload.fields ?? {});
  }
  return payload;
}

async function adminToken(): Promise<string> {
  const user = auth?.currentUser;
  if (!user) throw new OrderApiError('Sign in with the store owner account to manage orders.');
  return user.getIdToken();
}

export async function placeOrder(request: PlaceOrderRequest): Promise<PlacedOrder> {
  const response = await fetch('/api/orders', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(request),
  });
  return readJson<PlacedOrder>(response);
}

export async function lookupOrderByContact(orderNumber: string, contact: string): Promise<TrackedOrder> {
  const params = new URLSearchParams({ contact });
  const response = await fetch(`/api/orders/${encodeURIComponent(orderNumber.trim().toUpperCase())}?${params.toString()}`);
  return readJson<TrackedOrder>(response);
}

export async function fetchLiveStock(): Promise<Record<string, number>> {
  const response = await fetch('/api/stock');
  if (!response.ok) return {};
  const payload = (await response.json()) as { items?: Array<{ productId: string; stock: number }> };
  const map: Record<string, number> = {};
  for (const item of payload.items ?? []) map[item.productId] = item.stock;
  return map;
}

export async function adminListOrders(status?: OrderStatus): Promise<AdminOrderRow[]> {
  const params = status ? `?status=${status}` : '';
  const response = await fetch(`/api/admin/orders${params}`, {
    headers: { authorization: `Bearer ${await adminToken()}` },
  });
  const payload = await readJson<{ orders: AdminOrderRow[] }>(response);
  return payload.orders;
}

export async function adminSetOrderStatus(
  orderNumber: string,
  status: OrderStatus,
  paymentStatus?: PaymentStatus,
): Promise<void> {
  const response = await fetch(`/api/admin/orders/${encodeURIComponent(orderNumber)}`, {
    method: 'PATCH',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${await adminToken()}`,
    },
    body: JSON.stringify({ status, paymentStatus }),
  });
  await readJson<unknown>(response);
}
