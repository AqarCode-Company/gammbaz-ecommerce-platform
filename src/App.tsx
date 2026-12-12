import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './lib/firebase.ts';
import {
  checkIsAdmin,
  fetchCatalogProducts,
  fetchCollections,
  fetchSiteSettings,
  fetchUserWishlistIds,
  syncUserProfile,
} from './services/storefrontService.ts';
import { useStore } from './store/useStore.ts';
import { ErrorBoundary } from './components/common/ErrorBoundary.tsx';
import { Navbar } from './components/layout/Navbar.tsx';
import { Footer } from './components/layout/Footer.tsx';
import { CartDrawer } from './components/cart/CartDrawer.tsx';
import { QuickViewModal } from './components/product/QuickViewModal.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { ShopPage } from './pages/ShopPage.tsx';
import { CollectionsPage } from './pages/CollectionsPage.tsx';
import { ProductDetailPage } from './pages/ProductDetailPage.tsx';
import { CartPage } from './pages/CartPage.tsx';
import { CheckoutPage } from './pages/CheckoutPage.tsx';
import { AccountPage } from './pages/AccountPage.tsx';
import { AboutPage } from './pages/AboutPage.tsx';
import { FaqPage } from './pages/FaqPage.tsx';
import { ContactPage } from './pages/ContactPage.tsx';
import { PoliciesPage } from './pages/PoliciesPage.tsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.tsx';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  const setCatalog = useStore((s) => s.setCatalog);
  const setAuthState = useStore((s) => s.setAuthState);
  const setWishlistIds = useStore((s) => s.setWishlistIds);

  useEffect(() => {
    let active = true;
    Promise.all([fetchCatalogProducts(false), fetchCollections(), fetchSiteSettings()]).then(
      ([prods, cols, settings]) => {
        if (active) {
          setCatalog(prods, cols, settings);
        }
      },
    );

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      if (!user) {
        setAuthState({ user: null, authReady: true, isAdmin: false, profile: null });
        return;
      }

      const [adminFlag, profile, wishlist] = await Promise.all([
        checkIsAdmin(user.uid, user.email, user.emailVerified),
        syncUserProfile().catch(() => null),
        fetchUserWishlistIds().catch(() => []),
      ]);

      if (active) {
        setAuthState({ user, authReady: true, isAdmin: adminFlag, profile });
        if (wishlist.length > 0) {
          setWishlistIds(wishlist);
        }
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [setCatalog, setAuthState, setWishlistIds]);

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <ScrollToTop />
        <div className="min-h-screen flex flex-col bg-[#F8F8F6] text-[#141413]">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/shop" element={<ShopPage />} />
              <Route path="/collections" element={<CollectionsPage />} />
              <Route path="/collections/:slug" element={<CollectionsPage />} />
              <Route path="/products/:slug" element={<ProductDetailPage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/account" element={<AccountPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/faq" element={<FaqPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/policies" element={<PoliciesPage />} />
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="*" element={<HomePage />} />
            </Routes>
          </main>
          <Footer />
          <CartDrawer />
          <QuickViewModal />
        </div>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
