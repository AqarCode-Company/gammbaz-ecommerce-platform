import type { CouponRecord, Product, SiteSettings } from '../../src/types/ecommerce.ts';

export interface OrderLineInput {
  productId: string;
  quantity: number;
}

export interface PricedLine {
  productId: string;
  productName: string;
  sku: string;
  quantity: number;
  unitPriceEgp: number;
}

export interface CustomerInput {
  name: string;
  email: string;
  phone: string;
  city: string;
  address: string;
  notes?: string;
}

export interface PricedOrder {
  items: PricedLine[];
  subtotalEgp: number;
  discountEgp: number;
  shippingFeeEgp: number;
  totalEgp: number;
  itemCount: number;
  couponCode?: string;
}

export class OrderValidationError extends Error {
  readonly fields: Record<string, string>;
  constructor(message: string, fields: Record<string, string> = {}) {
    super(message);
    this.name = 'OrderValidationError';
    this.fields = fields;
  }
}

const MAX_LINES = 20;
const MAX_QUANTITY_PER_LINE = 10;
const MAX_ITEM_COUNT = 100;

export function effectiveUnitPrice(product: Product): number {
  const sale = product.salePriceEgp;
  if (typeof sale === 'number' && sale >= 0 && sale < product.priceEgp) return sale;
  return product.priceEgp;
}

export function normalizeContact(value: string): string {
  const trimmed = value.trim().toLowerCase();
  if (trimmed.includes('@')) return trimmed;
  return trimmed.replace(/[^\d+]/g, '');
}

export function isCairoCity(city: string): boolean {
  const value = city.trim().toLowerCase();
  return value.includes('cairo') || value.includes('قاهرة') || value.includes('القاهره');
}

export function validateCustomer(input: Partial<CustomerInput>): CustomerInput {
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const email = typeof input.email === 'string' ? input.email.trim() : '';
  const phone = typeof input.phone === 'string' ? input.phone.trim() : '';
  const city = typeof input.city === 'string' ? input.city.trim() : '';
  const address = typeof input.address === 'string' ? input.address.trim() : '';
  const notes = typeof input.notes === 'string' ? input.notes.trim() : '';
  const fields: Record<string, string> = {};

  if (name.length < 2 || name.length > 120) fields.name = 'Enter your full name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) fields.email = 'Enter a valid email address.';
  if (phone.replace(/\D/g, '').length < 7 || phone.length > 30) fields.phone = 'Enter a valid phone number.';
  if (city.length < 2 || city.length > 80) fields.city = 'Enter your city or governorate.';
  if (address.length < 5 || address.length > 350) fields.address = 'Enter the delivery address.';
  if (notes.length > 400) fields.notes = 'Keep delivery notes under 400 characters.';

  if (Object.keys(fields).length > 0) {
    throw new OrderValidationError('Some delivery details are not valid.', fields);
  }
  return { name, email, phone, city, address, notes: notes || undefined };
}

export function validateLines(input: unknown): OrderLineInput[] {
  if (!Array.isArray(input) || input.length === 0) {
    throw new OrderValidationError('Add at least one product to the order.');
  }
  if (input.length > MAX_LINES) {
    throw new OrderValidationError('This order has too many different products.');
  }
  const merged = new Map<string, number>();
  for (const raw of input) {
    const line = raw as Partial<OrderLineInput>;
    const productId = typeof line?.productId === 'string' ? line.productId.trim() : '';
    const quantity = Number(line?.quantity);
    if (!productId) throw new OrderValidationError('A cart line is missing its product.');
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY_PER_LINE) {
      throw new OrderValidationError(`Choose between 1 and ${MAX_QUANTITY_PER_LINE} units per product.`);
    }
    merged.set(productId, (merged.get(productId) ?? 0) + quantity);
  }
  const lines = [...merged.entries()].map(([productId, quantity]) => ({ productId, quantity }));
  const total = lines.reduce((sum, line) => sum + line.quantity, 0);
  if (total > MAX_ITEM_COUNT) throw new OrderValidationError('This order has too many items.');
  return lines;
}

export function priceOrder(params: {
  lines: OrderLineInput[];
  products: Product[];
  settings: SiteSettings;
  coupons: CouponRecord[];
  city: string;
  couponCode?: string;
}): PricedOrder {
  const { lines, products, settings, coupons, city } = params;
  const byId = new Map(products.map((product) => [product.id, product]));
  const items: PricedLine[] = [];

  for (const line of lines) {
    const product = byId.get(line.productId);
    if (!product) throw new OrderValidationError('One of the products is no longer available.');
    if (!product.published) throw new OrderValidationError('One of the products is not available for sale.');
    items.push({
      productId: product.id,
      productName: product.name,
      sku: product.sku,
      quantity: line.quantity,
      unitPriceEgp: effectiveUnitPrice(product),
    });
  }

  const subtotalEgp = items.reduce((sum, item) => sum + item.unitPriceEgp * item.quantity, 0);
  let discountEgp = 0;
  let couponCode: string | undefined;

  const requestedCode = params.couponCode?.trim().toUpperCase();
  if (requestedCode) {
    const coupon = coupons.find((entry) => entry.code.toUpperCase() === requestedCode && entry.active);
    if (!coupon) throw new OrderValidationError('That coupon code is not valid.', { couponCode: 'Coupon not recognised.' });
    if (subtotalEgp < coupon.minOrderEgp) {
      throw new OrderValidationError(
        `This coupon needs a subtotal of at least ${coupon.minOrderEgp} EGP.`,
        { couponCode: 'Order too small for this coupon.' },
      );
    }
    discountEgp =
      coupon.discountType === 'percentage'
        ? Math.floor((subtotalEgp * coupon.value) / 100)
        : Math.min(Math.round(coupon.value), subtotalEgp);
    couponCode = coupon.code;
  }

  const afterDiscount = subtotalEgp - discountEgp;
  const shippingFeeEgp =
    afterDiscount >= settings.freeShippingThresholdEgp
      ? 0
      : isCairoCity(city)
        ? settings.cairoShippingEgp
        : settings.otherGovShippingEgp;

  return {
    items,
    subtotalEgp,
    discountEgp,
    shippingFeeEgp,
    totalEgp: afterDiscount + shippingFeeEgp,
    itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
    couponCode,
  };
}

export function orderNumberFrom(random: () => number): string {
  const value = Math.floor(random() * 900000) + 100000;
  return `GMB-${value}`;
}

export function stockShortfalls(
  items: PricedLine[],
  stock: Map<string, number>,
): Array<{ productId: string; productName: string; requested: number; available: number }> {
  const shortfalls: Array<{ productId: string; productName: string; requested: number; available: number }> = [];
  for (const item of items) {
    const available = stock.get(item.productId) ?? 0;
    if (item.quantity > available) {
      shortfalls.push({
        productId: item.productId,
        productName: item.productName,
        requested: item.quantity,
        available,
      });
    }
  }
  return shortfalls;
}

export function contactMatches(order: { customerEmail?: string; customerPhone?: string }, contact: string): boolean {
  const normalized = normalizeContact(contact);
  if (!normalized) return false;
  const email = typeof order.customerEmail === 'string' ? normalizeContact(order.customerEmail) : '';
  const phone = typeof order.customerPhone === 'string' ? normalizeContact(order.customerPhone) : '';
  return normalized === email || (phone.length > 0 && normalized === phone);
}
