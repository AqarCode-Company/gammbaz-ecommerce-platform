import { VERIFIED_FAQS } from '../data/gammbazCatalog.ts';
import { Accordion } from '../components/ui/index.ts';

export function FaqPage() {
  const faqItems = VERIFIED_FAQS.map((item, idx) => ({
    id: `faq-${idx}`,
    title: item.question,
    content: item.answer,
  }));

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-8 py-12 lg:py-16 space-y-10">
      <div className="pb-6 border-b border-[#E4E2DC] dark:border-[#2D2B27]">
        <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#7A5C38] dark:text-[#C49A6C] mb-2">
          Care &amp; Policies
        </p>
        <h1 className="font-display text-4xl sm:text-5xl text-[#141413] dark:text-[#F4F1EA]">
          Frequently Asked Questions
        </h1>
      </div>

      <Accordion items={faqItems} defaultOpenId="faq-0" />
    </div>
  );
}
