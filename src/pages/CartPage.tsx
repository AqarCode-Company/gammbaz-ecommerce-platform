import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useStore } from '../store/useStore.ts';
import { validateCouponCode } from '../services/storefrontService.ts';
import { BrandImage } from '../components/common/BrandImage.tsx';

export function CartPage() {
  const cart = useStore((s) => s.cart);
  const updateCartQty = useStore((s) => s.updateCartQty);
  const removeFromCart = useStore((s) => s.removeFromCart);
  const appliedCouponCode = useStore((s) => s.appliedCouponCode);
  const setAppliedCouponCode = useStore((s) => s.setAppliedCouponCode);
  const siteSettings = useStore((s) => s.siteSettings);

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
      setCouponMessage(`Minimum order of EGP ${found.minOrderEgp.toLocaleString()} required.`);
      return;
    }
    const disc =
      found.discountType === 'percentage'
        ? Math.round((subtotal * found.value) / 100)
        : Math.min(subtotal, found.value);
    setAppliedCouponCode(found.code);
    setDiscountEgp(disc);
    setCouponMessage(`Applied ${found.code} (-EGP ${disc.toLocaleString()}).`);
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-24 text-center space-y-5">
        <ShoppingBag className="w-10 h-10 text-[#8E8A82] mx-auto" strokeWidth={1.25} />
        <h1 className="font-display text-4xl text-[#141413]">Your Shopping Bag is Empty</h1>
        <p className="text-sm text-[#5C5A55] max-w-md mx-auto">
          Browse our hand-poured natural soy candles, Egyptian pottery vessels, and seasonal collaborations.
        </p>
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 px-6 py-3 bg-[#141413] text-white text-xs font-medium uppercase tracking-wider hover:bg-[#7A5C38] transition-colors"
        >
          <span>Explore Candles</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-12 lg:py-16">
      <div className="pb-8 border-b border-[#E4E2DC]">
        <h1 className="font-display text-4xl sm:text-5xl text-[#141413]">Shopping Bag</h1>
      </div>

      <div className="pt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-8 divide-y divide-[#E4E2DC] bg-white border border-[#E4E2DC] px-6">
          {cart.map((item) => (
            <div key={item.productId} className="py-6 flex flex-col sm:flex-row sm:items-center gap-5">
              <Link
                to={`/products/${item.slug}`}
                className="w-24 h-24 bg-[#F1F0EC] shrink-0 overflow-hidden"
              >
                <BrandImage
                  src={item.imageUrl}
                  alt={item.name}
                  title={item.name}
                  className="w-full h-full object-cover"
                />
              </Link>

              <div className="flex-1 min-w-0">
                <p className="text-xs text-[#5C5A55]">{item.collectionName}</p>
                <Link
                  to={`/products/${item.slug}`}
                  className="text-base font-semibold text-[#141413] hover:text-[#7A5C38]"
                >
                  {item.name}
                </Link>
                <p className="text-xs text-[#8E8A82] font-mono mt-0.5">{item.sku}</p>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-6">
                <div className="inline-flex items-center border border-[#E4E2DC]">
                  <button
                    type="button"
                    onClick={() => updateCartQty(item.productId, item.quantity - 1)}
                    aria-label="Decrease quantity"
                    className="w-9 h-9 flex items-center justify-center hover:bg-[#F1F0EC] cursor-pointer"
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
                    className="w-9 h-9 flex items-center justify-center hover:bg-[#F1F0EC] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <span className="text-sm font-semibold text-[#141413] tabular-nums w-24 text-right">
                  EGP {(item.unitPriceEgp * item.quantity).toLocaleString()}
                </span>

                <button
                  type="button"
                  onClick={() => removeFromCart(item.productId)}
                  aria-label={`Remove ${item.name}`}
                  className="text-[#8E8A82] hover:text-[#8B3A2B] p-1 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="lg:col-span-4 bg-white border border-[#E4E2DC] p-6 space-y-6">
          <h2 className="font-display text-2xl text-[#141413]">Order Summary</h2>

          <form onSubmit={handleApplyCoupon} className="space-y-2">
            <label className="block text-xs font-medium uppercase tracking-wider text-[#5C5A55]">
              Promo Code
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="e.g. MEMORY10"
                className="flex-1 border border-[#E4E2DC] bg-[#F8F8F6] px-3 py-2 text-sm uppercase focus:outline-none focus:border-[#7A5C38]"
              />
              <button
                type="submit"
                className="px-4 py-2 border border-[#141413] text-xs font-medium uppercase tracking-wider hover:bg-[#141413] hover:text-white transition-colors cursor-pointer"
              >
                Apply
              </button>
            </div>
            {couponMessage && <p className="text-xs text-[#5C5A55]">{couponMessage}</p>}
          </form>

          <div className="space-y-3 pt-4 border-t border-[#E4E2DC] text-sm">
            <div className="flex justify-between">
              <span className="text-[#5C5A55]">Subtotal</span>
              <span className="font-medium tabular-nums">EGP {subtotal.toLocaleString()}</span>
            </div>
            {discountEgp > 0 && (
              <div className="flex justify-between text-[#7A5C38]">
                <span>Discount ({appliedCouponCode})</span>
                <span className="tabular-nums">-EGP {discountEgp.toLocaleString()}</span>
              </div>
            )}
            <div className="flex justify-between text-xs text-[#5C5A55]">
              <span>Shipping</span>
              <span>
                {subtotal - discountEgp >= siteSettings.freeShippingThresholdEgp
                  ? 'Complimentary'
                  : `From EGP ${siteSettings.cairoShippingEgp} (Cairo)`}
              </span>
            </div>
            <div className="flex justify-between pt-3 border-t border-[#E4E2DC] text-base font-semibold">
              <span>Estimated Total</span>
              <span className="tabular-nums">
                EGP {Math.max(0, subtotal - discountEgp).toLocaleString()}
              </span>
            </div>
          </div>

          <Link
            to="/checkout"
            className="w-full py-3.5 bg-[#141413] text-white text-xs font-medium uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-[#7A5C38] transition-colors"
          >
            <span>Proceed to Checkout</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
