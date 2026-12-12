import { useMemo } from 'react';
import { useStore, type CurrencyCode } from '../../store/useStore.ts';
import { Dropdown, type DropdownOption } from '../ui/Dropdown.tsx';

interface CurrencyDropdownProps {
  variant?: 'header' | 'footer' | 'drawer';
  className?: string;
}

export function CurrencyDropdown({
  variant = 'header',
  className = '',
}: CurrencyDropdownProps) {
  const currency = useStore((s) => s.currency);
  const egpToUsdRate = useStore((s) => s.egpToUsdRate);
  const setCurrency = useStore((s) => s.setCurrency);

  const egpPerUsd = egpToUsdRate > 0 ? (1 / egpToUsdRate).toFixed(2) : '50.50';

  const options = useMemo<DropdownOption<CurrencyCode>[]>(
    () => [
      {
        value: 'EGP',
        label: variant === 'footer' ? 'EGP · Egyptian Pound' : 'EGP',
        hint: 'Base studio pricing',
      },
      {
        value: 'USD',
        label: variant === 'footer' ? 'USD · US Dollar' : 'USD',
        hint: `Live rate · 1 USD ≈ ${egpPerUsd} EGP`,
      },
    ],
    [variant, egpPerUsd],
  );

  if (variant === 'footer') {
    return (
      <Dropdown
        ariaLabel="Select storefront currency"
        value={currency}
        options={options}
        onChange={setCurrency}
        menuPlacement="top"
        menuAlign="right"
        className={`w-48 ${className}`}
        buttonClassName="py-2 px-3 text-xs !bg-white/5 !border-white/15 !text-white hover:!border-[#C49A6C]"
        menuClassName="min-w-[220px]"
      />
    );
  }

  if (variant === 'drawer') {
    return (
      <Dropdown
        ariaLabel="Select storefront currency"
        value={currency}
        options={[
          { value: 'EGP', label: 'EGP — Egyptian Pound', hint: 'Base pricing' },
          { value: 'USD', label: 'USD — US Dollar', hint: `1 USD ≈ ${egpPerUsd} EGP` },
        ]}
        onChange={setCurrency}
        menuPlacement="top"
        menuAlign="left"
        className={`w-full ${className}`}
        buttonClassName="py-2.5 px-3 text-xs"
      />
    );
  }

  return (
    <Dropdown
      ariaLabel="Select currency"
      value={currency}
      options={options}
      onChange={setCurrency}
      menuPlacement="bottom"
      menuAlign="right"
      className={className}
      buttonClassName="h-10 !px-2.5 !py-0 text-xs font-medium !bg-transparent !border-transparent shadow-none text-[#5C5A55] dark:text-[#ABA69D] hover:!bg-[#F1F0EC] dark:hover:!bg-[#22211E] hover:!text-[#141413] dark:hover:!text-[#F4F1EA]"
      menuClassName="min-w-[210px]"
    />
  );
}
