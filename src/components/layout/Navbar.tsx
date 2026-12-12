import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Globe, Menu, Moon, Search, ShoppingBag, Sun, X } from 'lucide-react';
import { useStore } from '../../store/useStore.ts';
import { TRANSLATIONS } from '../../i18n/translations.ts';
import { Drawer } from '../ui/Drawer.tsx';
import { CurrencyDropdown } from '../common/CurrencyDropdown.tsx';

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const cart = useStore((s) => s.cart);
  const theme = useStore((s) => s.theme);
  const lang = useStore((s) => s.lang);
  const isAdmin = useStore((s) => s.isAdmin);
  const toggleTheme = useStore((s) => s.toggleTheme);
  const toggleLang = useStore((s) => s.toggleLang);
  const setCartDrawerOpen = useStore((s) => s.setCartDrawerOpen);
  const setSearchModalOpen = useStore((s) => s.setSearchModalOpen);

  const t = TRANSLATIONS[lang].nav;
  const totalCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  // Close mobile/tablet drawer on route change or resize into desktop breakpoint
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const handleChange = (e: MediaQueryListEvent) => {
      if (e.matches) setMobileOpen(false);
    };
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  const navLinks = isAdmin
    ? [
        { label: t.shop, to: '/shop' },
        { label: t.collections, to: '/collections' },
        { label: t.story, to: '/about' },
        { label: t.account, to: '/account' },
        { label: t.admin, to: '/admin' },
      ]
    : [
        { label: t.shop, to: '/shop' },
        { label: t.collections, to: '/collections' },
        { label: t.story, to: '/about' },
        { label: t.faq, to: '/faq' },
        { label: t.account, to: '/account' },
      ];

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-[#F8F8F6]/85 dark:bg-[#111110]/85 backdrop-blur-md border-b border-[#E4E2DC]/80 dark:border-[#2D2B27]/80 transition-colors">
        <div className="max-w-[1280px] mx-auto px-3 sm:px-6 xl:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4 lg:gap-6 xl:gap-8">
          {/* Zone 1: Menu Trigger (< lg) + Single-line Brand Wordmark */}
          <div className="flex items-center gap-1 sm:gap-2.5 min-w-0 shrink-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
              className="lg:hidden w-9 sm:w-10 h-10 -ms-1.5 sm:-ms-2 rounded-xl flex items-center justify-center text-[#141413] dark:text-[#F4F1EA] hover:bg-[#F1F0EC] dark:hover:bg-[#22211E] hover:text-[#7A5C38] dark:hover:text-[#C49A6C] transition-colors cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" strokeWidth={1.5} />
            </button>
            <Link
              to="/"
              className="font-display text-[17px] min-[390px]:text-xl sm:text-2xl xl:text-[26px] font-semibold tracking-[0.09em] sm:tracking-[0.12em] xl:tracking-[0.14em] text-[#141413] dark:text-[#F4F1EA] whitespace-nowrap shrink-0"
            >
              GAMMBAZ
            </Link>
          </div>

          {/* Zone 2: 5 concise single-line text nav links (lg+ desktop) */}
          <nav
            className="hidden lg:flex items-center lg:gap-4 xl:gap-7 min-w-0"
            aria-label="Primary navigation"
          >
            {navLinks.map((item) => {
              const active =
                item.to === '/'
                  ? location.pathname === '/'
                  : location.pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`text-[13px] font-medium tracking-wide whitespace-nowrap shrink-0 pb-0.5 transition-colors border-b ${
                    active
                      ? 'text-[#141413] dark:text-[#F4F1EA] border-[#7A5C38] dark:border-[#C49A6C]'
                      : 'text-[#5C5A55] dark:text-[#ABA69D] border-transparent hover:text-[#141413] dark:hover:text-[#F4F1EA] hover:border-[#E4E2DC] dark:hover:border-[#2D2B27]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: Search, Currency, Language, Theme & Primary Bag CTA */}
          <div className="flex items-center gap-0.5 sm:gap-1.5 xl:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchModalOpen(true)}
              aria-label={t.searchLabel}
              className="w-9 sm:w-10 h-10 rounded-xl flex items-center justify-center text-[#5C5A55] dark:text-[#ABA69D] hover:text-[#141413] dark:hover:text-[#F4F1EA] hover:bg-[#F1F0EC] dark:hover:bg-[#22211E] transition-colors cursor-pointer shrink-0"
            >
              <Search className="w-[18px] h-[18px]" strokeWidth={1.5} />
            </button>

            <div className="hidden min-[375px]:block shrink-0">
              <CurrencyDropdown variant="header" />
            </div>

            <button
              type="button"
              onClick={toggleLang}
              aria-label="Toggle language"
              className="hidden sm:inline-flex items-center gap-1.5 h-10 px-2.5 xl:px-3 rounded-xl text-xs font-medium text-[#5C5A55] dark:text-[#ABA69D] hover:text-[#141413] dark:hover:text-[#F4F1EA] hover:bg-[#F1F0EC] dark:hover:bg-[#22211E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>{t.langSwitch}</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'light' ? t.themeToDark : t.themeToLight}
              className="w-9 sm:w-10 h-10 rounded-xl flex items-center justify-center text-[#5C5A55] dark:text-[#ABA69D] hover:text-[#141413] dark:hover:text-[#F4F1EA] hover:bg-[#F1F0EC] dark:hover:bg-[#22211E] transition-colors cursor-pointer shrink-0"
            >
              {theme === 'light' ? (
                <Moon className="w-[17px] h-[17px]" strokeWidth={1.5} />
              ) : (
                <Sun className="w-[17px] h-[17px]" strokeWidth={1.5} />
              )}
            </button>

            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              aria-label={`${t.bag} (${totalCount})`}
              className="inline-flex items-center justify-center gap-1 sm:gap-2 h-9 sm:h-10 px-2.5 sm:px-4 rounded-xl bg-[#141413] dark:bg-[#F4F1EA] text-white dark:text-[#141413] text-xs font-medium tracking-wider uppercase shadow-xs hover:bg-[#7A5C38] dark:hover:bg-[#C49A6C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span className="tabular-nums hidden min-[480px]:inline">
                {t.bag} ({totalCount})
              </span>
              <span className="tabular-nums min-[480px]:hidden">({totalCount})</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile & Tablet Navigation Drawer (portaled outside sticky backdrop-blur header) */}
      <Drawer
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        side={lang === 'ar' ? 'right' : 'left'}
        ariaLabel="Navigation menu"
        widthClass="w-80 max-w-[85vw]"
      >
        <div className="p-6 flex flex-col justify-between gap-6 h-full overflow-y-auto">
          <div>
            <div className="flex items-center justify-between pb-5 border-b border-[#E4E2DC] dark:border-[#2D2B27]">
              <span className="font-display text-2xl font-semibold tracking-[0.14em] text-[#141413] dark:text-[#F4F1EA]">
                GAMMBAZ
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="w-10 h-10 rounded-xl flex items-center justify-center text-[#141413] dark:text-[#F4F1EA] hover:bg-[#F1F0EC] dark:hover:bg-[#22211E] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="mt-5 flex flex-col gap-1.5">
              {[
                { label: t.shop, to: '/shop' },
                { label: t.collections, to: '/collections' },
                { label: t.story, to: '/about' },
                { label: t.faq, to: '/faq' },
                { label: t.account, to: '/account' },
                { label: t.contact, to: '/contact' },
              ].map((item) => {
                const active = location.pathname.startsWith(item.to);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={`text-base font-medium px-3.5 py-2.5 rounded-xl transition-colors ${
                      active
                        ? 'bg-[#F1F0EC] dark:bg-[#22211E] text-[#7A5C38] dark:text-[#C49A6C]'
                        : 'text-[#141413] dark:text-[#F4F1EA] hover:bg-[#F1F0EC] dark:hover:bg-[#22211E]'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
              <Link
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className={`text-sm font-medium px-3.5 py-2.5 rounded-xl transition-colors ${
                  location.pathname.startsWith('/admin')
                    ? 'bg-[#F1F0EC] dark:bg-[#22211E] text-[#7A5C38] dark:text-[#C49A6C]'
                    : 'text-[#7A5C38] dark:text-[#C49A6C] hover:bg-[#F1F0EC] dark:hover:bg-[#22211E]'
                }`}
              >
                {t.admin}
              </Link>
            </nav>
          </div>

          <div className="pt-5 border-t border-[#E4E2DC] dark:border-[#2D2B27] space-y-3 shrink-0">
            <CurrencyDropdown variant="drawer" />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleLang}
                className="flex-1 py-2.5 rounded-xl border border-[#E4E2DC] dark:border-[#2D2B27] text-xs font-medium text-[#141413] dark:text-[#F4F1EA] hover:border-[#7A5C38] dark:hover:border-[#C49A6C] transition-colors cursor-pointer"
              >
                {lang === 'en' ? 'العربية' : 'English'}
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                className="flex-1 py-2.5 rounded-xl border border-[#E4E2DC] dark:border-[#2D2B27] text-xs font-medium text-[#141413] dark:text-[#F4F1EA] hover:border-[#7A5C38] dark:hover:border-[#C49A6C] transition-colors cursor-pointer"
              >
                {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
              </button>
            </div>
          </div>
        </div>
      </Drawer>
    </>
  );
}
