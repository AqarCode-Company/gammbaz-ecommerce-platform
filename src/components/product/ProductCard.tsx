import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Eye, Heart, ShoppingBag } from 'lucide-react';
import type { Product } from '../../types/ecommerce.ts';
import { useStore } from '../../store/useStore.ts';
import { toggleWishlistFirestore } from '../../services/storefrontService.ts';
import { TRANSLATIONS } from '../../i18n/translations.ts';
import { useFormatPrice } from '../../lib/currency.ts';
import { BrandImage } from '../common/BrandImage.tsx';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const addToCart = useStore((s) => s.addToCart);
  const wishlistIds = useStore((s) => s.wishlistIds);
  const toggleWishlistLocal = useStore((s) => s.toggleWishlistLocal);
  const setQuickViewProduct = useStore((s) => s.setQuickViewProduct);
  const authUser = useStore((s) => s.authUser);
  const lang = useStore((s) => s.lang);

  const { formatPrice } = useFormatPrice();
  const t = TRANSLATIONS[lang].product;
  const isWishlisted = wishlistIds.includes(product.id);
  const isSoldOut = product.availability === 'sold_out' || product.stock <= 0;
  const displayPrice =
    product.salePriceEgp != null && product.salePriceEgp < product.priceEgp
      ? product.salePriceEgp
      : product.priceEgp;

  const handleToggleWishlist = async () => {
    const added = toggleWishlistLocal(product.id);
    if (authUser) {
      try {
        await toggleWishlistFirestore(product.id, added);
      } catch {
        // Keep optimistic local wishlist state
      }
    }
  };

  return (
    <motion.article
      whileHover={{ y: -3 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="group rounded-2xl overflow-hidden bg-white dark:bg-[#191816] border border-[#E4E2DC]/90 dark:border-[#2D2B27] shadow-[0_2px_12px_-4px_rgba(20,20,19,0.05)] hover:shadow-[0_12px_28px_-8px_rgba(20,20,19,0.1)] dark:hover:shadow-[0_14px_30px_-8px_rgba(0,0,0,0.65)] hover:border-[#D3CEC4] dark:hover:border-[#423E37] flex flex-col transition-all duration-300"
    >
      {/* 4:3 Image Container */}
      <div className="relative aspect-[4/3] overflow-hidden bg-[#F1F0EC] dark:bg-[#22211E]">
        <Link to={`/products/${product.slug}`} className="block w-full h-full">
          <BrandImage
            src={product.imageUrl}
            alt={`${product.name} — ${product.collectionName}`}
            title={product.name}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </Link>

        {/* Quick action controls */}
        <div className="absolute top-3 right-3 rtl:right-auto rtl:left-3 flex items-center gap-1.5">
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={handleToggleWishlist}
            aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
            className={`w-9 h-9 rounded-xl flex items-center justify-center bg-white/90 dark:bg-[#191816]/90 backdrop-blur-xs border border-[#E4E2DC] dark:border-[#2D2B27] shadow-xs transition-colors cursor-pointer ${
              isWishlisted
                ? 'text-[#7A5C38] dark:text-[#C49A6C]'
                : 'text-[#5C5A55] dark:text-[#ABA69D] hover:text-[#141413] dark:hover:text-[#F4F1EA]'
            }`}
          >
            <Heart className="w-4 h-4" fill={isWishlisted ? 'currentColor' : 'none'} strokeWidth={1.6} />
          </motion.button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => setQuickViewProduct(product)}
            aria-label={`${t.quickView} ${product.name}`}
            className="w-9 h-9 rounded-xl flex items-center justify-center bg-white/90 dark:bg-[#191816]/90 backdrop-blur-xs border border-[#E4E2DC] dark:border-[#2D2B27] shadow-xs text-[#5C5A55] dark:text-[#ABA69D] hover:text-[#141413] dark:hover:text-[#F4F1EA] transition-colors cursor-pointer"
          >
            <Eye className="w-4 h-4" strokeWidth={1.6} />
          </motion.button>
        </div>
      </div>

      {/* Uniform Card Body */}
      <div className="p-5 flex flex-col flex-1 justify-between gap-4">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-[#5C5A55] dark:text-[#ABA69D] mb-1.5">
            <span className="truncate">
              {product.collectionName} · {product.scentFamily}
            </span>
            {isSoldOut ? (
              <span className="text-[#8B3A2B] dark:text-[#E5988B] font-medium shrink-0">
                {t.soldOut}
              </span>
            ) : product.availability === 'limited' ? (
              <span className="text-[#7A5C38] dark:text-[#C49A6C] font-medium shrink-0">
                {t.limited}
              </span>
            ) : null}
          </div>

          <Link to={`/products/${product.slug}`} className="block">
            <h3 className="text-base font-semibold text-[#141413] dark:text-[#F4F1EA] group-hover:text-[#7A5C38] dark:group-hover:text-[#C49A6C] transition-colors leading-snug">
              {product.name}
            </h3>
          </Link>

          <p className="text-xs text-[#5C5A55] dark:text-[#ABA69D] mt-1 line-clamp-2 leading-relaxed">
            {product.shortDescription}
          </p>
        </div>

        <div className="pt-3 border-t border-[#E4E2DC] dark:border-[#2D2B27] flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-[15px] font-semibold text-[#141413] dark:text-[#F4F1EA]">
              {formatPrice(displayPrice)}
            </span>
            {product.salePriceEgp != null && product.salePriceEgp < product.priceEgp && (
              <span className="text-xs text-[#8E8A82] line-through">
                {formatPrice(product.priceEgp)}
              </span>
            )}
          </div>

          <motion.button
            type="button"
            whileTap={isSoldOut ? undefined : { scale: 0.96 }}
            disabled={isSoldOut}
            onClick={() => addToCart(product, 1)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium tracking-wide bg-[#141413] dark:bg-[#F4F1EA] text-white dark:text-[#141413] shadow-2xs hover:bg-[#7A5C38] dark:hover:bg-[#C49A6C] transition-colors disabled:bg-[#E4E2DC] dark:disabled:bg-[#2D2B27] disabled:text-[#8E8A82] disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.6} />
            <span>{isSoldOut ? t.unavailable : t.addToBag}</span>
          </motion.button>
        </div>
      </div>
    </motion.article>
  );
}
