import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Database,
  Edit3,
  Eye,
  Minus,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShoppingBag,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { useStore } from '../store/useStore.ts';
import { signInWithGoogle } from '../lib/firebase.ts';
import {
  adminDeleteCoupon,
  adminDeleteProduct,
  adminFetchAllOrders,
  adminFetchCoupons,
  adminFetchOrderItems,
  adminSaveCoupon,
  adminSaveProduct,
  adminSaveSiteSettings,
  adminSeedVerifiedCatalog,
  fetchCatalogProducts,
} from '../services/storefrontService.ts';
import { adminListOrders, adminSetOrderStatus } from '../services/orderApi.ts';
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
import { BrandImage } from '../components/common/BrandImage.tsx';
import { Button, Dropdown, Modal, Tabs } from '../components/ui/index.ts';

type AdminTab = 'overview' | 'products' | 'orders' | 'settings';

const SCENT_OPTIONS: { value: ScentFamily; label: string }[] = [
  { value: 'Fresh', label: 'Fresh' },
  { value: 'Floral', label: 'Floral' },
  { value: 'Fruity', label: 'Fruity' },
  { value: 'Woody', label: 'Woody' },
  { value: 'Warm & Spicy', label: 'Warm & Spicy' },
  { value: 'Sweet & Gourmand', label: 'Sweet & Gourmand' },
];

const AVAILABILITY_OPTIONS: { value: ProductAvailability; label: string }[] = [
  { value: 'in_stock', label: 'In Stock' },
  { value: 'limited', label: 'Limited' },
  { value: 'sold_out', label: 'Sold Out' },
];

const ORDER_STATUS_OPTIONS: { value: OrderStatus; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'preparing', label: 'Preparing' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

const PAYMENT_STATUS_OPTIONS: { value: PaymentStatus; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'awaiting_verification', label: 'Awaiting Verification' },
  { value: 'paid', label: 'Paid' },
  { value: 'refunded', label: 'Refunded' },
];

const COUPON_TYPE_OPTIONS: { value: 'percentage' | 'fixed'; label: string }[] = [
  { value: 'percentage', label: '% Off' },
  { value: 'fixed', label: 'EGP Off' },
];

const IMAGE_PRESET_OPTIONS: { value: string; label: string }[] = [
  { value: BRAND_IMAGES.ogCollection, label: 'Gammbaz OG Glass Vessel' },
  { value: BRAND_IMAGES.poshCollection, label: 'Gammbaz Posh Pottery Vessel' },
  { value: BRAND_IMAGES.cozyWinter, label: 'COZY / Winter Vessel' },
  { value: BRAND_IMAGES.stripedCollab, label: 'Gammbaz Striped Collab' },
  { value: BRAND_IMAGES.heroAtelier, label: 'Atelier Travertine Scene' },
  { value: BRAND_IMAGES.craftsmanshipSoy, label: 'Hand-Poured Soy Wax' },
];

interface ProductFormState extends Product {
  notesTopText: string;
  notesHeartText: string;
  notesBaseText: string;
  salePriceText: string;
}

function toProductForm(product: Product): ProductFormState {
  return {
    ...product,
    notesTopText: product.notesTop.join(', '),
    notesHeartText: product.notesHeart.join(', '),
    notesBaseText: product.notesBase.join(', '),
    salePriceText: product.salePriceEgp != null ? String(product.salePriceEgp) : '',
  };
}

function parseNotes(text: string): string[] {
  return text
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 8);
}

function formatStatusLabel(val: string) {
  return val.replace(/_/g, ' ');
}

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

  // Filters
  const [productQuery, setProductQuery] = useState('');
  const [productCollectionFilter, setProductCollectionFilter] = useState('all');
  const [productAvailabilityFilter, setProductAvailabilityFilter] = useState('all');
  const [orderQuery, setOrderQuery] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');

  // Product modal editor state
  const [editingProduct, setEditingProduct] = useState<ProductFormState | null>(null);

  // Order detail modal state
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [selectedOrderItems, setSelectedOrderItems] = useState<NonNullable<OrderRecord['items']>>([]);
  const [loadingOrderItems, setLoadingOrderItems] = useState(false);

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
      const [allProds, apiOrders, allCoupons] = await Promise.all([
        fetchCatalogProducts(true),
        adminListOrders().catch(() => null),
        adminFetchCoupons(),
      ]);
      setCatalog(allProds, collections, siteSettings);
      if (apiOrders) {
        setOrders(
          apiOrders.map((order) => ({
            id: order.orderNumber,
            orderNumber: order.orderNumber,
            userId: 'guest',
            customerName: order.customerName,
            customerEmail: order.customerEmail,
            customerPhone: order.customerPhone,
            city: order.city,
            address: '',
            paymentMethod: 'cod',
            paymentStatus: order.paymentStatus,
            status: order.status,
            subtotalEgp: order.totalEgp,
            shippingFeeEgp: 0,
            discountEgp: 0,
            totalEgp: order.totalEgp,
            itemCount: order.itemCount,
            createdAtIso: order.createdAtIso,
          })),
        );
      } else {
        setOrders(await adminFetchAllOrders());
      }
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

  useEffect(() => {
    setCairoShipping(siteSettings.cairoShippingEgp);
    setOtherShipping(siteSettings.otherGovShippingEgp);
    setFreeThreshold(siteSettings.freeShippingThresholdEgp);
    setDeliveryEstimate(siteSettings.deliveryEstimate);
    setReturnWindow(siteSettings.returnWindowDays);
  }, [siteSettings]);

  const filteredProducts = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (productCollectionFilter !== 'all' && p.collectionSlug !== productCollectionFilter) {
        return false;
      }
      if (productAvailabilityFilter === 'draft' && p.published) {
        return false;
      }
      if (
        productAvailabilityFilter !== 'all' &&
        productAvailabilityFilter !== 'draft' &&
        p.availability !== productAvailabilityFilter
      ) {
        return false;
      }
      if (q) {
        const hay = `${p.name} ${p.sku} ${p.collectionName} ${p.scentFamily}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, productQuery, productCollectionFilter, productAvailabilityFilter]);

  const filteredOrders = useMemo(() => {
    const q = orderQuery.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderStatusFilter !== 'all' && o.status !== orderStatusFilter) return false;
      if (q) {
        const hay = `${o.orderNumber} ${o.customerName} ${o.customerPhone} ${o.customerEmail} ${o.city}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, orderQuery, orderStatusFilter]);

  const collectionBreakdown = useMemo(() => {
    const map = new Map<string, { name: string; count: number; totalStock: number }>();
    for (const col of collections) {
      map.set(col.slug, { name: col.name, count: 0, totalStock: 0 });
    }
    for (const p of products) {
      const existing = map.get(p.collectionSlug) || {
        name: p.collectionName,
        count: 0,
        totalStock: 0,
      };
      existing.count += 1;
      existing.totalStock += p.stock;
      map.set(p.collectionSlug, existing);
    }
    const list = Array.from(map.values()).sort((a, b) => b.totalStock - a.totalStock);
    const maxStock = Math.max(1, ...list.map((c) => c.totalStock));
    return { list, maxStock };
  }, [collections, products]);

  const orderPipeline = useMemo(() => {
    const counts: Record<OrderStatus, number> = {
      pending: 0,
      confirmed: 0,
      preparing: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
    };
    for (const o of orders) {
      counts[o.status] = (counts[o.status] || 0) + 1;
    }
    return ORDER_STATUS_OPTIONS.map((opt) => ({
      status: opt.value,
      label: opt.label,
      count: counts[opt.value],
    }));
  }, [orders]);

  if (!authReady) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-20 text-sm text-[#5C5A55] dark:text-[#ABA69D]">
        Checking studio authorization...
      </div>
    );
  }

  if (!authUser) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20">
        <div className="rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-xs p-8 space-y-4">
          <h1 className="font-display text-3xl text-[#141413] dark:text-[#F4F1EA]">
            GAMMBAZ Studio Admin
          </h1>
          <p className="text-sm text-[#5C5A55] dark:text-[#ABA69D]">
            Sign in with your authorized studio administrator Google account to manage products,
            inventory, orders, coupons, and shipping settings.
          </p>
          <Button variant="primary" size="lg" onClick={() => signInWithGoogle()}>
            Sign In with Google
          </Button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20">
        <div className="rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-xs p-8 space-y-4">
          <div className="flex items-center gap-2 text-[#8B3A2B] dark:text-[#E5988B]">
            <ShieldAlert className="w-5 h-5" />
            <span className="text-xs font-semibold uppercase tracking-wider">Access Restricted</span>
          </div>
          <h1 className="font-display text-3xl text-[#141413] dark:text-[#F4F1EA]">
            Administrator Access Required
          </h1>
          <p className="text-sm text-[#5C5A55] dark:text-[#ABA69D] leading-relaxed">
            Signed in as <strong className="text-[#141413] dark:text-[#F4F1EA]">{authUser.email}</strong>. Store
            management requires an administrator role in Firestore.
          </p>
        </div>
      </div>
    );
  }

  const activeOrders = orders.filter((o) => o.status !== 'cancelled');
  const totalRevenue = activeOrders.reduce((sum, o) => sum + o.totalEgp, 0);
  const avgOrder = activeOrders.length > 0 ? Math.round(totalRevenue / activeOrders.length) : 0;
  const lowOrOutProducts = products.filter((p) => p.stock <= 10 || p.availability !== 'in_stock');
  const criticalCount = products.filter((p) => p.stock <= 5 || p.availability === 'sold_out').length;
  const publishedCount = products.filter((p) => p.published).length;
  const pendingOrdersCount = orders.filter((o) => o.status === 'pending' || o.status === 'confirmed').length;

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
    setEditingProduct(
      toProductForm({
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
      }),
    );
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    setBusy(true);
    setStatusMessage('');
    try {
      const col = collections.find((c) => c.slug === editingProduct.collectionSlug);
      const rawSlug =
        editingProduct.slug.trim() ||
        editingProduct.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '');
      const parsedSale =
        editingProduct.salePriceText.trim() !== '' ? Number(editingProduct.salePriceText) : null;
      const validSale =
        parsedSale !== null && !Number.isNaN(parsedSale) && parsedSale >= 0 && parsedSale <= editingProduct.priceEgp
          ? parsedSale
          : null;

      const normalized: Product = {
        id: editingProduct.id,
        name: editingProduct.name.trim(),
        slug: rawSlug.toLowerCase(),
        sku: editingProduct.sku.trim(),
        collectionSlug: editingProduct.collectionSlug,
        collectionName: col?.name || editingProduct.collectionName,
        scentFamily: editingProduct.scentFamily,
        shortDescription: editingProduct.shortDescription,
        description: editingProduct.description,
        priceEgp: Math.max(0, Number(editingProduct.priceEgp)),
        salePriceEgp: validSale,
        volume: editingProduct.volume.trim() || '300ml',
        burnTime: editingProduct.burnTime.trim() || '45-55 hours',
        waxType: editingProduct.waxType.trim() || '100% Natural Soy Wax',
        stock: Math.max(0, Math.round(editingProduct.stock)),
        availability: editingProduct.stock <= 0 ? 'sold_out' : editingProduct.availability,
        featured: editingProduct.featured,
        published: editingProduct.published,
        imageUrl: editingProduct.imageUrl.trim() || BRAND_IMAGES.ogCollection,
        notesTop: parseNotes(editingProduct.notesTopText),
        notesHeart: parseNotes(editingProduct.notesHeartText),
        notesBase: parseNotes(editingProduct.notesBaseText),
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

  const handleQuickAdjustStock = async (product: Product, delta: number) => {
    const nextStock = Math.max(0, product.stock + delta);
    const nextAvailability: ProductAvailability =
      nextStock <= 0
        ? 'sold_out'
        : product.availability === 'sold_out'
          ? 'in_stock'
          : product.availability;
    try {
      const updated: Product = {
        ...product,
        stock: nextStock,
        availability: nextAvailability,
      };
      await adminSaveProduct(updated);
      setCatalog(
        products.map((p) => (p.id === product.id ? updated : p)),
        collections,
        siteSettings,
      );
      setStatusMessage(`Adjusted "${product.name}" stock to ${nextStock}.`);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Unable to adjust stock.');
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
      await adminSetOrderStatus(orderId, status, paymentStatus);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status, paymentStatus } : o)),
      );
      if (selectedOrder?.id === orderId) {
        setSelectedOrder((prev) => (prev ? { ...prev, status, paymentStatus } : null));
      }
      setStatusMessage(`Updated order ${orderId}.`);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Unable to update order.');
    }
  };

  const handleInspectOrder = async (order: OrderRecord) => {
    setSelectedOrder(order);
    setSelectedOrderItems(order.items || []);
    setLoadingOrderItems(true);
    try {
      const items = await adminFetchOrderItems(order.id);
      if (items.length > 0) {
        setSelectedOrderItems(items);
      }
    } catch {
      // Keep any inline items or empty list
    } finally {
      setLoadingOrderItems(false);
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

  const handleToggleCoupon = async (coupon: CouponRecord) => {
    try {
      await adminSaveCoupon({ ...coupon, active: !coupon.active });
      setCoupons((prev) =>
        prev.map((c) => (c.code === coupon.code ? { ...c, active: !c.active } : c)),
      );
      setStatusMessage(`${coupon.code} marked as ${!coupon.active ? 'Active' : 'Paused'}.`);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Failed to update coupon.');
    }
  };

  const handleDeleteCoupon = async (code: string) => {
    try {
      await adminDeleteCoupon(code);
      setCoupons((prev) => prev.filter((c) => c.code !== code));
      setStatusMessage(`Deleted coupon ${code}.`);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Failed to delete coupon.');
    }
  };

  const adminTabs: { id: AdminTab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'products', label: `Products (${products.length})` },
    { id: 'orders', label: `Orders (${orders.length})` },
    { id: 'settings', label: 'Coupons & Shipping' },
  ];

  const collectionOptions = collections.map((c) => ({ value: c.slug, label: c.name }));
  const productCollectionFilterOptions = [
    { value: 'all', label: 'All Collections' },
    ...collectionOptions,
  ];
  const productAvailabilityFilterOptions = [
    { value: 'all', label: 'All Stock States' },
    { value: 'in_stock', label: 'In Stock' },
    { value: 'limited', label: 'Limited' },
    { value: 'sold_out', label: 'Sold Out' },
    { value: 'draft', label: 'Unpublished Drafts' },
  ];
  const orderStatusFilterOptions = [
    { value: 'all', label: 'All Statuses' },
    ...ORDER_STATUS_OPTIONS,
  ];

  const inputClasses =
    'w-full rounded-xl border border-[#E4E2DC] dark:border-[#2D2B27] bg-[#F8F8F6] dark:bg-[#22211E] text-[#141413] dark:text-[#F4F1EA] placeholder:text-[#8E8A82] px-3.5 py-2 text-sm focus:outline-none focus:border-[#7A5C38] dark:focus:border-[#C49A6C] focus:ring-2 focus:ring-[#7A5C38]/15 dark:focus:ring-[#C49A6C]/20 transition-all';

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-10 lg:py-14 space-y-8">
      {/* Header & Actions */}
      <div className="pb-6 border-b border-[#E4E2DC] dark:border-[#2D2B27] flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#7A5C38] dark:text-[#C49A6C] mb-1">
            Studio Operations
          </p>
          <h1 className="font-display text-3xl sm:text-4xl text-[#141413] dark:text-[#F4F1EA]">
            GAMMBAZ Admin Dashboard
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button variant="primary" size="md" disabled={busy} onClick={handleSeedCatalog}>
            <Database className="w-3.5 h-3.5" />
            <span>Sync Catalog</span>
          </Button>
          <Button variant="secondary" size="md" disabled={busy} onClick={loadAdminData}>
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </Button>
        </div>
      </div>

      {statusMessage && (
        <div className="rounded-xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-2xs px-4 py-3 text-xs text-[#141413] dark:text-[#F4F1EA] flex items-center justify-between gap-3">
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={() => setStatusMessage('')}
            className="text-[#8E8A82] hover:text-[#141413] dark:hover:text-[#F4F1EA] text-xs cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="max-w-full overflow-x-auto pb-1">
        <div className="w-fit">
          <Tabs
            tabs={adminTabs}
            activeId={tab}
            onChange={setTab}
            layoutGroupId="admin-dashboard-tabs"
          />
        </div>
      </div>

      {/* OVERVIEW TAB */}
      {tab === 'overview' && (
        <div className="space-y-8">
          {/* 4 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-2xs p-6 space-y-2">
              <div className="flex items-center justify-between text-xs text-[#5C5A55] dark:text-[#ABA69D] uppercase tracking-wider">
                <span>Net Revenue</span>
                <TrendingUp className="w-4 h-4 text-[#7A5C38] dark:text-[#C49A6C]" />
              </div>
              <p className="font-display text-3xl text-[#141413] dark:text-[#F4F1EA] tabular-nums">
                EGP {totalRevenue.toLocaleString()}
              </p>
              <p className="text-xs text-[#8E8A82]">Excludes cancelled orders</p>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-2xs p-6 space-y-2">
              <div className="flex items-center justify-between text-xs text-[#5C5A55] dark:text-[#ABA69D] uppercase tracking-wider">
                <span>Orders</span>
                <ShoppingBag className="w-4 h-4 text-[#7A5C38] dark:text-[#C49A6C]" />
              </div>
              <p className="font-display text-3xl text-[#141413] dark:text-[#F4F1EA] tabular-nums">
                {orders.length}
              </p>
              <p className="text-xs text-[#8E8A82] tabular-nums">
                {pendingOrdersCount} awaiting preparation
              </p>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-2xs p-6 space-y-2">
              <div className="flex items-center justify-between text-xs text-[#5C5A55] dark:text-[#ABA69D] uppercase tracking-wider">
                <span>Avg. Order Value</span>
                <BarChart3 className="w-4 h-4 text-[#7A5C38] dark:text-[#C49A6C]" />
              </div>
              <p className="font-display text-3xl text-[#141413] dark:text-[#F4F1EA] tabular-nums">
                EGP {avgOrder.toLocaleString()}
              </p>
              <p className="text-xs text-[#8E8A82] tabular-nums">
                {publishedCount} active catalog SKUs
              </p>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-2xs p-6 space-y-2">
              <div className="flex items-center justify-between text-xs text-[#5C5A55] dark:text-[#ABA69D] uppercase tracking-wider">
                <span>Low / Out of Stock</span>
                <AlertTriangle className="w-4 h-4 text-[#8B3A2B] dark:text-[#E5988B]" />
              </div>
              <p className="font-display text-3xl text-[#141413] dark:text-[#F4F1EA] tabular-nums">
                {criticalCount}
              </p>
              <p className="text-xs text-[#8E8A82] tabular-nums">
                {lowOrOutProducts.length} items below 11 units
              </p>
            </div>
          </div>

          {/* Collection Breakdown & Order Pipeline */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-2xs p-6 space-y-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl text-[#141413] dark:text-[#F4F1EA]">
                    Stock by Collection
                  </h2>
                  <p className="text-xs text-[#5C5A55] dark:text-[#ABA69D] mt-0.5">
                    Unit inventory across GAMMBAZ seasonal edits
                  </p>
                </div>
                <Package className="w-5 h-5 text-[#7A5C38] dark:text-[#C49A6C]" />
              </div>

              <div className="space-y-4">
                {collectionBreakdown.list.map((col) => {
                  const pct = Math.round((col.totalStock / collectionBreakdown.maxStock) * 100);
                  return (
                    <div key={col.name} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-4 text-xs">
                        <span className="font-medium text-[#141413] dark:text-[#F4F1EA]">
                          {col.name}
                        </span>
                        <span className="text-[#5C5A55] dark:text-[#ABA69D] tabular-nums">
                          {col.count} SKU{col.count === 1 ? '' : 's'} · {col.totalStock} units
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#F1F0EC] dark:bg-[#22211E] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#7A5C38] dark:bg-[#C49A6C] transition-all duration-500"
                          style={{ width: `${Math.max(4, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-2xs p-6 space-y-5">
              <div>
                <h2 className="font-display text-2xl text-[#141413] dark:text-[#F4F1EA]">
                  Fulfillment Pipeline
                </h2>
                <p className="text-xs text-[#5C5A55] dark:text-[#ABA69D] mt-0.5">
                  Tap any stage to filter studio orders
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {orderPipeline.map((stage) => (
                  <button
                    key={stage.status}
                    type="button"
                    onClick={() => {
                      setOrderStatusFilter(stage.status);
                      setTab('orders');
                    }}
                    className="rounded-xl border border-[#E4E2DC] dark:border-[#2D2B27] bg-[#F8F8F6] dark:bg-[#22211E]/70 p-3.5 text-left rtl:text-right hover:border-[#7A5C38] dark:hover:border-[#C49A6C] transition-colors cursor-pointer"
                  >
                    <p className="text-xs text-[#5C5A55] dark:text-[#ABA69D]">{stage.label}</p>
                    <p className="font-display text-2xl text-[#141413] dark:text-[#F4F1EA] mt-1 tabular-nums">
                      {stage.count}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Inventory Watch */}
          <div className="rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-2xs p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl text-[#141413] dark:text-[#F4F1EA]">
                  Inventory Watch
                </h2>
                <p className="text-xs text-[#5C5A55] dark:text-[#ABA69D] mt-0.5">
                  Candles with 10 or fewer jars remaining or marked limited / sold out
                </p>
              </div>
              <Button variant="secondary" size="sm" onClick={() => setTab('products')}>
                Manage All Products
              </Button>
            </div>

            {lowOrOutProducts.length === 0 ? (
              <p className="text-sm text-[#5C5A55] dark:text-[#ABA69D] py-4">
                All studio fragrances are well-stocked above 10 units.
              </p>
            ) : (
              <>
                {/* Mobile Cards */}
                <div className="md:hidden divide-y divide-[#E4E2DC] dark:divide-[#2D2B27]">
                  {lowOrOutProducts.map((p) => (
                    <div key={p.id} className="py-4 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-medium text-sm text-[#141413] dark:text-[#F4F1EA] truncate">
                            {p.name}
                          </p>
                          <p className="text-xs text-[#5C5A55] dark:text-[#ABA69D]">
                            {p.collectionName} · <span className="font-mono">{p.sku}</span>
                          </p>
                        </div>
                        <span className="text-xs font-medium capitalize text-[#7A5C38] dark:text-[#C49A6C] shrink-0">
                          {formatStatusLabel(p.availability)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-xs font-semibold tabular-nums text-[#141413] dark:text-[#F4F1EA]">
                          {p.stock} in stock
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleQuickAdjustStock(p, 5)}
                            className="px-3 py-1.5 rounded-lg border border-[#E4E2DC] dark:border-[#2D2B27] text-xs font-medium text-[#141413] dark:text-[#F4F1EA] hover:border-[#7A5C38] dark:hover:border-[#C49A6C] cursor-pointer"
                          >
                            +5 Stock
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingProduct(toProductForm(p))}
                            className="px-3 py-1.5 rounded-lg bg-[#F1F0EC] dark:bg-[#22211E] text-xs font-medium text-[#141413] dark:text-[#F4F1EA] cursor-pointer"
                          >
                            Edit
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left rtl:text-right text-sm">
                    <thead className="border-b border-[#E4E2DC] dark:border-[#2D2B27] text-xs uppercase text-[#5C5A55] dark:text-[#ABA69D]">
                      <tr>
                        <th className="py-2.5 pr-4">Product</th>
                        <th className="py-2.5 pr-4">Collection</th>
                        <th className="py-2.5 pr-4">SKU</th>
                        <th className="py-2.5 pr-4">Stock</th>
                        <th className="py-2.5 pr-4">Status</th>
                        <th className="py-2.5 text-right rtl:text-left">Quick Restock</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E4E2DC] dark:divide-[#2D2B27]">
                      {lowOrOutProducts.map((p) => (
                        <tr key={p.id}>
                          <td className="py-3 pr-4 font-medium text-[#141413] dark:text-[#F4F1EA]">
                            {p.name}
                          </td>
                          <td className="py-3 pr-4 text-[#5C5A55] dark:text-[#ABA69D]">
                            {p.collectionName}
                          </td>
                          <td className="py-3 pr-4 font-mono text-xs text-[#5C5A55] dark:text-[#ABA69D]">
                            {p.sku}
                          </td>
                          <td className="py-3 pr-4 tabular-nums font-medium text-[#141413] dark:text-[#F4F1EA]">
                            {p.stock}
                          </td>
                          <td className="py-3 pr-4 text-xs capitalize text-[#7A5C38] dark:text-[#C49A6C]">
                            {formatStatusLabel(p.availability)}
                          </td>
                          <td className="py-3 text-right rtl:text-left space-x-2 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleQuickAdjustStock(p, 5)}
                              className="px-2.5 py-1 rounded-lg border border-[#E4E2DC] dark:border-[#2D2B27] text-xs font-medium text-[#141413] dark:text-[#F4F1EA] hover:border-[#7A5C38] dark:hover:border-[#C49A6C] transition-colors cursor-pointer"
                            >
                              +5 Units
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingProduct(toProductForm(p))}
                              className="px-2.5 py-1 rounded-lg bg-[#F1F0EC] dark:bg-[#22211E] text-xs font-medium text-[#141413] dark:text-[#F4F1EA] hover:text-[#7A5C38] dark:hover:text-[#C49A6C] transition-colors cursor-pointer"
                            >
                              Edit
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* PRODUCTS TAB */}
      {tab === 'products' && (
        <div className="space-y-6">
          {/* Toolbar */}
          <div className="rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-2xs p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1 min-w-0">
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-[#8E8A82] absolute left-3.5 rtl:left-auto rtl:right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={productQuery}
                  onChange={(e) => setProductQuery(e.target.value)}
                  placeholder="Search candle name, SKU, scent..."
                  className="w-full rounded-xl border border-[#E4E2DC] dark:border-[#2D2B27] bg-[#F8F8F6] dark:bg-[#22211E] pl-10 pr-3.5 rtl:pl-3.5 rtl:pr-10 py-2 text-sm text-[#141413] dark:text-[#F4F1EA] placeholder:text-[#8E8A82] focus:outline-none focus:border-[#7A5C38] dark:focus:border-[#C49A6C]"
                />
              </div>

              <Dropdown
                ariaLabel="Filter by collection"
                value={productCollectionFilter}
                options={productCollectionFilterOptions}
                onChange={setProductCollectionFilter}
                className="sm:w-48"
                buttonClassName="py-2 bg-[#F8F8F6] dark:bg-[#22211E]"
              />

              <Dropdown
                ariaLabel="Filter by stock state"
                value={productAvailabilityFilter}
                options={productAvailabilityFilterOptions}
                onChange={setProductAvailabilityFilter}
                className="sm:w-44"
                buttonClassName="py-2 bg-[#F8F8F6] dark:bg-[#22211E]"
              />
            </div>

            <Button variant="primary" size="md" onClick={handleCreateNewProduct} className="shrink-0">
              <Plus className="w-3.5 h-3.5" />
              <span>Add Product</span>
            </Button>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-4">
            {filteredProducts.map((p) => (
              <div
                key={p.id}
                className="rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-2xs p-4 space-y-4"
              >
                <div className="flex items-start gap-3">
                  <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#F1F0EC] dark:bg-[#22211E] shrink-0">
                    <BrandImage
                      src={p.imageUrl}
                      alt={p.name}
                      title={p.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-[#141413] dark:text-[#F4F1EA] truncate">
                      {p.name}
                    </p>
                    <p className="text-xs text-[#5C5A55] dark:text-[#ABA69D]">
                      {p.collectionName} · {p.scentFamily}
                    </p>
                    <p className="text-[11px] font-mono text-[#8E8A82] mt-0.5">{p.sku}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E4E2DC] dark:border-[#2D2B27]">
                  <div>
                    <p className="text-sm font-semibold tabular-nums text-[#141413] dark:text-[#F4F1EA]">
                      EGP {(p.salePriceEgp ?? p.priceEgp).toLocaleString()}
                    </p>
                    <p className="text-xs capitalize text-[#7A5C38] dark:text-[#C49A6C]">
                      {p.published ? formatStatusLabel(p.availability) : 'Draft'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="inline-flex items-center rounded-lg border border-[#E4E2DC] dark:border-[#2D2B27] overflow-hidden">
                      <button
                        type="button"
                        onClick={() => handleQuickAdjustStock(p, -1)}
                        aria-label={`Decrease stock for ${p.name}`}
                        className="w-7 h-7 flex items-center justify-center hover:bg-[#F1F0EC] dark:hover:bg-[#22211E] cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-8 text-center text-xs font-medium tabular-nums">
                        {p.stock}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleQuickAdjustStock(p, 1)}
                        aria-label={`Increase stock for ${p.name}`}
                        className="w-7 h-7 flex items-center justify-center hover:bg-[#F1F0EC] dark:hover:bg-[#22211E] cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setEditingProduct(toProductForm(p))}
                      aria-label={`Edit ${p.name}`}
                      className="p-2 rounded-lg border border-[#E4E2DC] dark:border-[#2D2B27] text-[#5C5A55] dark:text-[#ABA69D] hover:text-[#141413] dark:hover:text-[#F4F1EA] cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProduct(p.id, p.name)}
                      aria-label={`Delete ${p.name}`}
                      className="p-2 rounded-lg border border-[#E4E2DC] dark:border-[#2D2B27] text-[#5C5A55] dark:text-[#ABA69D] hover:text-[#8B3A2B] dark:hover:text-[#E5988B] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-2xs overflow-x-auto">
            <table className="w-full text-left rtl:text-right text-sm">
              <thead className="border-b border-[#E4E2DC] dark:border-[#2D2B27] text-xs uppercase text-[#5C5A55] dark:text-[#ABA69D] bg-[#F8F8F6] dark:bg-[#22211E]">
                <tr>
                  <th className="p-4">Candle</th>
                  <th className="p-4">Collection</th>
                  <th className="p-4">Price</th>
                  <th className="p-4">Stock</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right rtl:text-left">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E2DC] dark:divide-[#2D2B27]">
                {filteredProducts.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F8F8F6]/60 dark:hover:bg-[#22211E]/40">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl overflow-hidden bg-[#F1F0EC] dark:bg-[#22211E] shrink-0">
                          <BrandImage
                            src={p.imageUrl}
                            alt={p.name}
                            title={p.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-[#141413] dark:text-[#F4F1EA]">{p.name}</p>
                          <p className="text-xs font-mono text-[#8E8A82]">{p.sku}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4 text-[#5C5A55] dark:text-[#ABA69D]">
                      <div>{p.collectionName}</div>
                      <div className="text-xs text-[#8E8A82]">{p.scentFamily}</div>
                    </td>
                    <td className="p-4 tabular-nums text-[#141413] dark:text-[#F4F1EA]">
                      {p.salePriceEgp != null && p.salePriceEgp < p.priceEgp ? (
                        <div>
                          <span className="font-semibold">EGP {p.salePriceEgp}</span>
                          <span className="text-xs text-[#8E8A82] line-through ml-1.5">
                            {p.priceEgp}
                          </span>
                        </div>
                      ) : (
                        <span>EGP {p.priceEgp}</span>
                      )}
                    </td>
                    <td className="p-4">
                      <div className="inline-flex items-center rounded-lg border border-[#E4E2DC] dark:border-[#2D2B27] overflow-hidden">
                        <button
                          type="button"
                          onClick={() => handleQuickAdjustStock(p, -1)}
                          aria-label={`Decrease stock for ${p.name}`}
                          className="w-7 h-7 flex items-center justify-center hover:bg-[#F1F0EC] dark:hover:bg-[#22211E] cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-9 text-center text-xs font-medium tabular-nums">
                          {p.stock}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleQuickAdjustStock(p, 1)}
                          aria-label={`Increase stock for ${p.name}`}
                          className="w-7 h-7 flex items-center justify-center hover:bg-[#F1F0EC] dark:hover:bg-[#22211E] cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </td>
                    <td className="p-4 text-xs capitalize text-[#7A5C38] dark:text-[#C49A6C]">
                      {p.published ? formatStatusLabel(p.availability) : 'Draft'}
                    </td>
                    <td className="p-4 text-right rtl:text-left space-x-1 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setEditingProduct(toProductForm(p))}
                        aria-label={`Edit ${p.name}`}
                        className="p-2 rounded-lg text-[#5C5A55] dark:text-[#ABA69D] hover:text-[#141413] dark:hover:text-[#F4F1EA] hover:bg-[#F1F0EC] dark:hover:bg-[#22211E] cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(p.id, p.name)}
                        aria-label={`Delete ${p.name}`}
                        className="p-2 rounded-lg text-[#5C5A55] dark:text-[#ABA69D] hover:text-[#8B3A2B] dark:hover:text-[#E5988B] hover:bg-[#F1F0EC] dark:hover:bg-[#22211E] cursor-pointer"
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
        <div className="space-y-6">
          {/* Toolbar */}
          <div className="rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-2xs p-4 sm:p-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-[#8E8A82] absolute left-3.5 rtl:left-auto rtl:right-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={orderQuery}
                onChange={(e) => setOrderQuery(e.target.value)}
                placeholder="Search order #, customer name, phone, city..."
                className="w-full rounded-xl border border-[#E4E2DC] dark:border-[#2D2B27] bg-[#F8F8F6] dark:bg-[#22211E] pl-10 pr-3.5 rtl:pl-3.5 rtl:pr-10 py-2 text-sm text-[#141413] dark:text-[#F4F1EA] placeholder:text-[#8E8A82] focus:outline-none focus:border-[#7A5C38] dark:focus:border-[#C49A6C]"
              />
            </div>

            <Dropdown
              ariaLabel="Filter orders by status"
              value={orderStatusFilter}
              options={orderStatusFilterOptions}
              onChange={setOrderStatusFilter}
              className="sm:w-48"
              buttonClassName="py-2 bg-[#F8F8F6] dark:bg-[#22211E]"
            />
          </div>

          {filteredOrders.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-2xs p-10 text-center text-sm text-[#5C5A55] dark:text-[#ABA69D]">
              No customer orders match your current filter.
            </div>
          ) : (
            <>
              {/* Mobile Order Cards */}
              <div className="md:hidden space-y-4">
                {filteredOrders.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-2xs p-4 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-mono text-xs font-semibold text-[#141413] dark:text-[#F4F1EA]">
                          {order.orderNumber}
                        </p>
                        <p className="text-sm font-medium text-[#141413] dark:text-[#F4F1EA] mt-0.5">
                          {order.customerName}
                        </p>
                        <p className="text-xs text-[#5C5A55] dark:text-[#ABA69D]">
                          {order.city} · {order.customerPhone}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold tabular-nums text-[#141413] dark:text-[#F4F1EA]">
                          EGP {order.totalEgp.toLocaleString()}
                        </p>
                        <p className="text-[11px] text-[#8E8A82]">
                          {new Date(order.createdAtIso).toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <Dropdown
                        label="Order"
                        ariaLabel={`Order status for ${order.orderNumber}`}
                        value={order.status}
                        options={ORDER_STATUS_OPTIONS}
                        onChange={(val) =>
                          handleOrderStatusChange(order.id, val, order.paymentStatus)
                        }
                        buttonClassName="py-1.5 px-2.5 text-xs bg-[#F8F8F6] dark:bg-[#22211E]"
                      />
                      <Dropdown
                        label="Payment"
                        ariaLabel={`Payment status for ${order.orderNumber}`}
                        value={order.paymentStatus}
                        options={PAYMENT_STATUS_OPTIONS}
                        onChange={(val) => handleOrderStatusChange(order.id, order.status, val)}
                        buttonClassName="py-1.5 px-2.5 text-xs bg-[#F8F8F6] dark:bg-[#22211E]"
                      />
                    </div>

                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleInspectOrder(order)}
                      className="w-full"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Inspect Order Details</span>
                    </Button>
                  </div>
                ))}
              </div>

              {/* Desktop Orders Table */}
              <div className="hidden md:block rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-2xs overflow-x-auto lg:overflow-visible">
                <table className="w-full text-left rtl:text-right text-sm">
                  <thead className="border-b border-[#E4E2DC] dark:border-[#2D2B27] text-xs uppercase text-[#5C5A55] dark:text-[#ABA69D] bg-[#F8F8F6] dark:bg-[#22211E]">
                    <tr>
                      <th className="p-4">Order #</th>
                      <th className="p-4">Customer</th>
                      <th className="p-4">City</th>
                      <th className="p-4">Total</th>
                      <th className="p-4">Order Status</th>
                      <th className="p-4">Payment</th>
                      <th className="p-4 text-right rtl:text-left">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E2DC] dark:divide-[#2D2B27]">
                    {filteredOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-[#F8F8F6]/60 dark:hover:bg-[#22211E]/40">
                        <td className="p-4">
                          <div className="font-mono text-xs font-semibold text-[#141413] dark:text-[#F4F1EA]">
                            {order.orderNumber}
                          </div>
                          <div className="text-[11px] text-[#8E8A82]">
                            {new Date(order.createdAtIso).toLocaleDateString()}
                          </div>
                        </td>
                        <td className="p-4">
                          <div className="text-[#141413] dark:text-[#F4F1EA]">{order.customerName}</div>
                          <div className="text-xs text-[#5C5A55] dark:text-[#ABA69D]">
                            {order.customerPhone}
                          </div>
                        </td>
                        <td className="p-4 text-[#5C5A55] dark:text-[#ABA69D]">{order.city}</td>
                        <td className="p-4 font-medium tabular-nums text-[#141413] dark:text-[#F4F1EA]">
                          EGP {order.totalEgp.toLocaleString()}
                        </td>
                        <td className="p-4 min-w-[155px]">
                          <Dropdown
                            ariaLabel={`Order status for ${order.orderNumber}`}
                            value={order.status}
                            options={ORDER_STATUS_OPTIONS}
                            onChange={(val) =>
                              handleOrderStatusChange(order.id, val, order.paymentStatus)
                            }
                            buttonClassName="py-1.5 px-2.5 text-xs bg-[#F8F8F6] dark:bg-[#22211E]"
                          />
                        </td>
                        <td className="p-4 min-w-[175px]">
                          <Dropdown
                            ariaLabel={`Payment status for ${order.orderNumber}`}
                            value={order.paymentStatus}
                            options={PAYMENT_STATUS_OPTIONS}
                            onChange={(val) => handleOrderStatusChange(order.id, order.status, val)}
                            buttonClassName="py-1.5 px-2.5 text-xs bg-[#F8F8F6] dark:bg-[#22211E]"
                          />
                        </td>
                        <td className="p-4 text-right rtl:text-left">
                          <button
                            type="button"
                            onClick={() => handleInspectOrder(order)}
                            aria-label={`Inspect order ${order.orderNumber}`}
                            className="p-2 rounded-lg text-[#5C5A55] dark:text-[#ABA69D] hover:text-[#141413] dark:hover:text-[#F4F1EA] hover:bg-[#F1F0EC] dark:hover:bg-[#22211E] cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* SETTINGS & COUPONS TAB */}
      {tab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form
            onSubmit={handleSaveSettings}
            className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-2xs p-6 space-y-4"
          >
            <h2 className="font-display text-2xl text-[#141413] dark:text-[#F4F1EA]">
              Shipping Zones &amp; Return Policy
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-[#5C5A55] dark:text-[#ABA69D] mb-1">
                  Cairo / Giza Fee (EGP)
                </label>
                <input
                  type="number"
                  value={cairoShipping}
                  onChange={(e) => setCairoShipping(Number(e.target.value))}
                  className={`${inputClasses} tabular-nums`}
                />
              </div>
              <div>
                <label className="block text-xs text-[#5C5A55] dark:text-[#ABA69D] mb-1">
                  Other Governorates (EGP)
                </label>
                <input
                  type="number"
                  value={otherShipping}
                  onChange={(e) => setOtherShipping(Number(e.target.value))}
                  className={`${inputClasses} tabular-nums`}
                />
              </div>
              <div>
                <label className="block text-xs text-[#5C5A55] dark:text-[#ABA69D] mb-1">
                  Free Shipping Threshold (EGP)
                </label>
                <input
                  type="number"
                  value={freeThreshold}
                  onChange={(e) => setFreeThreshold(Number(e.target.value))}
                  className={`${inputClasses} tabular-nums`}
                />
              </div>
              <div>
                <label className="block text-xs text-[#5C5A55] dark:text-[#ABA69D] mb-1">
                  Return Window (Days)
                </label>
                <input
                  type="number"
                  value={returnWindow}
                  onChange={(e) => setReturnWindow(Number(e.target.value))}
                  className={`${inputClasses} tabular-nums`}
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-[#5C5A55] dark:text-[#ABA69D] mb-1">
                Delivery Estimate Copy
              </label>
              <input
                type="text"
                value={deliveryEstimate}
                onChange={(e) => setDeliveryEstimate(e.target.value)}
                className={inputClasses}
              />
            </div>
            <Button type="submit" variant="primary" size="md" disabled={busy}>
              Save Policies
            </Button>
          </form>

          <div className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-2xs p-6 space-y-5">
            <h2 className="font-display text-2xl text-[#141413] dark:text-[#F4F1EA]">
              Promotional Coupons
            </h2>
            <form onSubmit={handleCreateCoupon} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
              <div>
                <label className="block text-[11px] text-[#5C5A55] dark:text-[#ABA69D] mb-1">
                  Code
                </label>
                <input
                  type="text"
                  required
                  placeholder="MEMORY15"
                  value={newCouponCode}
                  onChange={(e) => setNewCouponCode(e.target.value.toUpperCase())}
                  className="w-full rounded-xl border border-[#E4E2DC] dark:border-[#2D2B27] bg-[#F8F8F6] dark:bg-[#22211E] text-[#141413] dark:text-[#F4F1EA] placeholder:text-[#8E8A82] px-3 py-2 text-xs uppercase font-mono focus:outline-none focus:border-[#7A5C38] dark:focus:border-[#C49A6C]"
                />
              </div>
              <Dropdown
                label="Type"
                ariaLabel="Discount Type"
                value={newCouponType}
                options={COUPON_TYPE_OPTIONS}
                onChange={setNewCouponType}
                buttonClassName="py-2 px-2.5 text-xs bg-[#F8F8F6] dark:bg-[#22211E]"
              />
              <div>
                <label className="block text-[11px] text-[#5C5A55] dark:text-[#ABA69D] mb-1">
                  Value
                </label>
                <input
                  type="number"
                  min={1}
                  value={newCouponValue}
                  onChange={(e) => setNewCouponValue(Number(e.target.value))}
                  className="w-full rounded-xl border border-[#E4E2DC] dark:border-[#2D2B27] bg-[#F8F8F6] dark:bg-[#22211E] text-[#141413] dark:text-[#F4F1EA] px-3 py-2 text-xs tabular-nums focus:outline-none focus:border-[#7A5C38] dark:focus:border-[#C49A6C]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#5C5A55] dark:text-[#ABA69D] mb-1">
                  Min Order (EGP)
                </label>
                <input
                  type="number"
                  min={0}
                  value={newCouponMin}
                  onChange={(e) => setNewCouponMin(Number(e.target.value))}
                  className="w-full rounded-xl border border-[#E4E2DC] dark:border-[#2D2B27] bg-[#F8F8F6] dark:bg-[#22211E] text-[#141413] dark:text-[#F4F1EA] px-3 py-2 text-xs tabular-nums focus:outline-none focus:border-[#7A5C38] dark:focus:border-[#C49A6C]"
                />
              </div>
              <Button type="submit" variant="primary" size="sm" disabled={busy} className="sm:col-span-2 lg:col-span-4">
                Create or Update Coupon
              </Button>
            </form>

            <ul className="divide-y divide-[#E4E2DC] dark:divide-[#2D2B27] text-sm">
              {coupons.map((c) => (
                <li key={c.code} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="font-mono font-semibold text-[#141413] dark:text-[#F4F1EA]">
                      {c.code}
                    </span>
                    <span className="text-xs text-[#5C5A55] dark:text-[#ABA69D] ml-3">
                      {c.discountType === 'percentage' ? `${c.value}% off` : `EGP ${c.value} off`}{' '}
                      · Min EGP {c.minOrderEgp}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleCoupon(c)}
                      className={`px-2.5 py-1 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                        c.active
                          ? 'border-[#7A5C38]/40 dark:border-[#C49A6C]/40 text-[#7A5C38] dark:text-[#C49A6C]'
                          : 'border-[#E4E2DC] dark:border-[#2D2B27] text-[#8E8A82]'
                      }`}
                    >
                      {c.active ? 'Active' : 'Paused'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCoupon(c.code)}
                      aria-label={`Delete coupon ${c.code}`}
                      className="p-1.5 rounded-lg text-[#5C5A55] dark:text-[#ABA69D] hover:text-[#8B3A2B] dark:hover:text-[#E5988B] hover:bg-[#F1F0EC] dark:hover:bg-[#22211E] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* PRODUCT EDITOR MODAL */}
      <Modal
        open={Boolean(editingProduct)}
        onClose={() => setEditingProduct(null)}
        ariaLabel={editingProduct?.name ? `Edit ${editingProduct.name}` : 'Create New Product'}
        maxWidthClass="max-w-3xl"
      >
        {editingProduct && (
          <form onSubmit={handleSaveProduct} className="p-6 sm:p-8 space-y-5 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-[#E4E2DC] dark:border-[#2D2B27]">
              <h2 className="font-display text-2xl sm:text-3xl text-[#141413] dark:text-[#F4F1EA]">
                {editingProduct.name ? `Edit: ${editingProduct.name}` : 'Create New Product'}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs text-[#5C5A55] dark:text-[#ABA69D] mb-1">
                  Product Name *
                </label>
                <input
                  type="text"
                  required
                  value={editingProduct.name}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, name: e.target.value })
                  }
                  className={inputClasses}
                />
              </div>
              <div>
                <label className="block text-xs text-[#5C5A55] dark:text-[#ABA69D] mb-1">
                  SKU *
                </label>
                <input
                  type="text"
                  required
                  value={editingProduct.sku}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, sku: e.target.value })
                  }
                  className={`${inputClasses} font-mono`}
                />
              </div>
              <Dropdown
                label="Collection"
                value={editingProduct.collectionSlug}
                options={collectionOptions}
                onChange={(val) =>
                  setEditingProduct({ ...editingProduct, collectionSlug: val })
                }
                buttonClassName="py-2 bg-[#F8F8F6] dark:bg-[#22211E]"
              />

              <Dropdown
                label="Scent Family"
                value={editingProduct.scentFamily}
                options={SCENT_OPTIONS}
                onChange={(val) =>
                  setEditingProduct({ ...editingProduct, scentFamily: val })
                }
                buttonClassName="py-2 bg-[#F8F8F6] dark:bg-[#22211E]"
              />

              <div>
                <label className="block text-xs text-[#5C5A55] dark:text-[#ABA69D] mb-1">
                  Regular Price (EGP) *
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  value={editingProduct.priceEgp}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, priceEgp: Number(e.target.value) })
                  }
                  className={`${inputClasses} tabular-nums`}
                />
              </div>

              <div>
                <label className="block text-xs text-[#5C5A55] dark:text-[#ABA69D] mb-1">
                  Sale Price (Optional)
                </label>
                <input
                  type="number"
                  min={0}
                  placeholder="Leave blank if none"
                  value={editingProduct.salePriceText}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, salePriceText: e.target.value })
                  }
                  className={`${inputClasses} tabular-nums`}
                />
              </div>

              <div>
                <label className="block text-xs text-[#5C5A55] dark:text-[#ABA69D] mb-1">
                  Stock Count *
                </label>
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
                      availability:
                        val <= 0
                          ? 'sold_out'
                          : editingProduct.availability === 'sold_out'
                            ? 'in_stock'
                            : editingProduct.availability,
                    });
                  }}
                  className={`${inputClasses} tabular-nums`}
                />
              </div>

              <Dropdown
                label="Availability"
                value={editingProduct.availability}
                options={AVAILABILITY_OPTIONS}
                onChange={(val) =>
                  setEditingProduct({ ...editingProduct, availability: val })
                }
                buttonClassName="py-2 bg-[#F8F8F6] dark:bg-[#22211E]"
              />

              <div>
                <label className="block text-xs text-[#5C5A55] dark:text-[#ABA69D] mb-1">
                  Volume
                </label>
                <input
                  type="text"
                  value={editingProduct.volume}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, volume: e.target.value })
                  }
                  className={inputClasses}
                />
              </div>

              <div>
                <label className="block text-xs text-[#5C5A55] dark:text-[#ABA69D] mb-1">
                  Burn Time
                </label>
                <input
                  type="text"
                  value={editingProduct.burnTime}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, burnTime: e.target.value })
                  }
                  className={inputClasses}
                />
              </div>

              <div className="sm:col-span-2">
                <Dropdown
                  label="Vessel Photography Preset"
                  value={editingProduct.imageUrl}
                  options={IMAGE_PRESET_OPTIONS}
                  onChange={(val) =>
                    setEditingProduct({ ...editingProduct, imageUrl: val })
                  }
                  buttonClassName="py-2 bg-[#F8F8F6] dark:bg-[#22211E]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs text-[#5C5A55] dark:text-[#ABA69D] mb-1">
                  Top Notes (comma-separated)
                </label>
                <input
                  type="text"
                  value={editingProduct.notesTopText}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, notesTopText: e.target.value })
                  }
                  className={inputClasses}
                />
              </div>
              <div>
                <label className="block text-xs text-[#5C5A55] dark:text-[#ABA69D] mb-1">
                  Heart Notes (comma-separated)
                </label>
                <input
                  type="text"
                  value={editingProduct.notesHeartText}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, notesHeartText: e.target.value })
                  }
                  className={inputClasses}
                />
              </div>
              <div>
                <label className="block text-xs text-[#5C5A55] dark:text-[#ABA69D] mb-1">
                  Base Notes (comma-separated)
                </label>
                <input
                  type="text"
                  value={editingProduct.notesBaseText}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, notesBaseText: e.target.value })
                  }
                  className={inputClasses}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#5C5A55] dark:text-[#ABA69D] mb-1">
                Short Description
              </label>
              <input
                type="text"
                value={editingProduct.shortDescription}
                onChange={(e) =>
                  setEditingProduct({ ...editingProduct, shortDescription: e.target.value })
                }
                className={inputClasses}
              />
            </div>

            <div>
              <label className="block text-xs text-[#5C5A55] dark:text-[#ABA69D] mb-1">
                Full Product Story
              </label>
              <textarea
                rows={3}
                value={editingProduct.description}
                onChange={(e) =>
                  setEditingProduct({ ...editingProduct, description: e.target.value })
                }
                className={inputClasses}
              />
            </div>

            <div className="flex flex-wrap items-center gap-6 text-sm text-[#141413] dark:text-[#F4F1EA]">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingProduct.published}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, published: e.target.checked })
                  }
                  className="accent-[#7A5C38] dark:accent-[#C49A6C]"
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
                  className="accent-[#7A5C38] dark:accent-[#C49A6C]"
                />
                <span>Featured on Homepage</span>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#E4E2DC] dark:border-[#2D2B27]">
              <Button type="submit" variant="primary" size="md" disabled={busy}>
                Save Product
              </Button>
              <Button variant="secondary" size="md" onClick={() => setEditingProduct(null)}>
                Cancel
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* ORDER DETAIL MODAL */}
      <Modal
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        ariaLabel={selectedOrder ? `Order ${selectedOrder.orderNumber}` : 'Order Details'}
        maxWidthClass="max-w-2xl"
      >
        {selectedOrder && (
          <div className="p-6 sm:p-8 space-y-6 max-h-[85vh] overflow-y-auto">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#E4E2DC] dark:border-[#2D2B27]">
              <div>
                <p className="text-xs font-medium uppercase tracking-widest text-[#7A5C38] dark:text-[#C49A6C]">
                  Order Dispatch Sheet
                </p>
                <h2 className="font-display text-2xl sm:text-3xl text-[#141413] dark:text-[#F4F1EA] mt-1">
                  {selectedOrder.orderNumber}
                </h2>
                <p className="text-xs text-[#8E8A82] mt-1">
                  Placed {new Date(selectedOrder.createdAtIso).toLocaleString()}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 w-full sm:w-auto">
                <Dropdown
                  label="Order Status"
                  value={selectedOrder.status}
                  options={ORDER_STATUS_OPTIONS}
                  onChange={(val) =>
                    handleOrderStatusChange(selectedOrder.id, val, selectedOrder.paymentStatus)
                  }
                  buttonClassName="py-1.5 px-2.5 text-xs bg-[#F8F8F6] dark:bg-[#22211E]"
                />
                <Dropdown
                  label="Payment"
                  value={selectedOrder.paymentStatus}
                  options={PAYMENT_STATUS_OPTIONS}
                  onChange={(val) =>
                    handleOrderStatusChange(selectedOrder.id, selectedOrder.status, val)
                  }
                  buttonClassName="py-1.5 px-2.5 text-xs bg-[#F8F8F6] dark:bg-[#22211E]"
                />
              </div>
            </div>

            <div className="rounded-xl bg-[#F8F8F6] dark:bg-[#111110] border border-[#E4E2DC] dark:border-[#2D2B27] p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1">
                <p className="uppercase tracking-wider text-[#8E8A82]">Customer</p>
                <p className="font-semibold text-sm text-[#141413] dark:text-[#F4F1EA]">
                  {selectedOrder.customerName}
                </p>
                <p className="text-[#5C5A55] dark:text-[#ABA69D]">{selectedOrder.customerEmail}</p>
                <p className="text-[#5C5A55] dark:text-[#ABA69D]">{selectedOrder.customerPhone}</p>
              </div>
              <div className="space-y-1">
                <p className="uppercase tracking-wider text-[#8E8A82]">Delivery &amp; Payment</p>
                <p className="text-[#141413] dark:text-[#F4F1EA] font-medium">
                  {selectedOrder.address}, {selectedOrder.city}
                </p>
                <p className="text-[#5C5A55] dark:text-[#ABA69D] uppercase">
                  {selectedOrder.paymentMethod.replace('_', ' ')}
                </p>
                {selectedOrder.notes && (
                  <p className="text-[#7A5C38] dark:text-[#C49A6C] italic">
                    Note: “{selectedOrder.notes}”
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-widest text-[#141413] dark:text-[#F4F1EA]">
                Ordered Fragrances ({selectedOrder.itemCount})
              </h3>
              {loadingOrderItems ? (
                <p className="text-xs text-[#8E8A82] py-2">Loading line items...</p>
              ) : selectedOrderItems.length === 0 ? (
                <p className="text-xs text-[#5C5A55] dark:text-[#ABA69D]">
                  Item summary unavailable ({selectedOrder.itemCount} unit(s)).
                </p>
              ) : (
                <ul className="divide-y divide-[#E4E2DC] dark:divide-[#2D2B27] border border-[#E4E2DC] dark:border-[#2D2B27] rounded-xl px-4">
                  {selectedOrderItems.map((item, idx) => (
                    <li
                      key={`${item.productId}-${idx}`}
                      className="py-3 flex items-center justify-between gap-4 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-[#141413] dark:text-[#F4F1EA] truncate">
                          {item.productName}
                        </p>
                        <p className="text-xs text-[#8E8A82] font-mono">
                          {item.sku} · Qty {item.quantity} × EGP {item.unitPriceEgp.toLocaleString()}
                        </p>
                      </div>
                      <span className="font-semibold tabular-nums text-[#141413] dark:text-[#F4F1EA] shrink-0">
                        EGP {(item.unitPriceEgp * item.quantity).toLocaleString()}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="space-y-2 pt-3 border-t border-[#E4E2DC] dark:border-[#2D2B27] text-sm">
              <div className="flex justify-between">
                <span className="text-[#5C5A55] dark:text-[#ABA69D]">Subtotal</span>
                <span className="tabular-nums">EGP {selectedOrder.subtotalEgp.toLocaleString()}</span>
              </div>
              {selectedOrder.discountEgp > 0 && (
                <div className="flex justify-between text-[#7A5C38] dark:text-[#C49A6C]">
                  <span>Discount {selectedOrder.couponCode ? `(${selectedOrder.couponCode})` : ''}</span>
                  <span className="tabular-nums">-EGP {selectedOrder.discountEgp.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#5C5A55] dark:text-[#ABA69D]">Shipping</span>
                <span className="tabular-nums">
                  {selectedOrder.shippingFeeEgp === 0
                    ? 'Complimentary'
                    : `EGP ${selectedOrder.shippingFeeEgp.toLocaleString()}`}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#E4E2DC] dark:border-[#2D2B27] text-base font-semibold">
                <span>Total (EGP)</span>
                <span className="tabular-nums">EGP {selectedOrder.totalEgp.toLocaleString()}</span>
              </div>
            </div>

            <div className="flex justify-end">
              <Button variant="secondary" size="md" onClick={() => setSelectedOrder(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
