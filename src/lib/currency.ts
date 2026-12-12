import { useCallback } from 'react';
import { useStore, type CurrencyCode } from '../store/useStore.ts';

export type { CurrencyCode };

export function convertEgp(amountEgp: number, currency: CurrencyCode, egpToUsdRate: number): number {
  if (currency === 'USD') {
    return amountEgp * egpToUsdRate;
  }
  return amountEgp;
}

export function formatPrice(
  amountEgp: number,
  currency: CurrencyCode,
  egpToUsdRate: number,
): string {
  const safeAmount = Number.isFinite(amountEgp) ? amountEgp : 0;
  if (currency === 'USD') {
    const usd = safeAmount * egpToUsdRate;
    return `$${usd.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
  return `EGP ${Math.round(safeAmount).toLocaleString('en-US')}`;
}

export function useFormatPrice() {
  const currency = useStore((s) => s.currency);
  const egpToUsdRate = useStore((s) => s.egpToUsdRate);
  const exchangeRateSource = useStore((s) => s.exchangeRateSource);

  const format = useCallback(
    (amountEgp: number) => formatPrice(amountEgp, currency, egpToUsdRate),
    [currency, egpToUsdRate],
  );

  return {
    currency,
    egpToUsdRate,
    egpPerUsd: egpToUsdRate > 0 ? Number((1 / egpToUsdRate).toFixed(2)) : 50.5,
    exchangeRateSource,
    formatPrice: format,
  };
}
