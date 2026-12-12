import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Lock, ShieldCheck } from 'lucide-react';
import { useStore } from '../store/useStore.ts';
import {
  createAuthenticatedOrder,
  validateCouponCode,
} from '../services/storefrontService.ts';
import { signInWithGoogle } from '../lib/firebase.ts';
import type { OrderRecord, PaymentMethod } from '../types/ecommerce.ts';

const EGYPT_CITIES = [
  'Cairo',
  'New Cairo',
  'Maadi',
  'Zamalek',
  'Giza',
  'Sheikh Zayed',
  'Alexandria',
  'North Coast',
  'Hurghada',
  'Mansoura',
  'Tanta',
  'Luxor',
  'Aswan',
];

export function CheckoutPage() {
  const cart = useStore((s) => s.cart);
  const clearCart = useStore((s) => s.clearCart);
  const appliedCouponCode = useStore((s) => s.appliedCouponCode);
  const setAppliedCouponCode = useStore((s) => s.setAppliedCouponCode);
  const authUser = useStore((s) => s.authUser);
  const userProfile = useStore((s) => s.userProfile);
  const siteSettings = useStore((s) => s.siteSettings);

  const [customerName, setCustomerName] = useState(userProfile?.displayName || '');
  const [customerEmail, setCustomerEmail] = useState(userProfile?.email || '');
  const [customerPhone, setCustomerPhone] = useState(userProfile?.phone || '');
  const [city, setCity] = useState(userProfile?.city || 'Cairo');
  const [address, setAddress] = useState(userProfile?.addressLine || '');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [couponInput, setCouponInput] = useState(appliedCouponCode || '');
  const [discountEgp, setDiscountEgp] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  useEffect(() => {
    if (userProfile) {
      if (!customerName) setCustomerName(userProfile.displayName || '');
      if (!customerEmail) setCustomerEmail(userProfile.email || '');
      if (!customerPhone && userProfile.phone) setCustomerPhone(userProfile.phone);
      if (userProfile.city) setCity(userProfile.city);
      if (!address && userProfile.addressLine) setAddress(userProfile.addressLine);
    }
  }, [userProfile]);

  const subtotal = cart.reduce((sum, item) => sum + item.unitPriceEgp * item.quantity, 0);

  useEffect(() => {
    if (!appliedCouponCode) {
      setDiscountEgp(0);
      return;
    }
    validateCouponCode(appliedCouponCode).then((c) => {
      if (c && subtotal >= c.minOrderEgp) {
        setDiscountEgp(
          c.discountType === 'percentage'
            ? Math.round((subtotal * c.value) / 100)
            : Math.min(subtotal, c.value),
        );
      } else {
        setDiscountEgp(0);
      }
    });
  }, [appliedCouponCode, subtotal]);

  const isCairoZone = ['Cairo', 'New Cairo', 'Maadi', 'Zamalek', 'Giza', 'Sheikh Zayed'].includes(
    city,
  );
  const netAfterDiscount = Math.max(0, subtotal - discountEgp);
  const shippingFee =
    netAfterDiscount >= siteSettings.freeShippingThresholdEgp
      ? 0
      : isCairoZone
        ? siteSettings.cairoShippingEgp
        : siteSettings.otherGovShippingEgp;
  const totalEgp = netAfterDiscount + shippingFee;

  const handleApplyCoupon = async () => {
    const clean = couponInput.trim().toUpperCase();
    if (!clean) {
      setAppliedCouponCode(null);
      setDiscountEgp(0);
      return;
    }
    const c = await validateCouponCode(clean);
    if (!c) {
      setErrorMsg('Coupon code is invalid or expired.');
      return;
    }
    if (subtotal < c.minOrderEgp) {
      setErrorMsg(`Minimum order of EGP ${c.minOrderEgp.toLocaleString()} required for ${c.code}.`);
      return;
    }
    setErrorMsg('');
    setAppliedCouponCode(c.code);
  };

  const handlePlaceOrder = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting || cart.length === 0) return;

    if (
      customerName.trim().length < 2 ||
      !customerEmail.includes('@') ||
      customerPhone.trim().length < 7 ||
      address.trim().length < 5
    ) {
      setErrorMsg('Please fill in your full name, valid email, phone number, and street address.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');

    try {
      // Check payment provider configuration honestly
      const intentRes = await fetch('/api/payments/intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentMethod }),
      });
      await intentRes.json();

      const orderNumber = `GMB-${Math.floor(100000 + Math.random() * 900000)}`;

      if (authUser) {
        const created = await createAuthenticatedOrder({
          orderNumber,
          customerName,
          customerEmail,
          customerPhone,
          city,
          address,
          notes,
          paymentMethod,
          subtotalEgp: subtotal,
          shippingFeeEgp: shippingFee,
          discountEgp,
          totalEgp,
          couponCode: appliedCouponCode || undefined,
          items: cart.map((item) => ({
            productId: item.productId,
            productName: item.name,
            sku: item.sku,
            quantity: item.quantity,
            unitPriceEgp: item.unitPriceEgp,
          })),
        });
        setConfirmedOrder(created);
        clearCart();
      } else {
        const res = await fetch('/api/orders/guest', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            items: cart.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
            })),
            customerName,
            customerEmail,
            customerPhone,
            city,
            address,
            notes,
            paymentMethod,
            couponCode: appliedCouponCode || undefined,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Could not place order.');
        }
        setConfirmedOrder({
          id: data.order.orderNumber,
          userId: 'guest',
          itemCount: cart.reduce((s, i) => s + i.quantity, 0),
          ...data.order,
        });
        clearCart();
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to complete checkout.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-8 py-16">
        <div className="bg-white border border-[#E4E2DC] p-8 sm:p-10 space-y-6">
          <div className="flex items-center gap-3 text-[#7A5C38]">
            <CheckCircle2 className="w-7 h-7" strokeWidth={1.6} />
            <span className="text-xs font-semibold uppercase tracking-widest">
              Order Confirmed
            </span>
          </div>

          <div>
            <h1 className="font-display text-4xl text-[#141413]">
              Thank you, {confirmedOrder.customerName}
            </h1>
            <p className="text-sm text-[#5C5A55] mt-2">
              Order <strong className="font-mono text-[#141413]">{confirmedOrder.orderNumber}</strong> has been received and is scheduled for preparation.
            </p>
          </div>

          <div className="bg-[#F8F8F6] border border-[#E4E2DC] p-5 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-[#5C5A55]">Delivery Address</span>
              <span className="text-right font-medium text-[#141413]">
                {confirmedOrder.address}, {confirmedOrder.city}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5C5A55]">Payment Method</span>
              <span className="font-medium text-[#141413]">
                {confirmedOrder.paymentMethod === 'cod'
                  ? 'Cash on Delivery'
                  : confirmedOrder.paymentMethod === 'paymob_card'
                    ? 'Card (Awaiting Payment Link)'
                    : 'Fawry (Awaiting Reference)'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5C5A55]">Estimated Arrival</span>
              <span className="font-medium text-[#141413]">{siteSettings.deliveryEstimate}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-[#E4E2DC] font-semibold">
              <span>Total</span>
              <span className="tabular-nums">EGP {confirmedOrder.totalEgp.toLocaleString()}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/shop"
              className="px-6 py-3 bg-[#141413] text-white text-xs font-medium uppercase tracking-wider hover:bg-[#7A5C38] transition-colors"
            >
              Continue Shopping
            </Link>
            {authUser && (
              <Link
                to="/account"
                className="px-6 py-3 border border-[#141413] text-[#141413] text-xs font-medium uppercase tracking-wider hover:bg-[#F1F0EC] transition-colors"
              >
                View Order History
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-4">
        <h1 className="font-display text-4xl text-[#141413]">Your bag is empty</h1>
        <p className="text-sm text-[#5C5A55]">Add candles to your bag before checking out.</p>
        <Link
          to="/shop"
          className="inline-block px-6 py-3 bg-[#141413] text-white text-xs font-medium uppercase tracking-wider"
        >
          Shop Candles
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-12 lg:py-16">
      <div className="pb-8 border-b border-[#E4E2DC] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#7A5C38] mb-2">
            Egypt Direct Checkout
          </p>
          <h1 className="font-display text-4xl sm:text-5xl text-[#141413]">Checkout</h1>
        </div>
        {!authUser && (
          <button
            type="button"
            onClick={() => signInWithGoogle()}
            className="px-4 py-2.5 border border-[#E4E2DC] bg-white text-xs font-medium text-[#141413] hover:border-[#141413] transition-colors cursor-pointer"
          >
            Sign in with Google to save order history
          </button>
        )}
      </div>

      <form
        onSubmit={handlePlaceOrder}
        className="pt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start"
      >
        {/* Left: Shipping & Payment */}
        <div className="lg:col-span-7 space-y-8">
          <div className="bg-white border border-[#E4E2DC] p-6 sm:p-8 space-y-5">
            <h2 className="font-display text-2xl text-[#141413]">Delivery Details</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#5C5A55] mb-1.5">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Nour El-Din"
                  className="w-full border border-[#E4E2DC] bg-[#F8F8F6] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#7A5C38]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#5C5A55] mb-1.5">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full border border-[#E4E2DC] bg-[#F8F8F6] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#7A5C38]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#5C5A55] mb-1.5">
                  Mobile Number (Egypt) *
                </label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+20 100 000 0000"
                  className="w-full border border-[#E4E2DC] bg-[#F8F8F6] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#7A5C38]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#5C5A55] mb-1.5">
                  City / Governorate *
                </label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full border border-[#E4E2DC] bg-[#F8F8F6] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#7A5C38]"
                >
                  {EGYPT_CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5C5A55] mb-1.5">
                Street Address, Building &amp; Apartment *
              </label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Street 9, Building 14, Apt 3"
                className="w-full border border-[#E4E2DC] bg-[#F8F8F6] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#7A5C38]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5C5A55] mb-1.5">
                Gift Note or Delivery Instructions (optional)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Handwritten gift card message or preferred delivery window..."
                className="w-full border border-[#E4E2DC] bg-[#F8F8F6] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#7A5C38]"
              />
            </div>
          </div>

          {/* Payment Options */}
          <div className="bg-white border border-[#E4E2DC] p-6 sm:p-8 space-y-4">
            <h2 className="font-display text-2xl text-[#141413]">Payment Method</h2>

            <div className="space-y-3">
              <label className="flex items-start gap-3 p-4 border border-[#E4E2DC] cursor-pointer hover:border-[#7A5C38]">
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'cod'}
                  onChange={() => setPaymentMethod('cod')}
                  className="mt-1 accent-[#7A5C38]"
                />
                <div>
                  <span className="text-sm font-semibold text-[#141413] block">
                    Cash on Delivery (COD)
                  </span>
                  <span className="text-xs text-[#5C5A55]">
                    Pay in EGP upon courier delivery across Egypt ({siteSettings.deliveryEstimate}).
                  </span>
                </div>
              </label>

              <label className="flex items-start gap-3 p-4 border border-[#E4E2DC] cursor-pointer hover:border-[#7A5C38]">
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'paymob_card'}
                  onChange={() => setPaymentMethod('paymob_card')}
                  className="mt-1 accent-[#7A5C38]"
                />
                <div>
                  <span className="text-sm font-semibold text-[#141413] block">
                    Paymob Card Payment (Verification Link)
                  </span>
                  <span className="text-xs text-[#5C5A55]">
                    Order is reserved and our studio dispatches a secure Paymob checkout link once verified.
                  </span>
                </div>
              </label>

              <label className="flex items-start gap-3 p-4 border border-[#E4E2DC] cursor-pointer hover:border-[#7A5C38]">
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'fawry'}
                  onChange={() => setPaymentMethod('fawry')}
                  className="mt-1 accent-[#7A5C38]"
                />
                <div>
                  <span className="text-sm font-semibold text-[#141413] block">
                    Fawry Pay Reference
                  </span>
                  <span className="text-xs text-[#5C5A55]">
                    Receive a Fawry payment reference code upon order confirmation.
                  </span>
                </div>
              </label>
            </div>
          </div>
        </div>

        {/* Right: Order Summary */}
        <div className="lg:col-span-5 bg-white border border-[#E4E2DC] p-6 sm:p-8 space-y-6">
          <h2 className="font-display text-2xl text-[#141413]">Order Review</h2>

          <ul className="divide-y divide-[#E4E2DC]">
            {cart.map((item) => (
              <li key={item.productId} className="py-3 flex justify-between gap-4 text-sm">
                <div>
                  <p className="font-medium text-[#141413]">{item.name}</p>
                  <p className="text-xs text-[#5C5A55] tabular-nums">Qty {item.quantity}</p>
                </div>
                <span className="font-medium text-[#141413] tabular-nums">
                  EGP {(item.unitPriceEgp * item.quantity).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>

          <div className="flex gap-2 pt-2">
            <input
              type="text"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value)}
              placeholder="Promo code (e.g. MEMORY10)"
              className="flex-1 border border-[#E4E2DC] bg-[#F8F8F6] px-3 py-2 text-sm uppercase focus:outline-none focus:border-[#7A5C38]"
            />
            <button
              type="button"
              onClick={handleApplyCoupon}
              className="px-4 py-2 border border-[#141413] text-xs font-medium uppercase tracking-wider hover:bg-[#141413] hover:text-white transition-colors cursor-pointer"
            >
              Apply
            </button>
          </div>

          <div className="space-y-2.5 pt-4 border-t border-[#E4E2DC] text-sm">
            <div className="flex justify-between">
              <span className="text-[#5C5A55]">Subtotal</span>
              <span className="tabular-nums">EGP {subtotal.toLocaleString()}</span>
            </div>
            {discountEgp > 0 && (
              <div className="flex justify-between text-[#7A5C38]">
                <span>Discount ({appliedCouponCode})</span>
                <span className="tabular-nums">-EGP {discountEgp.toLocaleString()}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#5C5A55]">Shipping ({city})</span>
              <span className="tabular-nums">
                {shippingFee === 0 ? 'Complimentary' : `EGP ${shippingFee.toLocaleString()}`}
              </span>
            </div>
            <div className="flex justify-between pt-3 border-t border-[#E4E2DC] text-base font-semibold">
              <span>Total (EGP)</span>
              <span className="tabular-nums">EGP {totalEgp.toLocaleString()}</span>
            </div>
          </div>

          {errorMsg && (
            <p className="text-xs text-[#8B3A2B] bg-[#FDF4F2] border border-[#E8C5BE] p-3">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 bg-[#141413] text-white text-xs font-medium uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-[#7A5C38] transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>{submitting ? 'Confirming Order...' : `Confirm Order · EGP ${totalEgp.toLocaleString()}`}</span>
          </button>

          <p className="text-[11px] text-[#5C5A55] flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#7A5C38]" />
            <span>14-day unopened return guarantee · Supporting Ahl Masr Foundation</span>
          </p>
        </div>
      </form>
    </div>
  );
}
