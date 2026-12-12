import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, Flame, HeartHandshake, Sparkles } from 'lucide-react';
import { useStore } from '../store/useStore.ts';
import { BRAND_IMAGES, SCENT_FAMILIES } from '../data/gammbazCatalog.ts';
import { ProductCard } from '../components/product/ProductCard.tsx';
import { BrandImage } from '../components/common/BrandImage.tsx';
import type { ScentFamily } from '../types/ecommerce.ts';

gsap.registerPlugin(ScrollTrigger);

export function HomePage() {
  const products = useStore((s) => s.products);
  const collections = useStore((s) => s.collections);
  const [activeScent, setActiveScent] = useState<ScentFamily | 'All'>('All');
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !rootRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from('.hero-reveal', {
        y: 18,
        opacity: 0,
        duration: 0.7,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });

      gsap.utils.toArray<HTMLElement>('.editorial-reveal').forEach((el) => {
        gsap.from(el, {
          y: 22,
          opacity: 0,
          duration: 0.65,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: el,
            start: 'top 86%',
            once: true,
          },
        });
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  const collectionCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of products) {
      if (p.published) {
        map.set(p.collectionSlug, (map.get(p.collectionSlug) || 0) + 1);
      }
    }
    return map;
  }, [products]);

  const curatedProducts = useMemo(() => {
    const published = products.filter((p) => p.published);
    if (activeScent === 'All') {
      const featured = published.filter((p) => p.featured);
      return (featured.length >= 6 ? featured : published).slice(0, 6);
    }
    return published.filter((p) => p.scentFamily === activeScent).slice(0, 6);
  }, [products, activeScent]);

  return (
    <div ref={rootRef} className="bg-[#F8F8F6]">
      {/* SECTION 1 — EDITORIAL HERO */}
      <section className="relative border-b border-[#E4E2DC] bg-white">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-center space-y-6 py-2">
              <p className="hero-reveal text-xs font-medium tracking-[0.2em] uppercase text-[#7A5C38]">
                Hand-Poured in Cairo · Since 2021
              </p>
              <h1 className="hero-reveal font-display text-4xl sm:text-5xl lg:text-[56px] font-medium text-[#141413] leading-[1.06] text-balance">
                A Scent Leaves a Memory.
              </h1>
              <p className="hero-reveal text-[15px] sm:text-base text-[#5C5A55] leading-relaxed max-w-md">
                Discover carefully crafted natural soy wax candles and engraved Egyptian pottery, poured by hand to turn quiet everyday moments into lasting memories.
              </p>
              <div className="hero-reveal flex flex-wrap items-center gap-4 pt-2">
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 bg-[#141413] text-white text-xs font-medium tracking-wider uppercase hover:bg-[#7A5C38] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Explore the Collections</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/about"
                  className="inline-flex items-center px-5 py-3.5 border border-[#E4E2DC] text-[#141413] text-xs font-medium tracking-wider uppercase hover:border-[#141413] transition-colors whitespace-nowrap shrink-0"
                >
                  Discover Our Story
                </Link>
              </div>
              <div className="hero-reveal pt-4 border-t border-[#E4E2DC] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#5C5A55]">
                <span>100% Natural Soy Wax</span>
                <span aria-hidden="true">·</span>
                <span>FDA-Approved Fragrance Oils</span>
                <span aria-hidden="true">·</span>
                <span>Supporting Ahl Masr Foundation</span>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="aspect-[16/10] lg:aspect-auto lg:h-full min-h-[340px] bg-[#F1F0EC] overflow-hidden border border-[#E4E2DC]">
                <BrandImage
                  src={BRAND_IMAGES.heroAtelier}
                  alt="GAMMBAZ hand-poured natural soy wax candles glowing on sunlit Egyptian travertine stone"
                  title="GAMMBAZ Cairo Atelier"
                  eager
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2 — FEATURED COLLECTIONS */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-8 py-16 lg:py-24 border-b border-[#E4E2DC]">
        <div className="editorial-reveal flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#7A5C38] mb-2">
              Curated Lines &amp; Collaborations
            </p>
            <h2 className="font-display text-3xl sm:text-4xl text-[#141413] text-balance">
              Explore by Collection
            </h2>
          </div>
          <Link
            to="/collections"
            className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[#141413] hover:text-[#7A5C38] transition-colors whitespace-nowrap shrink-0"
          >
            <span>View All Collections</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="editorial-reveal grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {collections.slice(0, 6).map((col) => {
            const count = collectionCounts.get(col.slug) || 0;
            return (
              <Link
                key={col.id}
                to={`/collections/${col.slug}`}
                className="group bg-white border border-[#E4E2DC] flex flex-col overflow-hidden transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div className="aspect-[4/3] bg-[#F1F0EC] overflow-hidden">
                  <BrandImage
                    src={col.imageUrl}
                    alt={col.name}
                    title={col.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#5C5A55] tabular-nums mb-1">
                      {count} Fragrance{count === 1 ? '' : 's'}
                    </p>
                    <h3 className="font-display text-2xl text-[#141413] group-hover:text-[#7A5C38] transition-colors">
                      {col.name}
                    </h3>
                    <p className="text-sm text-[#5C5A55] mt-2 line-clamp-2 leading-relaxed">
                      {col.description}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[#141413] pt-2">
                    <span>Explore</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* SECTION 3 — FEATURED RELEASES & SHOP BY SCENT */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-8 py-16 lg:py-24 border-b border-[#E4E2DC]">
        <div className="editorial-reveal flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#7A5C38] mb-2">
              Studio Selection
            </p>
            <h2 className="font-display text-3xl sm:text-4xl text-[#141413] text-balance">
              Featured Releases by Scent Profile
            </h2>
          </div>

          {/* Interactive Scent Filter Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 bg-[#F1F0EC] p-1 border border-[#E4E2DC]">
            <button
              type="button"
              onClick={() => setActiveScent('All')}
              className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeScent === 'All'
                  ? 'bg-white text-[#141413] shadow-2xs'
                  : 'text-[#5C5A55] hover:text-[#141413]'
              }`}
            >
              Featured
            </button>
            {SCENT_FAMILIES.map((scent) => (
              <button
                key={scent.name}
                type="button"
                onClick={() => setActiveScent(scent.name)}
                className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeScent === scent.name
                    ? 'bg-white text-[#141413] shadow-2xs'
                    : 'text-[#5C5A55] hover:text-[#141413]'
                }`}
              >
                {scent.name}
              </button>
            ))}
          </div>
        </div>

        <div className="editorial-reveal grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {curatedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        <div className="mt-10 flex justify-center">
          <Link
            to={activeScent === 'All' ? '/shop' : `/shop?scent=${encodeURIComponent(activeScent)}`}
            className="inline-flex items-center gap-2 px-7 py-3 border border-[#141413] text-[#141413] text-xs font-medium uppercase tracking-wider hover:bg-[#141413] hover:text-white transition-colors"
          >
            <span>
              {activeScent === 'All'
                ? `Shop All ${products.filter((p) => p.published).length} Candles`
                : `Browse All ${activeScent} Scents`}
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>

      {/* SECTION 4 — BRAND STORY & LIGHT A CANDLE FOR GOOD */}
      <section className="bg-white border-b border-[#E4E2DC]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-16 lg:py-24">
          <div className="editorial-reveal grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
            <div className="lg:col-span-5">
              <div className="aspect-[3/4] lg:aspect-auto lg:h-full min-h-[380px] bg-[#F1F0EC] overflow-hidden border border-[#E4E2DC]">
                <BrandImage
                  src={BRAND_IMAGES.craftsmanshipSoy}
                  alt="Artisan pouring warm natural soy wax inside the GAMMBAZ studio"
                  title="Hand-Poured Craftsmanship"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-7 flex flex-col justify-center space-y-8">
              <div className="space-y-4">
                <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#7A5C38]">
                  Founded by Alia Osman
                </p>
                <h2 className="font-display text-3xl sm:text-4xl lg:text-[42px] text-[#141413] leading-tight text-balance">
                  More Than a Candle. A Memory.
                </h2>
                <p className="text-[15px] text-[#5C5A55] leading-relaxed">
                  Launched in Cairo in 2021 when Alia Osman was just 13 years old, GAMMBAZ began with a simple promise: replace toxic paraffin with clean-burning, eco-friendly soy wax that melts gently enough to double as a warm moisturizing balm.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-[#E4E2DC]">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-[#141413]">
                    <HeartHandshake className="w-4 h-4 text-[#7A5C38]" strokeWidth={1.6} />
                    <h3 className="text-sm font-semibold">Light a Candle for Good</h3>
                  </div>
                  <p className="text-sm text-[#5C5A55] leading-relaxed">
                    Fire can leave painful memories. Since day one, GAMMBAZ has donated a share of proceeds to the Ahl Masr Foundation and welcomed burn survivors into our production workshop.
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-[#141413]">
                    <Flame className="w-4 h-4 text-[#7A5C38]" strokeWidth={1.6} />
                    <h3 className="text-sm font-semibold">Egyptian Craft &amp; Recognition</h3>
                  </div>
                  <p className="text-sm text-[#5C5A55] leading-relaxed">
                    From hand-engraved Egyptian pottery in our Posh line to features on Shark Tank Egypt and ELLE Egypt, every vessel celebrates local artistry.
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-[#E4E2DC] flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-6 text-xs font-medium tracking-wider uppercase text-[#5C5A55]">
                  <span>Shark Tank Egypt</span>
                  <span aria-hidden="true">·</span>
                  <span>ELLE Egypt</span>
                  <span aria-hidden="true">·</span>
                  <span>CairoScene</span>
                </div>
                <Link
                  to="/about"
                  className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[#141413] hover:text-[#7A5C38] transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#7A5C38]" />
                  <span>Read the Full Story</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
