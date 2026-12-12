import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown } from 'lucide-react';

export interface AccordionItem {
  id: string;
  title: string;
  content: string;
}

interface AccordionProps {
  items: AccordionItem[];
  defaultOpenId?: string | null;
}

export function Accordion({ items, defaultOpenId = null }: AccordionProps) {
  const [openId, setOpenId] = useState<string | null>(defaultOpenId);

  return (
    <div className="rounded-2xl overflow-hidden divide-y divide-[#E4E2DC] dark:divide-[#2D2B27] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-2xs">
      {items.map((item) => {
        const isOpen = openId === item.id;
        return (
          <div key={item.id} className="bg-white dark:bg-[#191816] px-5 sm:px-6 transition-colors">
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenId(isOpen ? null : item.id)}
              className="w-full py-4 sm:py-5 flex items-center justify-between gap-4 text-left rtl:text-right text-sm sm:text-base font-medium text-[#141413] dark:text-[#F4F1EA] hover:text-[#7A5C38] dark:hover:text-[#C49A6C] transition-colors cursor-pointer"
            >
              <span>{item.title}</span>
              <ChevronDown
                className={`w-4 h-4 shrink-0 text-[#5C5A55] dark:text-[#ABA69D] transition-transform duration-200 ${
                  isOpen ? 'rotate-180 text-[#7A5C38] dark:text-[#C49A6C]' : ''
                }`}
              />
            </button>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className="pb-5 text-sm text-[#5C5A55] dark:text-[#ABA69D] leading-relaxed"
                >
                  {item.content}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
