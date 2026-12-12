import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronDown, Heart, Minus, Plus, ShoppingBag, Star, ZoomIn, X } from 'lucide-react';
import { useStore } from '../store/useStore.ts';
import {
  fetchProductReviews,
  submitProductReview,
  toggleWishlistFirestore,
} from '../services/storefrontService.ts';
import { signInWithGoogle } from '../lib/firebase.ts';
import type { ReviewRecord } from '../types/ecommerce.ts';
import { BrandImage } from '../components/common/BrandImage.tsx';
import { ProductCard } from '../components/product/ProductCard.tsx';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const products = useStore((s) => s.products);
  const addToCart = useStore((s) => s.addToCart);
  const wishlistIds = useStore((s) => s.wishlistIds);
  const toggleWishlistLocal = useStore((s) => s.toggleWishlistLocal);
  const authUser = useStore((s) => s.authUser);
  const siteSettings = useStore((s) => s.siteSettings);

  const product = products.find((p) => p.slug === slug);

  const [qty, setQty] = useState(1);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [openAccordion, setOpenAccordion] = useState<'shipping' | 'care' | null>('care');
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
        <h1 className="font-display text-4xl text-[#141413]">Product not found</h1>
        <Link
          to="/shop"
          className="inline-block px-6 py-3 bg-[#141413] text-white text-xs font-medium uppercase tracking-wider"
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
      <nav aria-label="Breadcrumb" className="text-xs text-[#5C5A55] flex items-center gap-2">
        <Link to="/" className="hover:text-[#141413]">Home</Link>
        <span aria-hidden="true">/</span>
        <Link to={`/collections/${product.collectionSlug}`} className="hover:text-[#141413]">
          {product.collectionName}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-[#141413]">{product.name}</span>
      </nav>

      {/* Contiguous Purchase Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Sticky Left Gallery */}
        <div className="lg:col-span-6 lg:sticky lg:top-24">
          <div className="relative aspect-[4/3] bg-[#F1F0EC] border border-[#E4E2DC] overflow-hidden">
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
              className="absolute bottom-4 right-4 w-10 h-10 bg-white/95 border border-[#E4E2DC] flex items-center justify-center text-[#141413] hover:bg-[#141413] hover:text-white transition-colors cursor-pointer"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Right Purchase Column */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-3 pb-6 border-b border-[#E4E2DC]">
            <div className="flex items-center justify-between gap-4 text-xs text-[#5C5A55]">
              <span>
                {product.collectionName} · {product.scentFamily} · {product.volume}
              </span>
              <span className="font-mono text-[11px]">{product.sku}</span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl text-[#141413] leading-tight">
              {product.name}
            </h1>

            <div className="flex items-baseline gap-4 pt-1 tabular-nums">
              <span className="text-2xl font-semibold text-[#141413]">
                EGP {price.toLocaleString()}
              </span>
              {isSoldOut ? (
                <span className="text-xs font-medium text-[#8B3A2B]">Currently Sold Out</span>
              ) : (
                <span className="text-xs text-[#5C5A55]">
                  In Stock ({product.stock} available)
                </span>
              )}
            </div>
          </div>

          <p className="text-[15px] text-[#5C5A55] leading-relaxed">{product.description}</p>

          {/* Fragrance Notes Pyramid */}
          <div className="bg-white border border-[#E4E2DC] p-5 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-[#141413]">
              Fragrance Notes &amp; Vessel
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <p className="text-[#8E8A82] uppercase tracking-wider mb-1">Top</p>
                <p className="text-[#141413] font-medium">{product.notesTop.join(', ')}</p>
              </div>
              <div>
                <p className="text-[#8E8A82] uppercase tracking-wider mb-1">Heart</p>
                <p className="text-[#141413] font-medium">{product.notesHeart.join(', ')}</p>
              </div>
              <div>
                <p className="text-[#8E8A82] uppercase tracking-wider mb-1">Base</p>
                <p className="text-[#141413] font-medium">{product.notesBase.join(', ')}</p>
              </div>
            </div>
            <div className="pt-3 border-t border-[#E4E2DC] flex flex-wrap gap-x-6 gap-y-1 text-xs text-[#5C5A55]">
              <span>Burn time: {product.burnTime}</span>
              <span>·</span>
              <span>{product.waxType}</span>
            </div>
          </div>

          {/* Quantity & Add to Bag */}
          <div className="flex items-center gap-3 pt-2">
            <div className="inline-flex items-center border border-[#E4E2DC] bg-white">
              <button
                type="button"
                disabled={isSoldOut}
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="w-12 h-12 flex items-center justify-center text-[#141413] hover:bg-[#F1F0EC] disabled:opacity-40 cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-12 text-center text-sm font-medium tabular-nums">{qty}</span>
              <button
                type="button"
                disabled={isSoldOut}
                onClick={() => setQty((q) => Math.min(Math.max(1, product.stock), q + 1))}
                aria-label="Increase quantity"
                className="w-12 h-12 flex items-center justify-center text-[#141413] hover:bg-[#F1F0EC] disabled:opacity-40 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={isSoldOut}
              onClick={() => addToCart(product, qty)}
              className="flex-1 h-12 inline-flex items-center justify-center gap-2 bg-[#141413] text-white text-xs font-medium uppercase tracking-wider hover:bg-[#7A5C38] transition-colors disabled:bg-[#E4E2DC] disabled:text-[#8E8A82] disabled:cursor-not-allowed cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{isSoldOut ? 'Sold Out' : 'Add to Bag'}</span>
            </button>

            <button
              type="button"
              onClick={handleToggleWishlist}
              aria-label="Save to wishlist"
              className={`w-12 h-12 border border-[#E4E2DC] bg-white flex items-center justify-center transition-colors cursor-pointer ${
                isWishlisted ? 'text-[#7A5C38]' : 'text-[#5C5A55] hover:text-[#141413]'
              }`}
            >
              <Heart className="w-4 h-4" fill={isWishlisted ? 'currentColor' : 'none'} />
            </button>
          </div>

          {/* Care & Shipping Accordions */}
          <div className="border-t border-[#E4E2DC] divide-y divide-[#E4E2DC]">
            <div>
              <button
                type="button"
                onClick={() => setOpenAccordion(openAccordion === 'care' ? null : 'care')}
                className="w-full py-4 flex items-center justify-between text-left text-sm font-medium text-[#141413] cursor-pointer"
              >
                <span>Candle Care &amp; Soy Balm Ritual</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${
                    openAccordion === 'care' ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {openAccordion === 'care' && (
                <p className="pb-4 text-sm text-[#5C5A55] leading-relaxed">
                  Trim the cotton wick to 1/4 inch before every lighting. On your first burn, allow the wax pool to reach the jar edges to prevent tunneling. Once extinguished and comfortably warm, a drop of melted pure soy wax can be smoothed onto dry hands as a moisturizing balm.
                </p>
              )}
            </div>

            <div>
              <button
                type="button"
                onClick={() => setOpenAccordion(openAccordion === 'shipping' ? null : 'shipping')}
                className="w-full py-4 flex items-center justify-between text-left text-sm font-medium text-[#141413] cursor-pointer"
              >
                <span>Delivery &amp; {siteSettings.returnWindowDays}-Day Returns</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${
                    openAccordion === 'shipping' ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {openAccordion === 'shipping' && (
                <p className="pb-4 text-sm text-[#5C5A55] leading-relaxed">
                  Standard delivery takes {siteSettings.deliveryEstimate}. Complimentary shipping applies on orders over EGP {siteSettings.freeShippingThresholdEgp.toLocaleString()}. Unused candles in original packaging may be returned within {siteSettings.returnWindowDays} days.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Customer Reviews (Never fabricated — real Firestore records only) */}
      <section className="pt-12 border-t border-[#E4E2DC] grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-4">
          <h2 className="font-display text-3xl text-[#141413]">Customer Reflections</h2>
          <p className="text-sm text-[#5C5A55] leading-relaxed">
            Genuine notes shared by verified GAMMBAZ customers. Share your experience with {product.name}.
          </p>

          <form onSubmit={handleReviewSubmit} className="bg-white border border-[#E4E2DC] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-[#141413]">
                Your Rating
              </span>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    aria-label={`Rate ${star} stars`}
                    className="p-0.5 text-[#7A5C38] cursor-pointer"
                  >
                    <Star
                      className="w-4 h-4"
                      fill={star <= rating ? 'currentColor' : 'none'}
                    />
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
              className="w-full bg-[#F8F8F6] border border-[#E4E2DC] p-3 text-sm text-[#141413] placeholder:text-[#8E8A82] focus:outline-none focus:border-[#7A5C38]"
            />

            <button
              type="submit"
              disabled={submittingReview}
              className="w-full py-2.5 bg-[#141413] text-white text-xs font-medium uppercase tracking-wider hover:bg-[#7A5C38] transition-colors cursor-pointer"
            >
              {authUser
                ? submittingReview
                  ? 'Publishing...'
                  : 'Publish Review'
                : 'Sign In with Google to Review'}
            </button>

            {reviewFeedback && (
              <p className="text-xs text-[#5C5A55]">{reviewFeedback}</p>
            )}
          </form>
        </div>

        <div className="lg:col-span-7 space-y-4">
          {reviews.length === 0 ? (
            <div className="bg-white border border-[#E4E2DC] p-8 text-center">
              <p className="text-sm text-[#5C5A55]">
                No customer reviews yet for {product.name}. Be the first to share a note.
              </p>
            </div>
          ) : (
            reviews.map((rev) => (
              <article key={rev.id} className="bg-white border border-[#E4E2DC] p-6 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#141413]">{rev.authorName}</span>
                  <div className="flex items-center gap-0.5 text-[#7A5C38]">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="w-3.5 h-3.5" fill="currentColor" />
                    ))}
                  </div>
                </div>
                <p className="text-sm text-[#5C5A55] leading-relaxed">{rev.comment}</p>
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
        <section className="pt-12 border-t border-[#E4E2DC] space-y-8">
          <h2 className="font-display text-3xl text-[#141413]">You May Also Love</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Image Zoom Lightbox */}
      {zoomOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-6"
          onClick={() => setZoomOpen(false)}
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label="Close zoom"
            className="absolute top-6 right-6 w-10 h-10 bg-white text-[#141413] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={product.imageUrl}
            alt={product.name}
            referrerPolicy="no-referrer"
            className="max-h-[85vh] max-w-full object-contain"
          />
        </div>
      )}
    </div>
  );
}
