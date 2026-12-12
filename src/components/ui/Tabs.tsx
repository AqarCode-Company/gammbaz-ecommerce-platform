import { motion } from 'motion/react';

export interface TabOption<T extends string = string> {
  id: T;
  label: string;
}

interface TabsProps<T extends string = string> {
  tabs: TabOption<T>[];
  activeId: T;
  onChange: (id: T) => void;
  layoutGroupId: string;
}

export function Tabs<T extends string = string>({
  tabs,
  activeId,
  onChange,
  layoutGroupId,
}: TabsProps<T>) {
  return (
    <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[#F1F0EC] dark:bg-[#191816] p-1 border border-[#E4E2DC] dark:border-[#2D2B27]">
      {tabs.map((tab) => {
        const active = tab.id === activeId;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`relative rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              active
                ? 'text-[#141413] dark:text-[#F4F1EA]'
                : 'text-[#5C5A55] dark:text-[#ABA69D] hover:text-[#141413] dark:hover:text-[#F4F1EA]'
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutGroupId}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-0 rounded-lg bg-white dark:bg-[#24221F] border border-[#E4E2DC]/70 dark:border-[#3A3731] shadow-2xs"
              />
            )}
            <span className="relative z-10">{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}
