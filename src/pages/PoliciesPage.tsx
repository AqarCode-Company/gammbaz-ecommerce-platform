import { useStore } from '../store/useStore.ts';

export function PoliciesPage() {
  const siteSettings = useStore((s) => s.siteSettings);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-8 py-12 lg:py-16 space-y-10">
      <div className="pb-6 border-b border-[#E4E2DC]">
        <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#7A5C38] mb-2">
          Store Policies
        </p>
        <h1 className="font-display text-4xl sm:text-5xl text-[#141413]">
          Shipping, Returns &amp; Privacy
        </h1>
      </div>

      <section className="space-y-3">
        <h2 className="font-display text-2xl text-[#141413]">Egypt Delivery &amp; Shipping</h2>
        <p className="text-sm text-[#5C5A55] leading-relaxed">
          Standard courier delivery takes {siteSettings.deliveryEstimate}. Greater Cairo &amp; Giza shipping is EGP {siteSettings.cairoShippingEgp}, and other Egyptian governorates are EGP {siteSettings.otherGovShippingEgp}. Orders totaling EGP {siteSettings.freeShippingThresholdEgp.toLocaleString()} or more qualify for complimentary shipping.
        </p>
      </section>

      <section className="space-y-3 pt-6 border-t border-[#E4E2DC]">
        <h2 className="font-display text-2xl text-[#141413]">Returns &amp; Exchanges</h2>
        <p className="text-sm text-[#5C5A55] leading-relaxed">
          Unused candles in original, unopened packaging may be returned or exchanged within {siteSettings.returnWindowDays} days of receipt. Standard courier charges apply to voluntary exchanges or returns.
        </p>
      </section>

      <section className="space-y-3 pt-6 border-t border-[#E4E2DC]">
        <h2 className="font-display text-2xl text-[#141413]">Privacy &amp; Data Protection</h2>
        <p className="text-sm text-[#5C5A55] leading-relaxed">
          Customer contact details and delivery addresses are used strictly to fulfill your orders and communicate shipping updates. GAMMBAZ never sells or stores payment card numbers directly.
        </p>
      </section>
    </div>
  );
}
