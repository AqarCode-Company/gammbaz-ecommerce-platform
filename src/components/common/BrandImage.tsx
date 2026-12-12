import { useState } from 'react';
import { Flame } from 'lucide-react';
import { resolveBrandImageUrl } from '../../data/gammbazCatalog.ts';

interface BrandImageProps {
  src: string;
  alt: string;
  title?: string;
  className?: string;
  eager?: boolean;
}

export function BrandImage({ src, alt, title, className = '', eager = false }: BrandImageProps) {
  const [failed, setFailed] = useState(false);
  const resolvedSrc = resolveBrandImageUrl(src);

  if (failed || !resolvedSrc) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#F1F0EC] dark:bg-[#22211E] text-[#5C5A55] dark:text-[#ABA69D] p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Flame className="w-6 h-6 text-[#7A5C38] dark:text-[#C49A6C] mb-2" strokeWidth={1.5} />
        <span className="font-display text-lg text-[#141413] dark:text-[#F4F1EA] leading-snug">
          {title || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      loading={eager ? 'eager' : 'lazy'}
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
