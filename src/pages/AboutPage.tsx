import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../context/AppContext.tsx';

export function AboutPage() {
  const { navigate, firebaseUser } = useApp();
  const [imgError, setImgError] = useState(false);

  return (
    <div className="bg-white">
      <section className="border-b border-slate-200 py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-sm font-medium text-indigo-700 mb-3">About WriteGenius AI</p>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 text-balance">
              Practical AI Writing Infrastructure Built for Modern Teams
            </h1>
            <p className="mt-4 text-slate-600 text-base leading-relaxed">
              We build structured, dependable content tools that help writers, marketers, and online merchants ship clearer work without prompt guesswork.
            </p>
          </div>
          <div className="lg:col-span-6">
            <div className="h-full min-h-[260px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
              {!imgError ? (
                <img
                  src="/src/assets/images/about_team_studio_1797482087887.jpg"
                  alt="WriteGenius AI editorial and engineering team collaborating"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center p-8 text-slate-500 text-sm">
                  WriteGenius AI Studio
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 border-b border-slate-200 bg-slate-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-10">
          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-3">Who We Are</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              WriteGenius AI is an international SaaS platform created by editors, growth marketers, and full-stack engineers who wanted AI writing software that respects editorial structure, brand voice, and data privacy.
            </p>
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-3">Our Story</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Teams kept losing hours rewriting generic chat prompts across spreadsheets and docs. We consolidated 42 repeatable copywriting, SEO, and e-commerce templates into one workspace backed by a transparent credit ledger and personal document editor.
            </p>
          </div>
        </div>
      </section>

      <section className="py-16 border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-10">
          <div className="border border-slate-200 rounded-xl p-7">
            <h2 className="text-xl font-bold text-slate-900 mb-3">Our Mission</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Give every creator and business—from solo founders to distributed marketing teams—the speed and structural clarity needed to publish trustworthy content consistently.
            </p>
          </div>
          <div className="border border-slate-200 rounded-xl p-7">
            <h2 className="text-xl font-bold text-slate-900 mb-3">Our Vision</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              A creative workflow where AI handles research synthesis, formatting, and first-draft momentum so humans can focus on original strategy, taste, and customer insight.
            </p>
          </div>
        </div>
      </section>

      <section className="py-16 border-b border-slate-200 bg-slate-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-slate-900 mb-8">Our Core Values</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { title: 'Clarity First', desc: 'Tools designed around real publishing formats, never vague filler.' },
              { title: 'Transparent Usage', desc: 'Clear credit costs upfront with verifiable server-side usage logs.' },
              { title: 'Private by Default', desc: 'Your drafts, documents, and chats remain isolated to your account.' },
              { title: 'Global Reach', desc: 'Multi-language support tailored for international brands and teams.' },
            ].map((val, idx) => (
              <div key={val.title} className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="text-xs font-mono text-indigo-700 mb-2">0{idx + 1}</div>
                <h3 className="text-base font-semibold text-slate-900">{val.title}</h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{val.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <h2 className="text-lg font-bold text-slate-900 mb-2">What We Offer</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              42 guided AI tools across Writing, SEO, Marketing, Social Media, E-commerce, and Creative categories, paired with an interactive AI Chat Assistant and saved document studio.
            </p>
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 mb-2">Why Choose Us</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Every tool applies domain-specific instructions, preserves clean Markdown structure, and integrates seamlessly with your saved library and generation history.
            </p>
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 mb-2">Our Commitment</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              We continuously refine prompt engineering, model routing, and platform reliability while keeping pricing honest and configurable as your team scales.
            </p>
          </div>
        </div>

        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 pt-10 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Ready to explore the workspace?</h3>
            <p className="text-sm text-slate-600">Try any tool in the library or open a free account today.</p>
          </div>
          <button
            type="button"
            onClick={() => (firebaseUser ? navigate('dashboard') : navigate('auth', { authMode: 'signup' }))}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors cursor-pointer"
          >
            {firebaseUser ? 'Go to Dashboard' : 'Start Creating Free'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>
    </div>
  );
}
