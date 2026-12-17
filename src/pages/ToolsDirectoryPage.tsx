import { ArrowRight, Search, Star } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ToolIcon } from '../components/ToolIcon.tsx';
import { useApp } from '../context/AppContext.tsx';
import { toggleUserFavoriteTool } from '../lib/firestoreService.ts';
import { TOOL_CATEGORIES } from '../shared/tools.ts';
import type { ToolCategory } from '../shared/types.ts';

export function ToolsDirectoryPage({ inDashboard = false }: { inDashboard?: boolean }) {
  const { tools, selectedToolId, navigate, firebaseUser, userAccount, isUnlimitedMode, showToast } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | ToolCategory>('All');

  useEffect(() => {
    if (selectedToolId && TOOL_CATEGORIES.includes(selectedToolId as ToolCategory)) {
      setSelectedCategory(selectedToolId as ToolCategory);
    }
  }, [selectedToolId]);

  const enabledTools = useMemo(() => tools.filter((t) => t.enabled), [tools]);

  const filteredTools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enabledTools.filter((tool) => {
      const matchesCat = selectedCategory === 'All' || tool.category === selectedCategory;
      const matchesSearch =
        !q ||
        tool.name.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.category.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [enabledTools, selectedCategory, searchQuery]);

  const favoriteIds = userAccount?.favoriteToolIds ?? [];

  const handleToggleFav = async (toolId: string) => {
    if (!userAccount) return;
    try {
      await toggleUserFavoriteTool(userAccount.uid, favoriteIds, toolId);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not update favorites.');
    }
  };

  const handleOpenTool = (toolId: string) => {
    if (firebaseUser && firebaseUser.emailVerified) {
      navigate('dashboard-tool', { toolId });
    } else {
      navigate('auth', { authMode: 'signup' });
    }
  };

  return (
    <div className={inDashboard ? '' : 'bg-slate-50 min-h-screen py-12'}>
      <div className={inDashboard ? 'space-y-6' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8'}>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className={inDashboard ? 'text-2xl font-bold text-slate-900' : 'text-3xl font-extrabold text-slate-900'}>
              AI Tools Library
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              {enabledTools.length} specialized content workflows across 6 categories.
            </p>
          </div>

          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tools by name or use case..."
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('All')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              selectedCategory === 'All'
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            All Tools ({enabledTools.length})
          </button>
          {TOOL_CATEGORIES.map((category) => {
            const count = enabledTools.filter((t) => t.category === category).length;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  selectedCategory === category
                    ? 'bg-slate-900 text-white'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {category} ({count})
              </button>
            );
          })}
        </div>

        {/* Tools Grid */}
        {filteredTools.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
            <p className="text-sm font-medium text-slate-800">No AI tools matched your search.</p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
              }}
              className="mt-3 text-sm font-semibold text-indigo-700 hover:underline cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredTools.map((tool) => {
              const isFav = favoriteIds.includes(tool.id);
              return (
                <div
                  key={tool.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between hover:border-indigo-300 transition-colors"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-3.5">
                      <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0">
                        <ToolIcon name={tool.iconName} className="w-4 h-4" />
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-500 tabular-nums">
                          {isUnlimitedMode
                            ? 'Unlimited'
                            : `${tool.creditCost} ${tool.creditCost === 1 ? 'credit' : 'credits'}`}
                        </span>
                        {userAccount && (
                          <button
                            type="button"
                            aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
                            onClick={() => handleToggleFav(tool.id)}
                            className={`p-1 rounded hover:bg-slate-100 cursor-pointer ${
                              isFav ? 'text-amber-500' : 'text-slate-400'
                            }`}
                          >
                            <Star className={`w-4 h-4 ${isFav ? 'fill-amber-500' : ''}`} />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="text-xs text-slate-500 mb-1">{tool.category}</div>
                    <h2 className="text-base font-semibold text-slate-900">{tool.name}</h2>
                    <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{tool.description}</p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => handleOpenTool(tool.id)}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-700 hover:text-indigo-800 cursor-pointer"
                    >
                      {firebaseUser ? 'Use Tool' : 'Start Free to Use'}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
