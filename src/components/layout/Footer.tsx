import { Link } from 'react-router-dom';
import { useStore } from '../../store/useStore.ts';
import { TRANSLATIONS } from '../../i18n/translations.ts';
import { useFormatPrice } from '../../lib/currency.ts';
import { CurrencyDropdown } from '../common/CurrencyDropdown.tsx';
import { BrandLogo } from '../common/BrandLogo.tsx';
import { SocialLinks } from '../common/SocialLinks.tsx';

export function Footer() {
  const lang = useStore((s) => s.lang);
  const setCookieModalOpen = useStore((s) => s.setCookieModalOpen);
  const { egpPerUsd } = useFormatPrice();
  const t = TRANSLATIONS[lang].footer;
  const nav = TRANSLATIONS[lang].nav;

  return (
    <footer className="bg-[#141413] dark:bg-[#0B0B0A] text-[#F8F8F6] border-t border-[#2A2926] dark:border-[#2D2B27]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-16 lg:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 pb-14 border-b border-white/10">
          {/* Brand Introduction */}
          <div className="lg:col-span-4 space-y-4">
            <Link
              to="/"
              aria-label="GAMMBAZ Home"
              className="inline-block hover:opacity-90 transition-opacity"
            >
              <BrandLogo variant="footer" />
            </Link>
            <p className="text-sm text-[#B8B4AC] leading-relaxed max-w-sm">
              {t.intro}
            </p>
            <SocialLinks variant="footer" />
          </div>

          {/* Navigation Columns */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-[#B8B4AC]">
              {t.exploreTitle}
            </h3>
            <ul className="space-y-2.5 text-sm text-[#E5E2DC]">
              <li><Link to="/shop" className="hover:text-white transition-colors">{nav.shop}</Link></li>
              <li><Link to="/collections" className="hover:text-white transition-colors">{nav.collections}</Link></li>
              <li><Link to="/collections/gammbaz-posh" className="hover:text-white transition-colors">Gammbaz Posh</Link></li>
              <li><Link to="/collections/gammbaz-og" className="hover:text-white transition-colors">Gammbaz OG</Link></li>
              <li><Link to="/collections/cozy-szn" className="hover:text-white transition-colors">COZY SZN</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-[#B8B4AC]">
              {t.maisonTitle}
            </h3>
            <ul className="space-y-2.5 text-sm text-[#E5E2DC]">
              <li><Link to="/about" className="hover:text-white transition-colors">{nav.story}</Link></li>
              <li><Link to="/faq" className="hover:text-white transition-colors">{nav.faq}</Link></li>
              <li><Link to="/policies" className="hover:text-white transition-colors">Shipping &amp; Returns</Link></li>
              <li><Link to="/contact" className="hover:text-white transition-colors">{nav.contact}</Link></li>
              <li><Link to="/admin" className="hover:text-[#B8B4AC] transition-colors">{nav.admin}</Link></li>
            </ul>
          </div>

          {/* Newsletter */}
          <div className="lg:col-span-4 space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-[#B8B4AC]">
              {t.newsletterTitle}
            </h3>
            <p className="text-sm text-[#B8B4AC] leading-relaxed">
              {t.newsletterBody}
            </p>
            <p className="text-xs text-[#B8B4AC]">{lang === 'ar' ? 'الاشتراك غير متاح في النسخة التجريبية.' : 'Newsletter sign-up is not available in this preview.'}</p>
          </div>
        </div>

        <div className="pt-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5 text-xs text-[#8E8A82]">
          <p>© {new Date().getFullYear()} {t.copyright}</p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link to="/policies" className="hover:text-white transition-colors">Privacy &amp; Terms</Link>
            <button
              type="button"
              onClick={() => setCookieModalOpen(true)}
              className="hover:text-white transition-colors cursor-pointer"
            >
              {t.cookieSettings}
            </button>
            <Link to="/policies" className="hover:text-white transition-colors">Shipping Policy</Link>
            <Link to="/policies" className="hover:text-white transition-colors">14-Day Returns</Link>
            <div className="flex items-center gap-3">
              <span className="text-[11px] text-[#8E8A82] tabular-nums hidden sm:inline">
                1 USD ≈ {egpPerUsd.toFixed(2)} EGP
              </span>
              <CurrencyDropdown variant="footer" />
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
