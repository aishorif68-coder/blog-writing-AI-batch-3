import { ArrowRight, CreditCard, FileText, History, MessageSquare, Star, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ToolIcon } from '../components/ToolIcon.tsx';
import { useApp } from '../context/AppContext.tsx';
import { listUserDocuments, listUserHistory } from '../lib/firestoreService.ts';
import type { GenerationHistoryItem, SavedDocument } from '../shared/types.ts';

export function DashboardOverviewPage() {
  const { userAccount, tools, navigate, isUnlimitedMode } = useApp();
  const [docs, setDocs] = useState<SavedDocument[]>([]);
  const [history, setHistory] = useState<GenerationHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userAccount?.uid) return;
    let cancelled = false;
    setLoading(true);
    Promise.all([
      listUserDocuments(userAccount.uid).catch(() => []),
      listUserHistory(userAccount.uid).catch(() => []),
    ]).then(([d, h]) => {
      if (cancelled) return;
      setDocs(d);
      setHistory(h);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [userAccount?.uid]);

  if (!userAccount) return null;

  const favoriteTools = tools.filter(
    (t) => t.enabled && (userAccount.favoriteToolIds ?? []).includes(t.id)
  );
  const recentToolIds = Array.from(new Set(history.map((h) => h.toolId))).slice(0, 4);
  const recentTools = recentToolIds
    .map((id) => tools.find((t) => t.id === id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));
  const quickTools = tools.filter((t) => t.enabled && t.featured).slice(0, 6);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome back, {userAccount.displayName}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Launch an AI writing workflow, continue an AI Chat thread, or edit your saved documents.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('dashboard-chat')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <MessageSquare className="w-4 h-4 text-indigo-600" />
            AI Chat
          </button>
          <button
            type="button"
            onClick={() => navigate('dashboard-tools')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 cursor-pointer whitespace-nowrap"
          >
            Browse All Tools
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Overview KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Generations</span>
            <Zap className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {userAccount.totalGenerations}
          </div>
          <div className="mt-1 text-xs text-slate-500">Completed AI runs</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{isUnlimitedMode ? 'AI Access' : 'Remaining Credits'}</span>
            <CreditCard className="w-4 h-4 text-indigo-600" />
          </div>
          {isUnlimitedMode ? (
            <>
              <div className="mt-2 flex items-center gap-2">
                <span className="text-2xl font-bold text-slate-900">Unlimited</span>
                <span className="px-2 py-0.5 text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-md">
                  Unlimited
                </span>
              </div>
              <div className="mt-1 text-xs text-slate-500">Unlimited AI Access</div>
            </>
          ) : (
            <>
              <div className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
                {userAccount.credits.toLocaleString()}
              </div>
              <button
                type="button"
                onClick={() => navigate('dashboard-subscription')}
                className="mt-1 text-xs font-medium text-indigo-700 hover:underline cursor-pointer"
              >
                View usage &amp; plans
              </button>
            </>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Saved Documents</span>
            <FileText className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {loading ? '—' : docs.length}
          </div>
          <button
            type="button"
            onClick={() => navigate('dashboard-documents')}
            className="mt-1 text-xs font-medium text-indigo-700 hover:underline cursor-pointer"
          >
            Open My Documents
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Current Plan</span>
            <Star className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 capitalize">
            {userAccount.planId}
          </div>
          <button
            type="button"
            onClick={() => navigate('dashboard-subscription')}
            className="mt-1 text-xs font-medium text-indigo-700 hover:underline cursor-pointer"
          >
            Upgrade plan
          </button>
        </div>
      </div>

      {/* Recently Used & Favorites */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">Recently Used Tools</h2>
            <button
              type="button"
              onClick={() => navigate('dashboard-tools')}
              className="text-xs font-medium text-indigo-700 hover:underline cursor-pointer"
            >
              All tools
            </button>
          </div>

          {recentTools.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">
              Your recently used AI tools will appear here after your first generation.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentTools.map((tool) => (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => navigate('dashboard-tool', { toolId: tool.id })}
                  className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 px-2 rounded-lg cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0">
                      <ToolIcon name={tool.iconName} className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 truncate">{tool.name}</div>
                      <div className="text-xs text-slate-500">{tool.category}</div>
                    </div>
                  </div>
                  <span className="text-xs text-slate-500 tabular-nums shrink-0">
                    {isUnlimitedMode ? 'Unlimited' : `${tool.creditCost} cr`}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">Favorite Tools</h2>
            <button
              type="button"
              onClick={() => navigate('dashboard-favorites')}
              className="text-xs font-medium text-indigo-700 hover:underline cursor-pointer"
            >
              Manage favorites
            </button>
          </div>

          {favoriteTools.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">
              Star any tool in the AI Tools Library to pin it here for instant one-click access.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {favoriteTools.slice(0, 4).map((tool) => (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => navigate('dashboard-tool', { toolId: tool.id })}
                  className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 px-2 rounded-lg cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                      <ToolIcon name={tool.iconName} className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 truncate">{tool.name}</div>
                      <div className="text-xs text-slate-500">{tool.category}</div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Access AI Tools */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="text-base font-semibold text-slate-900 mb-4">Quick Access to AI Tools</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {quickTools.map((tool) => (
            <button
              key={tool.id}
              type="button"
              onClick={() => navigate('dashboard-tool', { toolId: tool.id })}
              className="text-left p-4 border border-slate-200 rounded-lg hover:border-indigo-300 hover:bg-slate-50/70 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between mb-2">
                <ToolIcon name={tool.iconName} className="w-4 h-4 text-indigo-600" />
                <span className="text-xs text-slate-500 tabular-nums">
                  {isUnlimitedMode ? 'Unlimited' : `${tool.creditCost} cr`}
                </span>
              </div>
              <div className="text-sm font-semibold text-slate-900">{tool.name}</div>
              <div className="text-xs text-slate-500 mt-1 line-clamp-1">{tool.description}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Recent Generations */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-slate-900">Recent Generations</h2>
          <button
            type="button"
            onClick={() => navigate('dashboard-history')}
            className="inline-flex items-center gap-1 text-xs font-medium text-indigo-700 hover:underline cursor-pointer"
          >
            <History className="w-3.5 h-3.5" />
            Full history
          </button>
        </div>

        {loading ? (
          <div className="space-y-3">
            <div className="h-10 bg-slate-100 rounded animate-pulse" />
            <div className="h-10 bg-slate-100 rounded animate-pulse" />
          </div>
        ) : history.length === 0 ? (
          <div className="py-6 text-center">
            <p className="text-sm text-slate-500">No generations yet. Pick any AI tool to create your first draft.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {history.slice(0, 5).map((item) => (
              <div key={item.id} className="py-3.5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-900 truncate">{item.toolName}</div>
                  <div className="text-xs text-slate-500 truncate mt-0.5">{item.inputsSummary}</div>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  {!isUnlimitedMode && (
                    <span className="text-xs font-mono text-slate-500 tabular-nums">
                      -{item.creditsUsed} cr
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => navigate('dashboard-history')}
                    className="text-xs font-semibold text-indigo-700 hover:underline cursor-pointer"
                  >
                    View
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
