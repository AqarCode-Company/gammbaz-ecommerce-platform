import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { useStore } from '../../store/useStore.ts';
import { TRANSLATIONS } from '../../i18n/translations.ts';
import { useFormatPrice } from '../../lib/currency.ts';
import { CurrencyDropdown } from '../common/CurrencyDropdown.tsx';

export function Footer() {
  const lang = useStore((s) => s.lang);
  const setCookieModalOpen = useStore((s) => s.setCookieModalOpen);
  const { egpPerUsd } = useFormatPrice();
  const t = TRANSLATIONS[lang].footer;
  const nav = TRANSLATIONS[lang].nav;

  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [feedback, setFeedback] = useState('');

  const handleSubscribe = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !consent) {
      setStatus('error');
      setFeedback('Please enter your email and accept privacy consent.');
      return;
    }
    setStatus('submitting');
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), name: name.trim(), consent }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus('error');
        setFeedback(data.error || 'Unable to subscribe.');
        return;
      }
      setStatus('success');
      setFeedback(data.message || 'Subscribed to GAMMBAZ releases.');
      setEmail('');
      setName('');
      setConsent(false);
    } catch {
      setStatus('error');
      setFeedback('Network error. Please try again.');
    }
  };

  return (
    <footer className="bg-[#141413] dark:bg-[#0B0B0A] text-[#F8F8F6] border-t border-[#2A2926] dark:border-[#2D2B27]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-16 lg:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 pb-14 border-b border-white/10">
          {/* Brand Introduction */}
          <div className="lg:col-span-4 space-y-4">
            <Link
              to="/"
              className="inline-block font-display text-3xl tracking-[0.14em] text-white"
            >
              GAMMBAZ
            </Link>
            <p className="text-sm text-[#B8B4AC] leading-relaxed max-w-sm">
              {t.intro}
            </p>
            <div className="flex flex-wrap items-center gap-6 pt-2 text-xs text-[#D5D1C8]">
              <a
                href="https://www.instagram.com/gammbaz/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white underline underline-offset-4 transition-colors"
              >
                Instagram (@gammbaz)
              </a>
              <a
                href="mailto:operations@gammbaz.com"
                className="hover:text-white underline underline-offset-4 transition-colors"
              >
                operations@gammbaz.com
              </a>
            </div>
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
            <form onSubmit={handleSubscribe} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="First name (optional)"
                  aria-label="First name"
                  className="rounded-xl bg-white/5 border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-[#8E8A82] focus:outline-none focus:border-[#C49A6C] focus:ring-2 focus:ring-[#C49A6C]/20 transition-all"
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  aria-label="Email address"
                  className="rounded-xl bg-white/5 border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-[#8E8A82] focus:outline-none focus:border-[#C49A6C] focus:ring-2 focus:ring-[#C49A6C]/20 transition-all"
                />
              </div>
              <label className="flex items-start gap-2.5 text-xs text-[#B8B4AC] cursor-pointer">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 rounded accent-[#C49A6C]"
                />
                <span>{t.consent}</span>
              </label>
              <button
                type="submit"
                disabled={status === 'submitting'}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#141413] text-xs font-semibold uppercase tracking-wider hover:bg-[#C49A6C] hover:text-[#141413] transition-colors cursor-pointer disabled:opacity-60"
              >
                <span>{status === 'submitting' ? t.subscribing : t.subscribe}</span>
                <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
              </button>
              {feedback && (
                <p
                  className={`text-xs flex items-center gap-1.5 ${
                    status === 'success' ? 'text-[#D4E2C8]' : 'text-[#F0B8B0]'
                  }`}
                >
                  {status === 'success' && <Check className="w-3.5 h-3.5" />}
                  <span>{feedback}</span>
                </p>
              )}
            </form>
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
