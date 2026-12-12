import { useStore } from '../store/useStore.ts';
import { useFormatPrice } from '../lib/currency.ts';

export function PoliciesPage() {
  const siteSettings = useStore((s) => s.siteSettings);
  const { formatPrice } = useFormatPrice();

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-8 py-12 lg:py-16 space-y-8">
      <div className="pb-6 border-b border-[#E4E2DC] dark:border-[#2D2B27]">
        <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#7A5C38] dark:text-[#C49A6C] mb-2">
          Store Policies
        </p>
        <h1 className="font-display text-4xl sm:text-5xl text-[#141413] dark:text-[#F4F1EA]">
          Shipping, Returns &amp; Privacy
        </h1>
      </div>

      <div className="space-y-5">
        <section className="rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-2xs p-6 sm:p-7 space-y-2.5">
          <h2 className="font-display text-2xl text-[#141413] dark:text-[#F4F1EA]">
            Egypt Delivery &amp; Shipping
          </h2>
          <p className="text-sm text-[#5C5A55] dark:text-[#ABA69D] leading-relaxed">
            Standard courier delivery takes {siteSettings.deliveryEstimate}. Greater Cairo &amp; Giza
            shipping is {formatPrice(siteSettings.cairoShippingEgp)}, and other Egyptian governorates are{' '}
            {formatPrice(siteSettings.otherGovShippingEgp)}. Orders totaling{' '}
            {formatPrice(siteSettings.freeShippingThresholdEgp)} or more qualify for complimentary
            shipping.
          </p>
        </section>

        <section className="rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-2xs p-6 sm:p-7 space-y-2.5">
          <h2 className="font-display text-2xl text-[#141413] dark:text-[#F4F1EA]">
            Returns &amp; Exchanges
          </h2>
          <p className="text-sm text-[#5C5A55] dark:text-[#ABA69D] leading-relaxed">
            Unused candles in original, unopened packaging may be returned or exchanged within{' '}
            {siteSettings.returnWindowDays} days of receipt. Standard courier charges apply to
            voluntary exchanges or returns.
          </p>
        </section>

        <section className="rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-2xs p-6 sm:p-7 space-y-2.5">
          <h2 className="font-display text-2xl text-[#141413] dark:text-[#F4F1EA]">
            Privacy &amp; Data Protection
          </h2>
          <p className="text-sm text-[#5C5A55] dark:text-[#ABA69D] leading-relaxed">
            Customer contact details and delivery addresses are used strictly to fulfill your orders
            and communicate shipping updates. GAMMBAZ never sells or stores payment card numbers
            directly.
          </p>
        </section>
      </div>
    </div>
  );
}
