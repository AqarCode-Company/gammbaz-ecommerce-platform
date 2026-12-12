import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from 'firebase/auth';
import type {
  CartItem,
  Collection,
  Product,
  SiteSettings,
  UserProfile,
} from '../types/ecommerce.ts';
import type { AppLanguage } from '../i18n/translations.ts';
import {
  INITIAL_COLLECTIONS,
  INITIAL_PRODUCTS,
  INITIAL_SITE_SETTINGS,
} from '../data/gammbazCatalog.ts';

export type ThemeMode = 'light' | 'dark';
export type CurrencyCode = 'EGP' | 'USD';

export interface CookieConsentPreferences {
  essential: true;
  analytics: boolean;
  personalization: boolean;
  decidedAtIso: string;
}

interface StoreState {
  products: Product[];
  collections: Collection[];
  siteSettings: SiteSettings;
  catalogLoaded: boolean;

  cart: CartItem[];
  wishlistIds: string[];
  appliedCouponCode: string | null;
  giftMessage: string;
  recentOrderNumbers: string[];

  theme: ThemeMode;
  lang: AppLanguage;
  currency: CurrencyCode;
  egpToUsdRate: number;
  exchangeRateSource: 'live' | 'fallback';
  exchangeRateUpdatedAt: string | null;

  cartDrawerOpen: boolean;
  searchModalOpen: boolean;
  cookieModalOpen: boolean;
  cookieConsent: CookieConsentPreferences | null;
  quickViewProduct: Product | null;

  authUser: User | null;
  authReady: boolean;
  isAdmin: boolean;
  userProfile: UserProfile | null;

  setCatalog: (products: Product[], collections: Collection[], settings?: SiteSettings) => void;
  setAuthState: (payload: {
    user: User | null;
    authReady: boolean;
    isAdmin: boolean;
    profile: UserProfile | null;
  }) => void;
  setWishlistIds: (ids: string[]) => void;

  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;
  toggleLang: () => void;
  setLang: (lang: AppLanguage) => void;
  setCurrency: (currency: CurrencyCode) => void;
  setExchangeRate: (rate: number, source: 'live' | 'fallback', updatedAt: string) => void;

  addToCart: (product: Product, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateCartQty: (productId: string, quantity: number) => void;
  clearCart: () => void;
  setAppliedCouponCode: (code: string | null) => void;
  setGiftMessage: (message: string) => void;
  toggleWishlistLocal: (productId: string) => boolean;

  setCartDrawerOpen: (open: boolean) => void;
  setSearchModalOpen: (open: boolean) => void;
  setCookieModalOpen: (open: boolean) => void;
  setCookieConsent: (prefs: { analytics: boolean; personalization: boolean }) => void;
  setQuickViewProduct: (product: Product | null) => void;
  addRecentOrderNumber: (orderNumber: string) => void;
}

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      products: INITIAL_PRODUCTS,
      collections: INITIAL_COLLECTIONS,
      siteSettings: INITIAL_SITE_SETTINGS,
      catalogLoaded: false,

      cart: [],
      wishlistIds: [],
      appliedCouponCode: null,
      giftMessage: '',
      recentOrderNumbers: [],

      theme: 'light',
      lang: 'en',
      currency: 'EGP',
      egpToUsdRate: 0.0198,
      exchangeRateSource: 'fallback',
      exchangeRateUpdatedAt: null,

      cartDrawerOpen: false,
      searchModalOpen: false,
      cookieModalOpen: false,
      cookieConsent: null,
      quickViewProduct: null,

      authUser: null,
      authReady: false,
      isAdmin: false,
      userProfile: null,

      setCatalog: (products, collections, settings) =>
        set((state) => ({
          products,
          collections,
          siteSettings: settings || state.siteSettings,
          catalogLoaded: true,
        })),

      setAuthState: ({ user, authReady, isAdmin, profile }) =>
        set({
          authUser: user,
          authReady,
          isAdmin,
          userProfile: profile,
        }),

      setWishlistIds: (ids) => set({ wishlistIds: ids }),

      toggleTheme: () =>
        set((state) => ({ theme: state.theme === 'light' ? 'dark' : 'light' })),
      setTheme: (theme) => set({ theme }),

      toggleLang: () =>
        set((state) => ({ lang: state.lang === 'en' ? 'ar' : 'en' })),
      setLang: (lang) => set({ lang }),
      setCurrency: (currency) => set({ currency }),
      setExchangeRate: (egpToUsdRate, exchangeRateSource, exchangeRateUpdatedAt) =>
        set({ egpToUsdRate, exchangeRateSource, exchangeRateUpdatedAt }),

      addToCart: (product, quantity = 1) => {
        if (product.availability === 'sold_out' || product.stock <= 0) return;
        const unitPriceEgp =
          product.salePriceEgp != null && product.salePriceEgp < product.priceEgp
            ? product.salePriceEgp
            : product.priceEgp;

        set((state) => {
          const existing = state.cart.find((item) => item.productId === product.id);
          if (existing) {
            const nextQty = Math.min(product.stock, existing.quantity + quantity);
            return {
              cart: state.cart.map((item) =>
                item.productId === product.id ? { ...item, quantity: nextQty } : item,
              ),
              cartDrawerOpen: true,
            };
          }
          return {
            cart: [
              ...state.cart,
              {
                productId: product.id,
                name: product.name,
                slug: product.slug,
                sku: product.sku,
                collectionName: product.collectionName,
                imageUrl: product.imageUrl,
                unitPriceEgp,
                quantity: Math.min(product.stock, Math.max(1, quantity)),
                maxStock: product.stock,
              },
            ],
            cartDrawerOpen: true,
          };
        });
      },

      removeFromCart: (productId) =>
        set((state) => ({
          cart: state.cart.filter((item) => item.productId !== productId),
        })),

      updateCartQty: (productId, quantity) =>
        set((state) => {
          if (quantity <= 0) {
            return { cart: state.cart.filter((item) => item.productId !== productId) };
          }
          return {
            cart: state.cart.map((item) =>
              item.productId === productId
                ? { ...item, quantity: Math.min(item.maxStock, quantity) }
                : item,
            ),
          };
        }),

      clearCart: () => set({ cart: [], appliedCouponCode: null, giftMessage: '' }),

      setAppliedCouponCode: (code) => set({ appliedCouponCode: code }),
      setGiftMessage: (message) => set({ giftMessage: message.slice(0, 240) }),

      toggleWishlistLocal: (productId) => {
        const current = get().wishlistIds;
        const exists = current.includes(productId);
        const next = exists
          ? current.filter((id) => id !== productId)
          : [...current, productId];
        set({ wishlistIds: next });
        return !exists;
      },

      setCartDrawerOpen: (open) => set({ cartDrawerOpen: open }),
      setSearchModalOpen: (open) => set({ searchModalOpen: open }),
      setCookieModalOpen: (open) => set({ cookieModalOpen: open }),
      setCookieConsent: ({ analytics, personalization }) =>
        set({
          cookieConsent: {
            essential: true,
            analytics,
            personalization,
            decidedAtIso: new Date().toISOString(),
          },
          cookieModalOpen: false,
        }),
      setQuickViewProduct: (product) => set({ quickViewProduct: product }),
      addRecentOrderNumber: (orderNumber) =>
        set((state) => {
          const clean = orderNumber.trim().toUpperCase();
          if (!/^GMB-[0-9]{4,10}$/.test(clean)) return state;
          const next = [clean, ...state.recentOrderNumbers.filter((n) => n !== clean)].slice(0, 5);
          return { recentOrderNumbers: next };
        }),
    }),
    {
      name: 'gammbaz-store-v1',
      partialize: (state) => ({
        cart: state.cart,
        wishlistIds: state.wishlistIds,
        appliedCouponCode: state.appliedCouponCode,
        giftMessage: state.giftMessage,
        recentOrderNumbers: state.recentOrderNumbers,
        cookieConsent: state.cookieConsent,
        theme: state.theme,
        lang: state.lang,
        currency: state.currency,
        egpToUsdRate: state.egpToUsdRate,
      }),
    },
  ),
);
