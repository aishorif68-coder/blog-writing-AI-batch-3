import { ArrowRight, Check, ChevronDown, ChevronUp, FileText, Layers, Lock, ShieldCheck, Zap } from 'lucide-react';
import { useState } from 'react';
import { ToolIcon } from '../components/ToolIcon.tsx';
import { useApp } from '../context/AppContext.tsx';
import { TOOL_CATEGORIES } from '../shared/tools.ts';

const FAQS = [
  {
    q: 'How does the credit system work on WriteGenius AI?',
    a: 'Every account starts with 50 monthly credits on the Free plan. Short-form tools such as titles, slogans, and captions consume 1 credit per generation, while long-form blog posts and multi-section strategies consume 2 to 4 credits. Your exact credit cost is always displayed before you generate.',
  },
  {
    q: 'Can I save, edit, and export the content I generate?',
    a: 'Yes. Every generation can be copied in one click, saved to your personal Documents library, edited inside the workspace editor, renamed, or downloaded directly as a clean TXT file.',
  },
  {
    q: 'What makes WriteGenius AI different from a generic chat box?',
    a: 'Instead of writing fragile prompts from scratch, you get 42 specialized workflows pre-engineered for specific channels—from Amazon product listings and Google Responsive Search Ads to structured SEO briefs—plus an interactive AI Chat Assistant when you want open-ended collaboration.',
  },
  {
    q: 'Are API keys kept secure on the server?',
    a: 'Yes. All AI requests are authenticated via your account session and processed exclusively through our server-side Gemini integration. No model API keys are ever exposed to the browser.',
  },
];

export function HomePage() {
  const { navigate, firebaseUser, tools, plans, siteContent, isUnlimitedMode } = useApp();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [heroImgError, setHeroImgError] = useState(false);

  const featuredTools = tools.filter((t) => t.enabled && t.featured).slice(0, 6);

  const handleOpenTool = (toolId: string) => {
    if (firebaseUser) {
      navigate('dashboard-tool', { toolId });
    } else {
      navigate('tools-directory', { toolId });
    }
  };

  return (
    <div>
      {/* 1. Hero Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium text-indigo-700 mb-3">
                WriteGenius AI · Create Smarter. Write Faster. Grow Bigger.
              </p>
              <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-[1.1] text-balance">
                {siteContent.heroHeadline}
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                {siteContent.heroSubheadline}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() =>
                    firebaseUser
                      ? navigate('dashboard')
                      : navigate('auth', { authMode: 'signup' })
                  }
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors cursor-pointer"
                >
                  {firebaseUser ? 'Open Your Workspace' : siteContent.ctaPrimaryText}
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('tools-directory')}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-slate-800 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  {siteContent.ctaSecondaryText}
                </button>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-200 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-500">
                <span>42 Specialized AI Tools</span>
                <span aria-hidden="true">·</span>
                <span>{isUnlimitedMode ? 'Unlimited AI Access' : '50 Free Starter Credits'}</span>
                <span aria-hidden="true">·</span>
                <span>Document Editor &amp; TXT Export</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] sm:min-h-[360px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                {!heroImgError ? (
                  <img
                    src="/src/assets/images/hero_writing_workspace_1797482085931.jpg"
                    alt="Clean modern editorial workspace for content creation"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-slate-100 to-indigo-50">
                    <FileText className="w-10 h-10 text-indigo-600 mb-3" />
                    <p className="text-sm font-semibold text-slate-800">WriteGenius AI Studio</p>
                    <p className="text-xs text-slate-500 mt-1">Structured editorial workflows powered by Gemini</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. AI Tools Category Showcase */}
      <section className="bg-slate-50 py-16 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Six Content Suites Built for Every Channel
            </h2>
            <p className="mt-2.5 text-slate-600 text-[15px] leading-relaxed">
              Navigate directly to the workflow built for your team—from long-form SEO articles to high-converting product listings.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {TOOL_CATEGORIES.map((category, idx) => {
              const count = tools.filter((t) => t.category === category && t.enabled).length;
              const sampleTools = tools
                .filter((t) => t.category === category && t.enabled)
                .slice(0, 3)
                .map((t) => t.name)
                .join(' · ');

              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => navigate('tools-directory', { toolId: category })}
                  className="text-left bg-white border border-slate-200 rounded-xl p-6 hover:border-indigo-300 transition-colors cursor-pointer group"
                >
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-3">
                    <span className="font-mono tabular-nums">0{idx + 1}</span>
                    <span className="tabular-nums">{count} tools</span>
                  </div>
                  <h3 className="text-lg font-semibold text-slate-900 group-hover:text-indigo-700 transition-colors">
                    {category}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 line-clamp-2">{sampleTools}</p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. How It Works */}
      <section className="bg-white py-16 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              How WriteGenius AI Works
            </h2>
            <p className="mt-2.5 text-slate-600 text-[15px] leading-relaxed">
              Go from a rough topic brief to publication-ready copy in three structured steps.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="border-t border-slate-200 pt-5">
              <div className="text-xs font-mono text-indigo-700 mb-2">01. Select Workflow</div>
              <h3 className="text-lg font-semibold text-slate-900">Choose a specialized AI tool</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Pick from 42 structured templates covering blog articles, SEO briefs, Meta/Google ads, social captions, and e-commerce listings.
              </p>
            </div>
            <div className="border-t border-slate-200 pt-5">
              <div className="text-xs font-mono text-indigo-700 mb-2">02. Configure Brief</div>
              <h3 className="text-lg font-semibold text-slate-900">Set audience, tone &amp; keywords</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Enter your product context, target audience, language, and SEO keywords. Every form tailors the server-side prompt for accuracy.
              </p>
            </div>
            <div className="border-t border-slate-200 pt-5">
              <div className="text-xs font-mono text-indigo-700 mb-2">03. Edit &amp; Publish</div>
              <h3 className="text-lg font-semibold text-slate-900">Save, refine &amp; export</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Generate structured Markdown output in seconds, save drafts to your Documents workspace, iterate with AI Chat, or export as TXT.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Featured AI Tools */}
      <section className="bg-slate-50 py-16 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Featured AI Writing &amp; Marketing Tools
              </h2>
              <p className="mt-2 text-slate-600 text-[15px]">
                Most-used workflows across content marketing, search optimization, and conversion copywriting.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('tools-directory')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-700 hover:text-indigo-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              View all {tools.filter((t) => t.enabled).length} tools
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {featuredTools.map((tool) => (
              <div
                key={tool.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center">
                      <ToolIcon name={tool.iconName} className="w-4 h-4" />
                    </div>
                    <span className="text-xs text-slate-500 tabular-nums">
                      {tool.category} · {isUnlimitedMode ? 'Unlimited' : `${tool.creditCost} cr`}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">{tool.name}</h3>
                  <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{tool.description}</p>
                </div>
                <div className="mt-5 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => handleOpenTool(tool.id)}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-700 hover:text-indigo-800 cursor-pointer"
                  >
                    Open tool
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Why Choose Us & Platform Benefits (Asymmetric Bento) */}
      <section className="bg-white py-16 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Why Teams Choose WriteGenius AI
            </h2>
            <p className="mt-2.5 text-slate-600 text-[15px]">
              Built with transparent credit accounting, persistent document workspaces, and server-side AI security.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 bg-slate-50 border border-slate-200 rounded-xl p-7">
              <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 text-indigo-700 flex items-center justify-center mb-4">
                <Layers className="w-4 h-4" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900">
                Complete Workspace: Tools, AI Chat &amp; Document Library
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed max-w-2xl">
                Stop jumping between disconnected tabs. Generate first drafts with structured tools, brainstorm angles in the AI Chat Assistant, edit copy inside My Documents, and track every past run in Generation History.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-7">
              <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center mb-4">
                <Zap className="w-4 h-4" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900">Predictable Credit Ledger</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Every action displays its credit cost upfront, protects against duplicate clicks, and logs every transaction clearly.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-7">
              <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center mb-4">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900">Server-Side AI Execution</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                All Gemini model calls run securely through authenticated backend endpoints with rate limiting and input validation.
              </p>
            </div>

            <div className="lg:col-span-2 bg-slate-900 text-white rounded-xl p-7 flex flex-col justify-between">
              <div>
                <div className="w-9 h-9 rounded-lg bg-slate-800 text-indigo-300 flex items-center justify-center mb-4">
                  <Lock className="w-4 h-4" />
                </div>
                <h3 className="text-lg font-semibold">Private User Data Isolation</h3>
                <p className="mt-2 text-sm text-slate-300 leading-relaxed max-w-2xl">
                  Your saved documents, chat threads, and credit history are strictly isolated to your authenticated account under hardened Firestore access rules.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Pricing Plans */}
      <section className="bg-slate-50 py-16 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Simple, Credit-Based Plans
              </h2>
              <p className="mt-2 text-slate-600 text-[15px]">
                Start free with 50 monthly credits and scale when your publishing cadence grows.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('pricing')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-700 hover:text-indigo-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Compare all plan limits
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {plans.map((plan) => (
              <div
                key={plan.id}
                className={`bg-white rounded-xl p-7 flex flex-col justify-between border ${
                  plan.isPopular ? 'border-indigo-600 ring-1 ring-indigo-600' : 'border-slate-200'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-slate-900">{plan.name}</h3>
                    {plan.isPopular && (
                      <span className="text-xs font-semibold text-indigo-700">Most Popular</span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-slate-600">{plan.tagline}</p>

                  <div className="mt-5 flex items-baseline gap-1">
                    <span className="text-3xl font-extrabold text-slate-900 tabular-nums">
                      ${plan.monthlyPrice}
                    </span>
                    <span className="text-sm text-slate-500">/month</span>
                  </div>
                  <p className="mt-1 text-xs font-medium text-indigo-700 tabular-nums">
                    {isUnlimitedMode
                      ? 'Unlimited AI Access'
                      : `${plan.monthlyCredits.toLocaleString()} monthly credits`}
                  </p>

                  <ul className="mt-6 space-y-2.5 text-sm text-slate-700">
                    {plan.features.map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    firebaseUser
                      ? navigate('dashboard-subscription')
                      : navigate('auth', { authMode: 'signup' })
                  }
                  className={`mt-7 w-full py-2.5 px-4 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                    plan.isPopular
                      ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                      : 'bg-slate-900 text-white hover:bg-slate-800'
                  }`}
                >
                  {firebaseUser ? 'Manage in Workspace' : `Start with ${plan.name}`}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Customer Testimonials (Clearly labeled sample content) */}
      <section className="bg-white py-16 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-medium text-slate-500 mb-2">
              Sample Customer Stories · Illustrative Team Outcomes
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              How Content Teams Use WriteGenius AI
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-7">
              <p className="text-slate-700 text-[15px] leading-relaxed">
                “Before WriteGenius AI, our two-person marketing team spent three days outlining and drafting every product comparison post. Moving to the SEO Outline and SEO Blog Writer cut first-draft turnaround to 35 minutes while doubling our monthly publishing cadence.”
              </p>
              <div className="mt-6 flex items-center gap-3.5">
                <img
                  src="/src/assets/images/avatar_sarah_chen_1797482086618.jpg"
                  alt="Sarah Chen, Director of Content Marketing (Sample)"
                  referrerPolicy="no-referrer"
                  className="w-11 h-11 rounded-full object-cover border border-slate-200"
                />
                <div>
                  <div className="text-sm font-semibold text-slate-900">Sarah Chen</div>
                  <div className="text-xs text-slate-500">
                    Director of Content, CloudScale Ops · Sample Testimonial
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-7">
              <p className="text-slate-700 text-[15px] leading-relaxed">
                “Writing 80 SKU descriptions for a seasonal catalog launch used to stall our merchandising schedule. Using the E-commerce SEO Writer and Amazon Product Listing tools let us standardize tone across every page in a single afternoon.”
              </p>
              <div className="mt-6 flex items-center gap-3.5">
                <img
                  src="/src/assets/images/avatar_marcus_vance_1797482085679.jpg"
                  alt="Marcus Vance, Founder of Harbor Goods (Sample)"
                  referrerPolicy="no-referrer"
                  className="w-11 h-11 rounded-full object-cover border border-slate-200"
                />
                <div>
                  <div className="text-sm font-semibold text-slate-900">Marcus Vance</div>
                  <div className="text-xs text-slate-500">
                    Founder, Harbor Goods Retail · Sample Testimonial
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. FAQ Section */}
      <section className="bg-slate-50 py-16 border-b border-slate-200">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mb-8 text-center">
            Frequently Asked Questions
          </h2>
          <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl bg-white">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={idx} className="p-5 sm:p-6">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between gap-4 text-left cursor-pointer"
                  >
                    <span className="text-base font-semibold text-slate-900">{faq.q}</span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                      {idx === 0 && isUnlimitedMode
                        ? 'WriteGenius AI currently runs in Unlimited Mode—all registered users receive Unlimited AI Access across every enabled writing, SEO, marketing, social, e-commerce, creative, and AI Chat tool without internal credit caps.'
                        : faq.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 9. Final CTA */}
      <section className="bg-white py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
            Ready to write faster across every marketing channel?
          </h2>
          <p className="mt-3 text-slate-600 text-base max-w-xl mx-auto">
            {isUnlimitedMode
              ? 'Create your free WriteGenius AI account with Unlimited AI Access across all 42 tools in minutes.'
              : 'Create your free WriteGenius AI account with 50 starter credits and explore all 42 tools in minutes.'}
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() =>
                firebaseUser ? navigate('dashboard') : navigate('auth', { authMode: 'signup' })
              }
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors cursor-pointer"
            >
              {firebaseUser ? 'Go to Dashboard' : 'Start Creating Free'}
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate('contact')}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-slate-800 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Talk to Our Team
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
