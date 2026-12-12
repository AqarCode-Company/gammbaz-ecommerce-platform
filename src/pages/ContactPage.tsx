import { useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';
import { Button, Dropdown } from '../components/ui/index.ts';
import { SocialLinks } from '../components/common/SocialLinks.tsx';

const TOPIC_OPTIONS = [
  { value: 'Custom Event / Wedding Order', label: 'Custom Event / Wedding Order' },
  { value: 'Corporate Gifting', label: 'Corporate Gifting' },
  { value: 'Order Support', label: 'Order Support' },
  { value: 'Press & Collaborations', label: 'Press & Collaborations' },
];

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

  const inputClass =
    'w-full rounded-xl border border-[#E4E2DC] dark:border-[#2D2B27] bg-[#F8F8F6] dark:bg-[#22211E] text-[#141413] dark:text-[#F4F1EA] placeholder:text-[#8E8A82] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#7A5C38] dark:focus:border-[#C49A6C] focus:ring-2 focus:ring-[#7A5C38]/15 dark:focus:ring-[#C49A6C]/20 transition-all';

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

      <form
        onSubmit={handleSubmit}
        className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] shadow-2xs p-6 sm:p-8 space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#5C5A55] dark:text-[#ABA69D] mb-1.5">
              Your Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#5C5A55] dark:text-[#ABA69D] mb-1.5">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>

        <Dropdown
          label="Topic"
          value={subject}
          options={TOPIC_OPTIONS}
          onChange={setSubject}
          buttonClassName="bg-[#F8F8F6] dark:bg-[#22211E]"
        />

        <div>
          <label className="block text-xs font-medium text-[#5C5A55] dark:text-[#ABA69D] mb-1.5">
            Message
          </label>
          <textarea
            rows={5}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Share quantities, preferred scents, or order number..."
            className={`${inputClass} p-3.5`}
          />
        </div>

        <Button type="submit" variant="primary" size="lg" disabled={status === 'submitting'}>
          {status === 'submitting' ? 'Sending...' : 'Send Message'}
        </Button>

        {feedback && (
          <p
            className={`text-xs flex items-center gap-1.5 ${
              status === 'sent'
                ? 'text-[#2E5E3E] dark:text-[#66B281]'
                : 'text-[#8B3A2B] dark:text-[#E58D7D]'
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
