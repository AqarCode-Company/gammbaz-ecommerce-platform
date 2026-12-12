import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Search, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../../store/useStore.ts';
import { SCENT_FAMILIES } from '../../data/gammbazCatalog.ts';
import { TRANSLATIONS } from '../../i18n/translations.ts';
import { useFormatPrice } from '../../lib/currency.ts';
import { BrandImage } from '../common/BrandImage.tsx';

export function SearchModal() {
  const open = useStore((s) => s.searchModalOpen);
  const setOpen = useStore((s) => s.setSearchModalOpen);
  const products = useStore((s) => s.products);
  const collections = useStore((s) => s.collections);
  const addToCart = useStore((s) => s.addToCart);
  const lang = useStore((s) => s.lang);

  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { formatPrice } = useFormatPrice();
  const t = TRANSLATIONS[lang].searchModal;

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 60);

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open, setOpen]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const published = products.filter((p) => p.published);
    if (!q) return published.filter((p) => p.featured).slice(0, 6);
    return published
      .filter((p) => {
        const hay = [
          p.name,
          p.collectionName,
          p.scentFamily,
          p.shortDescription,
          p.sku,
          ...p.notesTop,
          ...p.notesHeart,
          ...p.notesBase,
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 8);
  }, [products, query]);

  const handleClose = () => {
    setOpen(false);
  };

  const handleGoShop = () => {
    const clean = query.trim();
    setOpen(false);
    navigate(clean ? `/shop?q=${encodeURIComponent(clean)}` : '/shop');
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-12 sm:pt-24 px-3 sm:px-4"
          role="dialog"
          aria-modal="true"
          aria-label="Search GAMMBAZ catalog"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={handleClose}
            className="fixed inset-0 bg-black/55 backdrop-blur-sm"
            aria-hidden="true"
          />

          <motion.div
            initial={{ opacity: 0, y: -14, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.985 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-2xl rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-2xl overflow-hidden"
          >
            {/* Search Input Header */}
            <div className="flex items-center gap-2 sm:gap-3 px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#E4E2DC] dark:border-[#2D2B27]">
              <Search className="w-5 h-5 shrink-0 text-[#7A5C38] dark:text-[#C49A6C]" />
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && query.trim()) {
                    handleGoShop();
                  }
                }}
                placeholder={t.placeholder}
                aria-label={t.placeholder}
                className="flex-1 bg-transparent text-sm sm:text-base text-[#141413] dark:text-[#F4F1EA] placeholder:text-[#8E8A82] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear search query"
                  className="text-xs text-[#5C5A55] dark:text-[#ABA69D] hover:text-[#141413] dark:hover:text-[#F4F1EA] px-2.5 py-1 rounded-lg hover:bg-[#F1F0EC] dark:hover:bg-[#22211E] transition-colors cursor-pointer"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close search modal"
                className="w-9 h-9 rounded-xl flex items-center justify-center border border-[#E4E2DC] dark:border-[#2D2B27] text-[#141413] dark:text-[#F4F1EA] hover:bg-[#F1F0EC] dark:hover:bg-[#22211E] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="max-h-[65vh] overflow-y-auto p-5 sm:p-6 space-y-6">
              {!query.trim() && (
                <div className="space-y-4">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-widest text-[#5C5A55] dark:text-[#ABA69D] mb-2.5">
                      {t.quickScents}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {SCENT_FAMILIES.map((scent) => (
                        <button
                          key={scent.name}
                          type="button"
                          onClick={() => {
                            handleClose();
                            navigate(`/shop?scent=${encodeURIComponent(scent.name)}`);
                          }}
                          className="px-3.5 py-1.5 rounded-xl text-xs font-medium bg-[#F8F8F6] dark:bg-[#22211E] border border-[#E4E2DC] dark:border-[#2D2B27] text-[#141413] dark:text-[#F4F1EA] hover:border-[#7A5C38] dark:hover:border-[#C49A6C] transition-colors cursor-pointer"
                        >
                          {scent.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-widest text-[#5C5A55] dark:text-[#ABA69D] mb-2.5">
                      {t.quickCollections}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {collections.map((col) => (
                        <button
                          key={col.id}
                          type="button"
                          onClick={() => {
                            handleClose();
                            navigate(`/collections/${col.slug}`);
                          }}
                          className="px-3.5 py-1.5 rounded-xl text-xs text-[#5C5A55] dark:text-[#ABA69D] bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] hover:text-[#141413] dark:hover:text-[#F4F1EA] hover:border-[#7A5C38] dark:hover:border-[#C49A6C] transition-colors cursor-pointer"
                        >
                          {col.name}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <div>
                <p className="text-[11px] font-semibold uppercase tracking-widest text-[#5C5A55] dark:text-[#ABA69D] mb-3">
                  {t.resultsTitle}
                </p>
                {results.length === 0 ? (
                  <div className="py-10 text-center space-y-2 rounded-xl border border-[#E4E2DC] dark:border-[#2D2B27] bg-[#F8F8F6] dark:bg-[#111110]">
                    <p className="font-display text-2xl text-[#141413] dark:text-[#F4F1EA]">
                      {t.noResults}
                    </p>
                    <p className="text-xs text-[#5C5A55] dark:text-[#ABA69D]">{t.tryAnother}</p>
                  </div>
                ) : (
                  <ul className="divide-y divide-[#E4E2DC] dark:divide-[#2D2B27] rounded-xl border border-[#E4E2DC] dark:border-[#2D2B27] overflow-hidden">
                    {results.map((product) => {
                      const isSoldOut = product.availability === 'sold_out' || product.stock <= 0;
                      const price =
                        product.salePriceEgp != null && product.salePriceEgp < product.priceEgp
                          ? product.salePriceEgp
                          : product.priceEgp;

                      return (
                        <li
                          key={product.id}
                          className="p-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 sm:gap-4 hover:bg-[#F8F8F6] dark:hover:bg-[#22211E]/70 transition-colors"
                        >
                          <Link
                            to={`/products/${product.slug}`}
                            onClick={handleClose}
                            className="flex items-center gap-3 min-w-0 flex-1 basis-full sm:basis-auto"
                          >
                            <div className="w-12 h-11 sm:w-14 sm:h-12 rounded-lg bg-[#F1F0EC] dark:bg-[#22211E] shrink-0 overflow-hidden">
                              <BrandImage
                                src={product.imageUrl}
                                alt={product.name}
                                title={product.name}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="text-[11px] text-[#5C5A55] dark:text-[#ABA69D] truncate">
                                {product.collectionName} · {product.scentFamily}
                              </p>
                              <p className="text-sm font-semibold text-[#141413] dark:text-[#F4F1EA] truncate">
                                {product.name}
                              </p>
                            </div>
                          </Link>

                          <div className="flex items-center justify-between sm:justify-end gap-2.5 sm:gap-3 shrink-0 w-full sm:w-auto ps-[3.75rem] sm:ps-0">
                            <span className="text-xs sm:text-sm font-semibold text-[#141413] dark:text-[#F4F1EA] tabular-nums">
                              {formatPrice(price)}
                            </span>
                            <button
                              type="button"
                              disabled={isSoldOut}
                              onClick={() => {
                                addToCart(product, 1);
                                handleClose();
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#141413] dark:bg-[#F4F1EA] text-white dark:text-[#141413] text-[11px] font-medium uppercase tracking-wider hover:bg-[#7A5C38] dark:hover:bg-[#C49A6C] transition-colors disabled:opacity-40 cursor-pointer"
                            >
                              <ShoppingBag className="w-3 h-3" />
                              <span>{isSoldOut ? t.soldOut : t.addToBag}</span>
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="px-5 py-3.5 bg-[#F8F8F6] dark:bg-[#111110] border-t border-[#E4E2DC] dark:border-[#2D2B27] flex items-center justify-between text-xs text-[#5C5A55] dark:text-[#ABA69D]">
              <button
                type="button"
                onClick={handleGoShop}
                className="inline-flex items-center gap-1.5 font-medium text-[#141413] dark:text-[#F4F1EA] hover:text-[#7A5C38] dark:hover:text-[#C49A6C] transition-colors cursor-pointer"
              >
                <span>{t.viewAllResults}</span>
                <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
              </button>
              <span className="hidden sm:inline">{t.closeHint}</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
