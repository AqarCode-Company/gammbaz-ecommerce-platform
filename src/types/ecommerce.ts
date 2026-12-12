export type ScentFamily =
  | 'Fresh'
  | 'Floral'
  | 'Fruity'
  | 'Woody'
  | 'Warm & Spicy'
  | 'Sweet & Gourmand';

export type ProductAvailability = 'in_stock' | 'sold_out' | 'limited';

export type PaymentMethod = 'cod' | 'paymob_card' | 'fawry';
export type PaymentStatus = 'pending' | 'awaiting_verification' | 'paid' | 'refunded';
export type OrderStatus = 'pending' | 'confirmed' | 'preparing' | 'shipped' | 'delivered' | 'cancelled';

export interface Product {
  id: string;
  name: string;
  slug: string;
  sku: string;
  collectionSlug: string;
  collectionName: string;
  scentFamily: ScentFamily;
  shortDescription: string;
  description: string;
  priceEgp: number;
  salePriceEgp?: number | null;
  volume: string;
  burnTime: string;
  waxType: string;
  stock: number;
  availability: ProductAvailability;
  featured: boolean;
  published: boolean;
  imageUrl: string;
  notesTop: string[];
  notesHeart: string[];
  notesBase: string[];
}

export interface Collection {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  displayOrder: number;
  featured: boolean;
}

export interface CartItem {
  productId: string;
  name: string;
  slug: string;
  sku: string;
  collectionName: string;
  imageUrl: string;
  unitPriceEgp: number;
  quantity: number;
  maxStock: number;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  phone?: string;
  city?: string;
  addressLine?: string;
  role: 'customer';
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  city: string;
  address: string;
  notes?: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  subtotalEgp: number;
  shippingFeeEgp: number;
  discountEgp: number;
  totalEgp: number;
  couponCode?: string;
  itemCount: number;
  createdAtIso: string;
  items?: Array<{
    productId: string;
    productName: string;
    sku: string;
    quantity: number;
    unitPriceEgp: number;
  }>;
}

export interface OrderTrackingResult {
  orderNumber: string;
  source: 'firestore' | 'guest_api';
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  city: string;
  itemCount: number;
  totalEgp: number;
  createdAtIso: string;
  updatedAtIso?: string;
  deliveryEstimate?: string;
  items?: Array<{
    productId: string;
    productName: string;
    sku: string;
    quantity: number;
    unitPriceEgp: number;
  }>;
}

export interface ReviewRecord {
  id: string;
  productId: string;
  userId: string;
  authorName: string;
  rating: number;
  comment: string;
  approved: boolean;
  createdAtIso: string;
}

export interface CouponRecord {
  code: string;
  discountType: 'percentage' | 'fixed';
  value: number;
  minOrderEgp: number;
  active: boolean;
}

export interface SiteSettings {
  key: string;
  cairoShippingEgp: number;
  otherGovShippingEgp: number;
  freeShippingThresholdEgp: number;
  deliveryEstimate: string;
  returnWindowDays: number;
}
