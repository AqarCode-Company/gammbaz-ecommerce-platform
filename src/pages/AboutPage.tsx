import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { BRAND_IMAGES } from '../data/gammbazCatalog.ts';
import { BrandImage } from '../components/common/BrandImage.tsx';

export function AboutPage() {
  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-12 lg:py-16 space-y-16">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-2xs p-5 sm:p-10"
      >
        <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
          <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#7A5C38] dark:text-[#C49A6C]">
            Founded in Egypt · 2021
          </p>
          <h1 className="font-display text-4xl sm:text-5xl text-[#141413] dark:text-[#F4F1EA] leading-tight">
            A Scent Leaves a Memory.
          </h1>
          <p className="text-[15px] text-[#5C5A55] dark:text-[#ABA69D] leading-relaxed">
            GAMMBAZ was founded in 2021 by Egyptian entrepreneur Alia Osman when she was just 13
            years old, starting from a small family loan of EGP 10,000 repaid within two months.
            Built on eco-friendly natural soy wax and FDA-approved fragrance oils, every candle is
            hand-poured in Egypt and doubles as a gentle, moisturizing skin balm once melted.
          </p>
          <p className="text-[15px] text-[#5C5A55] dark:text-[#ABA69D] leading-relaxed">
            From minimal 300ml apothecary jars to intricately hand-engraved traditional Egyptian
            pottery vessels in our Gammbaz Posh line, each collection transforms fragrance into a
            sensory memory.
          </p>
        </div>
        <div className="lg:col-span-6">
          <div className="aspect-[3/4] lg:aspect-auto lg:h-full max-h-[480px] rounded-xl bg-[#F1F0EC] dark:bg-[#22211E] overflow-hidden">
            <BrandImage
              src={BRAND_IMAGES.craftsmanshipSoy}
              alt="Hand-pouring natural soy wax in the GAMMBAZ studio"
              title="GAMMBAZ Craftsmanship"
              eager
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </motion.div>

      {/* Light a Candle for Good */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 aspect-[4/3] rounded-2xl bg-[#F1F0EC] dark:bg-[#22211E] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-2xs overflow-hidden">
          <BrandImage
            src={BRAND_IMAGES.poshCollection}
            alt="Gammbaz Posh hand-engraved Egyptian pottery candles"
            title="Light a Candle for Good"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="lg:col-span-6 space-y-5">
          <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#7A5C38] dark:text-[#C49A6C]">
            Social Impact
          </p>
          <h2 className="font-display text-3xl sm:text-4xl text-[#141413] dark:text-[#F4F1EA]">
            Light a Candle for Good — Ahl Masr Foundation
          </h2>
          <p className="text-[15px] text-[#5C5A55] dark:text-[#ABA69D] leading-relaxed">
            Because fire can leave painful memories, GAMMBAZ set out from day one to turn warmth
            and flame into healing. A portion of GAMMBAZ sales supports the Ahl Masr Foundation,
            providing free medical care for burn survivors across Egypt, alongside welcoming burn
            survivors into our studio production line.
          </p>
          <div className="pt-4 border-t border-[#E4E2DC] dark:border-[#2D2B27] space-y-2">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#141413] dark:text-[#F4F1EA]">
              Featured In
            </p>
            <p className="text-sm text-[#5C5A55] dark:text-[#ABA69D]">
              Shark Tank Egypt · ELLE Egypt · CairoScene
            </p>
          </div>
          <Link
            to="/shop"
            className="inline-block px-6 py-3 rounded-xl bg-[#141413] dark:bg-[#F4F1EA] text-white dark:text-[#141413] text-xs font-medium uppercase tracking-wider shadow-xs hover:bg-[#7A5C38] dark:hover:bg-[#C49A6C] transition-colors"
          >
            Explore the Collection
          </Link>
        </div>
      </section>
    </div>
  );
}
