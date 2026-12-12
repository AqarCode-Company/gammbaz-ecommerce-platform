import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../../store/useStore.ts';
import { BrandImage } from '../common/BrandImage.tsx';

export function QuickViewModal() {
  const product = useStore((s) => s.quickViewProduct);
  const setQuickViewProduct = useStore((s) => s.setQuickViewProduct);
  const addToCart = useStore((s) => s.addToCart);
  const [qty, setQty] = useState(1);

  if (!product) return null;

  const isSoldOut = product.availability === 'sold_out' || product.stock <= 0;
  const price =
    product.salePriceEgp != null && product.salePriceEgp < product.priceEgp
      ? product.salePriceEgp
      : product.priceEgp;

  const handleClose = () => {
    setQty(1);
    setQuickViewProduct(null);
  };

  const handleAdd = () => {
    addToCart(product, qty);
    handleClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
    >
      <div className="relative bg-white border border-[#E4E2DC] max-w-3xl w-full grid grid-cols-1 md:grid-cols-2 overflow-hidden shadow-xl">
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close quick view"
          className="absolute top-4 right-4 z-10 w-9 h-9 flex items-center justify-center bg-white border border-[#E4E2DC] text-[#141413] hover:bg-[#F1F0EC] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="aspect-[4/3] md:aspect-auto md:h-full bg-[#F1F0EC]">
          <BrandImage
            src={product.imageUrl}
            alt={product.name}
            title={product.name}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="text-xs text-[#5C5A55]">
              {product.collectionName} · {product.scentFamily} · {product.volume}
            </div>
            <h2 className="font-display text-3xl text-[#141413] leading-tight">
              {product.name}
            </h2>
            <p className="text-lg font-semibold text-[#141413] tabular-nums">
              EGP {price.toLocaleString()}
            </p>
            <p className="text-sm text-[#5C5A55] leading-relaxed">{product.description}</p>

            {(product.notesTop.length > 0 || product.notesHeart.length > 0) && (
              <div className="pt-3 border-t border-[#E4E2DC] space-y-1.5 text-xs text-[#5C5A55]">
                <p>
                  <strong className="text-[#141413] font-medium">Top:</strong>{' '}
                  {product.notesTop.join(', ')}
                </p>
                <p>
                  <strong className="text-[#141413] font-medium">Heart:</strong>{' '}
                  {product.notesHeart.join(', ')}
                </p>
                <p>
                  <strong className="text-[#141413] font-medium">Base:</strong>{' '}
                  {product.notesBase.join(', ')}
                </p>
              </div>
            )}
          </div>

          <div className="space-y-3 pt-4 border-t border-[#E4E2DC]">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center border border-[#E4E2DC]">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-10 h-10 flex items-center justify-center text-[#141413] hover:bg-[#F1F0EC] cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-10 text-center text-sm font-medium tabular-nums">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(Math.max(1, product.stock), q + 1))}
                  aria-label="Increase quantity"
                  className="w-10 h-10 flex items-center justify-center text-[#141413] hover:bg-[#F1F0EC] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                disabled={isSoldOut}
                onClick={handleAdd}
                className="flex-1 h-10 inline-flex items-center justify-center gap-2 bg-[#141413] text-white text-xs font-medium uppercase tracking-wider hover:bg-[#7A5C38] transition-colors disabled:bg-[#E4E2DC] disabled:text-[#8E8A82] cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>{isSoldOut ? 'Sold Out' : 'Add to Bag'}</span>
              </button>
            </div>

            <Link
              to={`/products/${product.slug}`}
              onClick={handleClose}
              className="block text-center text-xs text-[#5C5A55] hover:text-[#141413] underline underline-offset-4 py-1"
            >
              View Full Product Details &amp; Reviews
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
