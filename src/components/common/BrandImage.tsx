import { useState } from 'react';
import { Flame } from 'lucide-react';

interface BrandImageProps {
  src: string;
  alt: string;
  title?: string;
  className?: string;
  eager?: boolean;
}

export function BrandImage({ src, alt, title, className = '', eager = false }: BrandImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#F1F0EC] text-[#5C5A55] p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Flame className="w-6 h-6 text-[#7A5C38] mb-2" strokeWidth={1.5} />
        <span className="font-display text-lg text-[#141413] leading-snug">
          {title || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading={eager ? 'eager' : 'lazy'}
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
