import { CheckCircle2, Globe, Mail, MapPin, Send } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useApp } from '../context/AppContext.tsx';
import { submitContactMessage } from '../lib/firestoreService.ts';

export function ContactPage() {
  const { siteContent, showToast } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (name.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (subject.trim().length < 2) {
      setError('Please enter a subject.');
      return;
    }
    if (message.trim().length < 10) {
      setError('Please include at least 10 characters in your message.');
      return;
    }

    setSubmitting(true);
    try {
      await submitContactMessage({ name, email, subject, message });
      setSubmitted(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
      showToast('success', 'Your message has been sent to our team.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send your message right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-slate-50 py-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-12">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
            Contact WriteGenius AI
          </h1>
          <p className="mt-3 text-slate-600 text-base leading-relaxed">
            Have questions about Business team workspaces, custom credit allocations, or platform support? Send our team a direct message below.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
            {submitted ? (
              <div className="py-10 text-center space-y-4">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <h2 className="text-xl font-bold text-slate-900">Message Received</h2>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  Thank you for reaching out. Your inquiry has been logged in our support queue and an administrator will respond shortly.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="px-4 py-2 text-sm font-medium text-indigo-700 border border-indigo-200 rounded-lg hover:bg-indigo-50 cursor-pointer"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                {error && (
                  <div className="p-3.5 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg">
                    {error}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-medium text-slate-800 mb-1.5">Name</label>
                    <input
                      type="text"
                      required
                      maxLength={100}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Morgan"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-800 mb-1.5">Email</label>
                    <input
                      type="email"
                      required
                      maxLength={160}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="alex@company.com"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-800 mb-1.5">Subject</label>
                  <input
                    type="text"
                    required
                    maxLength={180}
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Business plan inquiry or technical question"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-800 mb-1.5">Message</label>
                  <textarea
                    rows={5}
                    required
                    maxLength={3000}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell us how we can help..."
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  {submitting ? 'Sending Message...' : 'Send Message'}
                </button>
              </form>
            )}
          </div>

          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <h2 className="text-base font-semibold text-slate-900">Contact Information</h2>
              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-indigo-600 mt-1 shrink-0" />
                <div>
                  <div className="text-xs font-medium text-slate-500">Support Email</div>
                  <div className="text-sm font-medium text-slate-900">{siteContent.supportEmail}</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-indigo-600 mt-1 shrink-0" />
                <div>
                  <div className="text-xs font-medium text-slate-500">Headquarters</div>
                  <div className="text-sm font-medium text-slate-900">{siteContent.companyLocation}</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Globe className="w-4 h-4 text-indigo-600 mt-1 shrink-0" />
                <div>
                  <div className="text-xs font-medium text-slate-500">Social Channels</div>
                  <div className="mt-1 flex flex-wrap gap-3 text-sm text-indigo-700 font-medium">
                    <a href="#linkedin" onClick={(e) => { e.preventDefault(); showToast('info', 'Follow @writegeniusai on LinkedIn'); }} className="hover:underline">
                      LinkedIn
                    </a>
                    <span className="text-slate-300">·</span>
                    <a href="#x" onClick={(e) => { e.preventDefault(); showToast('info', 'Follow @writegeniusai on X'); }} className="hover:underline">
                      X (Twitter)
                    </a>
                    <span className="text-slate-300">·</span>
                    <a href="#youtube" onClick={(e) => { e.preventDefault(); showToast('info', 'Subscribe to WriteGenius AI on YouTube'); }} className="hover:underline">
                      YouTube
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="text-sm font-semibold text-slate-900">Response Hours</h3>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                Monday through Friday, 9:00 AM – 6:00 PM PT. Business plan inquiries receive priority same-day routing.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
