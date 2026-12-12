import { Mail } from 'lucide-react';

interface SocialLinksProps {
  variant?: 'footer' | 'contact';
}

const SOCIAL_CHANNELS = [
  {
    id: 'instagram',
    label: 'Instagram (@gammbaz)',
    shortLabel: 'Instagram',
    handle: '@gammbaz',
    href: 'https://www.instagram.com/gammbaz/',
  },
  {
    id: 'tiktok',
    label: 'TikTok (@gammbaz)',
    shortLabel: 'TikTok',
    handle: '@gammbaz',
    href: 'https://www.tiktok.com/@gammbaz',
  },
  {
    id: 'facebook',
    label: 'Facebook (GAMMBAZ)',
    shortLabel: 'Facebook',
    handle: 'GAMMBAZ',
    href: 'https://www.facebook.com/gammbaz/',
  },
] as const;

function SocialGlyph({ id }: { id: (typeof SOCIAL_CHANNELS)[number]['id'] }) {
  if (id === 'instagram') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className="w-4 h-4" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.25" cy="6.75" r="0.8" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (id === 'tiktok') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
        <path d="M14 4v10.5a3.5 3.5 0 1 1-2.5-3.35" />
        <path d="M14 4c1 2.2 2.9 3.6 5.2 3.9" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
      <path d="M15 3h-2.5A4.5 4.5 0 0 0 8 7.5V10H5.5v3.5H8V21h3.5v-7.5h3L15 10h-3.5V7.5A1 1 0 0 1 12.5 6.5H15V3Z" />
    </svg>
  );
}

export function SocialLinks({ variant = 'footer' }: SocialLinksProps) {
  if (variant === 'contact') {
    return (
      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        {SOCIAL_CHANNELS.map((item) => (
          <a
            key={item.id}
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={item.label}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#E4E2DC] dark:border-[#2D2B27] bg-[#F8F8F6] dark:bg-[#22211E] text-xs font-medium text-[#141413] dark:text-[#F4F1EA] hover:border-[#7A5C38] dark:hover:border-[#C49A6C] hover:text-[#7A5C38] dark:hover:text-[#C49A6C] transition-colors"
          >
            <SocialGlyph id={item.id} />
            <span>{item.shortLabel}</span>
          </a>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-3 pt-2">
      <div className="flex flex-wrap items-center gap-2.5">
        {SOCIAL_CHANNELS.map((item) => (
          <a
            key={item.id}
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={item.label}
            title={item.label}
            className="w-10 h-10 rounded-xl bg-white/5 border border-white/15 flex items-center justify-center text-[#D5D1C8] hover:text-white hover:border-[#C49A6C] hover:bg-white/10 transition-colors"
          >
            <SocialGlyph id={item.id} />
          </a>
        ))}
        <a
          href="mailto:operations@gammbaz.com"
          aria-label="Email GAMMBAZ at operations@gammbaz.com"
          title="operations@gammbaz.com"
          className="inline-flex items-center gap-2 h-10 px-3.5 rounded-xl bg-white/5 border border-white/15 text-xs text-[#D5D1C8] hover:text-white hover:border-[#C49A6C] hover:bg-white/10 transition-colors"
        >
          <Mail className="w-4 h-4 shrink-0" strokeWidth={1.75} />
          <span>operations@gammbaz.com</span>
        </a>
      </div>
    </div>
  );
}
