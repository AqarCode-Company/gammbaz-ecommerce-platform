import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { LogOut, Package, Shield, User as UserIcon } from 'lucide-react';
import { useStore } from '../store/useStore.ts';
import { logOut, signInWithGoogle } from '../lib/firebase.ts';
import { useFormatPrice } from '../lib/currency.ts';
import {
  cancelPendingOrder,
  fetchMyOrders,
  updateCustomerProfile,
} from '../services/storefrontService.ts';
import type { OrderRecord } from '../types/ecommerce.ts';
import { ProductCard } from '../components/product/ProductCard.tsx';
import { OrderTrackingSection } from '../components/account/OrderTrackingSection.tsx';
import {
  MemoryPointsWidget,
  calculateMemoryPoints,
} from '../components/account/MemoryPointsWidget.tsx';
import { Button } from '../components/ui/index.ts';

export function AccountPage() {
  const authUser = useStore((s) => s.authUser);
  const authReady = useStore((s) => s.authReady);
  const isAdmin = useStore((s) => s.isAdmin);
  const userProfile = useStore((s) => s.userProfile);
  const wishlistIds = useStore((s) => s.wishlistIds);
  const products = useStore((s) => s.products);
  const { formatPrice } = useFormatPrice();
  const [searchParams] = useSearchParams();
  const trackingSectionRef = useRef<HTMLElement | null>(null);

  const [trackTarget, setTrackTarget] = useState<string | null>(() => {
    const q = searchParams.get('track');
    return q ? q.trim().toUpperCase() : null;
  });
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [profileMsg, setProfileMsg] = useState('');

  useEffect(() => {
    const q = searchParams.get('track');
    if (q) {
      setTrackTarget(q.trim().toUpperCase());
    }
  }, [searchParams]);

  useEffect(() => {
    if (userProfile) {
      setDisplayName(userProfile.displayName || '');
      setPhone(userProfile.phone || '');
      setCity(userProfile.city || 'Cairo');
      setAddressLine(userProfile.addressLine || '');
    }
  }, [userProfile]);

  useEffect(() => {
    if (authReady && authUser) {
      fetchMyOrders().then(setOrders).catch(() => setOrders([]));
    }
  }, [authReady, authUser]);

  const wishlistProducts = products.filter((p) => wishlistIds.includes(p.id));

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setProfileMsg('');
    try {
      await updateCustomerProfile({ displayName, phone, city, addressLine });
      setProfileMsg('Saved address and profile details.');
    } catch (err) {
      setProfileMsg(err instanceof Error ? err.message : 'Unable to update profile.');
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    try {
      await cancelPendingOrder(orderId);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: 'cancelled' } : o)),
      );
    } catch {
      // Ignore if status is no longer pending
    }
  };

  const inputClass =
    'w-full rounded-xl border border-[#E4E2DC] dark:border-[#2D2B27] bg-[#F8F8F6] dark:bg-[#22211E] text-[#141413] dark:text-[#F4F1EA] placeholder:text-[#8E8A82] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#7A5C38] dark:focus:border-[#C49A6C] focus:ring-2 focus:ring-[#7A5C38]/15 dark:focus:ring-[#C49A6C]/20 transition-all';

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-12 lg:py-16 space-y-14">
      <div className="pb-8 border-b border-[#E4E2DC] dark:border-[#2D2B27] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#7A5C38] dark:text-[#C49A6C] mb-2">
            Customer Account
          </p>
          <h1 className="font-display text-4xl sm:text-5xl text-[#141413] dark:text-[#F4F1EA]">
            {authUser
              ? `Welcome, ${userProfile?.displayName || authUser.displayName}`
              : 'Your GAMMBAZ Account'}
          </h1>
        </div>
        {authUser && (
          <div className="flex flex-wrap items-center gap-3">
            {isAdmin && (
              <Link
                to="/admin"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#7A5C38] dark:bg-[#C49A6C] text-white dark:text-[#141413] text-xs font-medium uppercase tracking-wider shadow-xs hover:opacity-90 transition-opacity"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Studio Dashboard</span>
              </Link>
            )}
            <Button variant="secondary" size="md" onClick={() => logOut()}>
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </Button>
          </div>
        )}
      </div>

      {/* Order Tracking Lookup (Guests & Signed-In Customers) */}
      <OrderTrackingSection
        externalOrderNumber={trackTarget}
        sectionRef={trackingSectionRef}
      />

      {/* Memory Points Loyalty Program */}
      <MemoryPointsWidget orders={orders} />

      {!authUser ? (
        <div className="rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-2xs p-8 sm:p-10 max-w-xl space-y-5">
          <UserIcon className="w-8 h-8 text-[#7A5C38] dark:text-[#C49A6C]" strokeWidth={1.4} />
          <h2 className="font-display text-3xl text-[#141413] dark:text-[#F4F1EA]">
            Sign in with Google
          </h2>
          <p className="text-sm text-[#5C5A55] dark:text-[#ABA69D] leading-relaxed">
            Sync your saved candle wishlist across devices, store your Egyptian delivery address for
            faster checkout, and track your order history.
          </p>
          <Button variant="primary" size="lg" onClick={() => signInWithGoogle()}>
            Continue with Google
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Profile & Saved Address */}
          <form
            onSubmit={handleSaveProfile}
            className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-2xs p-6 sm:p-8 space-y-4"
          >
            <h2 className="font-display text-2xl text-[#141413] dark:text-[#F4F1EA]">
              Saved Delivery Profile
            </h2>
            <div>
              <label className="block text-xs font-medium text-[#5C5A55] dark:text-[#ABA69D] mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C5A55] dark:text-[#ABA69D] mb-1">
                Phone
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+20 100 000 0000"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C5A55] dark:text-[#ABA69D] mb-1">
                City
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C5A55] dark:text-[#ABA69D] mb-1">
                Address
              </label>
              <input
                type="text"
                value={addressLine}
                onChange={(e) => setAddressLine(e.target.value)}
                placeholder="Street, Building, Apartment"
                className={inputClass}
              />
            </div>
            <Button type="submit" variant="primary" size="md">
              Save Profile
            </Button>
            {profileMsg && (
              <p className="text-xs text-[#5C5A55] dark:text-[#ABA69D]">{profileMsg}</p>
            )}
          </form>

          {/* Order History */}
          <div className="lg:col-span-7 space-y-4">
            <h2 className="font-display text-2xl text-[#141413] dark:text-[#F4F1EA]">
              Order History
            </h2>
            {orders.length === 0 ? (
              <div className="rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] p-8 text-center space-y-3">
                <Package className="w-7 h-7 text-[#8E8A82] mx-auto" strokeWidth={1.3} />
                <p className="text-sm text-[#5C5A55] dark:text-[#ABA69D]">
                  You have not placed any orders yet.
                </p>
                <Link
                  to="/shop"
                  className="inline-block text-xs font-medium uppercase tracking-wider underline underline-offset-4 text-[#141413] dark:text-[#F4F1EA]"
                >
                  Explore Candles
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-2xs p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <p className="font-mono text-sm font-semibold text-[#141413] dark:text-[#F4F1EA]">
                        {order.orderNumber}
                      </p>
                      <p className="text-xs text-[#5C5A55] dark:text-[#ABA69D]">
                        {new Date(order.createdAtIso).toLocaleDateString()} · {order.itemCount}{' '}
                        item(s) · {order.city}
                      </p>
                      <p className="text-xs text-[#5C5A55] dark:text-[#ABA69D] capitalize">
                        Status:{' '}
                        <strong className="text-[#141413] dark:text-[#F4F1EA]">
                          {order.status}
                        </strong>{' '}
                        · Payment: {order.paymentStatus.replace('_', ' ')}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                      <div className="text-right sm:text-end">
                        <span className="text-sm font-semibold text-[#141413] dark:text-[#F4F1EA] tabular-nums block">
                          {formatPrice(order.totalEgp)}
                        </span>
                        {order.status !== 'cancelled' && (
                          <span className="text-[11px] font-medium text-[#7A5C38] dark:text-[#C49A6C] tabular-nums">
                            +{calculateMemoryPoints(order.totalEgp)} pts
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setTrackTarget(order.orderNumber);
                          trackingSectionRef.current?.scrollIntoView({
                            behavior: 'smooth',
                            block: 'start',
                          });
                        }}
                        className="text-xs font-medium text-[#7A5C38] dark:text-[#C49A6C] underline underline-offset-4 hover:text-[#141413] dark:hover:text-[#F4F1EA] transition-colors cursor-pointer"
                      >
                        Track Status
                      </button>
                      {order.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => handleCancelOrder(order.id)}
                          className="text-xs text-[#8B3A2B] dark:text-[#E58D7D] underline underline-offset-4 cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Wishlist */}
      <section className="pt-10 border-t border-[#E4E2DC] dark:border-[#2D2B27] space-y-6">
        <h2 className="font-display text-3xl text-[#141413] dark:text-[#F4F1EA]">
          Saved Wishlist ({wishlistProducts.length})
        </h2>
        {wishlistProducts.length === 0 ? (
          <p className="text-sm text-[#5C5A55] dark:text-[#ABA69D]">
            Tap the heart icon on any candle to save scents for later.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {wishlistProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
