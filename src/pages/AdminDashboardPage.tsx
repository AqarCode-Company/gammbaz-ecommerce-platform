import { useEffect, useState, type FormEvent } from 'react';
import { Database, Edit3, Plus, RefreshCw, ShieldAlert, Trash2 } from 'lucide-react';
import { useStore } from '../store/useStore.ts';
import { signInWithGoogle } from '../lib/firebase.ts';
import {
  adminDeleteProduct,
  adminFetchAllOrders,
  adminFetchCoupons,
  adminSaveCoupon,
  adminSaveProduct,
  adminSaveSiteSettings,
  adminSeedVerifiedCatalog,
  adminUpdateOrder,
  fetchCatalogProducts,
} from '../services/storefrontService.ts';
import { BRAND_IMAGES } from '../data/gammbazCatalog.ts';
import type {
  CouponRecord,
  OrderRecord,
  OrderStatus,
  PaymentStatus,
  Product,
  ProductAvailability,
  ScentFamily,
} from '../types/ecommerce.ts';

type AdminTab = 'overview' | 'products' | 'orders' | 'settings';

export function AdminDashboardPage() {
  const authUser = useStore((s) => s.authUser);
  const authReady = useStore((s) => s.authReady);
  const isAdmin = useStore((s) => s.isAdmin);
  const products = useStore((s) => s.products);
  const collections = useStore((s) => s.collections);
  const siteSettings = useStore((s) => s.siteSettings);
  const setCatalog = useStore((s) => s.setCatalog);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [coupons, setCoupons] = useState<CouponRecord[]>([]);
  const [statusMessage, setStatusMessage] = useState('');
  const [busy, setBusy] = useState(false);

  // Product editor state
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Settings form state
  const [cairoShipping, setCairoShipping] = useState(siteSettings.cairoShippingEgp);
  const [otherShipping, setOtherShipping] = useState(siteSettings.otherGovShippingEgp);
  const [freeThreshold, setFreeThreshold] = useState(siteSettings.freeShippingThresholdEgp);
  const [deliveryEstimate, setDeliveryEstimate] = useState(siteSettings.deliveryEstimate);
  const [returnWindow, setReturnWindow] = useState(siteSettings.returnWindowDays);

  // Coupon form state
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponType, setNewCouponType] = useState<'percentage' | 'fixed'>('percentage');
  const [newCouponValue, setNewCouponValue] = useState(10);
  const [newCouponMin, setNewCouponMin] = useState(500);

  const loadAdminData = async () => {
    if (!isAdmin) return;
    try {
      const [allProds, allOrders, allCoupons] = await Promise.all([
        fetchCatalogProducts(true),
        adminFetchAllOrders(),
        adminFetchCoupons(),
      ]);
      setCatalog(allProds, collections, siteSettings);
      setOrders(allOrders);
      setCoupons(allCoupons);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Unable to load admin records.');
    }
  };

  useEffect(() => {
    if (authReady && isAdmin) {
      loadAdminData();
    }
  }, [authReady, isAdmin]);

  if (!authReady) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-20 text-sm text-[#5C5A55]">
        Checking studio authorization...
      </div>
    );
  }

  if (!authUser) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20">
        <div className="bg-white border border-[#E4E2DC] p-8 space-y-4">
          <h1 className="font-display text-3xl text-[#141413]">GAMMBAZ Studio Admin</h1>
          <p className="text-sm text-[#5C5A55]">
            Sign in with your authorized studio administrator Google account to manage products, inventory, orders, coupons, and shipping settings.
          </p>
          <button
            type="button"
            onClick={() => signInWithGoogle()}
            className="px-6 py-3 bg-[#141413] text-white text-xs font-medium uppercase tracking-wider hover:bg-[#7A5C38] transition-colors cursor-pointer"
          >
            Sign In with Google
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20">
        <div className="bg-white border border-[#E4E2DC] p-8 space-y-4">
          <div className="flex items-center gap-2 text-[#8B3A2B]">
            <ShieldAlert className="w-5 h-5" />
            <span className="text-xs font-semibold uppercase tracking-wider">Access Restricted</span>
          </div>
          <h1 className="font-display text-3xl text-[#141413]">Administrator Access Required</h1>
          <p className="text-sm text-[#5C5A55] leading-relaxed">
            Signed in as <strong>{authUser.email}</strong>. Store management requires an administrator role in Firestore.
          </p>
        </div>
      </div>
    );
  }

  const totalRevenue = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + o.totalEgp, 0);
  const avgOrder = orders.length > 0 ? Math.round(totalRevenue / orders.length) : 0;
  const lowOrOutCount = products.filter((p) => p.stock <= 5 || p.availability === 'sold_out').length;

  const handleSeedCatalog = async () => {
    setBusy(true);
    setStatusMessage('');
    try {
      const res = await adminSeedVerifiedCatalog();
      await loadAdminData();
      setStatusMessage(
        `Synced ${res.productsCount} verified GAMMBAZ products and ${res.collectionsCount} collections to Firestore.`,
      );
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Failed to sync catalog.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateNewProduct = () => {
    setEditingProduct({
      id: `candle-${Date.now()}`,
      name: '',
      slug: '',
      sku: '',
      collectionSlug: 'gammbaz-og',
      collectionName: 'Gammbaz OG',
      scentFamily: 'Fresh',
      shortDescription: '',
      description: '',
      priceEgp: 450,
      salePriceEgp: null,
      volume: '300ml',
      burnTime: '45-55 hours',
      waxType: '100% Natural Soy Wax',
      stock: 15,
      availability: 'in_stock',
      featured: false,
      published: true,
      imageUrl: BRAND_IMAGES.ogCollection,
      notesTop: ['Bergamot'],
      notesHeart: ['White Tea'],
      notesBase: ['Cedarwood'],
    });
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    setBusy(true);
    setStatusMessage('');
    try {
      const col = collections.find((c) => c.slug === editingProduct.collectionSlug);
      const normalized: Product = {
        ...editingProduct,
        collectionName: col?.name || editingProduct.collectionName,
        slug:
          editingProduct.slug.trim() ||
          editingProduct.name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, ''),
      };
      await adminSaveProduct(normalized);
      await loadAdminData();
      setEditingProduct(null);
      setStatusMessage(`Saved product "${normalized.name}".`);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Failed to save product.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteProduct = async (productId: string, name: string) => {
    setBusy(true);
    try {
      await adminDeleteProduct(productId);
      await loadAdminData();
      setStatusMessage(`Removed "${name}" from Firestore.`);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleOrderStatusChange = async (
    orderId: string,
    status: OrderStatus,
    paymentStatus: PaymentStatus,
  ) => {
    try {
      await adminUpdateOrder(orderId, status, paymentStatus);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status, paymentStatus } : o)),
      );
      setStatusMessage(`Updated order ${orderId}.`);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Unable to update order.');
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const updated = {
        key: 'store-policies',
        cairoShippingEgp: Number(cairoShipping),
        otherGovShippingEgp: Number(otherShipping),
        freeShippingThresholdEgp: Number(freeThreshold),
        deliveryEstimate,
        returnWindowDays: Number(returnWindow),
      };
      await adminSaveSiteSettings(updated);
      setCatalog(products, collections, updated);
      setStatusMessage('Updated shipping zones and return policies.');
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Failed to update policies.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateCoupon = async (e: FormEvent) => {
    e.preventDefault();
    if (!newCouponCode.trim()) return;
    setBusy(true);
    try {
      await adminSaveCoupon({
        code: newCouponCode.trim().toUpperCase(),
        discountType: newCouponType,
        value: Number(newCouponValue),
        minOrderEgp: Number(newCouponMin),
        active: true,
      });
      setNewCouponCode('');
      await loadAdminData();
      setStatusMessage('Saved promotional coupon.');
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Failed to save coupon.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-10 lg:py-14 space-y-8">
      {/* Header & Actions */}
      <div className="pb-6 border-b border-[#E4E2DC] flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#7A5C38] mb-1">
            Studio Operations
          </p>
          <h1 className="font-display text-4xl text-[#141413]">GAMMBAZ Admin Dashboard</h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={handleSeedCatalog}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#141413] text-white text-xs font-medium uppercase tracking-wider hover:bg-[#7A5C38] transition-colors cursor-pointer disabled:opacity-50"
          >
            <Database className="w-3.5 h-3.5" />
            <span>Sync Verified Catalog to Firestore</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={loadAdminData}
            className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#E4E2DC] bg-white text-xs font-medium uppercase tracking-wider text-[#141413] hover:border-[#141413] cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="bg-white border border-[#E4E2DC] px-4 py-3 text-xs text-[#141413]">
          {statusMessage}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 bg-[#F1F0EC] p-1 border border-[#E4E2DC] w-fit">
        {(
          [
            ['overview', 'Overview'],
            ['products', `Products (${products.length})`],
            ['orders', `Orders (${orders.length})`],
            ['settings', 'Coupons & Shipping'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`px-4 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              tab === key ? 'bg-white text-[#141413] shadow-2xs' : 'text-[#5C5A55] hover:text-[#141413]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* OVERVIEW TAB */}
      {tab === 'overview' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-white border border-[#E4E2DC] p-6">
              <p className="text-xs text-[#5C5A55] uppercase tracking-wider">Revenue</p>
              <p className="font-display text-3xl text-[#141413] mt-2 tabular-nums">
                EGP {totalRevenue.toLocaleString()}
              </p>
            </div>
            <div className="bg-white border border-[#E4E2DC] p-6">
              <p className="text-xs text-[#5C5A55] uppercase tracking-wider">Orders</p>
              <p className="font-display text-3xl text-[#141413] mt-2 tabular-nums">
                {orders.length}
              </p>
            </div>
            <div className="bg-white border border-[#E4E2DC] p-6">
              <p className="text-xs text-[#5C5A55] uppercase tracking-wider">Avg. Order Value</p>
              <p className="font-display text-3xl text-[#141413] mt-2 tabular-nums">
                EGP {avgOrder.toLocaleString()}
              </p>
            </div>
            <div className="bg-white border border-[#E4E2DC] p-6">
              <p className="text-xs text-[#5C5A55] uppercase tracking-wider">Low / Out of Stock</p>
              <p className="font-display text-3xl text-[#141413] mt-2 tabular-nums">
                {lowOrOutCount}
              </p>
            </div>
          </div>

          <div className="bg-white border border-[#E4E2DC] p-6 space-y-4">
            <h2 className="font-display text-2xl text-[#141413]">Inventory Watch</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E4E2DC] text-xs uppercase text-[#5C5A55]">
                  <tr>
                    <th className="py-2.5 pr-4">Product</th>
                    <th className="py-2.5 pr-4">Collection</th>
                    <th className="py-2.5 pr-4">SKU</th>
                    <th className="py-2.5 pr-4">Stock</th>
                    <th className="py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E2DC]">
                  {products
                    .filter((p) => p.stock <= 10 || p.availability !== 'in_stock')
                    .map((p) => (
                      <tr key={p.id}>
                        <td className="py-3 pr-4 font-medium">{p.name}</td>
                        <td className="py-3 pr-4 text-[#5C5A55]">{p.collectionName}</td>
                        <td className="py-3 pr-4 font-mono text-xs text-[#5C5A55]">{p.sku}</td>
                        <td className="py-3 pr-4 tabular-nums">{p.stock}</td>
                        <td className="py-3 text-xs capitalize">
                          {p.availability.replace('_', ' ')}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* PRODUCTS TAB */}
      {tab === 'products' && (
        <div className="space-y-6">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleCreateNewProduct}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#141413] text-white text-xs font-medium uppercase tracking-wider hover:bg-[#7A5C38] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Product</span>
            </button>
          </div>

          {editingProduct && (
            <form
              onSubmit={handleSaveProduct}
              className="bg-white border border-[#E4E2DC] p-6 space-y-4"
            >
              <h2 className="font-display text-2xl text-[#141413]">
                {editingProduct.name ? `Edit: ${editingProduct.name}` : 'Create New Product'}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-[#5C5A55] mb-1">Product Name *</label>
                  <input
                    type="text"
                    required
                    value={editingProduct.name}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, name: e.target.value })
                    }
                    className="w-full border border-[#E4E2DC] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#5C5A55] mb-1">SKU *</label>
                  <input
                    type="text"
                    required
                    value={editingProduct.sku}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, sku: e.target.value })
                    }
                    className="w-full border border-[#E4E2DC] px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#5C5A55] mb-1">Collection</label>
                  <select
                    value={editingProduct.collectionSlug}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, collectionSlug: e.target.value })
                    }
                    className="w-full border border-[#E4E2DC] px-3 py-2 text-sm"
                  >
                    {collections.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-[#5C5A55] mb-1">Scent Family</label>
                  <select
                    value={editingProduct.scentFamily}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        scentFamily: e.target.value as ScentFamily,
                      })
                    }
                    className="w-full border border-[#E4E2DC] px-3 py-2 text-sm"
                  >
                    {['Fresh', 'Floral', 'Fruity', 'Woody', 'Warm & Spicy', 'Sweet & Gourmand'].map(
                      (s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ),
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-[#5C5A55] mb-1">Price (EGP) *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={editingProduct.priceEgp}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, priceEgp: Number(e.target.value) })
                    }
                    className="w-full border border-[#E4E2DC] px-3 py-2 text-sm tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs text-[#5C5A55] mb-1">Stock Count *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={editingProduct.stock}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setEditingProduct({
                        ...editingProduct,
                        stock: val,
                        availability: val <= 0 ? 'sold_out' : editingProduct.availability === 'sold_out' ? 'in_stock' : editingProduct.availability,
                      });
                    }}
                    className="w-full border border-[#E4E2DC] px-3 py-2 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#5C5A55] mb-1">Short Description</label>
                  <input
                    type="text"
                    value={editingProduct.shortDescription}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, shortDescription: e.target.value })
                    }
                    className="w-full border border-[#E4E2DC] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#5C5A55] mb-1">Availability</label>
                  <select
                    value={editingProduct.availability}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        availability: e.target.value as ProductAvailability,
                      })
                    }
                    className="w-full border border-[#E4E2DC] px-3 py-2 text-sm"
                  >
                    <option value="in_stock">In Stock</option>
                    <option value="limited">Limited</option>
                    <option value="sold_out">Sold Out</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-6 text-sm">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingProduct.published}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, published: e.target.checked })
                    }
                  />
                  <span>Published</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingProduct.featured}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, featured: e.target.checked })
                    }
                  />
                  <span>Featured on Homepage</span>
                </label>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2.5 bg-[#141413] text-white text-xs font-medium uppercase tracking-wider cursor-pointer"
                >
                  Save Product
                </button>
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="px-5 py-2.5 border border-[#E4E2DC] text-xs font-medium uppercase tracking-wider cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="bg-white border border-[#E4E2DC] overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E4E2DC] text-xs uppercase text-[#5C5A55] bg-[#F8F8F6]">
                <tr>
                  <th className="p-4">Name</th>
                  <th className="p-4">Collection</th>
                  <th className="p-4">Price</th>
                  <th className="p-4">Stock</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E2DC]">
                {products.map((p) => (
                  <tr key={p.id}>
                    <td className="p-4 font-medium">{p.name}</td>
                    <td className="p-4 text-[#5C5A55]">{p.collectionName}</td>
                    <td className="p-4 tabular-nums">EGP {p.priceEgp}</td>
                    <td className="p-4 tabular-nums">{p.stock}</td>
                    <td className="p-4 text-xs">
                      {p.published ? p.availability.replace('_', ' ') : 'Draft'}
                    </td>
                    <td className="p-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setEditingProduct(p)}
                        aria-label={`Edit ${p.name}`}
                        className="p-1.5 text-[#5C5A55] hover:text-[#141413] cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(p.id, p.name)}
                        aria-label={`Delete ${p.name}`}
                        className="p-1.5 text-[#5C5A55] hover:text-[#8B3A2B] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ORDERS TAB */}
      {tab === 'orders' && (
        <div className="bg-white border border-[#E4E2DC] overflow-x-auto">
          {orders.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#5C5A55]">
              No Firestore customer orders recorded yet.
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E4E2DC] text-xs uppercase text-[#5C5A55] bg-[#F8F8F6]">
                <tr>
                  <th className="p-4">Order #</th>
                  <th className="p-4">Customer</th>
                  <th className="p-4">City</th>
                  <th className="p-4">Total</th>
                  <th className="p-4">Order Status</th>
                  <th className="p-4">Payment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E2DC]">
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td className="p-4 font-mono text-xs font-semibold">{order.orderNumber}</td>
                    <td className="p-4">
                      <div>{order.customerName}</div>
                      <div className="text-xs text-[#5C5A55]">{order.customerPhone}</div>
                    </td>
                    <td className="p-4 text-[#5C5A55]">{order.city}</td>
                    <td className="p-4 font-medium tabular-nums">
                      EGP {order.totalEgp.toLocaleString()}
                    </td>
                    <td className="p-4">
                      <select
                        value={order.status}
                        onChange={(e) =>
                          handleOrderStatusChange(
                            order.id,
                            e.target.value as OrderStatus,
                            order.paymentStatus,
                          )
                        }
                        className="border border-[#E4E2DC] bg-[#F8F8F6] px-2.5 py-1.5 text-xs"
                      >
                        {['pending', 'confirmed', 'preparing', 'shipped', 'delivered', 'cancelled'].map(
                          (st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ),
                        )}
                      </select>
                    </td>
                    <td className="p-4">
                      <select
                        value={order.paymentStatus}
                        onChange={(e) =>
                          handleOrderStatusChange(
                            order.id,
                            order.status,
                            e.target.value as PaymentStatus,
                          )
                        }
                        className="border border-[#E4E2DC] bg-[#F8F8F6] px-2.5 py-1.5 text-xs"
                      >
                        {['pending', 'awaiting_verification', 'paid', 'refunded'].map((ps) => (
                          <option key={ps} value={ps}>
                            {ps}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* SETTINGS & COUPONS TAB */}
      {tab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form
            onSubmit={handleSaveSettings}
            className="lg:col-span-6 bg-white border border-[#E4E2DC] p-6 space-y-4"
          >
            <h2 className="font-display text-2xl text-[#141413]">
              Shipping Zones &amp; Return Policy
            </h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-[#5C5A55] mb-1">Cairo / Giza Fee (EGP)</label>
                <input
                  type="number"
                  value={cairoShipping}
                  onChange={(e) => setCairoShipping(Number(e.target.value))}
                  className="w-full border border-[#E4E2DC] px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-[#5C5A55] mb-1">
                  Other Governorates (EGP)
                </label>
                <input
                  type="number"
                  value={otherShipping}
                  onChange={(e) => setOtherShipping(Number(e.target.value))}
                  className="w-full border border-[#E4E2DC] px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-[#5C5A55] mb-1">
                  Free Shipping Threshold (EGP)
                </label>
                <input
                  type="number"
                  value={freeThreshold}
                  onChange={(e) => setFreeThreshold(Number(e.target.value))}
                  className="w-full border border-[#E4E2DC] px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-[#5C5A55] mb-1">Return Window (Days)</label>
                <input
                  type="number"
                  value={returnWindow}
                  onChange={(e) => setReturnWindow(Number(e.target.value))}
                  className="w-full border border-[#E4E2DC] px-3 py-2 text-sm tabular-nums"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-[#5C5A55] mb-1">Delivery Estimate Copy</label>
              <input
                type="text"
                value={deliveryEstimate}
                onChange={(e) => setDeliveryEstimate(e.target.value)}
                className="w-full border border-[#E4E2DC] px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2.5 bg-[#141413] text-white text-xs font-medium uppercase tracking-wider cursor-pointer"
            >
              Save Policies
            </button>
          </form>

          <div className="lg:col-span-6 bg-white border border-[#E4E2DC] p-6 space-y-5">
            <h2 className="font-display text-2xl text-[#141413]">Promotional Coupons</h2>
            <form onSubmit={handleCreateCoupon} className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <input
                type="text"
                required
                placeholder="CODE15"
                value={newCouponCode}
                onChange={(e) => setNewCouponCode(e.target.value.toUpperCase())}
                className="border border-[#E4E2DC] px-3 py-2 text-xs uppercase font-mono"
              />
              <select
                value={newCouponType}
                onChange={(e) => setNewCouponType(e.target.value as 'percentage' | 'fixed')}
                className="border border-[#E4E2DC] px-2 py-2 text-xs"
              >
                <option value="percentage">% Off</option>
                <option value="fixed">EGP Off</option>
              </select>
              <input
                type="number"
                min={1}
                value={newCouponValue}
                onChange={(e) => setNewCouponValue(Number(e.target.value))}
                className="border border-[#E4E2DC] px-3 py-2 text-xs tabular-nums"
              />
              <button
                type="submit"
                className="bg-[#141413] text-white text-xs font-medium uppercase tracking-wider px-3 py-2 cursor-pointer"
              >
                Save
              </button>
            </form>

            <ul className="divide-y divide-[#E4E2DC] text-sm">
              {coupons.map((c) => (
                <li key={c.code} className="py-3 flex items-center justify-between">
                  <div>
                    <span className="font-mono font-semibold text-[#141413]">{c.code}</span>
                    <span className="text-xs text-[#5C5A55] ml-3">
                      {c.discountType === 'percentage' ? `${c.value}% off` : `EGP ${c.value} off`} · Min EGP {c.minOrderEgp}
                    </span>
                  </div>
                  <span className="text-xs text-[#7A5C38]">{c.active ? 'Active' : 'Inactive'}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
