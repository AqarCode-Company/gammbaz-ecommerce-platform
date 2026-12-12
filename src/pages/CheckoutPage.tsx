import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Award, CheckCircle2, Gift, Lock, ShieldCheck } from 'lucide-react';
import { useStore } from '../store/useStore.ts';
import {
  createAuthenticatedOrder,
  validateCouponCode,
} from '../services/storefrontService.ts';
import { signInWithGoogle } from '../lib/firebase.ts';
import { useFormatPrice } from '../lib/currency.ts';
import type { OrderRecord, PaymentMethod } from '../types/ecommerce.ts';
import { calculateMemoryPoints } from '../components/account/MemoryPointsWidget.tsx';
import { Button, Dropdown, type DropdownOption } from '../components/ui/index.ts';

const CITY_OPTIONS: DropdownOption<string>[] = [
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
].map((city) => ({ value: city, label: city }));

export function CheckoutPage() {
  const cart = useStore((s) => s.cart);
  const clearCart = useStore((s) => s.clearCart);
  const appliedCouponCode = useStore((s) => s.appliedCouponCode);
  const setAppliedCouponCode = useStore((s) => s.setAppliedCouponCode);
  const authUser = useStore((s) => s.authUser);
  const userProfile = useStore((s) => s.userProfile);
  const siteSettings = useStore((s) => s.siteSettings);
  const giftMessage = useStore((s) => s.giftMessage);
  const setGiftMessage = useStore((s) => s.setGiftMessage);
  const addRecentOrderNumber = useStore((s) => s.addRecentOrderNumber);
  const { currency, formatPrice } = useFormatPrice();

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
      setErrorMsg(`Minimum order of ${formatPrice(c.minOrderEgp)} required for ${c.code}.`);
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
      const intentRes = await fetch('/api/payments/intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentMethod }),
      });
      await intentRes.json();

      const orderNumber = `GMB-${Math.floor(100000 + Math.random() * 900000)}`;
      const cleanGift = giftMessage.trim().slice(0, 240);
      const cleanDelivery = notes.trim().slice(0, 140);
      const combinedNotes = [
        cleanGift ? `Gift Message: "${cleanGift}"` : '',
        cleanDelivery ? `Delivery: ${cleanDelivery}` : '',
      ]
        .filter(Boolean)
        .join(' | ')
        .slice(0, 400);

      if (authUser) {
        const created = await createAuthenticatedOrder({
          orderNumber,
          customerName,
          customerEmail,
          customerPhone,
          city,
          address,
          notes: combinedNotes || undefined,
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
        addRecentOrderNumber(created.orderNumber);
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
            notes: combinedNotes || undefined,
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
        addRecentOrderNumber(data.order.orderNumber);
        clearCart();
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to complete checkout.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full rounded-xl border border-[#E4E2DC] dark:border-[#2D2B27] bg-[#F8F8F6] dark:bg-[#111110] px-3.5 py-2.5 text-sm text-[#141413] dark:text-[#F4F1EA] placeholder:text-[#8E8A82] focus:outline-none focus:border-[#7A5C38] dark:focus:border-[#C49A6C] focus:ring-2 focus:ring-[#7A5C38]/15 dark:focus:ring-[#C49A6C]/20 transition-all';

  if (confirmedOrder) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-8 py-16">
        <div className="rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-xs p-8 sm:p-10 space-y-6">
          <div className="flex items-center gap-3 text-[#7A5C38] dark:text-[#C49A6C]">
            <CheckCircle2 className="w-7 h-7" strokeWidth={1.6} />
            <span className="text-xs font-semibold uppercase tracking-widest">
              Order Confirmed
            </span>
          </div>

          <div>
            <h1 className="font-display text-4xl text-[#141413] dark:text-[#F4F1EA]">
              Thank you, {confirmedOrder.customerName}
            </h1>
            <p className="text-sm text-[#5C5A55] dark:text-[#ABA69D] mt-2">
              Order <strong className="font-mono text-[#141413] dark:text-[#F4F1EA]">{confirmedOrder.orderNumber}</strong> has been received and is scheduled for preparation.
            </p>
          </div>

          <div className="rounded-xl bg-[#F8F8F6] dark:bg-[#111110] border border-[#E4E2DC] dark:border-[#2D2B27] p-5 space-y-2.5 text-sm">
            <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
              <span className="text-[#5C5A55] dark:text-[#ABA69D]">Delivery Address</span>
              <span className="text-right font-medium text-[#141413] dark:text-[#F4F1EA]">
                {confirmedOrder.address}, {confirmedOrder.city}
              </span>
            </div>
            <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
              <span className="text-[#5C5A55] dark:text-[#ABA69D]">Payment Method</span>
              <span className="font-medium text-[#141413] dark:text-[#F4F1EA]">
                {confirmedOrder.paymentMethod === 'cod'
                  ? 'Cash on Delivery'
                  : confirmedOrder.paymentMethod === 'paymob_card'
                    ? 'Card (Awaiting Payment Link)'
                    : 'Fawry (Awaiting Reference)'}
              </span>
            </div>
            <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
              <span className="text-[#5C5A55] dark:text-[#ABA69D]">Estimated Arrival</span>
              <span className="font-medium text-[#141413] dark:text-[#F4F1EA]">
                {siteSettings.deliveryEstimate}
              </span>
            </div>
            {confirmedOrder.notes && (
              <div className="pt-2 border-t border-[#E4E2DC] dark:border-[#2D2B27] space-y-1">
                <span className="text-xs text-[#5C5A55] dark:text-[#ABA69D] block">
                  Gift &amp; Delivery Note
                </span>
                <p className="text-xs italic text-[#7A5C38] dark:text-[#C49A6C]">
                  {confirmedOrder.notes}
                </p>
              </div>
            )}
            <div className="flex justify-between gap-4 pt-2 border-t border-[#E4E2DC] dark:border-[#2D2B27] font-semibold">
              <span>Total</span>
              <span className="tabular-nums">{formatPrice(confirmedOrder.totalEgp)}</span>
            </div>
            {currency === 'USD' && (
              <p className="text-[11px] text-[#5C5A55] dark:text-[#ABA69D] text-right tabular-nums">
                Settled in EGP · EGP {confirmedOrder.totalEgp.toLocaleString()}
              </p>
            )}
            <div className="flex items-center justify-between gap-4 pt-2 border-t border-[#E4E2DC] dark:border-[#2D2B27] text-xs">
              <span className="inline-flex items-center gap-1.5 text-[#5C5A55] dark:text-[#ABA69D]">
                <Award className="w-3.5 h-3.5 text-[#7A5C38] dark:text-[#C49A6C]" />
                <span>
                  {authUser ? 'Memory Points Earned' : 'Memory Points (sign in to earn)'}
                </span>
              </span>
              <span className="font-semibold text-[#7A5C38] dark:text-[#C49A6C] tabular-nums">
                +{calculateMemoryPoints(confirmedOrder.totalEgp)} pts
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to={`/account?track=${encodeURIComponent(confirmedOrder.orderNumber)}`}
              className="px-6 py-3 rounded-xl bg-[#141413] dark:bg-[#F4F1EA] text-white dark:text-[#141413] text-xs font-medium uppercase tracking-wider hover:bg-[#7A5C38] dark:hover:bg-[#C49A6C] transition-colors"
            >
              Track Order Status
            </Link>
            <Link
              to="/shop"
              className="px-6 py-3 rounded-xl border border-[#E4E2DC] dark:border-[#2D2B27] text-[#141413] dark:text-[#F4F1EA] text-xs font-medium uppercase tracking-wider hover:bg-[#F1F0EC] dark:hover:bg-[#22211E] transition-colors"
            >
              Continue Shopping
            </Link>
            {authUser && (
              <Link
                to="/account"
                className="px-6 py-3 rounded-xl border border-[#141413] dark:border-[#F4F1EA] text-[#141413] dark:text-[#F4F1EA] text-xs font-medium uppercase tracking-wider hover:bg-[#F1F0EC] dark:hover:bg-[#22211E] transition-colors"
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
        <h1 className="font-display text-4xl text-[#141413] dark:text-[#F4F1EA]">
          Your bag is empty
        </h1>
        <p className="text-sm text-[#5C5A55] dark:text-[#ABA69D]">
          Add candles to your bag before checking out.
        </p>
        <Link
          to="/shop"
          className="inline-block px-6 py-3 rounded-xl bg-[#141413] dark:bg-[#F4F1EA] text-white dark:text-[#141413] text-xs font-medium uppercase tracking-wider"
        >
          Shop Candles
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-12 lg:py-16">
      <div className="pb-8 border-b border-[#E4E2DC] dark:border-[#2D2B27] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#7A5C38] dark:text-[#C49A6C] mb-2">
            Egypt Direct Checkout
          </p>
          <h1 className="font-display text-4xl sm:text-5xl text-[#141413] dark:text-[#F4F1EA]">
            Checkout
          </h1>
        </div>
        {!authUser && (
          <button
            type="button"
            onClick={() => signInWithGoogle()}
            className="px-4 py-2.5 rounded-xl border border-[#E4E2DC] dark:border-[#2D2B27] bg-white dark:bg-[#191816] text-xs font-medium text-[#141413] dark:text-[#F4F1EA] hover:border-[#7A5C38] dark:hover:border-[#C49A6C] transition-colors cursor-pointer"
          >
            Sign in with Google to save order history
          </button>
        )}
      </div>

      <form
        onSubmit={handlePlaceOrder}
        className="pt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start"
      >
        <div className="lg:col-span-7 space-y-8">
          <div className="rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-2xs p-6 sm:p-8 space-y-5">
            <h2 className="font-display text-2xl text-[#141413] dark:text-[#F4F1EA]">
              Delivery Details
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#5C5A55] dark:text-[#ABA69D] mb-1.5">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Nour El-Din"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#5C5A55] dark:text-[#ABA69D] mb-1.5">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#5C5A55] dark:text-[#ABA69D] mb-1.5">
                  Mobile Number (Egypt) *
                </label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+20 100 000 0000"
                  className={inputClass}
                />
              </div>

              <Dropdown
                label="City / Governorate *"
                value={city}
                options={CITY_OPTIONS}
                onChange={setCity}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5C5A55] dark:text-[#ABA69D] mb-1.5">
                Street Address, Building &amp; Apartment *
              </label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Street 9, Building 14, Apt 3"
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5C5A55] dark:text-[#ABA69D] mb-1.5">
                Courier Delivery Instructions (optional)
              </label>
              <input
                type="text"
                maxLength={140}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Preferred delivery window or gate code..."
                className={inputClass}
              />
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-2xs p-6 sm:p-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Gift className="w-5 h-5 text-[#7A5C38] dark:text-[#C49A6C]" strokeWidth={1.6} />
                <h2 className="font-display text-2xl text-[#141413] dark:text-[#F4F1EA]">
                  Personalized Gift Message
                </h2>
              </div>
              <span className="text-xs text-[#8E8A82] tabular-nums">
                {giftMessage.length}/240 · Complimentary
              </span>
            </div>
            <p className="text-xs text-[#5C5A55] dark:text-[#ABA69D]">
              Include a heartfelt note for your candle gift—printed and hand-finished on textured GAMMBAZ card stock.
            </p>
            <textarea
              rows={3}
              maxLength={240}
              value={giftMessage}
              onChange={(e) => setGiftMessage(e.target.value)}
              placeholder="Write your personalized gift message (optional)..."
              className={inputClass}
            />
            {giftMessage.trim() && (
              <div className="rounded-xl bg-[#F8F8F6] dark:bg-[#111110] border border-[#E4E2DC] dark:border-[#2D2B27] p-3.5 flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-0.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7A5C38] dark:text-[#C49A6C]">
                    Gift Card Preview
                  </p>
                  <p className="text-xs italic text-[#141413] dark:text-[#F4F1EA] break-words">
                    “{giftMessage.trim()}”
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setGiftMessage('')}
                  className="text-xs text-[#5C5A55] dark:text-[#ABA69D] hover:text-[#141413] dark:hover:text-[#F4F1EA] shrink-0 cursor-pointer"
                >
                  Clear
                </button>
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-2xs p-6 sm:p-8 space-y-4">
            <h2 className="font-display text-2xl text-[#141413] dark:text-[#F4F1EA]">
              Payment Method
            </h2>

            <div className="space-y-3">
              {[
                {
                  id: 'cod' as const,
                  title: 'Cash on Delivery (COD)',
                  desc: `Pay in EGP upon courier delivery across Egypt (${siteSettings.deliveryEstimate}).`,
                },
                {
                  id: 'paymob_card' as const,
                  title: 'Paymob Card Payment (Verification Link)',
                  desc: 'Order is reserved and our studio dispatches a secure Paymob checkout link once verified.',
                },
                {
                  id: 'fawry' as const,
                  title: 'Fawry Pay Reference',
                  desc: 'Receive a Fawry payment reference code upon order confirmation.',
                },
              ].map((opt) => (
                <label
                  key={opt.id}
                  className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-colors ${
                    paymentMethod === opt.id
                      ? 'border-[#7A5C38] dark:border-[#C49A6C] bg-[#F8F8F6] dark:bg-[#22211E]/70'
                      : 'border-[#E4E2DC] dark:border-[#2D2B27] hover:border-[#7A5C38] dark:hover:border-[#C49A6C]'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === opt.id}
                    onChange={() => setPaymentMethod(opt.id)}
                    className="mt-1 accent-[#7A5C38] dark:accent-[#C49A6C]"
                  />
                  <div>
                    <span className="text-sm font-semibold text-[#141413] dark:text-[#F4F1EA] block">
                      {opt.title}
                    </span>
                    <span className="text-xs text-[#5C5A55] dark:text-[#ABA69D]">{opt.desc}</span>
                  </div>
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-2xs p-6 sm:p-8 space-y-6">
          <h2 className="font-display text-2xl text-[#141413] dark:text-[#F4F1EA]">
            Order Review
          </h2>

          <ul className="divide-y divide-[#E4E2DC] dark:divide-[#2D2B27]">
            {cart.map((item) => (
              <li key={item.productId} className="py-3 flex justify-between gap-4 text-sm">
                <div>
                  <p className="font-medium text-[#141413] dark:text-[#F4F1EA]">{item.name}</p>
                  <p className="text-xs text-[#5C5A55] dark:text-[#ABA69D] tabular-nums">
                    Qty {item.quantity}
                  </p>
                </div>
                <span className="font-medium text-[#141413] dark:text-[#F4F1EA] tabular-nums">
                  {formatPrice(item.unitPriceEgp * item.quantity)}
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
              className="min-w-0 flex-1 rounded-xl border border-[#E4E2DC] dark:border-[#2D2B27] bg-[#F8F8F6] dark:bg-[#111110] px-3 py-2 text-sm uppercase focus:outline-none focus:border-[#7A5C38] dark:focus:border-[#C49A6C] focus:ring-2 focus:ring-[#7A5C38]/15 dark:focus:ring-[#C49A6C]/20 transition-all"
            />
            <Button variant="secondary" size="sm" onClick={handleApplyCoupon} className="shrink-0">
              Apply
            </Button>
          </div>

          {giftMessage.trim() && (
            <div className="rounded-xl bg-[#F8F8F6] dark:bg-[#111110] border border-[#E4E2DC] dark:border-[#2D2B27] px-3.5 py-2.5 flex items-start gap-2.5 text-xs">
              <Gift className="w-3.5 h-3.5 text-[#7A5C38] dark:text-[#C49A6C] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <span className="font-medium text-[#141413] dark:text-[#F4F1EA] block">
                  Complimentary Gift Card Included
                </span>
                <span className="text-[#5C5A55] dark:text-[#ABA69D] italic line-clamp-2">
                  “{giftMessage.trim()}”
                </span>
              </div>
            </div>
          )}

          <div className="space-y-2.5 pt-4 border-t border-[#E4E2DC] dark:border-[#2D2B27] text-sm">
            <div className="flex justify-between">
              <span className="text-[#5C5A55] dark:text-[#ABA69D]">Subtotal</span>
              <span className="tabular-nums">{formatPrice(subtotal)}</span>
            </div>
            {discountEgp > 0 && (
              <div className="flex justify-between text-[#7A5C38] dark:text-[#C49A6C]">
                <span>Discount ({appliedCouponCode})</span>
                <span className="tabular-nums">-{formatPrice(discountEgp)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#5C5A55] dark:text-[#ABA69D]">Shipping ({city})</span>
              <span className="tabular-nums">
                {shippingFee === 0 ? 'Complimentary' : formatPrice(shippingFee)}
              </span>
            </div>
            <div className="flex justify-between pt-3 border-t border-[#E4E2DC] dark:border-[#2D2B27] text-base font-semibold">
              <span>Total ({currency})</span>
              <span className="tabular-nums">{formatPrice(totalEgp)}</span>
            </div>
            {currency === 'USD' && (
              <p className="text-[11px] text-[#5C5A55] dark:text-[#ABA69D] text-right tabular-nums">
                Billed in EGP · EGP {totalEgp.toLocaleString()}
              </p>
            )}
            <div className="rounded-xl bg-[#F8F8F6] dark:bg-[#111110] border border-[#E4E2DC] dark:border-[#2D2B27] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 text-[#5C5A55] dark:text-[#ABA69D]">
                <Award className="w-3.5 h-3.5 text-[#7A5C38] dark:text-[#C49A6C] shrink-0" />
                <span>
                  {authUser
                    ? 'Memory Points earned with this order'
                    : 'Memory Points (sign in to earn)'}
                </span>
              </span>
              <span className="font-semibold text-[#7A5C38] dark:text-[#C49A6C] tabular-nums shrink-0">
                +{calculateMemoryPoints(totalEgp)} pts
              </span>
            </div>
          </div>

          {errorMsg && (
            <p className="text-xs rounded-xl text-[#8B3A2B] dark:text-[#E5988B] bg-[#FDF4F2] dark:bg-[#2B1815] border border-[#E8C5BE] dark:border-[#5C2A22] p-3">
              {errorMsg}
            </p>
          )}

          <Button type="submit" disabled={submitting} size="lg" className="w-full">
            <Lock className="w-3.5 h-3.5" />
            <span>
              {submitting ? 'Confirming Order...' : `Confirm Order · ${formatPrice(totalEgp)}`}
            </span>
          </Button>

          <p className="text-[11px] text-[#5C5A55] dark:text-[#ABA69D] flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#7A5C38] dark:text-[#C49A6C]" />
            <span>14-day unopened return guarantee · Supporting Ahl Masr Foundation</span>
          </p>
        </div>
      </form>
    </div>
  );
}
