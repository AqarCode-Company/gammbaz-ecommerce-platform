import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';

export function Footer() {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [feedback, setFeedback] = useState('');

  const handleSubscribe = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !consent) {
      setStatus('error');
      setFeedback('Please enter your email and accept privacy consent.');
      return;
    }
    setStatus('submitting');
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), name: name.trim(), consent }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus('error');
        setFeedback(data.error || 'Unable to subscribe.');
        return;
      }
      setStatus('success');
      setFeedback(data.message || 'Subscribed to GAMMBAZ releases.');
      setEmail('');
      setName('');
      setConsent(false);
    } catch {
      setStatus('error');
      setFeedback('Network error. Please try again.');
    }
  };

  return (
    <footer className="bg-[#141413] text-[#F8F8F6] border-t border-[#2A2926]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-16 lg:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 pb-14 border-b border-white/10">
          {/* Brand Introduction */}
          <div className="lg:col-span-4 space-y-4">
            <Link
              to="/"
              className="inline-block font-display text-3xl tracking-[0.14em] text-white"
            >
              GAMMBAZ
            </Link>
            <p className="text-sm text-[#B8B4AC] leading-relaxed max-w-sm">
              Founded in Cairo by Alia Osman in 2021. Hand-poured natural soy wax candles and engraved Egyptian pottery crafted around one belief: a scent leaves a memory.
            </p>
            <div className="flex items-center gap-6 pt-2 text-xs text-[#D5D1C8]">
              <a
                href="https://www.instagram.com/gammbaz/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white underline underline-offset-4 transition-colors"
              >
                Instagram (@gammbaz)
              </a>
              <a
                href="mailto:operations@gammbaz.com"
                className="hover:text-white underline underline-offset-4 transition-colors"
              >
                operations@gammbaz.com
              </a>
            </div>
          </div>

          {/* Navigation Columns */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-[#B8B4AC]">
              Explore
            </h3>
            <ul className="space-y-2.5 text-sm text-[#E5E2DC]">
              <li><Link to="/shop" className="hover:text-white transition-colors">Shop All</Link></li>
              <li><Link to="/collections" className="hover:text-white transition-colors">Collections</Link></li>
              <li><Link to="/collections/gammbaz-posh" className="hover:text-white transition-colors">Gammbaz Posh</Link></li>
              <li><Link to="/collections/gammbaz-og" className="hover:text-white transition-colors">Gammbaz OG</Link></li>
              <li><Link to="/collections/cozy-szn" className="hover:text-white transition-colors">COZY SZN</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-[#B8B4AC]">
              Maison &amp; Care
            </h3>
            <ul className="space-y-2.5 text-sm text-[#E5E2DC]">
              <li><Link to="/about" className="hover:text-white transition-colors">Our Story</Link></li>
              <li><Link to="/faq" className="hover:text-white transition-colors">FAQs &amp; Candle Care</Link></li>
              <li><Link to="/policies" className="hover:text-white transition-colors">Shipping &amp; Returns</Link></li>
              <li><Link to="/contact" className="hover:text-white transition-colors">Custom Orders &amp; Contact</Link></li>
              <li><Link to="/admin" className="hover:text-[#B8B4AC] transition-colors">Admin Portal</Link></li>
            </ul>
          </div>

          {/* Newsletter */}
          <div className="lg:col-span-4 space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-[#B8B4AC]">
              Seasonal Drops &amp; Notes
            </h3>
            <p className="text-sm text-[#B8B4AC] leading-relaxed">
              Receive early invitations to seasonal collections, artist collaborations, and Ahl Masr Foundation impact updates.
            </p>
            <form onSubmit={handleSubscribe} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="First name (optional)"
                  aria-label="First name"
                  className="bg-white/5 border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-[#8E8A82] focus:outline-none focus:border-[#7A5C38]"
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  aria-label="Email address"
                  className="bg-white/5 border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-[#8E8A82] focus:outline-none focus:border-[#7A5C38]"
                />
              </div>
              <label className="flex items-start gap-2.5 text-xs text-[#B8B4AC] cursor-pointer">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 accent-[#7A5C38]"
                />
                <span>
                  I agree to receive collection announcements from GAMMBAZ and accept the privacy terms.
                </span>
              </label>
              <button
                type="submit"
                disabled={status === 'submitting'}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-white text-[#141413] text-xs font-semibold uppercase tracking-wider hover:bg-[#E4E2DC] transition-colors cursor-pointer disabled:opacity-60"
              >
                <span>{status === 'submitting' ? 'Subscribing...' : 'Subscribe'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              {feedback && (
                <p
                  className={`text-xs flex items-center gap-1.5 ${
                    status === 'success' ? 'text-[#D4E2C8]' : 'text-[#F0B8B0]'
                  }`}
                >
                  {status === 'success' && <Check className="w-3.5 h-3.5" />}
                  <span>{feedback}</span>
                </p>
              )}
            </form>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#8E8A82]">
          <p>© {new Date().getFullYear()} GAMMBAZ Egypt. Hand-poured soy wax fragrances.</p>
          <div className="flex items-center gap-6">
            <Link to="/policies" className="hover:text-white transition-colors">Privacy &amp; Terms</Link>
            <Link to="/policies" className="hover:text-white transition-colors">Shipping Policy</Link>
            <Link to="/policies" className="hover:text-white transition-colors">14-Day Returns</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
