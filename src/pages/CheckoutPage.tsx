import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Loader2, Lock, PackageCheck, Truck } from 'lucide-react';
import { useStore } from '../store/useStore.ts';
import { useFormatPrice } from '../lib/currency.ts';
import { OrderApiError, placeOrder, type PlacedOrder } from '../services/orderApi.ts';

interface CheckoutFields {
  name: string;
  email: string;
  phone: string;
  city: string;
  address: string;
  notes: string;
}

const EMPTY_FIELDS: CheckoutFields = { name: '', email: '', phone: '', city: '', address: '', notes: '' };

const inputClass =
  'w-full rounded-xl border border-[#E4E2DC] dark:border-[#2D2B27] bg-white dark:bg-[#111110] px-3.5 py-2.5 text-sm text-[#141413] dark:text-[#F4F1EA] focus:outline-none focus:border-[#7A5C38] dark:focus:border-[#C49A6C] focus:ring-2 focus:ring-[#7A5C38]/15 dark:focus:ring-[#C49A6C]/20 transition-all';

export function CheckoutPage() {
  const cart = useStore((s) => s.cart);
  const siteSettings = useStore((s) => s.siteSettings);
  const appliedCouponCode = useStore((s) => s.appliedCouponCode);
  const clearCart = useStore((s) => s.clearCart);
  const addRecentOrderNumber = useStore((s) => s.addRecentOrderNumber);
  const { formatPrice } = useFormatPrice();

  const [fields, setFields] = useState<CheckoutFields>(EMPTY_FIELDS);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [placed, setPlaced] = useState<PlacedOrder | null>(null);

  const subtotal = cart.reduce((sum, item) => sum + item.unitPriceEgp * item.quantity, 0);
  const shippingEstimate =
    subtotal >= siteSettings.freeShippingThresholdEgp
      ? 0
      : /cairo|قاهر/i.test(fields.city)
        ? siteSettings.cairoShippingEgp
        : siteSettings.otherGovShippingEgp;

  const update = (key: keyof CheckoutFields, value: string) => {
    setFields((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting || cart.length === 0) return;
    setSubmitting(true);
    setServerError('');
    setFieldErrors({});
    try {
      const order = await placeOrder({
        customer: {
          name: fields.name.trim(),
          email: fields.email.trim(),
          phone: fields.phone.trim(),
          city: fields.city.trim(),
          address: fields.address.trim(),
          notes: fields.notes.trim() || undefined,
        },
        items: cart.map((item) => ({ productId: item.productId, quantity: item.quantity })),
        couponCode: appliedCouponCode ?? undefined,
      });
      setPlaced(order);
      addRecentOrderNumber(order.orderNumber);
      clearCart();
    } catch (error) {
      if (error instanceof OrderApiError) {
        setServerError(error.message);
        setFieldErrors(error.fields);
      } else {
        setServerError('We could not reach the studio. Check your connection and try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (placed) {
    return (
      <div className="mx-auto max-w-2xl px-4 sm:px-8 py-16">
        <div className="rounded-2xl border border-[#E4E2DC] dark:border-[#2D2B27] bg-white dark:bg-[#191816] p-8 space-y-5">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-8 h-8 text-[#7A5C38] dark:text-[#C49A6C]" aria-hidden />
            <h1 className="font-display text-2xl text-[#141413] dark:text-[#F4F1EA]">Order received</h1>
          </div>
          <p className="text-sm text-[#5C5A55] dark:text-[#ABA69D]">
            Thank you, {placed.orderNumber ? fields.name.split(' ')[0] || 'friend' : 'friend'}. Your order number is{' '}
            <strong className="text-[#141413] dark:text-[#F4F1EA]">{placed.orderNumber}</strong>. Keep it for tracking.
          </p>
          <dl className="space-y-2 text-sm border-t border-[#E4E2DC] dark:border-[#2D2B27] pt-4">
            <div className="flex justify-between">
              <dt className="text-[#5C5A55] dark:text-[#ABA69D]">Items</dt>
              <dd className="tabular-nums">{placed.itemCount}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#5C5A55] dark:text-[#ABA69D]">Subtotal</dt>
              <dd className="tabular-nums">{formatPrice(placed.subtotalEgp)}</dd>
            </div>
            {placed.discountEgp > 0 && (
              <div className="flex justify-between text-[#7A5C38] dark:text-[#C49A6C]">
                <dt>Discount</dt>
                <dd className="tabular-nums">-{formatPrice(placed.discountEgp)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-[#5C5A55] dark:text-[#ABA69D]">Delivery</dt>
              <dd className="tabular-nums">
                {placed.shippingFeeEgp === 0 ? 'Complimentary' : formatPrice(placed.shippingFeeEgp)}
              </dd>
            </div>
            <div className="flex justify-between pt-2 border-t border-[#E4E2DC] dark:border-[#2D2B27] font-semibold text-base">
              <dt>Total due on delivery</dt>
              <dd className="tabular-nums">{formatPrice(placed.totalEgp)}</dd>
            </div>
          </dl>
          <p className="text-xs text-[#5C5A55] dark:text-[#ABA69D] flex items-center gap-2">
            <Truck className="w-4 h-4" aria-hidden /> {placed.deliveryEstimate}. Pay the courier in cash when it arrives.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link
              to={`/account?order=${encodeURIComponent(placed.orderNumber)}`}
              className="flex-1 rounded-xl bg-[#141413] dark:bg-[#F4F1EA] text-white dark:text-[#141413] px-5 py-3 text-xs font-medium uppercase tracking-wider text-center hover:bg-[#7A5C38] dark:hover:bg-[#C49A6C] transition-colors"
            >
              Track this order
            </Link>
            <Link
              to="/shop"
              className="flex-1 rounded-xl border border-[#141413] dark:border-[#F4F1EA] px-5 py-3 text-xs font-medium uppercase tracking-wider text-center hover:bg-[#141413] hover:text-white dark:hover:bg-[#F4F1EA] dark:hover:text-[#141413] transition-colors"
            >
              Continue shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 sm:px-8 py-20 text-center space-y-4">
        <PackageCheck className="w-10 h-10 mx-auto text-[#7A5C38] dark:text-[#C49A6C]" aria-hidden />
        <h1 className="font-display text-2xl text-[#141413] dark:text-[#F4F1EA]">Your cart is empty</h1>
        <p className="text-sm text-[#5C5A55] dark:text-[#ABA69D]">Add a candle or two before checking out.</p>
        <Link
          to="/shop"
          className="inline-block rounded-xl bg-[#141413] dark:bg-[#F4F1EA] text-white dark:text-[#141413] px-6 py-3 text-xs font-medium uppercase tracking-wider hover:bg-[#7A5C38] dark:hover:bg-[#C49A6C] transition-colors"
        >
          Browse the studio
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-8 py-12">
      <header className="space-y-2 mb-8">
        <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#7A5C38] dark:text-[#C49A6C]">
          Cash on delivery
        </p>
        <h1 className="font-display text-3xl sm:text-4xl text-[#141413] dark:text-[#F4F1EA]">Checkout</h1>
        <p className="text-sm text-[#5C5A55] dark:text-[#ABA69D] max-w-2xl">
          Pay the courier in cash when your parcel arrives. Prices, delivery and stock are confirmed by the studio
          when you place the order.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start">
        <form onSubmit={handleSubmit} className="lg:col-span-3 space-y-5" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 block">
              <span className="text-xs font-medium uppercase tracking-wider text-[#5C5A55] dark:text-[#ABA69D]">Full name</span>
              <input
                className={inputClass}
                value={fields.name}
                onChange={(event) => update('name', event.target.value)}
                autoComplete="name"
                aria-invalid={Boolean(fieldErrors.name)}
              />
              {fieldErrors.name && <span className="text-xs text-red-600 dark:text-red-400">{fieldErrors.name}</span>}
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-medium uppercase tracking-wider text-[#5C5A55] dark:text-[#ABA69D]">Email</span>
              <input
                className={inputClass}
                type="email"
                value={fields.email}
                onChange={(event) => update('email', event.target.value)}
                autoComplete="email"
                aria-invalid={Boolean(fieldErrors.email)}
              />
              {fieldErrors.email && <span className="text-xs text-red-600 dark:text-red-400">{fieldErrors.email}</span>}
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-medium uppercase tracking-wider text-[#5C5A55] dark:text-[#ABA69D]">Phone</span>
              <input
                className={inputClass}
                type="tel"
                value={fields.phone}
                onChange={(event) => update('phone', event.target.value)}
                autoComplete="tel"
                aria-invalid={Boolean(fieldErrors.phone)}
              />
              {fieldErrors.phone && <span className="text-xs text-red-600 dark:text-red-400">{fieldErrors.phone}</span>}
            </label>
            <label className="space-y-1.5 block">
              <span className="text-xs font-medium uppercase tracking-wider text-[#5C5A55] dark:text-[#ABA69D]">City / governorate</span>
              <input
                className={inputClass}
                value={fields.city}
                onChange={(event) => update('city', event.target.value)}
                autoComplete="address-level2"
                aria-invalid={Boolean(fieldErrors.city)}
              />
              {fieldErrors.city && <span className="text-xs text-red-600 dark:text-red-400">{fieldErrors.city}</span>}
            </label>
          </div>

          <label className="space-y-1.5 block">
            <span className="text-xs font-medium uppercase tracking-wider text-[#5C5A55] dark:text-[#ABA69D]">Delivery address</span>
            <textarea
              className={`${inputClass} min-h-[90px]`}
              value={fields.address}
              onChange={(event) => update('address', event.target.value)}
              autoComplete="street-address"
              aria-invalid={Boolean(fieldErrors.address)}
            />
            {fieldErrors.address && <span className="text-xs text-red-600 dark:text-red-400">{fieldErrors.address}</span>}
          </label>

          <label className="space-y-1.5 block">
            <span className="text-xs font-medium uppercase tracking-wider text-[#5C5A55] dark:text-[#ABA69D]">
              Delivery notes (optional)
            </span>
            <input
              className={inputClass}
              value={fields.notes}
              onChange={(event) => update('notes', event.target.value)}
              maxLength={400}
            />
            {fieldErrors.notes && <span className="text-xs text-red-600 dark:text-red-400">{fieldErrors.notes}</span>}
          </label>

          {serverError && (
            <p role="alert" className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">
              {serverError}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#141413] dark:bg-[#F4F1EA] text-white dark:text-[#141413] px-6 py-3.5 text-xs font-medium uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-[#7A5C38] dark:hover:bg-[#C49A6C] disabled:opacity-60 transition-colors"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> : <Lock className="w-4 h-4" aria-hidden />}
            {submitting ? 'Placing order…' : 'Place cash-on-delivery order'}
          </button>
        </form>

        <aside className="lg:col-span-2 rounded-2xl border border-[#E4E2DC] dark:border-[#2D2B27] bg-[#F8F8F6] dark:bg-[#111110] p-6 space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[#141413] dark:text-[#F4F1EA]">Order summary</h2>
          <ul className="space-y-3">
            {cart.map((item) => (
              <li key={item.productId} className="flex justify-between gap-3 text-sm">
                <span className="min-w-0">
                  <span className="block truncate text-[#141413] dark:text-[#F4F1EA]">{item.name}</span>
                  <span className="text-xs text-[#5C5A55] dark:text-[#ABA69D]">Qty {item.quantity}</span>
                </span>
                <span className="tabular-nums whitespace-nowrap">{formatPrice(item.unitPriceEgp * item.quantity)}</span>
              </li>
            ))}
          </ul>
          <div className="space-y-2 pt-3 border-t border-[#E4E2DC] dark:border-[#2D2B27] text-sm">
            <div className="flex justify-between">
              <span className="text-[#5C5A55] dark:text-[#ABA69D]">Subtotal</span>
              <span className="tabular-nums">{formatPrice(subtotal)}</span>
            </div>
            {appliedCouponCode && (
              <div className="flex justify-between text-[#7A5C38] dark:text-[#C49A6C]">
                <span>Coupon {appliedCouponCode}</span>
                <span>applied</span>
              </div>
            )}
            <div className="flex justify-between text-xs text-[#5C5A55] dark:text-[#ABA69D]">
              <span>Delivery estimate</span>
              <span className="tabular-nums">
                {shippingEstimate === 0 ? 'Complimentary' : formatPrice(shippingEstimate)}
              </span>
            </div>
            <div className="flex justify-between pt-3 border-t border-[#E4E2DC] dark:border-[#2D2B27] text-base font-semibold">
              <span>Estimated total</span>
              <span className="tabular-nums">{formatPrice(subtotal + shippingEstimate)}</span>
            </div>
          </div>
          <p className="text-xs text-[#5C5A55] dark:text-[#ABA69D]">
            The studio confirms the final total, coupon and stock when the order is placed. You pay in cash on delivery.
          </p>
        </aside>
      </div>
    </div>
  );
}
