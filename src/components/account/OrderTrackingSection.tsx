import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  ClipboardList,
  Home,
  PackageCheck,
  RefreshCw,
  Search,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import { useStore } from '../../store/useStore.ts';
import { useFormatPrice } from '../../lib/currency.ts';
import { lookupOrderByContact, OrderApiError } from '../../services/orderApi.ts';
import type { OrderStatus, OrderTrackingResult, PaymentMethod, PaymentStatus } from '../../types/ecommerce.ts';
import { Button } from '../ui/index.ts';

interface OrderTrackingSectionProps {
  externalOrderNumber?: string | null;
  sectionRef?: React.RefObject<HTMLElement | null>;
}

const FULFILLMENT_STEPS: Array<{
  key: Exclude<OrderStatus, 'cancelled'>;
  label: string;
  caption: string;
  Icon: typeof ClipboardList;
}> = [
  {
    key: 'pending',
    label: 'Order Received',
    caption: 'Logged in Cairo studio queue',
    Icon: ClipboardList,
  },
  {
    key: 'confirmed',
    label: 'Confirmed',
    caption: 'Inventory & payment verified',
    Icon: CheckCircle2,
  },
  {
    key: 'preparing',
    label: 'Hand-Packed',
    caption: 'Wrapped in protective casing',
    Icon: PackageCheck,
  },
  {
    key: 'shipped',
    label: 'In Transit',
    caption: 'With courier across Egypt',
    Icon: Truck,
  },
  {
    key: 'delivered',
    label: 'Delivered',
    caption: 'Arrived at destination',
    Icon: Home,
  },
];

const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cod: 'Cash on Delivery',
  paymob_card: 'Paymob Card',
  fawry: 'Fawry Reference',
};

const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: 'Pending on Delivery',
  awaiting_verification: 'Awaiting Verification',
  paid: 'Paid',
  refunded: 'Refunded',
};

const STATUS_HEADLINES: Record<OrderStatus, string> = {
  pending: 'Order received and awaiting studio confirmation.',
  confirmed: 'Order confirmed and queued for Cairo studio packing.',
  preparing: 'Your candles are being carefully hand-packed.',
  shipped: 'Your parcel has shipped and is in transit with our courier.',
  delivered: 'Delivered. We hope every burn leaves a warm memory.',
  cancelled: 'This order has been cancelled.',
};

export function OrderTrackingSection({
  externalOrderNumber,
  sectionRef,
}: OrderTrackingSectionProps) {
  const recentOrderNumbers = useStore((s) => s.recentOrderNumbers);
  const siteSettings = useStore((s) => s.siteSettings);
  const { formatPrice } = useFormatPrice();

  const [inputNumber, setInputNumber] = useState(externalOrderNumber || '');
  const [contact, setContact] = useState('');
  const [activeLookup, setActiveLookup] = useState(externalOrderNumber || '');
  const [refreshTick, setRefreshTick] = useState(0);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [trackedOrder, setTrackedOrder] = useState<OrderTrackingResult | null>(null);
  const lastExternalRef = useRef<string | null>(null);

  useEffect(() => {
    if (externalOrderNumber && externalOrderNumber !== lastExternalRef.current) {
      lastExternalRef.current = externalOrderNumber;
      const clean = externalOrderNumber.trim().toUpperCase();
      setInputNumber(clean);
      setActiveLookup(clean);
    }
  }, [externalOrderNumber]);

  useEffect(() => {
    if (!activeLookup) {
      setTrackedOrder(null);
      setErrorMsg('');
      setLoading(false);
      return;
    }
    if (!contact.trim()) {
      setTrackedOrder(null);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setErrorMsg('');

    lookupOrderByContact(activeLookup, contact)
      .then((order) => {
        if (!active) return;
        setTrackedOrder({
          orderNumber: order.orderNumber,
          source: 'guest_api',
          status: order.status,
          paymentMethod: order.paymentMethod as OrderTrackingResult['paymentMethod'],
          paymentStatus: order.paymentStatus,
          city: order.city,
          itemCount: order.itemCount,
          totalEgp: order.totalEgp,
          createdAtIso: order.createdAtIso,
          updatedAtIso: order.updatedAtIso,
          deliveryEstimate: siteSettings.deliveryEstimate,
          items: order.items.map((item, index) => ({
            productId: `${index}`,
            productName: item.productName,
            sku: '',
            quantity: item.quantity,
            unitPriceEgp: item.unitPriceEgp,
          })),
        });
        setErrorMsg('');
      })
      .catch((error: unknown) => {
        if (!active) return;
        setTrackedOrder(null);
        setErrorMsg(
          error instanceof OrderApiError
            ? error.message
            : 'We could not look up that order. Check your connection and try again.',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeLookup, contact, refreshTick, siteSettings.deliveryEstimate]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const clean = inputNumber.trim().toUpperCase();
    if (!clean) {
      setActiveLookup('');
      setTrackedOrder(null);
      setErrorMsg('Enter your order reference number (e.g. GMB-123456).');
      return;
    }
    if (!contact.trim()) {
      setActiveLookup('');
      setTrackedOrder(null);
      setErrorMsg('Enter the email or phone number you used at checkout.');
      return;
    }
    setActiveLookup(clean);
    setRefreshTick((t) => t + 1);
  };

  const handleClear = () => {
    setInputNumber('');
    setContact('');
    setActiveLookup('');
    setTrackedOrder(null);
    setErrorMsg('');
  };

  const activeStepIndex =
    trackedOrder && trackedOrder.status !== 'cancelled'
      ? Math.max(
          0,
          FULFILLMENT_STEPS.findIndex((s) => s.key === trackedOrder.status),
        )
      : -1;

  const progressPercentage =
    activeStepIndex >= 0
      ? Math.round((activeStepIndex / (FULFILLMENT_STEPS.length - 1)) * 100)
      : 0;

  return (
    <section
      ref={sectionRef}
      aria-labelledby="order-tracking-heading"
      className="rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-2xs p-6 sm:p-8 space-y-6"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#7A5C38] dark:text-[#C49A6C]">
            Live Fulfillment &amp; Shipping
          </p>
          <h2
            id="order-tracking-heading"
            className="font-display text-2xl sm:text-3xl text-[#141413] dark:text-[#F4F1EA]"
          >
            Track Your Order
          </h2>
          <p className="text-sm text-[#5C5A55] dark:text-[#ABA69D] max-w-xl">
            Enter your order number with the email or phone you used at checkout to follow studio packing, courier dispatch and delivery across Egypt.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col sm:flex-row gap-2.5 w-full md:w-auto md:min-w-[360px]"
        >
          <div className="relative flex-1 min-w-0">
            <Search
              className="w-4 h-4 text-[#8E8A82] absolute top-1/2 -translate-y-1/2 left-3.5 rtl:left-auto rtl:right-3.5 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={inputNumber}
              onChange={(e) => setInputNumber(e.target.value.toUpperCase())}
              placeholder="e.g. GMB-482910"
              aria-label="Order reference number"
              className="w-full rounded-xl border border-[#E4E2DC] dark:border-[#2D2B27] bg-[#F8F8F6] dark:bg-[#111110] pl-10 pr-9 rtl:pl-9 rtl:pr-10 py-2.5 text-sm font-mono uppercase text-[#141413] dark:text-[#F4F1EA] placeholder:font-sans placeholder:normal-case placeholder:text-[#8E8A82] focus:outline-none focus:border-[#7A5C38] dark:focus:border-[#C49A6C] focus:ring-2 focus:ring-[#7A5C38]/15 dark:focus:ring-[#C49A6C]/20 transition-all"
            />
            {inputNumber && (
              <button
                type="button"
                onClick={handleClear}
                aria-label="Clear order number"
                className="absolute top-1/2 -translate-y-1/2 right-2.5 rtl:right-auto rtl:left-2.5 p-1 rounded-lg text-[#8E8A82] hover:text-[#141413] dark:hover:text-[#F4F1EA] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <input
            type="text"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder="Email or phone used at checkout"
            aria-label="Email or phone used at checkout"
            className="w-full sm:w-auto sm:min-w-[220px] rounded-xl border border-[#E4E2DC] dark:border-[#2D2B27] bg-[#F8F8F6] dark:bg-[#111110] px-3.5 py-2.5 text-sm text-[#141413] dark:text-[#F4F1EA] placeholder:text-[#8E8A82] focus:outline-none focus:border-[#7A5C38] dark:focus:border-[#C49A6C] focus:ring-2 focus:ring-[#7A5C38]/15 dark:focus:ring-[#C49A6C]/20 transition-all"
          />
          <Button type="submit" disabled={loading} size="md" className="shrink-0">
            {loading ? 'Checking...' : 'Track Order'}
          </Button>
        </form>
      </div>

      {recentOrderNumbers.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs text-[#5C5A55] dark:text-[#ABA69D]">
            Recent on this device:
          </span>
          {recentOrderNumbers.map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => {
                setInputNumber(num);
                setActiveLookup(num);
                setRefreshTick((t) => t + 1);
              }}
              className={`px-2.5 py-1 rounded-lg font-mono text-xs border transition-colors cursor-pointer ${
                activeLookup === num
                  ? 'border-[#7A5C38] dark:border-[#C49A6C] bg-[#F8F8F6] dark:bg-[#22211E] text-[#141413] dark:text-[#F4F1EA] font-semibold'
                  : 'border-[#E4E2DC] dark:border-[#2D2B27] text-[#5C5A55] dark:text-[#ABA69D] hover:text-[#141413] dark:hover:text-[#F4F1EA] hover:border-[#7A5C38] dark:hover:border-[#C49A6C]'
              }`}
            >
              {num}
            </button>
          ))}
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl bg-[#FDF4F2] dark:bg-[#2B1815] border border-[#E8C5BE] dark:border-[#5C2A22] px-4 py-3 text-xs text-[#8B3A2B] dark:text-[#E5988B]"
        >
          {errorMsg}
        </div>
      )}

      <AnimatePresence mode="wait">
        {trackedOrder && (
          <motion.div
            key={`${trackedOrder.orderNumber}-${trackedOrder.status}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="rounded-2xl bg-[#F8F8F6] dark:bg-[#111110] border border-[#E4E2DC] dark:border-[#2D2B27] p-5 sm:p-6 space-y-6"
          >
            {/* Status Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E4E2DC] dark:border-[#2D2B27]">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="font-mono text-base font-semibold text-[#141413] dark:text-[#F4F1EA]">
                    {trackedOrder.orderNumber}
                  </span>
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#7A5C38] dark:text-[#C49A6C]">
                    {trackedOrder.status}
                  </span>
                  {trackedOrder.source === 'firestore' && (
                    <span className="text-[11px] text-[#5C5A55] dark:text-[#ABA69D]">
                      · Real-time synced
                    </span>
                  )}
                </div>
                <p className="text-sm text-[#141413] dark:text-[#F4F1EA]">
                  {STATUS_HEADLINES[trackedOrder.status]}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setRefreshTick((t) => t + 1)}
                className="self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E4E2DC] dark:border-[#2D2B27] bg-white dark:bg-[#191816] text-xs font-medium text-[#5C5A55] dark:text-[#ABA69D] hover:text-[#141413] dark:hover:text-[#F4F1EA] hover:border-[#7A5C38] dark:hover:border-[#C49A6C] transition-colors cursor-pointer shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>Refresh Status</span>
              </button>
            </div>

            {/* Fulfillment Progress Stepper */}
            {trackedOrder.status === 'cancelled' ? (
              <div className="rounded-xl bg-[#FDF4F2] dark:bg-[#2B1815] border border-[#E8C5BE] dark:border-[#5C2A22] p-4 flex items-start gap-3">
                <XCircle className="w-5 h-5 text-[#8B3A2B] dark:text-[#E5988B] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[#8B3A2B] dark:text-[#E5988B]">
                    Order Cancelled
                  </p>
                  <p className="text-xs text-[#5C5A55] dark:text-[#ABA69D]">
                    This order will not be dispatched. Payment status: {PAYMENT_STATUS_LABELS[trackedOrder.paymentStatus]}.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                {/* Desktop Horizontal Track */}
                <div className="hidden md:block relative pt-1">
                  <div className="absolute top-6 left-[10%] right-[10%] h-0.5 bg-[#E4E2DC] dark:bg-[#2D2B27]">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${progressPercentage}%` }}
                      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                      className="h-full bg-[#7A5C38] dark:bg-[#C49A6C]"
                    />
                  </div>
                  <div className="relative grid grid-cols-5 gap-3">
                    {FULFILLMENT_STEPS.map((step, index) => {
                      const completed = index <= activeStepIndex;
                      const current = index === activeStepIndex;
                      const StepIcon = step.Icon;
                      return (
                        <div key={step.key} className="flex flex-col items-center text-center">
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-colors ${
                              completed
                                ? 'bg-[#7A5C38] dark:bg-[#C49A6C] border-[#7A5C38] dark:border-[#C49A6C] text-white dark:text-[#141413]'
                                : 'bg-white dark:bg-[#191816] border-[#E4E2DC] dark:border-[#2D2B27] text-[#8E8A82]'
                            } ${current ? 'ring-4 ring-[#7A5C38]/15 dark:ring-[#C49A6C]/20' : ''}`}
                          >
                            <StepIcon className="w-4 h-4" strokeWidth={1.75} />
                          </div>
                          <p
                            className={`mt-2.5 text-xs font-semibold ${
                              completed
                                ? 'text-[#141413] dark:text-[#F4F1EA]'
                                : 'text-[#8E8A82]'
                            }`}
                          >
                            {step.label}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#5C5A55] dark:text-[#ABA69D] leading-snug max-w-[140px]">
                            {step.caption}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Mobile Vertical Timeline */}
                <div className="md:hidden space-y-3">
                  {FULFILLMENT_STEPS.map((step, index) => {
                    const completed = index <= activeStepIndex;
                    const current = index === activeStepIndex;
                    const StepIcon = step.Icon;
                    return (
                      <div key={step.key} className="flex items-start gap-3">
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center border shrink-0 ${
                            completed
                              ? 'bg-[#7A5C38] dark:bg-[#C49A6C] border-[#7A5C38] dark:border-[#C49A6C] text-white dark:text-[#141413]'
                              : 'bg-white dark:bg-[#191816] border-[#E4E2DC] dark:border-[#2D2B27] text-[#8E8A82]'
                          } ${current ? 'ring-2 ring-[#7A5C38]/25 dark:ring-[#C49A6C]/30' : ''}`}
                        >
                          <StepIcon className="w-3.5 h-3.5" strokeWidth={1.75} />
                        </div>
                        <div className="min-w-0 pt-0.5">
                          <p
                            className={`text-xs font-semibold ${
                              completed
                                ? 'text-[#141413] dark:text-[#F4F1EA]'
                                : 'text-[#8E8A82]'
                            }`}
                          >
                            {step.label}
                          </p>
                          <p className="text-[11px] text-[#5C5A55] dark:text-[#ABA69D]">
                            {step.caption}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Metadata Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-[#E4E2DC] dark:border-[#2D2B27] text-xs">
              <div>
                <p className="text-[#8E8A82] uppercase tracking-wider mb-1">Destination</p>
                <p className="font-medium text-[#141413] dark:text-[#F4F1EA]">
                  {trackedOrder.city || 'Egypt'}, Egypt
                </p>
              </div>
              <div>
                <p className="text-[#8E8A82] uppercase tracking-wider mb-1">Delivery Window</p>
                <p className="font-medium text-[#141413] dark:text-[#F4F1EA]">
                  {trackedOrder.deliveryEstimate || siteSettings.deliveryEstimate}
                </p>
              </div>
              <div>
                <p className="text-[#8E8A82] uppercase tracking-wider mb-1">Payment</p>
                <p className="font-medium text-[#141413] dark:text-[#F4F1EA]">
                  {PAYMENT_METHOD_LABELS[trackedOrder.paymentMethod]} ·{' '}
                  {PAYMENT_STATUS_LABELS[trackedOrder.paymentStatus]}
                </p>
              </div>
              <div>
                <p className="text-[#8E8A82] uppercase tracking-wider mb-1">Order Total</p>
                <p className="font-semibold text-[#141413] dark:text-[#F4F1EA] tabular-nums">
                  {formatPrice(trackedOrder.totalEgp)} · {trackedOrder.itemCount} item(s)
                </p>
              </div>
            </div>

            {trackedOrder.items && trackedOrder.items.length > 0 && (
              <div className="pt-4 border-t border-[#E4E2DC] dark:border-[#2D2B27] space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5C5A55] dark:text-[#ABA69D]">
                  Items in Shipment
                </p>
                <ul className="divide-y divide-[#E4E2DC] dark:divide-[#2D2B27] rounded-xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] px-4">
                  {trackedOrder.items.map((item, idx) => (
                    <li
                      key={`${item.productId}-${idx}`}
                      className="py-2.5 flex items-center justify-between gap-4 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-[#141413] dark:text-[#F4F1EA] truncate">
                          {item.productName}
                        </p>
                        <p className="text-[11px] text-[#8E8A82] font-mono">
                          {item.sku} · Qty {item.quantity}
                        </p>
                      </div>
                      <span className="font-medium text-[#141413] dark:text-[#F4F1EA] tabular-nums shrink-0">
                        {formatPrice(item.unitPriceEgp * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-wrap justify-between gap-2 text-[11px] text-[#8E8A82]">
              <span>Placed: {new Date(trackedOrder.createdAtIso).toLocaleString()}</span>
              {trackedOrder.updatedAtIso && (
                <span>Last updated: {new Date(trackedOrder.updatedAtIso).toLocaleString()}</span>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
