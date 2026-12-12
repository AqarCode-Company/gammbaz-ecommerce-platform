import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { LogOut, Package, Shield, User as UserIcon } from 'lucide-react';
import { useStore } from '../store/useStore.ts';
import { logOut, signInWithGoogle } from '../lib/firebase.ts';
import {
  cancelPendingOrder,
  fetchMyOrders,
  updateCustomerProfile,
} from '../services/storefrontService.ts';
import type { OrderRecord } from '../types/ecommerce.ts';
import { ProductCard } from '../components/product/ProductCard.tsx';

export function AccountPage() {
  const authUser = useStore((s) => s.authUser);
  const authReady = useStore((s) => s.authReady);
  const isAdmin = useStore((s) => s.isAdmin);
  const userProfile = useStore((s) => s.userProfile);
  const wishlistIds = useStore((s) => s.wishlistIds);
  const products = useStore((s) => s.products);

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [profileMsg, setProfileMsg] = useState('');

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

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-12 lg:py-16 space-y-14">
      <div className="pb-8 border-b border-[#E4E2DC] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#7A5C38] mb-2">
            Customer Account
          </p>
          <h1 className="font-display text-4xl sm:text-5xl text-[#141413]">
            {authUser ? `Welcome, ${userProfile?.displayName || authUser.displayName}` : 'Your GAMMBAZ Account'}
          </h1>
        </div>
        {authUser && (
          <div className="flex items-center gap-3">
            {isAdmin && (
              <Link
                to="/admin"
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#7A5C38] text-white text-xs font-medium uppercase tracking-wider"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Admin Dashboard</span>
              </Link>
            )}
            <button
              type="button"
              onClick={() => logOut()}
              className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#E4E2DC] bg-white text-xs font-medium uppercase tracking-wider text-[#141413] hover:border-[#141413] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        )}
      </div>

      {!authUser ? (
        <div className="bg-white border border-[#E4E2DC] p-8 sm:p-10 max-w-xl space-y-5">
          <UserIcon className="w-8 h-8 text-[#7A5C38]" strokeWidth={1.4} />
          <h2 className="font-display text-3xl text-[#141413]">Sign in with Google</h2>
          <p className="text-sm text-[#5C5A55] leading-relaxed">
            Sync your saved candle wishlist across devices, store your Egyptian delivery address for faster checkout, and track your order history.
          </p>
          <button
            type="button"
            onClick={() => signInWithGoogle()}
            className="px-6 py-3 bg-[#141413] text-white text-xs font-medium uppercase tracking-wider hover:bg-[#7A5C38] transition-colors cursor-pointer"
          >
            Continue with Google
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Profile & Saved Address */}
          <form
            onSubmit={handleSaveProfile}
            className="lg:col-span-5 bg-white border border-[#E4E2DC] p-6 sm:p-8 space-y-4"
          >
            <h2 className="font-display text-2xl text-[#141413]">Saved Delivery Profile</h2>
            <div>
              <label className="block text-xs font-medium text-[#5C5A55] mb-1">Full Name</label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full border border-[#E4E2DC] bg-[#F8F8F6] px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C5A55] mb-1">Phone</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+20 100 000 0000"
                className="w-full border border-[#E4E2DC] bg-[#F8F8F6] px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C5A55] mb-1">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full border border-[#E4E2DC] bg-[#F8F8F6] px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5C5A55] mb-1">Address</label>
              <input
                type="text"
                value={addressLine}
                onChange={(e) => setAddressLine(e.target.value)}
                placeholder="Street, Building, Apartment"
                className="w-full border border-[#E4E2DC] bg-[#F8F8F6] px-3.5 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 bg-[#141413] text-white text-xs font-medium uppercase tracking-wider hover:bg-[#7A5C38] transition-colors cursor-pointer"
            >
              Save Profile
            </button>
            {profileMsg && <p className="text-xs text-[#5C5A55]">{profileMsg}</p>}
          </form>

          {/* Order History */}
          <div className="lg:col-span-7 space-y-4">
            <h2 className="font-display text-2xl text-[#141413]">Order History</h2>
            {orders.length === 0 ? (
              <div className="bg-white border border-[#E4E2DC] p-8 text-center space-y-3">
                <Package className="w-7 h-7 text-[#8E8A82] mx-auto" strokeWidth={1.3} />
                <p className="text-sm text-[#5C5A55]">You have not placed any orders yet.</p>
                <Link
                  to="/shop"
                  className="inline-block text-xs font-medium uppercase tracking-wider underline underline-offset-4 text-[#141413]"
                >
                  Explore Candles
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="bg-white border border-[#E4E2DC] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <p className="font-mono text-sm font-semibold text-[#141413]">
                        {order.orderNumber}
                      </p>
                      <p className="text-xs text-[#5C5A55]">
                        {new Date(order.createdAtIso).toLocaleDateString()} · {order.itemCount} item(s) · {order.city}
                      </p>
                      <p className="text-xs text-[#5C5A55] capitalize">
                        Status: <strong className="text-[#141413]">{order.status}</strong> · Payment: {order.paymentStatus.replace('_', ' ')}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-sm font-semibold text-[#141413] tabular-nums">
                        EGP {order.totalEgp.toLocaleString()}
                      </span>
                      {order.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => handleCancelOrder(order.id)}
                          className="text-xs text-[#8B3A2B] underline underline-offset-4 cursor-pointer"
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
      <section className="pt-10 border-t border-[#E4E2DC] space-y-6">
        <h2 className="font-display text-3xl text-[#141413]">
          Saved Wishlist ({wishlistProducts.length})
        </h2>
        {wishlistProducts.length === 0 ? (
          <p className="text-sm text-[#5C5A55]">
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
