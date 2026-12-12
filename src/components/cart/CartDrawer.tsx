import { Link } from 'react-router-dom';
import { Gift, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../../store/useStore.ts';
import { TRANSLATIONS } from '../../i18n/translations.ts';
import { useFormatPrice } from '../../lib/currency.ts';
import { BrandImage } from '../common/BrandImage.tsx';
import { Drawer } from '../ui/Drawer.tsx';

export function CartDrawer() {
  const open = useStore((s) => s.cartDrawerOpen);
  const setOpen = useStore((s) => s.setCartDrawerOpen);
  const cart = useStore((s) => s.cart);
  const updateCartQty = useStore((s) => s.updateCartQty);
  const removeFromCart = useStore((s) => s.removeFromCart);
  const siteSettings = useStore((s) => s.siteSettings);
  const giftMessage = useStore((s) => s.giftMessage);
  const lang = useStore((s) => s.lang);

  const { formatPrice } = useFormatPrice();
  const t = TRANSLATIONS[lang].cart;
  const subtotal = cart.reduce((acc, item) => acc + item.unitPriceEgp * item.quantity, 0);
  const freeThreshold = siteSettings.freeShippingThresholdEgp;
  const remainingForFree = Math.max(0, freeThreshold - subtotal);
  const progressPct = Math.min(100, Math.round((subtotal / freeThreshold) * 100));

  return (
    <Drawer
      open={open}
      onClose={() => setOpen(false)}
      side={lang === 'ar' ? 'left' : 'right'}
      ariaLabel={t.title}
    >
      {/* Header */}
      <div className="p-6 border-b border-[#E4E2DC] dark:border-[#2D2B27] flex items-center justify-between">
        <div>
          <h2 className="font-display text-2xl text-[#141413] dark:text-[#F4F1EA]">{t.title}</h2>
          <p className="text-xs text-[#5C5A55] dark:text-[#ABA69D] mt-0.5 tabular-nums">
            {cart.reduce((s, i) => s + i.quantity, 0)} item(s) · {siteSettings.deliveryEstimate}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close shopping bag"
          className="p-2 rounded-xl text-[#5C5A55] dark:text-[#ABA69D] hover:text-[#141413] dark:hover:text-[#F4F1EA] hover:bg-[#F1F0EC] dark:hover:bg-[#22211E] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Free shipping indicator */}
      <div className="px-6 py-3.5 bg-[#F8F8F6] dark:bg-[#111110] border-b border-[#E4E2DC] dark:border-[#2D2B27]">
        <p className="text-xs text-[#141413] dark:text-[#F4F1EA] mb-2 tabular-nums">
          {remainingForFree === 0
            ? 'Your order qualifies for complimentary shipping across Egypt.'
            : `Add ${formatPrice(remainingForFree)} more for complimentary shipping.`}
        </p>
        <div className="h-1.5 rounded-full bg-[#E4E2DC] dark:bg-[#2D2B27] w-full overflow-hidden">
          <div
            className="h-full rounded-full bg-[#7A5C38] dark:bg-[#C49A6C] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Line Items */}
      <div className="flex-1 overflow-y-auto p-6 space-y-5">
        {cart.length === 0 ? (
          <div className="py-16 text-center space-y-4">
            <ShoppingBag className="w-8 h-8 text-[#8E8A82] mx-auto" strokeWidth={1.3} />
            <p className="font-display text-2xl text-[#141413] dark:text-[#F4F1EA]">
              {t.emptyTitle}
            </p>
            <p className="text-sm text-[#5C5A55] dark:text-[#ABA69D] max-w-xs mx-auto">
              {t.emptyBody}
            </p>
            <Link
              to="/shop"
              onClick={() => setOpen(false)}
              className="inline-block px-6 py-2.5 rounded-xl bg-[#141413] dark:bg-[#F4F1EA] text-white dark:text-[#141413] text-xs font-medium uppercase tracking-wider hover:bg-[#7A5C38] dark:hover:bg-[#C49A6C] transition-colors"
            >
              {t.exploreCatalog}
            </Link>
          </div>
        ) : (
          cart.map((item) => (
            <div
              key={item.productId}
              className="flex gap-4 pb-5 border-b border-[#E4E2DC] dark:border-[#2D2B27] last:border-b-0"
            >
              <Link
                to={`/products/${item.slug}`}
                onClick={() => setOpen(false)}
                className="w-20 h-20 rounded-xl bg-[#F1F0EC] dark:bg-[#22211E] shrink-0 overflow-hidden"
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
                    <p className="text-[11px] text-[#5C5A55] dark:text-[#ABA69D]">
                      {item.collectionName}
                    </p>
                    <Link
                      to={`/products/${item.slug}`}
                      onClick={() => setOpen(false)}
                      className="text-sm font-semibold text-[#141413] dark:text-[#F4F1EA] hover:text-[#7A5C38] dark:hover:text-[#C49A6C] truncate block"
                    >
                      {item.name}
                    </Link>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFromCart(item.productId)}
                    aria-label={`Remove ${item.name}`}
                    className="text-[#8E8A82] hover:text-[#8B3A2B] dark:hover:text-[#E5988B] p-1.5 rounded-lg hover:bg-[#F1F0EC] dark:hover:bg-[#22211E] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center justify-between mt-3">
                  <div className="inline-flex items-center rounded-lg overflow-hidden border border-[#E4E2DC] dark:border-[#2D2B27]">
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.productId, item.quantity - 1)}
                      aria-label="Decrease quantity"
                      className="w-7 h-7 flex items-center justify-center text-[#141413] dark:text-[#F4F1EA] hover:bg-[#F1F0EC] dark:hover:bg-[#22211E] cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-8 text-center text-xs font-medium tabular-nums text-[#141413] dark:text-[#F4F1EA]">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.productId, item.quantity + 1)}
                      aria-label="Increase quantity"
                      className="w-7 h-7 flex items-center justify-center text-[#141413] dark:text-[#F4F1EA] hover:bg-[#F1F0EC] dark:hover:bg-[#22211E] cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>

                  <span className="text-sm font-semibold text-[#141413] dark:text-[#F4F1EA] tabular-nums">
                    {formatPrice(item.unitPriceEgp * item.quantity)}
                  </span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Footer */}
      {cart.length > 0 && (
        <div className="p-6 border-t border-[#E4E2DC] dark:border-[#2D2B27] bg-[#F8F8F6] dark:bg-[#111110] space-y-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-[#5C5A55] dark:text-[#ABA69D]">{t.subtotal}</span>
            <span className="text-base font-semibold text-[#141413] dark:text-[#F4F1EA] tabular-nums">
              {formatPrice(subtotal)}
            </span>
          </div>
          {giftMessage.trim() && (
            <div className="flex items-center gap-2 text-xs text-[#7A5C38] dark:text-[#C49A6C]">
              <Gift className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Gift note saved: “{giftMessage.trim()}”</span>
            </div>
          )}
          <p className="text-xs text-[#5C5A55] dark:text-[#ABA69D]">
            Shipping fees and promo codes calculated at checkout. Cash on Delivery supported across Egypt.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <Link
              to="/cart"
              onClick={() => setOpen(false)}
              className="py-3 rounded-xl text-center border border-[#141413] dark:border-[#F4F1EA] text-[#141413] dark:text-[#F4F1EA] text-xs font-medium uppercase tracking-wider hover:bg-[#F1F0EC] dark:hover:bg-[#22211E] transition-colors"
            >
              {t.viewBag}
            </Link>
            <Link
              to="/checkout"
              onClick={() => setOpen(false)}
              className="py-3 rounded-xl text-center bg-[#141413] dark:bg-[#F4F1EA] text-white dark:text-[#141413] text-xs font-medium uppercase tracking-wider hover:bg-[#7A5C38] dark:hover:bg-[#C49A6C] transition-colors"
            >
              {t.checkout}
            </Link>
          </div>
        </div>
      )}
    </Drawer>
  );
}
