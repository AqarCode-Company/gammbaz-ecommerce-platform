import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { VERIFIED_FAQS } from '../data/gammbazCatalog.ts';

export function FaqPage() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-8 py-12 lg:py-16 space-y-10">
      <div className="pb-6 border-b border-[#E4E2DC]">
        <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#7A5C38] mb-2">
          Care &amp; Policies
        </p>
        <h1 className="font-display text-4xl sm:text-5xl text-[#141413]">
          Frequently Asked Questions
        </h1>
      </div>

      <div className="divide-y divide-[#E4E2DC] border-y border-[#E4E2DC]">
        {VERIFIED_FAQS.map((item, idx) => (
          <div key={item.question} className="bg-white px-6">
            <button
              type="button"
              onClick={() => setOpenIndex(openIndex === idx ? null : idx)}
              className="w-full py-5 flex items-center justify-between gap-4 text-left text-base font-medium text-[#141413] cursor-pointer"
            >
              <span>{item.question}</span>
              <ChevronDown
                className={`w-4 h-4 shrink-0 transition-transform ${
                  openIndex === idx ? 'rotate-180' : ''
                }`}
              />
            </button>
            {openIndex === idx && (
              <p className="pb-5 text-sm text-[#5C5A55] leading-relaxed">{item.answer}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
