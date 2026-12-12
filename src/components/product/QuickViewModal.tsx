import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, ShoppingBag } from 'lucide-react';
import { useStore } from '../../store/useStore.ts';
import { useFormatPrice } from '../../lib/currency.ts';
import { BrandImage } from '../common/BrandImage.tsx';
import { Modal } from '../ui/Modal.tsx';
import { Button } from '../ui/Button.tsx';

export function QuickViewModal() {
  const product = useStore((s) => s.quickViewProduct);
  const setQuickViewProduct = useStore((s) => s.setQuickViewProduct);
  const addToCart = useStore((s) => s.addToCart);
  const { formatPrice } = useFormatPrice();
  const [qty, setQty] = useState(1);

  const isSoldOut = product ? product.availability === 'sold_out' || product.stock <= 0 : false;
  const price = product
    ? product.salePriceEgp != null && product.salePriceEgp < product.priceEgp
      ? product.salePriceEgp
      : product.priceEgp
    : 0;

  const handleClose = () => {
    setQty(1);
    setQuickViewProduct(null);
  };

  const handleAdd = () => {
    if (!product) return;
    addToCart(product, qty);
    handleClose();
  };

  return (
    <Modal
      open={Boolean(product)}
      onClose={handleClose}
      ariaLabel={product?.name || 'Quick View'}
      maxWidthClass="max-w-3xl"
    >
      {product && (
        <div className="grid grid-cols-1 md:grid-cols-2">
          <div className="aspect-[4/3] md:aspect-auto md:h-full bg-[#F1F0EC] dark:bg-[#22211E]">
            <BrandImage
              src={product.imageUrl}
              alt={product.name}
              title={product.name}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="text-xs text-[#5C5A55] dark:text-[#ABA69D]">
                {product.collectionName} · {product.scentFamily} · {product.volume}
              </div>
              <h2 className="font-display text-3xl text-[#141413] dark:text-[#F4F1EA] leading-tight">
                {product.name}
              </h2>
              <p className="text-lg font-semibold text-[#141413] dark:text-[#F4F1EA] tabular-nums">
                {formatPrice(price)}
              </p>
              <p className="text-sm text-[#5C5A55] dark:text-[#ABA69D] leading-relaxed">
                {product.description}
              </p>

              {(product.notesTop.length > 0 || product.notesHeart.length > 0) && (
                <div className="pt-3 border-t border-[#E4E2DC] dark:border-[#2D2B27] space-y-1.5 text-xs text-[#5C5A55] dark:text-[#ABA69D]">
                  <p>
                    <strong className="text-[#141413] dark:text-[#F4F1EA] font-medium">Top:</strong>{' '}
                    {product.notesTop.join(', ')}
                  </p>
                  <p>
                    <strong className="text-[#141413] dark:text-[#F4F1EA] font-medium">Heart:</strong>{' '}
                    {product.notesHeart.join(', ')}
                  </p>
                  <p>
                    <strong className="text-[#141413] dark:text-[#F4F1EA] font-medium">Base:</strong>{' '}
                    {product.notesBase.join(', ')}
                  </p>
                </div>
              )}
            </div>

            <div className="space-y-3 pt-4 border-t border-[#E4E2DC] dark:border-[#2D2B27]">
              <div className="flex items-center gap-3">
                <div className="inline-flex items-center rounded-xl overflow-hidden border border-[#E4E2DC] dark:border-[#2D2B27]">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="w-10 h-10 flex items-center justify-center text-[#141413] dark:text-[#F4F1EA] hover:bg-[#F1F0EC] dark:hover:bg-[#22211E] cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-10 text-center text-sm font-medium tabular-nums text-[#141413] dark:text-[#F4F1EA]">
                    {qty}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(Math.max(1, product.stock), q + 1))}
                    aria-label="Increase quantity"
                    className="w-10 h-10 flex items-center justify-center text-[#141413] dark:text-[#F4F1EA] hover:bg-[#F1F0EC] dark:hover:bg-[#22211E] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <Button
                  disabled={isSoldOut}
                  onClick={handleAdd}
                  className="flex-1 h-10"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>{isSoldOut ? 'Sold Out' : 'Add to Bag'}</span>
                </Button>
              </div>

              <Link
                to={`/products/${product.slug}`}
                onClick={handleClose}
                className="block text-center text-xs text-[#5C5A55] dark:text-[#ABA69D] hover:text-[#141413] dark:hover:text-[#F4F1EA] underline underline-offset-4 py-1"
              >
                View Full Product Details &amp; Reviews
              </Link>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
