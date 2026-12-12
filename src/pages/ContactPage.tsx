import { SocialLinks } from '../components/common/SocialLinks.tsx';

export function ContactPage() {
  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
      <div className="lg:col-span-5 space-y-6">
        <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#7A5C38] dark:text-[#C49A6C]">
          Get in Touch
        </p>
        <h1 className="font-display text-4xl sm:text-5xl text-[#141413] dark:text-[#F4F1EA]">
          Studio Concierge &amp; Custom Orders
        </h1>
        <p className="text-[15px] text-[#5C5A55] dark:text-[#ABA69D] leading-relaxed">
          Planning bespoke candles for a wedding, private gathering, or corporate gift box in Egypt?
          Reach our team directly.
        </p>
        <div className="pt-4 border-t border-[#E4E2DC] dark:border-[#2D2B27] space-y-3 text-sm text-[#5C5A55] dark:text-[#ABA69D]">
          <p>
            <strong className="text-[#141413] dark:text-[#F4F1EA]">Email:</strong>{' '}
            <a
              href="mailto:operations@gammbaz.com"
              className="underline underline-offset-4 hover:text-[#7A5C38] dark:hover:text-[#C49A6C]"
            >
              operations@gammbaz.com
            </a>
          </p>
          <p>
            <strong className="text-[#141413] dark:text-[#F4F1EA]">Instagram:</strong>{' '}
            <a
              href="https://www.instagram.com/gammbaz/"
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-4 hover:text-[#7A5C38] dark:hover:text-[#C49A6C]"
            >
              @gammbaz
            </a>
          </p>
          <p>
            <strong className="text-[#141413] dark:text-[#F4F1EA]">Studio Base:</strong> Cairo,
            Egypt
          </p>
          <div className="pt-2 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#141413] dark:text-[#F4F1EA]">
              Official Channels
            </p>
            <SocialLinks variant="contact" />
          </div>
        </div>
      </div>

      <aside className="lg:col-span-7 rounded-2xl border border-[#E4E2DC] dark:border-[#2D2B27] p-8 self-start">
        <p>The online contact form is not available in this preview. To get in touch, use one of the channels listed here.</p>
      </aside>
    </div>
  );
}
