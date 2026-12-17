import { Check, CreditCard } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext.tsx';
import {
  createSubscriptionRequest,
  listUserSubscriptionRequests,
  listUserTransactions,
} from '../lib/firestoreService.ts';
import type { CreditTransaction, SubscriptionRequest } from '../shared/types.ts';

export function SubscriptionPage() {
  const { userAccount, plans, isUnlimitedMode, showToast } = useApp();
  const [transactions, setTransactions] = useState<CreditTransaction[]>([]);
  const [requests, setRequests] = useState<SubscriptionRequest[]>([]);
  const [billing, setBilling] = useState<'monthly' | 'annual'>('monthly');
  const [submittingPlan, setSubmittingPlan] = useState<string | null>(null);

  const loadData = async () => {
    if (!userAccount?.uid) return;
    const [txs, reqs] = await Promise.all([
      listUserTransactions(userAccount.uid).catch(() => []),
      listUserSubscriptionRequests(userAccount.uid).catch(() => []),
    ]);
    setTransactions(txs);
    setRequests(reqs);
  };

  useEffect(() => {
    void loadData();
  }, [userAccount?.uid, userAccount?.credits]);

  if (!userAccount) return null;

  const handleRequestUpgrade = async (planId: 'pro' | 'business') => {
    setSubmittingPlan(planId);
    try {
      await createSubscriptionRequest({
        userId: userAccount.uid,
        userEmail: userAccount.email,
        requestedPlanId: planId,
        billingCycle: billing,
      });
      await loadData();
      showToast(
        'success',
        `Upgrade request for ${planId.toUpperCase()} submitted for admin approval.`
      );
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to submit upgrade request.');
    } finally {
      setSubmittingPlan(null);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Subscription &amp; Credit Usage</h1>
        <p className="text-sm text-slate-600 mt-1">
          Manage your active tier, request plan upgrades, and inspect your credit ledger.
        </p>
      </div>

      {/* Current Account Balance */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-11 h-11 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">
              Current Plan: <span className="uppercase font-semibold text-slate-900">{userAccount.planId}</span>
            </div>
            {isUnlimitedMode ? (
              <div className="mt-1 flex items-center gap-2.5">
                <span className="text-2xl font-bold text-slate-900">Unlimited AI Access</span>
                <span className="px-2 py-0.5 text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-md">
                  Unlimited
                </span>
              </div>
            ) : (
              <div className="text-2xl font-bold text-slate-900 tabular-nums mt-0.5">
                {userAccount.credits.toLocaleString()} credits available
              </div>
            )}
          </div>
        </div>

        <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200 self-start">
          <button
            type="button"
            onClick={() => setBilling('monthly')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              billing === 'monthly' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setBilling('annual')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              billing === 'annual' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Annual
          </button>
        </div>
      </div>

      {/* Plans */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {plans.map((plan) => {
          const isCurrent = userAccount.planId === plan.id;
          const pendingReq = requests.find(
            (r) => r.requestedPlanId === plan.id && r.status === 'pending'
          );
          const price =
            billing === 'monthly' ? plan.monthlyPrice : Math.round(plan.annualPrice / 12);

          return (
            <div
              key={plan.id}
              className={`bg-white rounded-xl p-6 border flex flex-col justify-between ${
                isCurrent ? 'border-indigo-600 ring-1 ring-indigo-600' : 'border-slate-200'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-slate-900">{plan.name}</h2>
                  {isCurrent && <span className="text-xs font-semibold text-indigo-700">Active</span>}
                </div>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold text-slate-900 tabular-nums">${price}</span>
                  <span className="text-xs text-slate-500">/month</span>
                </div>
                <div className="mt-1 text-xs font-medium text-indigo-700 tabular-nums">
                  {isUnlimitedMode
                    ? 'Unlimited AI generations included'
                    : `${plan.monthlyCredits.toLocaleString()} credits / month`}
                </div>

                <ul className="mt-4 space-y-2 text-xs text-slate-600">
                  {plan.features.map((f, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {plan.id !== 'free' && (
                <button
                  type="button"
                  disabled={isCurrent || Boolean(pendingReq) || submittingPlan === plan.id}
                  onClick={() => handleRequestUpgrade(plan.id as 'pro' | 'business')}
                  className="mt-6 w-full py-2 px-4 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                >
                  {isCurrent
                    ? 'Current Plan'
                    : pendingReq
                      ? 'Upgrade Request Pending'
                      : submittingPlan === plan.id
                        ? 'Submitting...'
                        : `Request Upgrade to ${plan.name}`}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Credit Transactions Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">Credit Usage &amp; Ledger History</h2>
        </div>

        {transactions.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No credit transactions recorded yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                <tr>
                  <th className="py-3 px-6 font-medium">Description</th>
                  <th className="py-3 px-6 font-medium">Type</th>
                  <th className="py-3 px-6 font-medium text-right">Credits</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-6 text-slate-800">{tx.description}</td>
                    <td className="py-3 px-6 text-xs text-slate-500 capitalize">
                      {tx.type.replace('_', ' ')}
                    </td>
                    <td
                      className={`py-3 px-6 text-right font-mono tabular-nums font-semibold ${
                        tx.amount >= 0 ? 'text-emerald-700' : 'text-slate-900'
                      }`}
                    >
                      {tx.amount > 0 ? `+${tx.amount}` : tx.amount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
