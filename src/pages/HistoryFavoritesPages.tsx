import { ArrowRight, BookmarkPlus, Copy, History, Search, Star, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { MarkdownRenderer } from '../components/MarkdownRenderer.tsx';
import { ToolIcon } from '../components/ToolIcon.tsx';
import { useApp } from '../context/AppContext.tsx';
import {
  deleteHistoryItem,
  listUserHistory,
  saveDocument,
  toggleUserFavoriteTool,
} from '../lib/firestoreService.ts';
import type { GenerationHistoryItem } from '../shared/types.ts';

export function GenerationHistoryPage() {
  const { userAccount, isUnlimitedMode, showToast } = useApp();
  const [items, setItems] = useState<GenerationHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<GenerationHistoryItem | null>(null);

  useEffect(() => {
    if (!userAccount?.uid) return;
    setLoading(true);
    listUserHistory(userAccount.uid)
      .then((list) => {
        setItems(list);
        if (list.length > 0) setSelected(list[0]);
      })
      .finally(() => setLoading(false));
  }, [userAccount?.uid]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.toolName.toLowerCase().includes(q) ||
        i.inputsSummary.toLowerCase().includes(q) ||
        i.output.toLowerCase().includes(q)
    );
  }, [items, search]);

  if (!userAccount) return null;

  const handleSaveAsDoc = async (item: GenerationHistoryItem) => {
    try {
      await saveDocument({
        userId: userAccount.uid,
        title: `${item.toolName} — ${item.inputsSummary.slice(0, 50)}`,
        content: item.output,
        toolId: item.toolId,
        toolName: item.toolName,
        category: item.category,
      });
      showToast('success', 'Saved to My Documents.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to save document.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteHistoryItem(id);
      const next = items.filter((i) => i.id !== id);
      setItems(next);
      if (selected?.id === id) setSelected(next[0] ?? null);
      showToast('info', 'Removed from history.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to delete entry.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Generation History</h1>
          <p className="text-sm text-slate-600">Review past AI runs, inputs, and generated outputs.</p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter history..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-3 divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
          {loading ? (
            <div className="p-8 text-center text-xs text-slate-400">Loading history...</div>
          ) : filtered.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">No generation history yet.</div>
          ) : (
            filtered.map((item) => (
              <div
                key={item.id}
                onClick={() => setSelected(item)}
                className={`p-3 rounded-lg cursor-pointer ${
                  selected?.id === item.id ? 'bg-indigo-50' : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="text-sm font-semibold text-slate-900">{item.toolName}</div>
                  <div className="flex items-center gap-2">
                    {!isUnlimitedMode && (
                      <span className="text-xs font-mono text-slate-500 tabular-nums">
                        -{item.creditsUsed} cr
                      </span>
                    )}
                    <button
                      type="button"
                      aria-label="Delete history entry"
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleDelete(item.id);
                      }}
                      className="text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-xs text-slate-600 line-clamp-2 mt-1">{item.inputsSummary}</p>
              </div>
            ))
          )}
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          {!selected ? (
            <div className="h-80 flex flex-col items-center justify-center text-center">
              <History className="w-8 h-8 text-slate-300 mb-2" />
              <p className="text-sm text-slate-600">Select a generation run to inspect its output</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
                <div>
                  <h2 className="text-base font-bold text-slate-900">{selected.toolName}</h2>
                  <p className="text-xs text-slate-500">{selected.category}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard.writeText(selected.output);
                      showToast('info', 'Copied to clipboard.');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Copy
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveAsDoc(selected)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-lg hover:bg-indigo-100 cursor-pointer"
                  >
                    <BookmarkPlus className="w-3.5 h-3.5" />
                    Save to Documents
                  </button>
                </div>
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 whitespace-pre-wrap">
                {selected.inputsSummary}
              </div>

              <div className="pt-2">
                <MarkdownRenderer content={selected.output} />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function FavoritesPage() {
  const { tools, userAccount, isUnlimitedMode, navigate, showToast } = useApp();
  if (!userAccount) return null;

  const favTools = tools.filter((t) => (userAccount.favoriteToolIds ?? []).includes(t.id));

  const handleRemove = async (toolId: string) => {
    try {
      await toggleUserFavoriteTool(userAccount.uid, userAccount.favoriteToolIds ?? [], toolId);
      showToast('info', 'Removed from favorites.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to update favorites.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Favorite AI Tools</h1>
        <p className="text-sm text-slate-600 mt-1">
          Quick-launch tools you pinned from the AI Tools Library.
        </p>
      </div>

      {favTools.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
          <Star className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-medium text-slate-800">No favorite tools pinned yet</p>
          <p className="text-xs text-slate-500">Star any tool in the AI Tools Library to keep it one click away.</p>
          <button
            type="button"
            onClick={() => navigate('dashboard-tools')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 cursor-pointer"
          >
            Explore All Tools
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {favTools.map((tool) => (
            <div
              key={tool.id}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                    <ToolIcon name={tool.iconName} className="w-4 h-4" />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemove(tool.id)}
                    aria-label="Remove favorite"
                    className="p-1 text-amber-500 hover:bg-slate-100 rounded cursor-pointer"
                  >
                    <Star className="w-4 h-4 fill-amber-500" />
                  </button>
                </div>
                <div className="text-xs text-slate-500">
                  {tool.category} · {isUnlimitedMode ? 'Unlimited' : `${tool.creditCost} cr`}
                </div>
                <h2 className="text-base font-semibold text-slate-900 mt-1">{tool.name}</h2>
                <p className="text-sm text-slate-600 mt-1.5">{tool.description}</p>
              </div>
              <button
                type="button"
                onClick={() => navigate('dashboard-tool', { toolId: tool.id })}
                className="mt-4 pt-3 border-t border-slate-100 inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-700 hover:text-indigo-800 cursor-pointer"
              >
                Open Tool
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
