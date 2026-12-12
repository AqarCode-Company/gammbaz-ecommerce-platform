import { useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('Custom Event / Wedding Order');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'sent' | 'error'>('idle');
  const [feedback, setFeedback] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setStatus('submitting');
    setFeedback('');
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus('error');
        setFeedback(data.error || 'Could not send message.');
        return;
      }
      setStatus('sent');
      setFeedback(data.message);
      setName('');
      setEmail('');
      setMessage('');
    } catch {
      setStatus('error');
      setFeedback('Network error. Please try again.');
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-12">
      <div className="lg:col-span-5 space-y-6">
        <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#7A5C38]">
          Get in Touch
        </p>
        <h1 className="font-display text-4xl sm:text-5xl text-[#141413]">
          Studio Concierge &amp; Custom Orders
        </h1>
        <p className="text-[15px] text-[#5C5A55] leading-relaxed">
          Planning bespoke candles for a wedding, private gathering, or corporate gift box in Egypt? Reach our team directly.
        </p>
        <div className="pt-4 border-t border-[#E4E2DC] space-y-3 text-sm text-[#5C5A55]">
          <p>
            <strong className="text-[#141413]">Email:</strong>{' '}
            <a href="mailto:operations@gammbaz.com" className="underline underline-offset-4">
              operations@gammbaz.com
            </a>
          </p>
          <p>
            <strong className="text-[#141413]">Instagram:</strong>{' '}
            <a
              href="https://www.instagram.com/gammbaz/"
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-4"
            >
              @gammbaz
            </a>
          </p>
          <p>
            <strong className="text-[#141413]">Studio Base:</strong> Cairo, Egypt
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="lg:col-span-7 bg-white border border-[#E4E2DC] p-6 sm:p-8 space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#5C5A55] mb-1.5">Your Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full border border-[#E4E2DC] bg-[#F8F8F6] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#5C5A55] mb-1.5">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-[#E4E2DC] bg-[#F8F8F6] px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#5C5A55] mb-1.5">Topic</label>
          <select
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full border border-[#E4E2DC] bg-[#F8F8F6] px-3.5 py-2.5 text-sm"
          >
            <option>Custom Event / Wedding Order</option>
            <option>Corporate Gifting</option>
            <option>Order Support</option>
            <option>Press &amp; Collaborations</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#5C5A55] mb-1.5">Message</label>
          <textarea
            rows={5}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Share quantities, preferred scents, or order number..."
            className="w-full border border-[#E4E2DC] bg-[#F8F8F6] p-3.5 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={status === 'submitting'}
          className="px-6 py-3 bg-[#141413] text-white text-xs font-medium uppercase tracking-wider hover:bg-[#7A5C38] transition-colors cursor-pointer"
        >
          {status === 'submitting' ? 'Sending...' : 'Send Message'}
        </button>

        {feedback && (
          <p
            className={`text-xs flex items-center gap-1.5 ${
              status === 'sent' ? 'text-[#2E5E3E]' : 'text-[#8B3A2B]'
            }`}
          >
            {status === 'sent' && <Check className="w-4 h-4" />}
            <span>{feedback}</span>
          </p>
        )}
      </form>
    </div>
  );
}
