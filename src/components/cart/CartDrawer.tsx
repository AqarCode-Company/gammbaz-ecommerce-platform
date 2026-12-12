import { Link } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../../store/useStore.ts';
import { BrandImage } from '../common/BrandImage.tsx';

export function CartDrawer() {
  const open = useStore((s) => s.cartDrawerOpen);
  const setOpen = useStore((s) => s.setCartDrawerOpen);
  const cart = useStore((s) => s.cart);
  const updateCartQty = useStore((s) => s.updateCartQty);
  const removeFromCart = useStore((s) => s.removeFromCart);
  const siteSettings = useStore((s) => s.siteSettings);

  if (!open) return null;

  const subtotal = cart.reduce((acc, item) => acc + item.unitPriceEgp * item.quantity, 0);
  const freeThreshold = siteSettings.freeShippingThresholdEgp;
  const remainingForFree = Math.max(0, freeThreshold - subtotal);
  const progressPct = Math.min(100, Math.round((subtotal / freeThreshold) * 100));

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping Bag">
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-xs"
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />
      <aside className="relative w-full max-w-md bg-white h-full flex flex-col justify-between border-l border-[#E4E2DC] shadow-2xl">
        {/* Header */}
        <div className="p-6 border-b border-[#E4E2DC] flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl text-[#141413]">Your Shopping Bag</h2>
            <p className="text-xs text-[#5C5A55] mt-0.5 tabular-nums">
              {cart.reduce((s, i) => s + i.quantity, 0)} item(s) · Egypt Delivery ({siteSettings.deliveryEstimate})
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close shopping bag"
            className="p-2 text-[#5C5A55] hover:text-[#141413] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free shipping indicator */}
        <div className="px-6 py-3.5 bg-[#F8F8F6] border-b border-[#E4E2DC]">
          <p className="text-xs text-[#141413] mb-2 tabular-nums">
            {remainingForFree === 0
              ? 'Your order qualifies for complimentary shipping across Egypt.'
              : `Add EGP ${remainingForFree.toLocaleString()} more for complimentary shipping.`}
          </p>
          <div className="h-1 bg-[#E4E2DC] w-full overflow-hidden">
            <div
              className="h-full bg-[#7A5C38] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Line Items */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {cart.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <ShoppingBag className="w-8 h-8 text-[#8E8A82] mx-auto" strokeWidth={1.3} />
              <p className="font-display text-2xl text-[#141413]">Your bag is empty</p>
              <p className="text-sm text-[#5C5A55] max-w-xs mx-auto">
                Explore hand-poured soy candles from Gammbaz OG, Gammbaz Posh, and seasonal drops.
              </p>
              <Link
                to="/shop"
                onClick={() => setOpen(false)}
                className="inline-block px-6 py-2.5 bg-[#141413] text-white text-xs font-medium uppercase tracking-wider hover:bg-[#7A5C38] transition-colors"
              >
                Explore Catalog
              </Link>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.productId}
                className="flex gap-4 pb-5 border-b border-[#E4E2DC] last:border-b-0"
              >
                <Link
                  to={`/products/${item.slug}`}
                  onClick={() => setOpen(false)}
                  className="w-20 h-20 bg-[#F1F0EC] shrink-0 overflow-hidden"
                >
                  <BrandImage
                    src={item.imageUrl}
                    alt={item.name}
                    title={item.name}
                    className="w-full h-full object-cover"
                  />
                </Link>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] text-[#5C5A55]">{item.collectionName}</p>
                      <Link
                        to={`/products/${item.slug}`}
                        onClick={() => setOpen(false)}
                        className="text-sm font-semibold text-[#141413] hover:text-[#7A5C38] truncate block"
                      >
                        {item.name}
                      </Link>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId)}
                      aria-label={`Remove ${item.name}`}
                      className="text-[#8E8A82] hover:text-[#8B3A2B] p-1 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center border border-[#E4E2DC]">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.productId, item.quantity - 1)}
                        aria-label="Decrease quantity"
                        className="w-7 h-7 flex items-center justify-center text-[#141413] hover:bg-[#F1F0EC] cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-8 text-center text-xs font-medium tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.productId, item.quantity + 1)}
                        aria-label="Increase quantity"
                        className="w-7 h-7 flex items-center justify-center text-[#141413] hover:bg-[#F1F0EC] cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <span className="text-sm font-semibold text-[#141413] tabular-nums">
                      EGP {(item.unitPriceEgp * item.quantity).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {cart.length > 0 && (
          <div className="p-6 border-t border-[#E4E2DC] bg-[#F8F8F6] space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#5C5A55]">Subtotal</span>
              <span className="text-base font-semibold text-[#141413] tabular-nums">
                EGP {subtotal.toLocaleString()}
              </span>
            </div>
            <p className="text-xs text-[#5C5A55]">
              Shipping fees and promo codes calculated at checkout. Cash on Delivery supported across Egypt.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Link
                to="/cart"
                onClick={() => setOpen(false)}
                className="py-3 text-center border border-[#141413] text-[#141413] text-xs font-medium uppercase tracking-wider hover:bg-[#F1F0EC] transition-colors"
              >
                View Bag
              </Link>
              <Link
                to="/checkout"
                onClick={() => setOpen(false)}
                className="py-3 text-center bg-[#141413] text-white text-xs font-medium uppercase tracking-wider hover:bg-[#7A5C38] transition-colors"
              >
                Checkout
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
