import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  ADMIN_BOOTSTRAP_EMAIL,
} from '../lib/firebase.ts';
import {
  INITIAL_COLLECTIONS,
  INITIAL_COUPONS,
  INITIAL_PRODUCTS,
  INITIAL_SITE_SETTINGS,
} from '../data/gammbazCatalog.ts';
import type {
  Collection,
  CouponRecord,
  OrderRecord,
  OrderStatus,
  OrderTrackingResult,
  PaymentStatus,
  Product,
  ReviewRecord,
  SiteSettings,
  UserProfile,
} from '../types/ecommerce.ts';

function toIso(val: unknown): string {
  if (val && typeof val === 'object' && 'toDate' in val && typeof (val as Timestamp).toDate === 'function') {
    return (val as Timestamp).toDate().toISOString();
  }
  return new Date().toISOString();
}

export async function checkIsAdmin(uid: string, email?: string | null, emailVerified?: boolean): Promise<boolean> {
  if (emailVerified && email === ADMIN_BOOTSTRAP_EMAIL) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function syncUserProfile(): Promise<UserProfile | null> {
  const user = auth.currentUser;
  if (!user) return null;
  const userPath = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      const payload = {
        uid: user.uid,
        email: user.email || '',
        displayName: (user.displayName || 'GAMMBAZ Guest').slice(0, 120),
        role: 'customer' as const,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(ref, payload);
      return {
        uid: payload.uid,
        email: payload.email,
        displayName: payload.displayName,
        role: 'customer',
      };
    }
    const data = existing.data();
    return {
      uid: String(data.uid),
      email: String(data.email),
      displayName: String(data.displayName || 'GAMMBAZ Customer'),
      phone: data.phone ? String(data.phone) : undefined,
      city: data.city ? String(data.city) : undefined,
      addressLine: data.addressLine ? String(data.addressLine) : undefined,
      role: 'customer',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function updateCustomerProfile(updates: {
  displayName: string;
  phone: string;
  city: string;
  addressLine: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in required.');
  const path = `users/${user.uid}`;
  try {
    await updateDoc(doc(db, 'users', user.uid), {
      displayName: updates.displayName.trim().slice(0, 120),
      phone: updates.phone.trim().slice(0, 30),
      city: updates.city.trim().slice(0, 80),
      addressLine: updates.addressLine.trim().slice(0, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchCatalogProducts(includeUnpublished = false): Promise<Product[]> {
  try {
    const q = includeUnpublished
      ? query(collection(db, 'products'), limit(100))
      : query(collection(db, 'products'), where('published', '==', true), limit(100));
    const snap = await getDocs(q);
    if (snap.empty && !includeUnpublished) {
      return INITIAL_PRODUCTS;
    }
    if (snap.empty && includeUnpublished) {
      return INITIAL_PRODUCTS;
    }
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id),
        name: String(data.name),
        slug: String(data.slug),
        sku: String(data.sku),
        collectionSlug: String(data.collectionSlug),
        collectionName: String(data.collectionName),
        scentFamily: data.scentFamily,
        shortDescription: String(data.shortDescription || ''),
        description: String(data.description || ''),
        priceEgp: Number(data.priceEgp),
        salePriceEgp: data.salePriceEgp != null ? Number(data.salePriceEgp) : null,
        volume: String(data.volume || '300ml'),
        burnTime: String(data.burnTime || '45-55 hours'),
        waxType: String(data.waxType || '100% Natural Soy Wax'),
        stock: Number(data.stock || 0),
        availability: data.availability,
        featured: Boolean(data.featured),
        published: Boolean(data.published),
        imageUrl: String(data.imageUrl),
        notesTop: Array.isArray(data.notesTop) ? data.notesTop : [],
        notesHeart: Array.isArray(data.notesHeart) ? data.notesHeart : [],
        notesBase: Array.isArray(data.notesBase) ? data.notesBase : [],
      } as Product;
    });
  } catch {
    return INITIAL_PRODUCTS;
  }
}

export async function fetchCollections(): Promise<Collection[]> {
  try {
    const q = query(collection(db, 'collections'), orderBy('displayOrder', 'asc'), limit(30));
    const snap = await getDocs(q);
    if (snap.empty) {
      return INITIAL_COLLECTIONS;
    }
    return snap.docs.map((d) => d.data() as Collection);
  } catch {
    return INITIAL_COLLECTIONS;
  }
}

export async function fetchSiteSettings(): Promise<SiteSettings> {
  try {
    const snap = await getDoc(doc(db, 'siteSettings', 'store-policies'));
    if (!snap.exists()) return INITIAL_SITE_SETTINGS;
    return snap.data() as SiteSettings;
  } catch {
    return INITIAL_SITE_SETTINGS;
  }
}

export async function validateCouponCode(code: string): Promise<CouponRecord | null> {
  const clean = code.trim().toUpperCase();
  if (!clean || !/^[A-Z0-9_-]{3,32}$/.test(clean)) return null;
  try {
    const snap = await getDoc(doc(db, 'coupons', clean));
    if (snap.exists()) {
      const c = snap.data() as CouponRecord;
      return c.active ? c : null;
    }
  } catch {
    // Fallback to verified starter coupons
  }
  const local = INITIAL_COUPONS.find((c) => c.code === clean && c.active);
  return local || null;
}

export async function fetchProductReviews(productId: string): Promise<ReviewRecord[]> {
  try {
    const q = query(
      collection(db, 'reviews'),
      where('productId', '==', productId),
      where('approved', '==', true),
      limit(30),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        productId: String(data.productId),
        userId: String(data.userId),
        authorName: String(data.authorName),
        rating: Number(data.rating),
        comment: String(data.comment),
        approved: Boolean(data.approved),
        createdAtIso: toIso(data.createdAt),
      };
    });
  } catch {
    return [];
  }
}

export async function submitProductReview(input: {
  productId: string;
  authorName: string;
  rating: number;
  comment: string;
}): Promise<ReviewRecord> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in with Google to leave a review.');
  const reviewId = `rev-${user.uid.slice(0, 8)}-${Date.now()}`;
  const path = `reviews/${reviewId}`;
  try {
    await setDoc(doc(db, 'reviews', reviewId), {
      productId: input.productId,
      userId: user.uid,
      authorName: input.authorName.trim().slice(0, 80),
      rating: Math.max(1, Math.min(5, Math.round(input.rating))),
      comment: input.comment.trim().slice(0, 800),
      approved: true,
      createdAt: serverTimestamp(),
    });
    return {
      id: reviewId,
      productId: input.productId,
      userId: user.uid,
      authorName: input.authorName.trim().slice(0, 80),
      rating: Math.max(1, Math.min(5, Math.round(input.rating))),
      comment: input.comment.trim().slice(0, 800),
      approved: true,
      createdAtIso: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchUserWishlistIds(): Promise<string[]> {
  const user = auth.currentUser;
  if (!user) return [];
  const path = `users/${user.uid}/wishlist`;
  try {
    const snap = await getDocs(query(collection(db, 'users', user.uid, 'wishlist'), limit(100)));
    return snap.docs.map((d) => d.id);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function toggleWishlistFirestore(productId: string, add: boolean): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const path = `users/${user.uid}/wishlist/${productId}`;
  try {
    const ref = doc(db, 'users', user.uid, 'wishlist', productId);
    if (add) {
      await setDoc(ref, {
        productId,
        userId: user.uid,
        addedAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(ref);
    }
  } catch (error) {
    handleFirestoreError(error, add ? OperationType.CREATE : OperationType.DELETE, path);
  }
}

export async function createAuthenticatedOrder(orderInput: {
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  city: string;
  address: string;
  notes?: string;
  paymentMethod: 'cod' | 'paymob_card' | 'fawry';
  subtotalEgp: number;
  shippingFeeEgp: number;
  discountEgp: number;
  totalEgp: number;
  couponCode?: string;
  items: Array<{
    productId: string;
    productName: string;
    sku: string;
    quantity: number;
    unitPriceEgp: number;
  }>;
}): Promise<OrderRecord> {
  const user = auth.currentUser;
  if (!user) throw new Error('Authentication required for account order.');
  const orderId = orderInput.orderNumber;
  const path = `orders/${orderId}`;
  const paymentStatus: PaymentStatus =
    orderInput.paymentMethod === 'cod' ? 'pending' : 'awaiting_verification';

  try {
    const batch = writeBatch(db);
    const orderRef = doc(db, 'orders', orderId);
    const orderPayload: Record<string, unknown> = {
      orderNumber: orderInput.orderNumber,
      userId: user.uid,
      customerName: orderInput.customerName.trim().slice(0, 120),
      customerEmail: orderInput.customerEmail.trim().slice(0, 200),
      customerPhone: orderInput.customerPhone.trim().slice(0, 30),
      city: orderInput.city.trim().slice(0, 80),
      address: orderInput.address.trim().slice(0, 350),
      paymentMethod: orderInput.paymentMethod,
      paymentStatus,
      status: 'pending' as OrderStatus,
      subtotalEgp: orderInput.subtotalEgp,
      shippingFeeEgp: orderInput.shippingFeeEgp,
      discountEgp: orderInput.discountEgp,
      totalEgp: orderInput.totalEgp,
      itemCount: orderInput.items.reduce((sum, item) => sum + item.quantity, 0),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (orderInput.notes && orderInput.notes.trim()) {
      orderPayload.notes = orderInput.notes.trim().slice(0, 400);
    }
    if (orderInput.couponCode) {
      orderPayload.couponCode = orderInput.couponCode;
    }

    batch.set(orderRef, orderPayload);

    orderInput.items.forEach((item, index) => {
      const itemRef = doc(db, 'orders', orderId, 'items', `item-${index + 1}`);
      batch.set(itemRef, {
        orderId,
        productId: item.productId,
        productName: item.productName.slice(0, 140),
        sku: item.sku.slice(0, 80),
        quantity: item.quantity,
        unitPriceEgp: item.unitPriceEgp,
      });
    });

    await batch.commit();
    return {
      id: orderId,
      orderNumber: orderInput.orderNumber,
      userId: user.uid,
      customerName: orderInput.customerName,
      customerEmail: orderInput.customerEmail,
      customerPhone: orderInput.customerPhone,
      city: orderInput.city,
      address: orderInput.address,
      notes: orderInput.notes,
      paymentMethod: orderInput.paymentMethod,
      paymentStatus,
      status: 'pending',
      subtotalEgp: orderInput.subtotalEgp,
      shippingFeeEgp: orderInput.shippingFeeEgp,
      discountEgp: orderInput.discountEgp,
      totalEgp: orderInput.totalEgp,
      couponCode: orderInput.couponCode,
      itemCount: orderInput.items.reduce((sum, item) => sum + item.quantity, 0),
      createdAtIso: new Date().toISOString(),
      items: orderInput.items,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchMyOrders(): Promise<OrderRecord[]> {
  const user = auth.currentUser;
  if (!user) return [];
  const path = 'orders';
  try {
    const q = query(
      collection(db, 'orders'),
      where('userId', '==', user.uid),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          orderNumber: String(data.orderNumber),
          userId: String(data.userId),
          customerName: String(data.customerName),
          customerEmail: String(data.customerEmail),
          customerPhone: String(data.customerPhone),
          city: String(data.city),
          address: String(data.address),
          notes: data.notes ? String(data.notes) : undefined,
          paymentMethod: data.paymentMethod,
          paymentStatus: data.paymentStatus,
          status: data.status,
          subtotalEgp: Number(data.subtotalEgp),
          shippingFeeEgp: Number(data.shippingFeeEgp),
          discountEgp: Number(data.discountEgp),
          totalEgp: Number(data.totalEgp),
          couponCode: data.couponCode ? String(data.couponCode) : undefined,
          itemCount: Number(data.itemCount || 1),
          createdAtIso: toIso(data.createdAt),
        } as OrderRecord;
      })
      .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function cancelPendingOrder(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

const ORDER_NUMBER_PATTERN = /^GMB-[0-9]{4,10}$/;

export async function fetchGuestOrderTracking(
  orderNumber: string,
): Promise<OrderTrackingResult | null> {
  const clean = orderNumber.trim().toUpperCase();
  if (!ORDER_NUMBER_PATTERN.test(clean)) return null;
  try {
    const res = await fetch(`/api/orders/track/${encodeURIComponent(clean)}`);
    if (!res.ok) return null;
    const data = (await res.json()) as {
      order?: Omit<OrderTrackingResult, 'source'>;
    };
    if (!data?.order) return null;
    return {
      ...data.order,
      source: 'guest_api',
    };
  } catch {
    return null;
  }
}

export function subscribeOrderTracking(
  orderNumberInput: string,
  handlers: {
    onData: (order: OrderTrackingResult) => void;
    onError: (message: string) => void;
  },
): () => void {
  const clean = orderNumberInput.trim().toUpperCase();
  if (!ORDER_NUMBER_PATTERN.test(clean)) {
    handlers.onError('Please enter a valid GAMMBAZ order number (e.g. GMB-123456).');
    return () => {};
  }

  let active = true;
  let itemsLoaded = false;
  let cachedItems: OrderTrackingResult['items'] | undefined;
  let unsubSnapshot: (() => void) | null = null;

  const tryGuestLookup = async () => {
    const guestOrder = await fetchGuestOrderTracking(clean);
    if (!active) return;
    if (guestOrder) {
      handlers.onData(guestOrder);
      return;
    }
    if (!auth.currentUser) {
      handlers.onError(
        'No active order found for this reference number. If you checked out while signed in, please sign in with Google to view live updates.',
      );
    } else {
      handlers.onError(
        'No order found matching this reference number under your account.',
      );
    }
  };

  if (auth.currentUser) {
    const orderRef = doc(db, 'orders', clean);
    unsubSnapshot = onSnapshot(
      orderRef,
      async (snap) => {
        if (!active) return;
        if (!snap.exists()) {
          await tryGuestLookup();
          return;
        }
        const data = snap.data();
        if (!itemsLoaded) {
          itemsLoaded = true;
          try {
            const itemsSnap = await getDocs(
              query(collection(db, 'orders', clean, 'items'), limit(50)),
            );
            if (active && !itemsSnap.empty) {
              cachedItems = itemsSnap.docs.map((d) => {
                const item = d.data();
                return {
                  productId: String(item.productId || ''),
                  productName: String(item.productName || 'Candle'),
                  sku: String(item.sku || ''),
                  quantity: Number(item.quantity || 1),
                  unitPriceEgp: Number(item.unitPriceEgp || 0),
                };
              });
            }
          } catch {
            // Line items are optional on summary tracking view
          }
        }
        if (!active) return;
        handlers.onData({
          orderNumber: String(data.orderNumber || clean),
          source: 'firestore',
          status: data.status as OrderStatus,
          paymentMethod: data.paymentMethod,
          paymentStatus: data.paymentStatus as PaymentStatus,
          city: String(data.city || ''),
          itemCount: Number(data.itemCount || 1),
          totalEgp: Number(data.totalEgp || 0),
          createdAtIso: toIso(data.createdAt),
          updatedAtIso: data.updatedAt ? toIso(data.updatedAt) : undefined,
          items: cachedItems,
        });
      },
      (err) => {
        if (!active) return;
        if (err && typeof err === 'object' && 'code' in err && err.code !== 'permission-denied') {
          console.error('Order tracking listener error:', err);
        }
        void tryGuestLookup();
      },
    );
  } else {
    void tryGuestLookup();
  }

  return () => {
    active = false;
    if (unsubSnapshot) unsubSnapshot();
  };
}

// Admin Operations
export async function adminFetchAllOrders(): Promise<OrderRecord[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, 'orders'), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          orderNumber: String(data.orderNumber),
          userId: String(data.userId),
          customerName: String(data.customerName),
          customerEmail: String(data.customerEmail),
          customerPhone: String(data.customerPhone),
          city: String(data.city),
          address: String(data.address),
          notes: data.notes ? String(data.notes) : undefined,
          paymentMethod: data.paymentMethod,
          paymentStatus: data.paymentStatus,
          status: data.status,
          subtotalEgp: Number(data.subtotalEgp),
          shippingFeeEgp: Number(data.shippingFeeEgp),
          discountEgp: Number(data.discountEgp),
          totalEgp: Number(data.totalEgp),
          couponCode: data.couponCode ? String(data.couponCode) : undefined,
          itemCount: Number(data.itemCount || 1),
          createdAtIso: toIso(data.createdAt),
        } as OrderRecord;
      })
      .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminUpdateOrder(
  orderId: string,
  status: OrderStatus,
  paymentStatus: PaymentStatus,
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status,
      paymentStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminSaveProduct(product: Product): Promise<void> {
  const path = `products/${product.id}`;
  try {
    const payload: Record<string, unknown> = {
      id: product.id,
      name: product.name.trim().slice(0, 140),
      slug: product.slug.trim().toLowerCase().slice(0, 140),
      sku: product.sku.trim().slice(0, 80),
      collectionSlug: product.collectionSlug,
      collectionName: product.collectionName,
      scentFamily: product.scentFamily,
      shortDescription: product.shortDescription.slice(0, 300),
      description: product.description.slice(0, 2500),
      priceEgp: Number(product.priceEgp),
      salePriceEgp: product.salePriceEgp != null ? Number(product.salePriceEgp) : null,
      volume: product.volume.slice(0, 40),
      burnTime: product.burnTime.slice(0, 60),
      waxType: product.waxType.slice(0, 80),
      stock: Math.max(0, Math.round(product.stock)),
      availability: product.stock <= 0 ? 'sold_out' : product.availability,
      featured: Boolean(product.featured),
      published: Boolean(product.published),
      imageUrl: product.imageUrl.slice(0, 500),
      notesTop: product.notesTop.slice(0, 8),
      notesHeart: product.notesHeart.slice(0, 8),
      notesBase: product.notesBase.slice(0, 8),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'products', product.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function adminDeleteProduct(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminSeedVerifiedCatalog(): Promise<{ productsCount: number; collectionsCount: number }> {
  const batch = writeBatch(db);
  try {
    for (const col of INITIAL_COLLECTIONS) {
      batch.set(doc(db, 'collections', col.id), col);
    }
    for (const coupon of INITIAL_COUPONS) {
      batch.set(doc(db, 'coupons', coupon.code), coupon);
    }
    batch.set(doc(db, 'siteSettings', 'store-policies'), INITIAL_SITE_SETTINGS);

    for (const prod of INITIAL_PRODUCTS) {
      batch.set(doc(db, 'products', prod.id), {
        ...prod,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return {
      productsCount: INITIAL_PRODUCTS.length,
      collectionsCount: INITIAL_COLLECTIONS.length,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'products');
  }
}

export async function adminSaveSiteSettings(settings: SiteSettings): Promise<void> {
  const path = 'siteSettings/store-policies';
  try {
    await setDoc(doc(db, 'siteSettings', 'store-policies'), settings);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function adminFetchCoupons(): Promise<CouponRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'coupons'), limit(50)));
    if (snap.empty) return INITIAL_COUPONS;
    return snap.docs.map((d) => d.data() as CouponRecord);
  } catch {
    return INITIAL_COUPONS;
  }
}

export async function adminSaveCoupon(coupon: CouponRecord): Promise<void> {
  const cleanCode = coupon.code.trim().toUpperCase();
  const path = `coupons/${cleanCode}`;
  try {
    await setDoc(doc(db, 'coupons', cleanCode), {
      code: cleanCode,
      discountType: coupon.discountType,
      value: Number(coupon.value),
      minOrderEgp: Number(coupon.minOrderEgp),
      active: Boolean(coupon.active),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function adminDeleteCoupon(code: string): Promise<void> {
  const cleanCode = code.trim().toUpperCase();
  const path = `coupons/${cleanCode}`;
  try {
    await deleteDoc(doc(db, 'coupons', cleanCode));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminFetchOrderItems(
  orderId: string,
): Promise<NonNullable<OrderRecord['items']>> {
  const path = `orders/${orderId}/items`;
  try {
    const snap = await getDocs(query(collection(db, 'orders', orderId, 'items'), limit(50)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        productId: String(data.productId || ''),
        productName: String(data.productName || 'Candle'),
        sku: String(data.sku || ''),
        quantity: Number(data.quantity || 1),
        unitPriceEgp: Number(data.unitPriceEgp || 0),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

