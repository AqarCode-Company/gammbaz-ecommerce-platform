import { Link } from 'react-router-dom';
import { Eye, Heart, ShoppingBag } from 'lucide-react';
import type { Product } from '../../types/ecommerce.ts';
import { useStore } from '../../store/useStore.ts';
import { toggleWishlistFirestore } from '../../services/storefrontService.ts';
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
    <article className="group bg-white border border-[#E4E2DC] flex flex-col transition-transform duration-200 hover:-translate-y-0.5">
      {/* 4:3 Image Container */}
      <div className="relative aspect-[4/3] overflow-hidden bg-[#F1F0EC]">
        <Link to={`/products/${product.slug}`} className="block w-full h-full">
          <BrandImage
            src={product.imageUrl}
            alt={`${product.name} — ${product.collectionName}`}
            title={product.name}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </Link>

        {/* Quick action controls on hover/focus */}
        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleToggleWishlist}
            aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
            className={`w-9 h-9 flex items-center justify-center bg-white/95 border border-[#E4E2DC] transition-colors cursor-pointer ${
              isWishlisted ? 'text-[#7A5C38]' : 'text-[#5C5A55] hover:text-[#141413]'
            }`}
          >
            <Heart className="w-4 h-4" fill={isWishlisted ? 'currentColor' : 'none'} strokeWidth={1.6} />
          </button>
          <button
            type="button"
            onClick={() => setQuickViewProduct(product)}
            aria-label={`Quick view ${product.name}`}
            className="w-9 h-9 flex items-center justify-center bg-white/95 border border-[#E4E2DC] text-[#5C5A55] hover:text-[#141413] transition-colors cursor-pointer"
          >
            <Eye className="w-4 h-4" strokeWidth={1.6} />
          </button>
        </div>
      </div>

      {/* Uniform Card Body */}
      <div className="p-5 flex flex-col flex-1 justify-between gap-4">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-[#5C5A55] mb-1.5">
            <span className="truncate">
              {product.collectionName} · {product.scentFamily}
            </span>
            {isSoldOut ? (
              <span className="text-[#8B3A2B] font-medium shrink-0">Sold Out</span>
            ) : product.availability === 'limited' ? (
              <span className="text-[#7A5C38] font-medium shrink-0">Limited</span>
            ) : null}
          </div>

          <Link to={`/products/${product.slug}`} className="block">
            <h3 className="text-base font-semibold text-[#141413] group-hover:text-[#7A5C38] transition-colors leading-snug">
              {product.name}
            </h3>
          </Link>

          <p className="text-xs text-[#5C5A55] mt-1 line-clamp-2 leading-relaxed">
            {product.shortDescription}
          </p>
        </div>

        <div className="pt-3 border-t border-[#E4E2DC] flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-[15px] font-semibold text-[#141413]">
              EGP {displayPrice.toLocaleString()}
            </span>
            {product.salePriceEgp != null && product.salePriceEgp < product.priceEgp && (
              <span className="text-xs text-[#8E8A82] line-through">
                EGP {product.priceEgp.toLocaleString()}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={isSoldOut}
            onClick={() => addToCart(product, 1)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium tracking-wide bg-[#141413] text-white hover:bg-[#7A5C38] transition-colors disabled:bg-[#E4E2DC] disabled:text-[#8E8A82] disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.6} />
            <span>{isSoldOut ? 'Unavailable' : 'Add to Bag'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
