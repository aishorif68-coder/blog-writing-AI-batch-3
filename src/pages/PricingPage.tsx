import { Check } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../context/AppContext.tsx';

export function PricingPage() {
  const { plans, firebaseUser, userAccount, isUnlimitedMode, navigate } = useApp();
  const [billing, setBilling] = useState<'monthly' | 'annual'>('monthly');

  return (
    <div className="bg-white py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 text-balance">
            Flexible Plans for Creators &amp; Growing Teams
          </h1>
          <p className="mt-3 text-slate-600 text-base">
            Start free with monthly AI credits and upgrade anytime as your content volume expands.
          </p>

          <div className="mt-6 inline-flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => setBilling('monthly')}
              className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                billing === 'monthly' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Monthly Billing
            </button>
            <button
              type="button"
              onClick={() => setBilling('annual')}
              className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                billing === 'annual' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Annual Billing (Save 20%)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
          {plans.map((plan) => {
            const displayPrice =
              billing === 'monthly' ? plan.monthlyPrice : Math.round(plan.annualPrice / 12);
            const isCurrent = userAccount?.planId === plan.id;

            return (
              <div
                key={plan.id}
                className={`bg-white rounded-xl p-8 flex flex-col justify-between border ${
                  plan.isPopular ? 'border-indigo-600 ring-1 ring-indigo-600' : 'border-slate-200'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-bold text-slate-900">{plan.name}</h2>
                    {plan.isPopular && (
                      <span className="text-xs font-semibold text-indigo-700">Recommended</span>
                    )}
                  </div>
                  <p className="mt-1.5 text-sm text-slate-600">{plan.tagline}</p>

                  <div className="mt-6 flex items-baseline gap-1.5">
                    <span className="text-4xl font-extrabold text-slate-900 tabular-nums">
                      ${displayPrice}
                    </span>
                    <span className="text-sm text-slate-500">/month</span>
                  </div>
                  {billing === 'annual' && plan.annualPrice > 0 && (
                    <p className="text-xs text-slate-500 mt-1 tabular-nums">
                      Billed ${plan.annualPrice} annually
                    </p>
                  )}

                  <div className="mt-4 py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 tabular-nums">
                    {isUnlimitedMode
                      ? 'Unlimited AI generations included'
                      : `${plan.monthlyCredits.toLocaleString()} AI credits / month`}
                  </div>

                  <ul className="mt-6 space-y-3 text-sm text-slate-700">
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
                  onClick={() => {
                    if (firebaseUser) {
                      navigate('dashboard-subscription');
                    } else {
                      navigate('auth', { authMode: 'signup' });
                    }
                  }}
                  className={`mt-8 w-full py-2.5 px-4 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-slate-100 text-slate-700 border border-slate-300'
                      : plan.isPopular
                        ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                        : 'bg-slate-900 text-white hover:bg-slate-800'
                  }`}
                >
                  {isCurrent
                    ? 'Current Active Plan'
                    : firebaseUser
                      ? `Select ${plan.name} in Workspace`
                      : `Get Started with ${plan.name}`}
                </button>
              </div>
            );
          })}
        </div>

        {/* Comparison Table */}
        <div className="border border-slate-200 rounded-xl overflow-hidden">
          <div className="bg-slate-50 px-6 py-4 border-b border-slate-200">
            <h3 className="text-base font-semibold text-slate-900">Plan Limits &amp; Capabilities</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead className="border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-3.5 px-6 font-medium">Capability</th>
                  {plans.map((p) => (
                    <th key={p.id} className="py-3.5 px-6 font-semibold text-slate-900 text-right">
                      {p.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <tr>
                  <td className="py-3.5 px-6 text-slate-700">
                    {isUnlimitedMode ? 'AI Generations' : 'Monthly AI Credits'}
                  </td>
                  {plans.map((p) => (
                    <td key={p.id} className="py-3.5 px-6 text-right font-mono tabular-nums text-slate-900">
                      {isUnlimitedMode ? 'Unlimited' : p.monthlyCredits.toLocaleString()}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3.5 px-6 text-slate-700">AI Tools Access</td>
                  <td className="py-3.5 px-6 text-right text-slate-700">Core Tools</td>
                  <td className="py-3.5 px-6 text-right text-slate-700">All 42 Tools</td>
                  <td className="py-3.5 px-6 text-right text-slate-700">All 42 Tools + Priority</td>
                </tr>
                <tr>
                  <td className="py-3.5 px-6 text-slate-700">AI Chat Assistant</td>
                  <td className="py-3.5 px-6 text-right text-slate-700">Included</td>
                  <td className="py-3.5 px-6 text-right text-slate-700">Included</td>
                  <td className="py-3.5 px-6 text-right text-slate-700">Included</td>
                </tr>
                <tr>
                  <td className="py-3.5 px-6 text-slate-700">Document Export (TXT)</td>
                  <td className="py-3.5 px-6 text-right text-slate-700">Included</td>
                  <td className="py-3.5 px-6 text-right text-slate-700">Unlimited</td>
                  <td className="py-3.5 px-6 text-right text-slate-700">Unlimited</td>
                </tr>
                <tr>
                  <td className="py-3.5 px-6 text-slate-700">Support SLA</td>
                  <td className="py-3.5 px-6 text-right text-slate-700">Community</td>
                  <td className="py-3.5 px-6 text-right text-slate-700">Priority Email</td>
                  <td className="py-3.5 px-6 text-right text-slate-700">Dedicated Team</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
