import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Heart, Minus, Plus, ShoppingBag, Star, ZoomIn } from 'lucide-react';
import { useStore } from '../store/useStore.ts';
import {
  fetchProductReviews,
  submitProductReview,
  toggleWishlistFirestore,
} from '../services/storefrontService.ts';
import { signInWithGoogle } from '../lib/firebase.ts';
import { useFormatPrice } from '../lib/currency.ts';
import type { ReviewRecord } from '../types/ecommerce.ts';
import { BrandImage } from '../components/common/BrandImage.tsx';
import { ProductCard } from '../components/product/ProductCard.tsx';
import { BurnAndRoomCalculator } from '../components/product/BurnAndRoomCalculator.tsx';
import { Accordion, Button, Modal } from '../components/ui/index.ts';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const products = useStore((s) => s.products);
  const addToCart = useStore((s) => s.addToCart);
  const wishlistIds = useStore((s) => s.wishlistIds);
  const toggleWishlistLocal = useStore((s) => s.toggleWishlistLocal);
  const authUser = useStore((s) => s.authUser);
  const siteSettings = useStore((s) => s.siteSettings);
  const { formatPrice } = useFormatPrice();

  const product = products.find((p) => p.slug === slug);

  const [qty, setQty] = useState(1);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewFeedback, setReviewFeedback] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    setQty(1);
    if (product) {
      fetchProductReviews(product.id).then(setReviews);
    }
  }, [product?.id]);

  if (!product) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-24 text-center space-y-4">
        <h1 className="font-display text-4xl text-[#141413] dark:text-[#F4F1EA]">
          Product not found
        </h1>
        <Link
          to="/shop"
          className="inline-block px-6 py-3 rounded-xl bg-[#141413] dark:bg-[#F4F1EA] text-white dark:text-[#141413] text-xs font-medium uppercase tracking-wider"
        >
          Return to Shop
        </Link>
      </div>
    );
  }

  const isSoldOut = product.availability === 'sold_out' || product.stock <= 0;
  const isWishlisted = wishlistIds.includes(product.id);
  const price =
    product.salePriceEgp != null && product.salePriceEgp < product.priceEgp
      ? product.salePriceEgp
      : product.priceEgp;

  const related = products
    .filter(
      (p) =>
        p.published &&
        p.id !== product.id &&
        (p.collectionSlug === product.collectionSlug || p.scentFamily === product.scentFamily),
    )
    .slice(0, 3);

  const handleToggleWishlist = async () => {
    const added = toggleWishlistLocal(product.id);
    if (authUser) {
      try {
        await toggleWishlistFirestore(product.id, added);
      } catch {
        // Ignore silent sync error
      }
    }
  };

  const handleReviewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!authUser) {
      try {
        await signInWithGoogle();
      } catch {
        setReviewFeedback('Sign-in was cancelled.');
      }
      return;
    }
    if (comment.trim().length < 4) {
      setReviewFeedback('Please write at least 4 characters for your review.');
      return;
    }
    setSubmittingReview(true);
    setReviewFeedback('');
    try {
      const created = await submitProductReview({
        productId: product.id,
        authorName: authUser.displayName || 'GAMMBAZ Customer',
        rating,
        comment: comment.trim(),
      });
      setReviews((prev) => [created, ...prev]);
      setComment('');
      setReviewFeedback('Thank you. Your review has been published.');
    } catch (err) {
      setReviewFeedback(err instanceof Error ? err.message : 'Unable to save review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-10 lg:py-16 space-y-20">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-xs text-[#5C5A55] dark:text-[#ABA69D] flex flex-wrap items-center gap-x-2 gap-y-1">
        <Link to="/" className="hover:text-[#141413] dark:hover:text-[#F4F1EA]">Home</Link>
        <span aria-hidden="true">/</span>
        <Link to={`/collections/${product.collectionSlug}`} className="hover:text-[#141413] dark:hover:text-[#F4F1EA]">
          {product.collectionName}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-[#141413] dark:text-[#F4F1EA]">{product.name}</span>
      </nav>

      {/* Contiguous Purchase Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        <div className="lg:col-span-6 lg:sticky lg:top-24">
          <div className="relative aspect-[4/3] rounded-2xl bg-[#F1F0EC] dark:bg-[#22211E] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-[0_8px_28px_-10px_rgba(20,20,19,0.08)] dark:shadow-[0_12px_32px_-10px_rgba(0,0,0,0.55)] overflow-hidden">
            <BrandImage
              src={product.imageUrl}
              alt={product.name}
              title={product.name}
              eager
              className="w-full h-full object-cover"
            />
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              aria-label="Zoom product image"
              className="absolute bottom-4 right-4 rtl:right-auto rtl:left-4 w-10 h-10 rounded-xl bg-white/90 dark:bg-[#191816]/90 backdrop-blur-xs border border-[#E4E2DC] dark:border-[#2D2B27] shadow-xs flex items-center justify-center text-[#141413] dark:text-[#F4F1EA] hover:bg-[#141413] hover:text-white dark:hover:bg-[#C49A6C] dark:hover:text-[#141413] transition-colors cursor-pointer"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-6 min-w-0">
          <div className="space-y-3 pb-6 border-b border-[#E4E2DC] dark:border-[#2D2B27]">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-[#5C5A55] dark:text-[#ABA69D]">
              <span>
                {product.collectionName} · {product.scentFamily} · {product.volume}
              </span>
              <span className="font-mono text-[11px]">{product.sku}</span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl text-[#141413] dark:text-[#F4F1EA] leading-tight">
              {product.name}
            </h1>

            <div className="flex flex-wrap items-baseline gap-4 pt-1 tabular-nums">
              <span className="text-2xl font-semibold text-[#141413] dark:text-[#F4F1EA]">
                {formatPrice(price)}
              </span>
              {product.salePriceEgp != null && product.salePriceEgp < product.priceEgp && (
                <span className="text-sm text-[#8E8A82] line-through">
                  {formatPrice(product.priceEgp)}
                </span>
              )}
              {isSoldOut ? (
                <span className="text-xs font-medium text-[#8B3A2B] dark:text-[#E5988B]">
                  Currently Sold Out
                </span>
              ) : (
                <span className="text-xs text-[#5C5A55] dark:text-[#ABA69D]">
                  In Stock ({product.stock} available)
                </span>
              )}
            </div>
          </div>

          <p className="text-[15px] text-[#5C5A55] dark:text-[#ABA69D] leading-relaxed">
            {product.description}
          </p>

          {/* Fragrance Notes Pyramid */}
          <div className="rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-2xs p-5 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-[#141413] dark:text-[#F4F1EA]">
              Fragrance Notes &amp; Vessel
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <p className="text-[#8E8A82] uppercase tracking-wider mb-1">Top</p>
                <p className="text-[#141413] dark:text-[#F4F1EA] font-medium">
                  {product.notesTop.join(', ')}
                </p>
              </div>
              <div>
                <p className="text-[#8E8A82] uppercase tracking-wider mb-1">Heart</p>
                <p className="text-[#141413] dark:text-[#F4F1EA] font-medium">
                  {product.notesHeart.join(', ')}
                </p>
              </div>
              <div>
                <p className="text-[#8E8A82] uppercase tracking-wider mb-1">Base</p>
                <p className="text-[#141413] dark:text-[#F4F1EA] font-medium">
                  {product.notesBase.join(', ')}
                </p>
              </div>
            </div>
            <div className="pt-3 border-t border-[#E4E2DC] dark:border-[#2D2B27] flex flex-wrap gap-x-6 gap-y-1 text-xs text-[#5C5A55] dark:text-[#ABA69D]">
              <span>Burn time: {product.burnTime}</span>
              <span>·</span>
              <span>{product.waxType}</span>
            </div>
          </div>

          {/* Quantity & Add to Bag */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 pt-2">
            <div className="inline-flex items-center rounded-xl overflow-hidden border border-[#E4E2DC] dark:border-[#2D2B27] bg-white dark:bg-[#191816] shrink-0">
              <button
                type="button"
                disabled={isSoldOut}
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="w-10 sm:w-12 h-12 flex items-center justify-center text-[#141413] dark:text-[#F4F1EA] hover:bg-[#F1F0EC] dark:hover:bg-[#22211E] disabled:opacity-40 cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-10 sm:w-12 text-center text-sm font-medium tabular-nums text-[#141413] dark:text-[#F4F1EA]">
                {qty}
              </span>
              <button
                type="button"
                disabled={isSoldOut}
                onClick={() => setQty((q) => Math.min(Math.max(1, product.stock), q + 1))}
                aria-label="Increase quantity"
                className="w-10 sm:w-12 h-12 flex items-center justify-center text-[#141413] dark:text-[#F4F1EA] hover:bg-[#F1F0EC] dark:hover:bg-[#22211E] disabled:opacity-40 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <Button
              disabled={isSoldOut}
              onClick={() => addToCart(product, qty)}
              className="flex-1 min-w-[140px] h-12"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{isSoldOut ? 'Sold Out' : 'Add to Bag'}</span>
            </Button>

            <button
              type="button"
              onClick={handleToggleWishlist}
              aria-label="Save to wishlist"
              className={`w-12 h-12 shrink-0 rounded-xl border border-[#E4E2DC] dark:border-[#2D2B27] bg-white dark:bg-[#191816] flex items-center justify-center hover:border-[#7A5C38] dark:hover:border-[#C49A6C] transition-colors cursor-pointer ${
                isWishlisted
                  ? 'text-[#7A5C38] dark:text-[#C49A6C]'
                  : 'text-[#5C5A55] dark:text-[#ABA69D] hover:text-[#141413] dark:hover:text-[#F4F1EA]'
              }`}
            >
              <Heart className="w-4 h-4" fill={isWishlisted ? 'currentColor' : 'none'} />
            </button>
          </div>

          <Accordion
            defaultOpenId="care"
            items={[
              {
                id: 'care',
                title: 'Candle Care & Soy Balm Ritual',
                content:
                  'Trim the cotton wick to 1/4 inch before every lighting. On your first burn, allow the wax pool to reach the jar edges to prevent tunneling. Once extinguished and comfortably warm, a drop of melted pure soy wax can be smoothed onto dry hands as a moisturizing balm.',
              },
              {
                id: 'shipping',
                title: `Delivery & ${siteSettings.returnWindowDays}-Day Returns`,
                content: `Standard delivery takes ${siteSettings.deliveryEstimate}. Complimentary shipping applies on orders over ${formatPrice(siteSettings.freeShippingThresholdEgp)}. Unused candles in original packaging may be returned within ${siteSettings.returnWindowDays} days.`,
              },
            ]}
          />
        </div>
      </div>

      {/* Candle Burn-Time & Room-Size Calculator */}
      <BurnAndRoomCalculator
        product={product}
        currentQty={qty}
        onApplyQty={(recommended) => setQty(Math.min(Math.max(1, product.stock), recommended))}
      />

      {/* Customer Reviews */}
      <section className="pt-12 border-t border-[#E4E2DC] dark:border-[#2D2B27] grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-4">
          <h2 className="font-display text-3xl text-[#141413] dark:text-[#F4F1EA]">
            Customer Reflections
          </h2>
          <p className="text-sm text-[#5C5A55] dark:text-[#ABA69D] leading-relaxed">
            Genuine notes shared by verified GAMMBAZ customers. Share your experience with {product.name}.
          </p>

          <form
            onSubmit={handleReviewSubmit}
            className="rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-2xs p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-[#141413] dark:text-[#F4F1EA]">
                Your Rating
              </span>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    aria-label={`Rate ${star} stars`}
                    className="p-0.5 text-[#7A5C38] dark:text-[#C49A6C] cursor-pointer"
                  >
                    <Star className="w-4 h-4" fill={star <= rating ? 'currentColor' : 'none'} />
                  </button>
                ))}
              </div>
            </div>

            <textarea
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={
                authUser
                  ? 'Describe how this scent fills your space...'
                  : 'Sign in with Google to share a verified review'
              }
              className="w-full rounded-xl bg-[#F8F8F6] dark:bg-[#111110] border border-[#E4E2DC] dark:border-[#2D2B27] p-3 text-sm text-[#141413] dark:text-[#F4F1EA] placeholder:text-[#8E8A82] focus:outline-none focus:border-[#7A5C38] dark:focus:border-[#C49A6C] focus:ring-2 focus:ring-[#7A5C38]/15 dark:focus:ring-[#C49A6C]/20 transition-all"
            />

            <Button type="submit" disabled={submittingReview} className="w-full">
              {authUser
                ? submittingReview
                  ? 'Publishing...'
                  : 'Publish Review'
                : 'Sign In with Google to Review'}
            </Button>

            {reviewFeedback && (
              <p className="text-xs text-[#5C5A55] dark:text-[#ABA69D]">{reviewFeedback}</p>
            )}
          </form>
        </div>

        <div className="lg:col-span-7 space-y-4">
          {reviews.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] p-8 text-center">
              <p className="text-sm text-[#5C5A55] dark:text-[#ABA69D]">
                No customer reviews yet for {product.name}. Be the first to share a note.
              </p>
            </div>
          ) : (
            reviews.map((rev) => (
              <article
                key={rev.id}
                className="rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-2xs p-6 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#141413] dark:text-[#F4F1EA]">
                    {rev.authorName}
                  </span>
                  <div className="flex items-center gap-0.5 text-[#7A5C38] dark:text-[#C49A6C]">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="w-3.5 h-3.5" fill="currentColor" />
                    ))}
                  </div>
                </div>
                <p className="text-sm text-[#5C5A55] dark:text-[#ABA69D] leading-relaxed">
                  {rev.comment}
                </p>
                <p className="text-[11px] text-[#8E8A82]">
                  {new Date(rev.createdAtIso).toLocaleDateString()}
                </p>
              </article>
            ))
          )}
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="pt-12 border-t border-[#E4E2DC] dark:border-[#2D2B27] space-y-8">
          <h2 className="font-display text-3xl text-[#141413] dark:text-[#F4F1EA]">
            You May Also Love
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Animated Zoom Lightbox */}
      <Modal
        open={zoomOpen}
        onClose={() => setZoomOpen(false)}
        ariaLabel={product.name}
        maxWidthClass="max-w-4xl"
      >
        <div className="bg-[#F1F0EC] dark:bg-[#111110] p-4 flex items-center justify-center">
          <img
            src={product.imageUrl}
            alt={product.name}
            referrerPolicy="no-referrer"
            className="max-h-[82vh] max-w-full rounded-xl object-contain"
          />
        </div>
      </Modal>
    </div>
  );
}
