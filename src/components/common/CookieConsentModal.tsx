import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Cookie, SlidersHorizontal, X } from 'lucide-react';
import { useStore } from '../../store/useStore.ts';
import { TRANSLATIONS } from '../../i18n/translations.ts';

export function CookieConsentModal() {
  const cookieConsent = useStore((s) => s.cookieConsent);
  const cookieModalOpen = useStore((s) => s.cookieModalOpen);
  const setCookieConsent = useStore((s) => s.setCookieConsent);
  const setCookieModalOpen = useStore((s) => s.setCookieModalOpen);
  const lang = useStore((s) => s.lang);

  const [showPreferences, setShowPreferences] = useState(false);
  const [analytics, setAnalytics] = useState(cookieConsent?.analytics ?? true);
  const [personalization, setPersonalization] = useState(cookieConsent?.personalization ?? true);

  const visible = cookieConsent === null || cookieModalOpen;
  const t = TRANSLATIONS[lang].cookies;

  useEffect(() => {
    if (cookieConsent) {
      setAnalytics(cookieConsent.analytics);
      setPersonalization(cookieConsent.personalization);
    }
  }, [cookieConsent, cookieModalOpen]);

  useEffect(() => {
    if (!visible || cookieConsent === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCookieModalOpen(false);
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [visible, cookieConsent, setCookieModalOpen]);

  return (
    <AnimatePresence>
      {visible && (
        <div
          className="fixed bottom-3 sm:bottom-6 inset-x-0 z-40 px-3 sm:px-6 pointer-events-none flex justify-center"
          role="dialog"
          aria-modal="false"
          aria-labelledby="cookie-consent-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.985 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto w-full max-w-2xl rounded-2xl bg-white/95 dark:bg-[#191816]/95 backdrop-blur-md border border-[#E4E2DC] dark:border-[#2D2B27] shadow-[0_20px_50px_-12px_rgba(20,20,19,0.22)] dark:shadow-[0_24px_60px_-12px_rgba(0,0,0,0.75)] p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#F8F8F6] dark:bg-[#22211E] border border-[#E4E2DC] dark:border-[#2D2B27] flex items-center justify-center text-[#7A5C38] dark:text-[#C49A6C] shrink-0 mt-0.5">
                  <Cookie className="w-4 h-4" strokeWidth={1.65} />
                </div>
                <div className="min-w-0 space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#7A5C38] dark:text-[#C49A6C]">
                    {t.eyebrow}
                  </p>
                  <h2
                    id="cookie-consent-title"
                    className="font-display text-xl sm:text-2xl text-[#141413] dark:text-[#F4F1EA] leading-tight"
                  >
                    {t.title}
                  </h2>
                </div>
              </div>

              {cookieConsent !== null && (
                <button
                  type="button"
                  onClick={() => setCookieModalOpen(false)}
                  aria-label="Close cookie preferences"
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5C5A55] dark:text-[#ABA69D] hover:text-[#141413] dark:hover:text-[#F4F1EA] hover:bg-[#F1F0EC] dark:hover:bg-[#22211E] transition-colors shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <p className="text-xs sm:text-[13px] text-[#5C5A55] dark:text-[#ABA69D] leading-relaxed">
              {t.body}{' '}
              <Link
                to="/policies"
                onClick={() => {
                  if (cookieConsent !== null) setCookieModalOpen(false);
                }}
                className="text-[#141413] dark:text-[#F4F1EA] font-medium underline underline-offset-4 hover:text-[#7A5C38] dark:hover:text-[#C49A6C]"
              >
                {t.policyLink}
              </Link>
              .
            </p>

            <AnimatePresence initial={false}>
              {showPreferences && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="overflow-hidden"
                >
                  <div className="rounded-xl bg-[#F8F8F6] dark:bg-[#111110] border border-[#E4E2DC] dark:border-[#2D2B27] divide-y divide-[#E4E2DC] dark:divide-[#2D2B27] px-4">
                    {/* Essential */}
                    <div className="py-3 flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#141413] dark:text-[#F4F1EA]">
                          {t.essentialTitle}
                        </p>
                        <p className="text-[11px] text-[#5C5A55] dark:text-[#ABA69D] mt-0.5">
                          {t.essentialDesc}
                        </p>
                      </div>
                      <span className="text-[11px] font-medium text-[#7A5C38] dark:text-[#C49A6C] whitespace-nowrap shrink-0 pt-0.5">
                        {t.alwaysActive}
                      </span>
                    </div>

                    {/* Analytics */}
                    <label className="py-3 flex items-start justify-between gap-4 cursor-pointer">
                      <div className="min-w-0">
                        <span className="text-xs font-semibold text-[#141413] dark:text-[#F4F1EA] block">
                          {t.analyticsTitle}
                        </span>
                        <span className="text-[11px] text-[#5C5A55] dark:text-[#ABA69D] block mt-0.5">
                          {t.analyticsDesc}
                        </span>
                      </div>
                      <input
                        type="checkbox"
                        checked={analytics}
                        onChange={(e) => setAnalytics(e.target.checked)}
                        className="mt-1 w-4 h-4 rounded accent-[#7A5C38] dark:accent-[#C49A6C] shrink-0 cursor-pointer"
                      />
                    </label>

                    {/* Personalization */}
                    <label className="py-3 flex items-start justify-between gap-4 cursor-pointer">
                      <div className="min-w-0">
                        <span className="text-xs font-semibold text-[#141413] dark:text-[#F4F1EA] block">
                          {t.personalizationTitle}
                        </span>
                        <span className="text-[11px] text-[#5C5A55] dark:text-[#ABA69D] block mt-0.5">
                          {t.personalizationDesc}
                        </span>
                      </div>
                      <input
                        type="checkbox"
                        checked={personalization}
                        onChange={(e) => setPersonalization(e.target.checked)}
                        className="mt-1 w-4 h-4 rounded accent-[#7A5C38] dark:accent-[#C49A6C] shrink-0 cursor-pointer"
                      />
                    </label>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setShowPreferences((prev) => !prev)}
                className="inline-flex items-center justify-center sm:justify-start gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-[#5C5A55] dark:text-[#ABA69D] hover:text-[#141413] dark:hover:text-[#F4F1EA] hover:bg-[#F1F0EC] dark:hover:bg-[#22211E] transition-colors cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>{showPreferences ? t.hidePreferences : t.customize}</span>
              </button>

              <div className="flex flex-col min-[420px]:flex-row items-stretch min-[420px]:items-center gap-2 sm:gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    setCookieConsent({ analytics: false, personalization: false })
                  }
                  className="px-4 py-2.5 rounded-xl border border-[#E4E2DC] dark:border-[#2D2B27] bg-white dark:bg-[#191816] text-xs font-medium text-[#141413] dark:text-[#F4F1EA] hover:border-[#7A5C38] dark:hover:border-[#C49A6C] transition-colors whitespace-nowrap cursor-pointer"
                >
                  {t.essentialOnly}
                </button>

                {showPreferences ? (
                  <button
                    type="button"
                    onClick={() =>
                      setCookieConsent({ analytics, personalization })
                    }
                    className="px-5 py-2.5 rounded-xl bg-[#141413] dark:bg-[#F4F1EA] text-white dark:text-[#141413] text-xs font-medium uppercase tracking-wider hover:bg-[#7A5C38] dark:hover:bg-[#C49A6C] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {t.savePreferences}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      setCookieConsent({ analytics: true, personalization: true })
                    }
                    className="px-5 py-2.5 rounded-xl bg-[#141413] dark:bg-[#F4F1EA] text-white dark:text-[#141413] text-xs font-medium uppercase tracking-wider hover:bg-[#7A5C38] dark:hover:bg-[#C49A6C] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {t.acceptAll}
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
