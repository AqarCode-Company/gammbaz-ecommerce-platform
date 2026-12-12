interface BrandLogoProps {
  variant?: 'header' | 'drawer' | 'footer';
  className?: string;
}

export function BrandLogo({ variant = 'header', className = '' }: BrandLogoProps) {
  const isFooter = variant === 'footer';
  const isDrawer = variant === 'drawer';

  return (
    <span className={`inline-flex items-center gap-2 sm:gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className={`shrink-0 ${
          isFooter
            ? 'w-8 h-8'
            : isDrawer
              ? 'w-7 h-7'
              : 'w-6 h-6 min-[390px]:w-7 min-[390px]:h-7'
        }`}
      >
        <rect
          width="64"
          height="64"
          rx="14"
          className={isFooter ? 'fill-[#1F1E1B]' : 'fill-[#141413] dark:fill-[#F4F1EA]'}
        />
        <rect
          x="3.5"
          y="3.5"
          width="57"
          height="57"
          rx="11"
          stroke="#C49A6C"
          strokeOpacity={isFooter ? 0.6 : 0.55}
          strokeWidth="1.75"
        />
        <path
          d="M32 10.5C32 10.5 36.2 15.2 36.2 18.6C36.2 21 34.3 22.8 32 22.8C29.7 22.8 27.8 21 27.8 18.6C27.8 15.2 32 10.5 32 10.5Z"
          className={isFooter ? 'fill-[#C49A6C]' : 'fill-[#C49A6C] dark:fill-[#7A5C38]'}
        />
        <path
          d="M32 14.5C32 14.5 33.8 16.7 33.8 18.4C33.8 19.5 33 20.4 32 20.4C31 20.4 30.2 19.5 30.2 18.4C30.2 16.7 32 14.5 32 14.5Z"
          className={isFooter ? 'fill-[#F8F8F6]' : 'fill-[#F8F8F6] dark:fill-[#141413]'}
        />
        <path
          d="M42.5 30.8C40.1 27.9 36.6 26.4 32.3 26.4C24.9 26.4 19.5 31.8 19.5 39.2C19.5 46.6 24.8 52 32.3 52C36.8 52 40.5 50.2 43 47.2V38.8H32.6V41.6H39.6V46C37.9 48 35.4 49.1 32.5 49.1C26.9 49.1 23 44.8 23 39.2C23 33.6 27 29.3 32.6 29.3C35.8 29.3 38.4 30.5 40.2 32.8L42.5 30.8Z"
          className={isFooter ? 'fill-[#F8F8F6]' : 'fill-[#F8F8F6] dark:fill-[#141413]'}
        />
      </svg>
      <span
        className={`font-display font-semibold whitespace-nowrap ${
          isFooter
            ? 'text-3xl tracking-[0.14em] text-white'
            : isDrawer
              ? 'text-2xl tracking-[0.14em] text-[#141413] dark:text-[#F4F1EA]'
              : 'text-[17px] min-[390px]:text-xl sm:text-2xl xl:text-[26px] tracking-[0.09em] sm:tracking-[0.12em] xl:tracking-[0.14em] text-[#141413] dark:text-[#F4F1EA]'
        }`}
      >
        GAMMBAZ
      </span>
    </span>
  );
}
