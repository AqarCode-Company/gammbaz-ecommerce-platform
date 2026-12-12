import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useStore } from '../store/useStore.ts';
import { useFormatPrice } from '../lib/currency.ts';
import { SCENT_FAMILIES } from '../data/gammbazCatalog.ts';
import { ProductCard } from '../components/product/ProductCard.tsx';
import { Button, Drawer, Dropdown, type DropdownOption } from '../components/ui/index.ts';

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'name-asc';
const PAGE_SIZE = 9;

const SORT_OPTIONS: DropdownOption<SortOption>[] = [
  { value: 'featured', label: 'Sort: Featured' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'name-asc', label: 'Name: A–Z' },
];

export function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const products = useStore((s) => s.products);
  const collections = useStore((s) => s.collections);
  const lang = useStore((s) => s.lang);
  const { formatPrice } = useFormatPrice();

  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [selectedCollection, setSelectedCollection] = useState(searchParams.get('collection') || 'all');
  const [selectedScent, setSelectedScent] = useState(searchParams.get('scent') || 'all');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState(600);
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [page, setPage] = useState(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchParams.get('search') === 'focus') {
      searchInputRef.current?.focus();
    }
    const qParam = searchParams.get('q');
    if (qParam !== null) setSearchQuery(qParam);
    const scentParam = searchParams.get('scent');
    if (scentParam) setSelectedScent(scentParam);
    const colParam = searchParams.get('collection');
    if (colParam) setSelectedCollection(colParam);
  }, [searchParams]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (!p.published) return false;
      if (selectedCollection !== 'all' && p.collectionSlug !== selectedCollection) return false;
      if (selectedScent !== 'all' && p.scentFamily !== selectedScent) return false;
      if (inStockOnly && (p.availability === 'sold_out' || p.stock <= 0)) return false;
      const effectivePrice =
        p.salePriceEgp != null && p.salePriceEgp < p.priceEgp ? p.salePriceEgp : p.priceEgp;
      if (effectivePrice > maxPrice) return false;
      if (q) {
        const haystack = `${p.name} ${p.collectionName} ${p.scentFamily} ${p.shortDescription} ${p.sku}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const priceA = a.salePriceEgp ?? a.priceEgp;
      const priceB = b.salePriceEgp ?? b.priceEgp;
      if (sortBy === 'price-asc') return priceA - priceB;
      if (sortBy === 'price-desc') return priceB - priceA;
      if (sortBy === 'name-asc') return a.name.localeCompare(b.name);
      return Number(b.featured) - Number(a.featured);
    });
  }, [products, searchQuery, selectedCollection, selectedScent, inStockOnly, maxPrice, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedProducts = filteredProducts.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCollection('all');
    setSelectedScent('all');
    setInStockOnly(false);
    setMaxPrice(600);
    setSortBy('featured');
    setPage(1);
    setSearchParams({});
  };

  const filterSidebar = (
    <div className="space-y-8 rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] p-6 shadow-2xs">
      {/* Collections */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-widest text-[#141413] dark:text-[#F4F1EA] mb-3">
          Collections
        </h3>
        <ul className="space-y-1 text-sm">
          <li>
            <button
              type="button"
              onClick={() => { setSelectedCollection('all'); setPage(1); }}
              className={`w-full text-left rtl:text-right px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                selectedCollection === 'all'
                  ? 'bg-[#F1F0EC] dark:bg-[#22211E] text-[#7A5C38] dark:text-[#C49A6C] font-semibold'
                  : 'text-[#5C5A55] dark:text-[#ABA69D] hover:text-[#141413] dark:hover:text-[#F4F1EA] hover:bg-[#F8F8F6] dark:hover:bg-[#22211E]/50'
              }`}
            >
              All Collections
            </button>
          </li>
          {collections.map((col) => (
            <li key={col.id}>
              <button
                type="button"
                onClick={() => { setSelectedCollection(col.slug); setPage(1); }}
                className={`w-full text-left rtl:text-right px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                  selectedCollection === col.slug
                    ? 'bg-[#F1F0EC] dark:bg-[#22211E] text-[#7A5C38] dark:text-[#C49A6C] font-semibold'
                    : 'text-[#5C5A55] dark:text-[#ABA69D] hover:text-[#141413] dark:hover:text-[#F4F1EA] hover:bg-[#F8F8F6] dark:hover:bg-[#22211E]/50'
                }`}
              >
                {col.name}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Scent Profiles */}
      <div className="pt-6 border-t border-[#E4E2DC] dark:border-[#2D2B27]">
        <h3 className="text-xs font-semibold uppercase tracking-widest text-[#141413] dark:text-[#F4F1EA] mb-3">
          Scent Family
        </h3>
        <ul className="space-y-1 text-sm">
          <li>
            <button
              type="button"
              onClick={() => { setSelectedScent('all'); setPage(1); }}
              className={`w-full text-left rtl:text-right px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                selectedScent === 'all'
                  ? 'bg-[#F1F0EC] dark:bg-[#22211E] text-[#7A5C38] dark:text-[#C49A6C] font-semibold'
                  : 'text-[#5C5A55] dark:text-[#ABA69D] hover:text-[#141413] dark:hover:text-[#F4F1EA] hover:bg-[#F8F8F6] dark:hover:bg-[#22211E]/50'
              }`}
            >
              All Scents
            </button>
          </li>
          {SCENT_FAMILIES.map((scent) => (
            <li key={scent.name}>
              <button
                type="button"
                onClick={() => { setSelectedScent(scent.name); setPage(1); }}
                className={`w-full text-left rtl:text-right px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                  selectedScent === scent.name
                    ? 'bg-[#F1F0EC] dark:bg-[#22211E] text-[#7A5C38] dark:text-[#C49A6C] font-semibold'
                    : 'text-[#5C5A55] dark:text-[#ABA69D] hover:text-[#141413] dark:hover:text-[#F4F1EA] hover:bg-[#F8F8F6] dark:hover:bg-[#22211E]/50'
                }`}
              >
                {scent.name}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Price Ceiling & Availability */}
      <div className="pt-6 border-t border-[#E4E2DC] dark:border-[#2D2B27] space-y-4">
        <div>
          <div className="flex items-center justify-between text-xs font-medium text-[#141413] dark:text-[#F4F1EA] mb-2">
            <span>Max Price</span>
            <span className="tabular-nums">{formatPrice(maxPrice)}</span>
          </div>
          <input
            type="range"
            min={350}
            max={600}
            step={25}
            value={maxPrice}
            onChange={(e) => { setMaxPrice(Number(e.target.value)); setPage(1); }}
            className="w-full accent-[#7A5C38] dark:accent-[#C49A6C] cursor-pointer"
          />
        </div>

        <label className="flex items-center gap-2.5 text-sm text-[#141413] dark:text-[#F4F1EA] cursor-pointer">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => { setInStockOnly(e.target.checked); setPage(1); }}
            className="accent-[#7A5C38] dark:accent-[#C49A6C]"
          />
          <span>In stock only</span>
        </label>

        <button
          type="button"
          onClick={resetFilters}
          className="text-xs text-[#5C5A55] dark:text-[#ABA69D] underline underline-offset-4 hover:text-[#141413] dark:hover:text-[#F4F1EA] cursor-pointer"
        >
          Reset all filters
        </button>
      </div>
    </div>
  );

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-12 lg:py-16">
      {/* Header */}
      <div className="pb-8 border-b border-[#E4E2DC] dark:border-[#2D2B27] flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#7A5C38] dark:text-[#C49A6C] mb-2">
            GAMMBAZ Catalog
          </p>
          <h1 className="font-display text-4xl sm:text-5xl text-[#141413] dark:text-[#F4F1EA]">
            Scented Soy Candles
          </h1>
          <p className="text-sm text-[#5C5A55] dark:text-[#ABA69D] mt-2 tabular-nums">
            Showing {filteredProducts.length} handcrafted creation{filteredProducts.length === 1 ? '' : 's'}
          </p>
        </div>

        {/* Search & Custom Animated Sort Dropdown */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#8E8A82] absolute left-3.5 rtl:left-auto rtl:right-3.5 top-1/2 -translate-y-1/2" />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
              placeholder="Search scent, collection, note..."
              aria-label="Search candles"
              className="w-full sm:w-64 rounded-xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-2xs pl-10 pr-4 rtl:pl-4 rtl:pr-10 py-2.5 text-sm text-[#141413] dark:text-[#F4F1EA] placeholder:text-[#8E8A82] focus:outline-none focus:border-[#7A5C38] dark:focus:border-[#C49A6C] focus:ring-2 focus:ring-[#7A5C38]/15 dark:focus:ring-[#C49A6C]/20 transition-all"
            />
          </div>

          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="lg:hidden inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] text-xs font-medium uppercase tracking-wider text-[#141413] dark:text-[#F4F1EA] cursor-pointer shrink-0"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filters</span>
            </button>

            <Dropdown
              value={sortBy}
              options={SORT_OPTIONS}
              onChange={(val) => setSortBy(val)}
              ariaLabel="Sort products"
              className="flex-1 sm:flex-none sm:w-48 min-w-0"
            />
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="pt-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <aside className="hidden lg:block lg:col-span-3">{filterSidebar}</aside>

        <div className="lg:col-span-9 min-w-0">
          {paginatedProducts.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-2xs p-12 text-center space-y-4">
              <p className="font-display text-2xl text-[#141413] dark:text-[#F4F1EA]">
                No candles match these filters
              </p>
              <p className="text-sm text-[#5C5A55] dark:text-[#ABA69D]">
                Try clearing your scent filter or widening your price range.
              </p>
              <Button variant="primary" size="md" onClick={resetFilters}>
                Reset Filters
              </Button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {paginatedProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-12 pt-8 border-t border-[#E4E2DC] dark:border-[#2D2B27] flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-[#5C5A55] dark:text-[#ABA69D] tabular-nums">
                    Page {safePage} of {totalPages}
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={safePage >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Filters Drawer */}
      <Drawer
        open={mobileFiltersOpen}
        onClose={() => setMobileFiltersOpen(false)}
        side={lang === 'ar' ? 'left' : 'right'}
        ariaLabel="Filter Catalog"
        widthClass="w-80 max-w-[85vw]"
      >
        <div className="p-6 overflow-y-auto h-full">
          <div className="flex items-center justify-between pb-4 mb-6 border-b border-[#E4E2DC] dark:border-[#2D2B27]">
            <h2 className="font-display text-2xl text-[#141413] dark:text-[#F4F1EA]">
              Filter Catalog
            </h2>
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              aria-label="Close filters"
              className="p-2 rounded-xl text-[#141413] dark:text-[#F4F1EA] hover:bg-[#F1F0EC] dark:hover:bg-[#22211E] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          {filterSidebar}
        </div>
      </Drawer>
    </div>
  );
}
