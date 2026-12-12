import { Link, useParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useStore } from '../store/useStore.ts';
import { BrandImage } from '../components/common/BrandImage.tsx';
import { ProductCard } from '../components/product/ProductCard.tsx';

export function CollectionsPage() {
  const { slug } = useParams<{ slug?: string }>();
  const collections = useStore((s) => s.collections);
  const products = useStore((s) => s.products);

  if (slug) {
    const activeCollection = collections.find((c) => c.slug === slug);
    const collectionProducts = products.filter(
      (p) => p.published && p.collectionSlug === slug,
    );

    if (!activeCollection) {
      return (
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-24 text-center space-y-4">
          <h1 className="font-display text-4xl text-[#141413]">Collection not found</h1>
          <Link
            to="/collections"
            className="inline-block px-6 py-3 bg-[#141413] text-white text-xs font-medium uppercase tracking-wider"
          >
            View All Collections
          </Link>
        </div>
      );
    }

    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-12 lg:py-16 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-white border border-[#E4E2DC] p-6 sm:p-10">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-4">
            <Link
              to="/collections"
              className="text-xs font-medium uppercase tracking-wider text-[#7A5C38]"
            >
              All Collections
            </Link>
            <h1 className="font-display text-4xl sm:text-5xl text-[#141413]">
              {activeCollection.name}
            </h1>
            <p className="text-[15px] text-[#5C5A55] leading-relaxed max-w-lg">
              {activeCollection.description}
            </p>
            <p className="text-xs text-[#5C5A55] tabular-nums pt-2">
              {collectionProducts.length} handcrafted fragrance{collectionProducts.length === 1 ? '' : 's'} in this edit
            </p>
          </div>
          <div className="lg:col-span-6">
            <div className="aspect-[4/3] lg:h-full bg-[#F1F0EC] overflow-hidden">
              <BrandImage
                src={activeCollection.imageUrl}
                alt={activeCollection.name}
                title={activeCollection.name}
                eager
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {collectionProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-12 lg:py-16 space-y-12">
      <div className="pb-8 border-b border-[#E4E2DC]">
        <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#7A5C38] mb-2">
          GAMMBAZ Editions
        </p>
        <h1 className="font-display text-4xl sm:text-5xl text-[#141413]">
          All Candle Collections
        </h1>
        <p className="text-[15px] text-[#5C5A55] mt-3 max-w-2xl leading-relaxed">
          From our signature 300ml Gammbaz OG line and hand-engraved Egyptian pottery vessels in Gammbaz Posh to beloved Cairo collaborations.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {collections.map((col) => {
          const count = products.filter((p) => p.published && p.collectionSlug === col.slug).length;
          return (
            <Link
              key={col.id}
              to={`/collections/${col.slug}`}
              className="group bg-white border border-[#E4E2DC] grid grid-cols-1 sm:grid-cols-12 overflow-hidden hover:-translate-y-0.5 transition-transform duration-200"
            >
              <div className="sm:col-span-5 aspect-[4/3] sm:aspect-auto bg-[#F1F0EC] overflow-hidden">
                <BrandImage
                  src={col.imageUrl}
                  alt={col.name}
                  title={col.name}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </div>
              <div className="sm:col-span-7 p-6 flex flex-col justify-between gap-4">
                <div>
                  <p className="text-xs text-[#5C5A55] tabular-nums mb-1">
                    {count} Fragrance{count === 1 ? '' : 's'}
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl text-[#141413] group-hover:text-[#7A5C38] transition-colors">
                    {col.name}
                  </h2>
                  <p className="text-sm text-[#5C5A55] mt-2 leading-relaxed">
                    {col.description}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[#141413]">
                  <span>View Collection</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
