import { Link } from 'react-router-dom';
import { BRAND_IMAGES } from '../data/gammbazCatalog.ts';
import { BrandImage } from '../components/common/BrandImage.tsx';

export function AboutPage() {
  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-12 lg:py-16 space-y-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch bg-white border border-[#E4E2DC] p-6 sm:p-10">
        <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
          <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#7A5C38]">
            Founded in Egypt · 2021
          </p>
          <h1 className="font-display text-4xl sm:text-5xl text-[#141413] leading-tight">
            A Scent Leaves a Memory.
          </h1>
          <p className="text-[15px] text-[#5C5A55] leading-relaxed">
            GAMMBAZ was founded in 2021 by Egyptian entrepreneur Alia Osman when she was just 13 years old, starting from a small family loan of EGP 10,000 repaid within two months. Built on eco-friendly natural soy wax and FDA-approved fragrance oils, every candle is hand-poured in Egypt and doubles as a gentle, moisturizing skin balm once melted.
          </p>
          <p className="text-[15px] text-[#5C5A55] leading-relaxed">
            From minimal 300ml apothecary jars to intricately hand-engraved traditional Egyptian pottery vessels in our Gammbaz Posh line, each collection transforms fragrance into a sensory memory.
          </p>
        </div>
        <div className="lg:col-span-6">
          <div className="aspect-[3/4] lg:aspect-auto lg:h-full max-h-[480px] bg-[#F1F0EC] overflow-hidden">
            <BrandImage
              src={BRAND_IMAGES.craftsmanshipSoy}
              alt="Hand-pouring natural soy wax in the GAMMBAZ studio"
              title="GAMMBAZ Craftsmanship"
              eager
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* Light a Candle for Good */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 aspect-[4/3] bg-[#F1F0EC] border border-[#E4E2DC] overflow-hidden">
          <BrandImage
            src={BRAND_IMAGES.poshCollection}
            alt="Gammbaz Posh hand-engraved Egyptian pottery candles"
            title="Light a Candle for Good"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="lg:col-span-6 space-y-5">
          <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#7A5C38]">
            Social Impact
          </p>
          <h2 className="font-display text-3xl sm:text-4xl text-[#141413]">
            Light a Candle for Good — Ahl Masr Foundation
          </h2>
          <p className="text-[15px] text-[#5C5A55] leading-relaxed">
            Because fire can leave painful memories, GAMMBAZ set out from day one to turn warmth and flame into healing. A portion of GAMMBAZ sales supports the Ahl Masr Foundation, providing free medical care for burn survivors across Egypt, alongside welcoming burn survivors into our studio production line.
          </p>
          <div className="pt-4 border-t border-[#E4E2DC] space-y-2">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#141413]">
              Featured In
            </p>
            <p className="text-sm text-[#5C5A55]">
              Shark Tank Egypt · ELLE Egypt · CairoScene
            </p>
          </div>
          <Link
            to="/shop"
            className="inline-block px-6 py-3 bg-[#141413] text-white text-xs font-medium uppercase tracking-wider hover:bg-[#7A5C38] transition-colors"
          >
            Explore the Collection
          </Link>
        </div>
      </section>
    </div>
  );
}
