import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, Flame, HeartHandshake, Sparkles } from 'lucide-react';
import { useStore } from '../store/useStore.ts';
import { BRAND_IMAGES, SCENT_FAMILIES } from '../data/gammbazCatalog.ts';
import { TRANSLATIONS } from '../i18n/translations.ts';
import { ProductCard } from '../components/product/ProductCard.tsx';
import { BrandImage } from '../components/common/BrandImage.tsx';
import { Tabs, type TabOption } from '../components/ui/Tabs.tsx';
import type { ScentFamily } from '../types/ecommerce.ts';

export function HomePage() {
  const products = useStore((s) => s.products);
  const collections = useStore((s) => s.collections);
  const lang = useStore((s) => s.lang);
  const [activeScent, setActiveScent] = useState<ScentFamily | 'All'>('All');

  const hero = TRANSLATIONS[lang].hero;
  const home = TRANSLATIONS[lang].home;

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

  const scentTabs: TabOption<ScentFamily | 'All'>[] = [
    { id: 'All', label: home.featuredTab },
    ...SCENT_FAMILIES.map((s) => ({ id: s.name, label: s.name })),
  ];

  return (
    <div className="bg-[#F8F8F6] dark:bg-[#111110] transition-colors">
      {/* SECTION 1 — EDITORIAL HERO */}
      <section className="relative border-b border-[#E4E2DC] dark:border-[#2D2B27] bg-white dark:bg-[#191816] transition-colors">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-5 flex flex-col justify-center space-y-6 py-2"
            >
              <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#7A5C38] dark:text-[#C49A6C]">
                {hero.kicker}
              </p>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[56px] font-medium text-[#141413] dark:text-[#F4F1EA] leading-[1.06] text-balance">
                {hero.headline}
              </h1>
              <p className="text-[15px] sm:text-base text-[#5C5A55] dark:text-[#ABA69D] leading-relaxed max-w-md">
                {hero.body}
              </p>
              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#141413] dark:bg-[#F4F1EA] text-white dark:text-[#141413] text-xs font-medium tracking-wider uppercase shadow-xs hover:bg-[#7A5C38] dark:hover:bg-[#C49A6C] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{hero.primaryCta}</span>
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </Link>
                <Link
                  to="/about"
                  className="inline-flex items-center px-5 py-3.5 rounded-xl border border-[#E4E2DC] dark:border-[#2D2B27] text-[#141413] dark:text-[#F4F1EA] text-xs font-medium tracking-wider uppercase hover:border-[#7A5C38] dark:hover:border-[#C49A6C] hover:bg-[#F8F8F6] dark:hover:bg-[#22211E] transition-colors whitespace-nowrap shrink-0"
                >
                  {hero.secondaryCta}
                </Link>
              </div>
              <div className="pt-4 border-t border-[#E4E2DC] dark:border-[#2D2B27] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#5C5A55] dark:text-[#ABA69D]">
                <span>{hero.pillar1}</span>
                <span aria-hidden="true">·</span>
                <span>{hero.pillar2}</span>
                <span aria-hidden="true">·</span>
                <span>{hero.pillar3}</span>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.985 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-7"
            >
              <div className="aspect-[4/3] sm:aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-[400px] rounded-2xl bg-[#F1F0EC] dark:bg-[#22211E] overflow-hidden border border-[#E4E2DC] dark:border-[#2D2B27] shadow-[0_8px_30px_-10px_rgba(20,20,19,0.12)] dark:shadow-[0_12px_36px_-10px_rgba(0,0,0,0.6)]">
                <BrandImage
                  src={BRAND_IMAGES.heroAtelier}
                  alt="GAMMBAZ hand-poured natural soy wax candles glowing on sunlit Egyptian travertine stone"
                  title="GAMMBAZ Cairo Atelier"
                  eager
                  className="w-full h-full object-cover"
                />
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* SECTION 2 — FEATURED COLLECTIONS */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-8 py-16 lg:py-24 border-b border-[#E4E2DC] dark:border-[#2D2B27]">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10"
        >
          <div>
            <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#7A5C38] dark:text-[#C49A6C] mb-2">
              {home.collectionsKicker}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl text-[#141413] dark:text-[#F4F1EA] text-balance">
              {home.collectionsTitle}
            </h2>
          </div>
          <Link
            to="/collections"
            className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[#141413] dark:text-[#F4F1EA] hover:text-[#7A5C38] dark:hover:text-[#C49A6C] transition-colors whitespace-nowrap shrink-0"
          >
            <span>{home.viewAllCollections}</span>
            <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
          </Link>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {collections.slice(0, 6).map((col, idx) => {
            const count = collectionCounts.get(col.slug) || 0;
            return (
              <motion.div
                key={col.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.4, delay: idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
              >
                <Link
                  to={`/collections/${col.slug}`}
                  className="group h-full rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC]/90 dark:border-[#2D2B27] shadow-[0_2px_12px_-4px_rgba(20,20,19,0.05)] hover:shadow-[0_12px_28px_-8px_rgba(20,20,19,0.1)] dark:hover:shadow-[0_14px_30px_-8px_rgba(0,0,0,0.65)] hover:border-[#D3CEC4] dark:hover:border-[#423E37] flex flex-col overflow-hidden transition-all duration-300 hover:-translate-y-0.5"
                >
                  <div className="aspect-[4/3] bg-[#F1F0EC] dark:bg-[#22211E] overflow-hidden">
                    <BrandImage
                      src={col.imageUrl}
                      alt={col.name}
                      title={col.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <p className="text-xs text-[#5C5A55] dark:text-[#ABA69D] tabular-nums mb-1">
                        {count} Fragrance{count === 1 ? '' : 's'}
                      </p>
                      <h3 className="font-display text-2xl text-[#141413] dark:text-[#F4F1EA] group-hover:text-[#7A5C38] dark:group-hover:text-[#C49A6C] transition-colors">
                        {col.name}
                      </h3>
                      <p className="text-sm text-[#5C5A55] dark:text-[#ABA69D] mt-2 line-clamp-2 leading-relaxed">
                        {col.description}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[#141413] dark:text-[#F4F1EA] pt-2">
                      <span>{home.explore}</span>
                      <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* SECTION 3 — FEATURED RELEASES & SHOP BY SCENT */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-8 py-16 lg:py-24 border-b border-[#E4E2DC] dark:border-[#2D2B27]">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#7A5C38] dark:text-[#C49A6C] mb-2">
              {home.releasesKicker}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl text-[#141413] dark:text-[#F4F1EA] text-balance">
              {home.releasesTitle}
            </h2>
          </div>

          <Tabs
            tabs={scentTabs}
            activeId={activeScent}
            onChange={setActiveScent}
            layoutGroupId="home-scent-tabs"
          />
        </div>

        <motion.div
          key={activeScent}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8"
        >
          {curatedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </motion.div>

        <div className="mt-10 flex justify-center">
          <Link
            to={activeScent === 'All' ? '/shop' : `/shop?scent=${encodeURIComponent(activeScent)}`}
            className="inline-flex items-center gap-2 px-7 py-3 rounded-xl border border-[#141413] dark:border-[#F4F1EA] text-[#141413] dark:text-[#F4F1EA] text-xs font-medium uppercase tracking-wider hover:bg-[#141413] hover:text-white dark:hover:bg-[#F4F1EA] dark:hover:text-[#141413] transition-colors"
          >
            <span>
              {activeScent === 'All'
                ? `${home.shopAllPrefix} ${products.filter((p) => p.published).length} ${home.candlesWord}`
                : `${home.browseAll} ${activeScent} ${home.scentsWord}`}
            </span>
            <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
          </Link>
        </div>
      </section>

      {/* SECTION 4 — BRAND STORY & LIGHT A CANDLE FOR GOOD */}
      <section className="bg-white dark:bg-[#191816] border-b border-[#E4E2DC] dark:border-[#2D2B27] transition-colors">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-16 lg:py-24">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch"
          >
            <div className="lg:col-span-5">
              <div className="aspect-[4/3] sm:aspect-[3/4] lg:aspect-auto lg:h-full lg:min-h-[380px] rounded-2xl bg-[#F1F0EC] dark:bg-[#22211E] overflow-hidden border border-[#E4E2DC] dark:border-[#2D2B27] shadow-[0_8px_28px_-10px_rgba(20,20,19,0.1)] dark:shadow-[0_12px_32px_-10px_rgba(0,0,0,0.55)]">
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
                <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#7A5C38] dark:text-[#C49A6C]">
                  {home.storyKicker}
                </p>
                <h2 className="font-display text-3xl sm:text-4xl lg:text-[42px] text-[#141413] dark:text-[#F4F1EA] leading-tight text-balance">
                  {home.storyTitle}
                </h2>
                <p className="text-[15px] text-[#5C5A55] dark:text-[#ABA69D] leading-relaxed">
                  {home.storyBody}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-[#E4E2DC] dark:border-[#2D2B27]">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-[#141413] dark:text-[#F4F1EA]">
                    <HeartHandshake className="w-4 h-4 text-[#7A5C38] dark:text-[#C49A6C]" strokeWidth={1.6} />
                    <h3 className="text-sm font-semibold">{home.impactTitle}</h3>
                  </div>
                  <p className="text-sm text-[#5C5A55] dark:text-[#ABA69D] leading-relaxed">
                    {home.impactBody}
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-[#141413] dark:text-[#F4F1EA]">
                    <Flame className="w-4 h-4 text-[#7A5C38] dark:text-[#C49A6C]" strokeWidth={1.6} />
                    <h3 className="text-sm font-semibold">{home.craftTitle}</h3>
                  </div>
                  <p className="text-sm text-[#5C5A55] dark:text-[#ABA69D] leading-relaxed">
                    {home.craftBody}
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-[#E4E2DC] dark:border-[#2D2B27] flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-6 text-xs font-medium tracking-wider uppercase text-[#5C5A55] dark:text-[#ABA69D]">
                  <span>Shark Tank Egypt</span>
                  <span aria-hidden="true">·</span>
                  <span>ELLE Egypt</span>
                  <span aria-hidden="true">·</span>
                  <span>CairoScene</span>
                </div>
                <Link
                  to="/about"
                  className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[#141413] dark:text-[#F4F1EA] hover:text-[#7A5C38] dark:hover:text-[#C49A6C] transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#7A5C38] dark:text-[#C49A6C]" />
                  <span>{home.readFullStory}</span>
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
