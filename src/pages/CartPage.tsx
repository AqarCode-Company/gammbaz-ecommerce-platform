import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Gift, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useStore } from '../store/useStore.ts';
import { validateCouponCode } from '../services/storefrontService.ts';
import { useFormatPrice } from '../lib/currency.ts';
import { BrandImage } from '../components/common/BrandImage.tsx';

export function CartPage() {
  const cart = useStore((s) => s.cart);
  const updateCartQty = useStore((s) => s.updateCartQty);
  const removeFromCart = useStore((s) => s.removeFromCart);
  const appliedCouponCode = useStore((s) => s.appliedCouponCode);
  const setAppliedCouponCode = useStore((s) => s.setAppliedCouponCode);
  const giftMessage = useStore((s) => s.giftMessage);
  const setGiftMessage = useStore((s) => s.setGiftMessage);
  const siteSettings = useStore((s) => s.siteSettings);
  const { formatPrice } = useFormatPrice();

  const [couponInput, setCouponInput] = useState(appliedCouponCode || '');
  const [couponMessage, setCouponMessage] = useState('');
  const [discountEgp, setDiscountEgp] = useState(0);

  const subtotal = cart.reduce((acc, item) => acc + item.unitPriceEgp * item.quantity, 0);

  const handleApplyCoupon = async (e: FormEvent) => {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      setAppliedCouponCode(null);
      setDiscountEgp(0);
      setCouponMessage('');
      return;
    }
    const found = await validateCouponCode(code);
    if (!found) {
      setCouponMessage('Coupon code not found or inactive.');
      return;
    }
    if (subtotal < found.minOrderEgp) {
      setCouponMessage(`Minimum order of ${formatPrice(found.minOrderEgp)} required.`);
      return;
    }
    const disc =
      found.discountType === 'percentage'
        ? Math.round((subtotal * found.value) / 100)
        : Math.min(subtotal, found.value);
    setAppliedCouponCode(found.code);
    setDiscountEgp(disc);
    setCouponMessage(`Applied ${found.code} (-${formatPrice(disc)}).`);
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-24 text-center space-y-5">
        <ShoppingBag className="w-10 h-10 text-[#8E8A82] mx-auto" strokeWidth={1.25} />
        <h1 className="font-display text-4xl text-[#141413] dark:text-[#F4F1EA]">
          Your Shopping Bag is Empty
        </h1>
        <p className="text-sm text-[#5C5A55] dark:text-[#ABA69D] max-w-md mx-auto">
          Browse our hand-poured natural soy candles, Egyptian pottery vessels, and seasonal collaborations.
        </p>
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#141413] dark:bg-[#F4F1EA] text-white dark:text-[#141413] text-xs font-medium uppercase tracking-wider hover:bg-[#7A5C38] dark:hover:bg-[#C49A6C] transition-colors"
        >
          <span>Explore Candles</span>
          <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-12 lg:py-16">
      <div className="pb-8 border-b border-[#E4E2DC] dark:border-[#2D2B27]">
        <h1 className="font-display text-4xl sm:text-5xl text-[#141413] dark:text-[#F4F1EA]">
          Shopping Bag
        </h1>
      </div>

      <div className="pt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-8 rounded-2xl divide-y divide-[#E4E2DC] dark:divide-[#2D2B27] bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-2xs px-6">
          {cart.map((item) => (
            <div key={item.productId} className="py-6 flex flex-col sm:flex-row sm:items-center gap-5">
              <Link
                to={`/products/${item.slug}`}
                className="w-24 h-24 rounded-xl bg-[#F1F0EC] dark:bg-[#22211E] shrink-0 overflow-hidden"
              >
                <BrandImage
                  src={item.imageUrl}
                  alt={item.name}
                  title={item.name}
                  className="w-full h-full object-cover"
                />
              </Link>

              <div className="flex-1 min-w-0">
                <p className="text-xs text-[#5C5A55] dark:text-[#ABA69D]">{item.collectionName}</p>
                <Link
                  to={`/products/${item.slug}`}
                  className="text-base font-semibold text-[#141413] dark:text-[#F4F1EA] hover:text-[#7A5C38] dark:hover:text-[#C49A6C]"
                >
                  {item.name}
                </Link>
                <p className="text-xs text-[#8E8A82] font-mono mt-0.5">{item.sku}</p>
              </div>

              <div className="flex flex-wrap items-center justify-between sm:justify-end gap-4 sm:gap-6">
                <div className="inline-flex items-center rounded-xl overflow-hidden border border-[#E4E2DC] dark:border-[#2D2B27]">
                  <button
                    type="button"
                    onClick={() => updateCartQty(item.productId, item.quantity - 1)}
                    aria-label="Decrease quantity"
                    className="w-9 h-9 flex items-center justify-center hover:bg-[#F1F0EC] dark:hover:bg-[#22211E] cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-10 text-center text-sm font-medium tabular-nums">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateCartQty(item.productId, item.quantity + 1)}
                    aria-label="Increase quantity"
                    className="w-9 h-9 flex items-center justify-center hover:bg-[#F1F0EC] dark:hover:bg-[#22211E] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <span className="text-sm font-semibold text-[#141413] dark:text-[#F4F1EA] tabular-nums sm:w-28 text-right">
                  {formatPrice(item.unitPriceEgp * item.quantity)}
                </span>

                <button
                  type="button"
                  onClick={() => removeFromCart(item.productId)}
                  aria-label={`Remove ${item.name}`}
                  className="text-[#8E8A82] hover:text-[#8B3A2B] dark:hover:text-[#E5988B] p-1.5 rounded-lg hover:bg-[#F1F0EC] dark:hover:bg-[#22211E] transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-2xs p-6 space-y-6 min-w-0">
          <h2 className="font-display text-2xl text-[#141413] dark:text-[#F4F1EA]">Order Summary</h2>

          {/* Custom Gift Messaging Box */}
          <div className="rounded-xl bg-[#F8F8F6] dark:bg-[#111110] border border-[#E4E2DC] dark:border-[#2D2B27] p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="cart-gift-message"
                className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[#141413] dark:text-[#F4F1EA]"
              >
                <Gift className="w-3.5 h-3.5 text-[#7A5C38] dark:text-[#C49A6C]" />
                <span>Personalized Gift Message</span>
              </label>
              <span className="text-[11px] text-[#8E8A82] tabular-nums">
                {giftMessage.length}/240
              </span>
            </div>
            <textarea
              id="cart-gift-message"
              rows={3}
              maxLength={240}
              value={giftMessage}
              onChange={(e) => setGiftMessage(e.target.value)}
              placeholder="Write a personal note for a complimentary hand-finished GAMMBAZ gift card..."
              className="w-full rounded-xl border border-[#E4E2DC] dark:border-[#2D2B27] bg-white dark:bg-[#191816] px-3 py-2 text-xs sm:text-sm text-[#141413] dark:text-[#F4F1EA] placeholder:text-[#8E8A82] focus:outline-none focus:border-[#7A5C38] dark:focus:border-[#C49A6C] focus:ring-2 focus:ring-[#7A5C38]/15 dark:focus:ring-[#C49A6C]/20 transition-all"
            />
            <div className="flex items-center justify-between gap-2 text-[11px] text-[#5C5A55] dark:text-[#ABA69D]">
              <span>Saved automatically for checkout.</span>
              {giftMessage && (
                <button
                  type="button"
                  onClick={() => setGiftMessage('')}
                  className="text-[#7A5C38] dark:text-[#C49A6C] hover:underline cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <form onSubmit={handleApplyCoupon} className="space-y-2">
            <label className="block text-xs font-medium uppercase tracking-wider text-[#5C5A55] dark:text-[#ABA69D]">
              Promo Code
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="e.g. MEMORY10"
                className="min-w-0 flex-1 rounded-xl border border-[#E4E2DC] dark:border-[#2D2B27] bg-[#F8F8F6] dark:bg-[#111110] px-3 py-2 text-sm uppercase text-[#141413] dark:text-[#F4F1EA] focus:outline-none focus:border-[#7A5C38] dark:focus:border-[#C49A6C] focus:ring-2 focus:ring-[#7A5C38]/15 dark:focus:ring-[#C49A6C]/20 transition-all"
              />
              <button
                type="submit"
                className="shrink-0 px-4 py-2 rounded-xl border border-[#141413] dark:border-[#F4F1EA] text-xs font-medium uppercase tracking-wider hover:bg-[#141413] hover:text-white dark:hover:bg-[#F4F1EA] dark:hover:text-[#141413] transition-colors cursor-pointer"
              >
                Apply
              </button>
            </div>
            {couponMessage && <p className="text-xs text-[#5C5A55] dark:text-[#ABA69D]">{couponMessage}</p>}
          </form>

          <div className="space-y-3 pt-4 border-t border-[#E4E2DC] dark:border-[#2D2B27] text-sm">
            <div className="flex justify-between">
              <span className="text-[#5C5A55] dark:text-[#ABA69D]">Subtotal</span>
              <span className="font-medium tabular-nums">{formatPrice(subtotal)}</span>
            </div>
            {discountEgp > 0 && (
              <div className="flex justify-between text-[#7A5C38] dark:text-[#C49A6C]">
                <span>Discount ({appliedCouponCode})</span>
                <span className="tabular-nums">-{formatPrice(discountEgp)}</span>
              </div>
            )}
            <div className="flex justify-between text-xs text-[#5C5A55] dark:text-[#ABA69D]">
              <span>Shipping</span>
              <span className="tabular-nums">
                {subtotal - discountEgp >= siteSettings.freeShippingThresholdEgp
                  ? 'Complimentary'
                  : `From ${formatPrice(siteSettings.cairoShippingEgp)} (Cairo)`}
              </span>
            </div>
            <div className="flex justify-between pt-3 border-t border-[#E4E2DC] dark:border-[#2D2B27] text-base font-semibold">
              <span>Estimated Total</span>
              <span className="tabular-nums">
                {formatPrice(Math.max(0, subtotal - discountEgp))}
              </span>
            </div>
          </div>

          <Link
            to="/checkout"
            className="w-full py-3.5 rounded-xl bg-[#141413] dark:bg-[#F4F1EA] text-white dark:text-[#141413] text-xs font-medium uppercase tracking-wider flex items-center justify-center gap-2 shadow-xs hover:bg-[#7A5C38] dark:hover:bg-[#C49A6C] transition-colors"
          >
            <span>Proceed to Checkout</span>
            <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
          </Link>
        </div>
      </div>
    </div>
  );
}
