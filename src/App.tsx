import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { MotionConfig, motion } from 'motion/react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, firebaseConfigured } from './lib/firebase.ts';
import {
  checkIsAdmin,
  fetchCatalogProducts,
  fetchCollections,
  fetchSiteSettings,
  fetchUserWishlistIds,
  syncUserProfile,
} from './services/storefrontService.ts';
import { useStore } from './store/useStore.ts';
import { fetchLiveStock } from './services/orderApi.ts';
import { ErrorBoundary } from './components/common/ErrorBoundary.tsx';
import { Navbar } from './components/layout/Navbar.tsx';
import { Footer } from './components/layout/Footer.tsx';
import { CartDrawer } from './components/cart/CartDrawer.tsx';
import { QuickViewModal } from './components/product/QuickViewModal.tsx';
import { SearchModal } from './components/search/SearchModal.tsx';
import { CookieConsentModal } from './components/common/CookieConsentModal.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { PreviewNotice } from './components/common/PreviewNotice.tsx';

const ShopPage = lazy(() => import('./pages/ShopPage.tsx').then((m) => ({ default: m.ShopPage })));
const CollectionsPage = lazy(() => import('./pages/CollectionsPage.tsx').then((m) => ({ default: m.CollectionsPage })));
const ProductDetailPage = lazy(() => import('./pages/ProductDetailPage.tsx').then((m) => ({ default: m.ProductDetailPage })));
const CartPage = lazy(() => import('./pages/CartPage.tsx').then((m) => ({ default: m.CartPage })));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage.tsx').then((m) => ({ default: m.CheckoutPage })));
const AccountPage = lazy(() => import('./pages/AccountPage.tsx').then((m) => ({ default: m.AccountPage })));
const AboutPage = lazy(() => import('./pages/AboutPage.tsx').then((m) => ({ default: m.AboutPage })));
const FaqPage = lazy(() => import('./pages/FaqPage.tsx').then((m) => ({ default: m.FaqPage })));
const ContactPage = lazy(() => import('./pages/ContactPage.tsx').then((m) => ({ default: m.ContactPage })));
const PoliciesPage = lazy(() => import('./pages/PoliciesPage.tsx').then((m) => ({ default: m.PoliciesPage })));
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage.tsx').then((m) => ({ default: m.AdminDashboardPage })));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function AnimatedMainRoutes() {
  const location = useLocation();

  return (
    <main className="flex-1 min-w-0">
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      >
        <Suspense fallback={<p className="p-8" role="status">Loading…</p>}>
          <Routes location={location}>
            <Route path="/" element={<HomePage />} />
            <Route path="/shop" element={<ShopPage />} />
            <Route path="/collections" element={<CollectionsPage />} />
            <Route path="/collections/:slug" element={<CollectionsPage />} />
            <Route path="/products/:slug" element={<ProductDetailPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/account" element={firebaseConfigured ? <AccountPage /> : <PreviewNotice feature="Customer accounts" />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/faq" element={<FaqPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/policies" element={<PoliciesPage />} />
            <Route path="/admin" element={firebaseConfigured ? <AdminDashboardPage /> : <PreviewNotice feature="Studio admin" />} />
            <Route path="*" element={<HomePage />} />
          </Routes>
        </Suspense>
      </motion.div>
    </main>
  );
}

export default function App() {
  const setCatalog = useStore((s) => s.setCatalog);
  const setAuthState = useStore((s) => s.setAuthState);
  const setWishlistIds = useStore((s) => s.setWishlistIds);
  const setExchangeRate = useStore((s) => s.setExchangeRate);
  const theme = useStore((s) => s.theme);
  const lang = useStore((s) => s.lang);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    let active = true;
    Promise.all([fetchCatalogProducts(false), fetchCollections(), fetchSiteSettings(), fetchLiveStock()]).then(
      ([prods, cols, settings, liveStock]) => {
        if (!active) return;
        const merged = prods.map((product) =>
          typeof liveStock[product.id] === 'number'
            ? {
                ...product,
                stock: liveStock[product.id],
                availability: liveStock[product.id] <= 0 ? ('sold_out' as const) : product.availability,
              }
            : product,
        );
        setCatalog(merged, cols, settings);
      },
    );

    fetch('/api/exchange-rate')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (
          active &&
          data &&
          typeof data.egpToUsd === 'number' &&
          Number.isFinite(data.egpToUsd) &&
          data.egpToUsd > 0
        ) {
          setExchangeRate(
            data.egpToUsd,
            data.source === 'live' ? 'live' : 'fallback',
            typeof data.updatedAtIso === 'string' ? data.updatedAtIso : new Date().toISOString(),
          );
        }
      })
      .catch(() => {
        // Keep safe fallback rate in store
      });

    if (!auth) {
      setAuthState({ user: null, authReady: true, isAdmin: false, profile: null });
      return () => { active = false; };
    }
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      if (!user) {
        setAuthState({ user: null, authReady: true, isAdmin: false, profile: null });
        return;
      }

      const [adminFlag, profile, wishlist] = await Promise.all([
        checkIsAdmin(user.uid, user.emailVerified),
        syncUserProfile().catch(() => null),
        fetchUserWishlistIds().catch(() => []),
      ]);

      if (active && auth?.currentUser?.uid === user.uid) {
        setAuthState({ user, authReady: true, isAdmin: adminFlag, profile });
        setWishlistIds(wishlist);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [setCatalog, setAuthState, setWishlistIds, setExchangeRate]);

  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <BrowserRouter>
          <ScrollToTop />
          <div className="min-h-screen w-full overflow-x-clip flex flex-col bg-[#F8F8F6] dark:bg-[#111110] text-[#141413] dark:text-[#F4F1EA] transition-colors duration-200">
            <Navbar />
            <AnimatedMainRoutes />
            <Footer />
            <CartDrawer />
            <QuickViewModal />
            <SearchModal />
            <CookieConsentModal />
          </div>
        </BrowserRouter>
      </MotionConfig>
    </ErrorBoundary>
  );
}
