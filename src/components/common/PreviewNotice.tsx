import { Link } from 'react-router-dom';
import { useStore } from '../../store/useStore.ts';

const translations: Record<string, string> = {
  Checkout: 'إتمام الشراء',
  'Customer accounts': 'حسابات العملاء',
  'Studio admin': 'لوحة التحكم',
};

export function PreviewNotice({ feature }: { feature: string }) {
  const arabic = useStore((s) => s.lang) === 'ar';
  return (
    <section className="max-w-2xl mx-auto px-4 sm:px-8 py-20 space-y-6 text-center">
      <h1 className="font-display text-4xl">{arabic ? translations[feature] : feature}</h1>
      <p>{arabic ? 'هذه الميزة غير متاحة في النسخة التجريبية.' : 'This feature is not available in the storefront preview.'}</p>
      <Link to="/shop" className="underline underline-offset-4">{arabic ? 'تصفح المتجر' : 'Browse the shop'}</Link>
    </section>
  );
}
