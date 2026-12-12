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
import {
  INITIAL_COLLECTIONS,
  INITIAL_PRODUCTS,
  INITIAL_SITE_SETTINGS,
} from '../data/gammbazCatalog.ts';

interface StoreState {
  products: Product[];
  collections: Collection[];
  siteSettings: SiteSettings;
  catalogLoaded: boolean;

  cart: CartItem[];
  wishlistIds: string[];
  appliedCouponCode: string | null;

  cartDrawerOpen: boolean;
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

  addToCart: (product: Product, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateCartQty: (productId: string, quantity: number) => void;
  clearCart: () => void;
  setAppliedCouponCode: (code: string | null) => void;
  toggleWishlistLocal: (productId: string) => boolean;

  setCartDrawerOpen: (open: boolean) => void;
  setQuickViewProduct: (product: Product | null) => void;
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

      cartDrawerOpen: false,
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

      clearCart: () => set({ cart: [], appliedCouponCode: null }),

      setAppliedCouponCode: (code) => set({ appliedCouponCode: code }),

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
      setQuickViewProduct: (product) => set({ quickViewProduct: product }),
    }),
    {
      name: 'gammbaz-store-v1',
      partialize: (state) => ({
        cart: state.cart,
        wishlistIds: state.wishlistIds,
        appliedCouponCode: state.appliedCouponCode,
      }),
    },
  ),
);
