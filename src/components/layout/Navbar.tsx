import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, Search, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../../store/useStore.ts';

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const cart = useStore((s) => s.cart);
  const setCartDrawerOpen = useStore((s) => s.setCartDrawerOpen);

  const totalCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  const navLinks = [
    { label: 'Shop', to: '/shop' },
    { label: 'Collections', to: '/collections' },
    { label: 'Our Story', to: '/about' },
    { label: 'FAQ', to: '/faq' },
    { label: 'Account', to: '/account' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#F8F8F6]/95 backdrop-blur-sm border-b border-[#E4E2DC]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            className="md:hidden p-2 -ml-2 text-[#141413] hover:text-[#7A5C38] transition-colors"
          >
            <Menu className="w-5 h-5" strokeWidth={1.5} />
          </button>
          <Link
            to="/"
            className="font-display text-2xl sm:text-[26px] font-semibold tracking-[0.14em] text-[#141413] whitespace-nowrap shrink-0"
          >
            GAMMBAZ
          </Link>
        </div>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav className="hidden md:flex items-center gap-8" aria-label="Primary navigation">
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
                    ? 'text-[#141413] border-[#7A5C38]'
                    : 'text-[#5C5A55] border-transparent hover:text-[#141413] hover:border-[#E4E2DC]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: Search trigger + Bag action */}
        <div className="flex items-center gap-4 shrink-0">
          <Link
            to="/shop?search=focus"
            aria-label="Search candles and scents"
            className="p-2 text-[#5C5A55] hover:text-[#141413] transition-colors whitespace-nowrap shrink-0"
          >
            <Search className="w-[18px] h-[18px]" strokeWidth={1.5} />
          </Link>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#141413] text-white text-xs font-medium tracking-wider uppercase hover:bg-[#7A5C38] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span className="tabular-nums">Bag ({totalCount})</span>
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-72 max-w-[82vw] bg-[#F8F8F6] h-full p-6 flex flex-col justify-between border-r border-[#E4E2DC]">
            <div>
              <div className="flex items-center justify-between pb-6 border-b border-[#E4E2DC]">
                <span className="font-display text-2xl font-semibold tracking-[0.14em]">
                  GAMMBAZ
                </span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-2 text-[#141413]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="mt-6 flex flex-col gap-4">
                {navLinks.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className="text-base font-medium text-[#141413] py-1.5 border-b border-[#E4E2DC]/60"
                  >
                    {item.label}
                  </Link>
                ))}
                <Link
                  to="/contact"
                  onClick={() => setMobileOpen(false)}
                  className="text-base font-medium text-[#141413] py-1.5 border-b border-[#E4E2DC]/60"
                >
                  Contact
                </Link>
                <Link
                  to="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="text-sm text-[#5C5A55] py-1.5"
                >
                  Studio Admin
                </Link>
              </nav>
            </div>
            <p className="text-xs text-[#5C5A55] leading-relaxed">
              Hand-poured soy wax candles crafted in Egypt.
            </p>
          </div>
        </div>
      )}
    </header>
  );
}
