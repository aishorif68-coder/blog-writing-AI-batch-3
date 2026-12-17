import {
  Activity,
  Check,
  CreditCard,
  Globe,
  Mail,
  Save,
  Shield,
  Sliders,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useApp } from '../context/AppContext.tsx';
import {
  adminDeleteContactMessage,
  adminListAllUsers,
  adminListContactMessages,
  adminListRecentGenerations,
  adminListSubscriptionRequests,
  adminResolveSubscriptionRequest,
  adminSaveSiteContent,
  adminSaveSubscriptionPlan,
  adminSaveToolConfig,
  adminSetAiUsageMode,
  adminUpdateContactStatus,
  adminUpdateUserAccount,
} from '../lib/firestoreService.ts';
import type {
  AIUsageMode,
  ContactMessage,
  GenerationHistoryItem,
  PlanId,
  SiteContentConfig,
  SubscriptionPlan,
  SubscriptionRequest,
  UserAccount,
} from '../shared/types.ts';

type AdminTab = 'overview' | 'users' | 'tools' | 'plans' | 'content' | 'messages';

export function AdminDashboardPage() {
  const {
    isAdmin,
    tools,
    plans,
    siteContent,
    aiUsageMode,
    refreshPublicConfigs,
    showToast,
  } = useApp();
  const [savingUsageMode, setSavingUsageMode] = useState(false);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [recentGens, setRecentGens] = useState<GenerationHistoryItem[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [subRequests, setSubRequests] = useState<SubscriptionRequest[]>([]);
  const [loading, setLoading] = useState(true);

  // User edit modal/inline state
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);
  const [creditDelta, setCreditDelta] = useState('0');
  const [editPlan, setEditPlan] = useState<PlanId>('free');
  const [editStatus, setEditStatus] = useState<'active' | 'suspended'>('active');
  const [editRole, setEditRole] = useState<'user' | 'admin'>('user');

  // Tool search & cost edits
  const [toolSearch, setToolSearch] = useState('');
  const [toolEdits, setToolEdits] = useState<Record<string, { creditCost: number; enabled: boolean; featured: boolean }>>({});

  // Plan edits
  const [planEdits, setPlanEdits] = useState<SubscriptionPlan[]>(plans);

  // Site content edits
  const [contentForm, setContentForm] = useState<SiteContentConfig>(siteContent);

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const [u, g, m, r] = await Promise.all([
        adminListAllUsers().catch(() => []),
        adminListRecentGenerations().catch(() => []),
        adminListContactMessages().catch(() => []),
        adminListSubscriptionRequests().catch(() => []),
      ]);
      setUsers(u);
      setRecentGens(g);
      setMessages(m);
      setSubRequests(r);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      void loadAdminData();
    }
  }, [isAdmin]);

  useEffect(() => {
    setPlanEdits(plans);
  }, [plans]);

  useEffect(() => {
    setContentForm(siteContent);
  }, [siteContent]);

  useEffect(() => {
    const initial: Record<string, { creditCost: number; enabled: boolean; featured: boolean }> = {};
    for (const t of tools) {
      initial[t.id] = {
        creditCost: t.creditCost,
        enabled: t.enabled,
        featured: t.featured,
      };
    }
    setToolEdits(initial);
  }, [tools]);

  if (!isAdmin) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-lg mx-auto my-12">
        <Shield className="w-8 h-8 text-rose-600 mx-auto mb-3" />
        <h1 className="text-lg font-bold text-slate-900">Administrator Access Required</h1>
        <p className="text-sm text-slate-600 mt-1">
          Your account does not have administrator permissions to view this console.
        </p>
      </div>
    );
  }

  const totalUsers = users.length;
  const activeUsers = users.filter((u) => u.status === 'active').length;
  const totalGenerations = users.reduce((sum, u) => sum + (u.totalGenerations || 0), 0);
  const pendingUpgrades = subRequests.filter((r) => r.status === 'pending').length;

  const openEditUser = (u: UserAccount) => {
    setEditingUser(u);
    setCreditDelta('0');
    setEditPlan(u.planId);
    setEditStatus(u.status);
    setEditRole(u.role);
  };

  const handleSaveUser = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    try {
      const deltaNum = parseInt(creditDelta || '0', 10) || 0;
      await adminUpdateUserAccount({
        user: editingUser,
        creditsDelta: deltaNum,
        newPlanId: editPlan,
        newStatus: editStatus,
        newRole: editRole,
      });
      setEditingUser(null);
      await loadAdminData();
      showToast('success', `Updated ${editingUser.email}.`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to update user.');
    }
  };

  const handleSaveTool = async (toolId: string) => {
    const draft = toolEdits[toolId];
    if (!draft) return;
    try {
      await adminSaveToolConfig({
        id: toolId,
        enabled: draft.enabled,
        creditCost: draft.creditCost,
        featured: draft.featured,
      });
      await refreshPublicConfigs();
      showToast('success', 'Tool configuration saved.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to update tool.');
    }
  };

  const handleSavePlan = async (plan: SubscriptionPlan) => {
    try {
      await adminSaveSubscriptionPlan(plan);
      await refreshPublicConfigs();
      showToast('success', `${plan.name} plan saved.`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to save plan.');
    }
  };

  const handleSaveSiteContent = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await adminSaveSiteContent(contentForm);
      await refreshPublicConfigs();
      showToast('success', 'Website content updated.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to update website content.');
    }
  };

  const handleResolveUpgrade = async (req: SubscriptionRequest, decision: 'approved' | 'declined') => {
    try {
      const targetPlan = plans.find((p) => p.id === req.requestedPlanId);
      await adminResolveSubscriptionRequest({
        request: req,
        decision,
        planMonthlyCredits: targetPlan?.monthlyCredits ?? 600,
      });
      await loadAdminData();
      showToast('success', `Upgrade request ${decision}.`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not resolve request.');
    }
  };

  const handleUsageModeChange = async (mode: AIUsageMode) => {
    if (savingUsageMode || mode === aiUsageMode) return;
    setSavingUsageMode(true);
    try {
      await adminSetAiUsageMode(mode);
      await refreshPublicConfigs();
      showToast(
        'success',
        mode === 'unlimited'
          ? 'Switched to Unlimited Mode. All users now have Unlimited AI Access.'
          : 'Switched to Credit-Based Mode. Tool credit deductions are active.'
      );
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to update AI Usage Mode.');
    } finally {
      setSavingUsageMode(false);
    }
  };

  const tabs: { id: AdminTab; label: string; icon: typeof Activity }[] = [
    { id: 'overview', label: 'Analytics', icon: Activity },
    { id: 'users', label: `Users (${totalUsers})`, icon: Users },
    { id: 'tools', label: 'AI Tools & Credits', icon: Sliders },
    { id: 'plans', label: `Plans & Upgrades (${pendingUpgrades})`, icon: CreditCard },
    { id: 'content', label: 'Site Content', icon: Globe },
    { id: 'messages', label: `Messages (${messages.filter((m) => m.status === 'new').length})`, icon: Mail },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Admin Management Console</h1>
        <p className="text-sm text-slate-600 mt-1">
          Configure AI tool credits, manage user accounts and upgrades, edit pricing plans, and review inquiries.
        </p>
      </div>

      {/* Admin Navigation Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-200">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-t-lg whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* 1. Overview Tab */}
      {tab === 'overview' && (
        <div className="space-y-6">
          {/* AI Usage Mode Configuration Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">AI Usage Mode</h2>
                <p className="text-xs text-slate-600 mt-1">
                  Control whether registered users generate with Unlimited AI Access (default) or per-tool credit deductions.
                </p>
              </div>
              <div className="inline-flex items-center p-1 bg-slate-100 border border-slate-200 rounded-lg self-start">
                <button
                  type="button"
                  disabled={savingUsageMode}
                  onClick={() => handleUsageModeChange('unlimited')}
                  className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    aiUsageMode === 'unlimited'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-700 hover:text-slate-900'
                  }`}
                >
                  Unlimited Mode
                </button>
                <button
                  type="button"
                  disabled={savingUsageMode}
                  onClick={() => handleUsageModeChange('credits')}
                  className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    aiUsageMode === 'credits'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-700 hover:text-slate-900'
                  }`}
                >
                  Credit-Based Mode
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500">Total Users</div>
              <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1">{totalUsers}</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500">Active Users</div>
              <div className="text-2xl font-bold text-emerald-700 tabular-nums mt-1">{activeUsers}</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500">Total Generations</div>
              <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1">{totalGenerations}</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500">Pending Upgrades</div>
              <div className="text-2xl font-bold text-indigo-700 tabular-nums mt-1">{pendingUpgrades}</div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">Recent Platform Generations</h2>
            </div>
            {loading ? (
              <div className="p-6 text-xs text-slate-400">Loading...</div>
            ) : recentGens.length === 0 ? (
              <div className="p-6 text-xs text-slate-500">No generation activity recorded yet.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                    <tr>
                      <th className="py-3 px-6 font-medium">Tool</th>
                      <th className="py-3 px-6 font-medium">User ID</th>
                      <th className="py-3 px-6 font-medium text-right">Credits</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {recentGens.slice(0, 15).map((g) => (
                      <tr key={g.id}>
                        <td className="py-2.5 px-6 font-medium text-slate-900">{g.toolName}</td>
                        <td className="py-2.5 px-6 text-xs font-mono text-slate-500">{g.userId}</td>
                        <td className="py-2.5 px-6 text-right font-mono tabular-nums text-slate-800">
                          {g.creditsUsed}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. Users Management Tab */}
      {tab === 'users' && (
        <div className="space-y-4">
          {editingUser && (
            <form
              onSubmit={handleSaveUser}
              className="bg-white border border-indigo-300 rounded-xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">
                  Manage User: {editingUser.displayName} ({editingUser.email})
                </h2>
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Credit Adjustment (+/-)
                  </label>
                  <input
                    type="number"
                    value={creditDelta}
                    onChange={(e) => setCreditDelta(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Plan</label>
                  <select
                    value={editPlan}
                    onChange={(e) => setEditPlan(e.target.value as PlanId)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    <option value="free">Free</option>
                    <option value="pro">Pro</option>
                    <option value="business">Business</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as 'active' | 'suspended')}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    <option value="active">Active</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Role</label>
                  <select
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value as 'user' | 'admin')}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    <option value="user">User</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                Apply Changes
              </button>
            </form>
          )}

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                  <tr>
                    <th className="py-3 px-5 font-medium">User</th>
                    <th className="py-3 px-5 font-medium">Plan</th>
                    <th className="py-3 px-5 font-medium">Role</th>
                    <th className="py-3 px-5 font-medium">Status</th>
                    <th className="py-3 px-5 font-medium text-right">Credits</th>
                    <th className="py-3 px-5 font-medium text-right">Generations</th>
                    <th className="py-3 px-5 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {users.map((u) => (
                    <tr key={u.uid} className="hover:bg-slate-50/70">
                      <td className="py-3 px-5">
                        <div className="font-medium text-slate-900">{u.displayName}</div>
                        <div className="text-xs text-slate-500">{u.email}</div>
                      </td>
                      <td className="py-3 px-5 uppercase text-xs font-semibold text-slate-700">
                        {u.planId}
                      </td>
                      <td className="py-3 px-5 capitalize text-xs text-slate-700">{u.role}</td>
                      <td className="py-3 px-5 text-xs">
                        <span
                          className={
                            u.status === 'active' ? 'text-emerald-700 font-medium' : 'text-rose-700 font-medium'
                          }
                        >
                          {u.status}
                        </span>
                      </td>
                      <td className="py-3 px-5 text-right font-mono tabular-nums text-slate-900">
                        {u.credits}
                      </td>
                      <td className="py-3 px-5 text-right font-mono tabular-nums text-slate-700">
                        {u.totalGenerations}
                      </td>
                      <td className="py-3 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => openEditUser(u)}
                          className="text-xs font-semibold text-indigo-700 hover:underline cursor-pointer"
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 3. AI Tools & Credit Config Tab */}
      {tab === 'tools' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <input
              type="text"
              value={toolSearch}
              onChange={(e) => setToolSearch(e.target.value)}
              placeholder="Filter tools..."
              className="w-full max-w-xs px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg"
            />
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                  <tr>
                    <th className="py-3 px-5 font-medium">Tool Name</th>
                    <th className="py-3 px-5 font-medium">Category</th>
                    <th className="py-3 px-5 font-medium">Enabled</th>
                    <th className="py-3 px-5 font-medium">Featured</th>
                    <th className="py-3 px-5 font-medium">Credit Cost</th>
                    <th className="py-3 px-5 font-medium text-right">Save</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {tools
                    .filter(
                      (t) =>
                        !toolSearch.trim() ||
                        t.name.toLowerCase().includes(toolSearch.toLowerCase()) ||
                        t.category.toLowerCase().includes(toolSearch.toLowerCase())
                    )
                    .map((t) => {
                      const draft = toolEdits[t.id] ?? {
                        creditCost: t.creditCost,
                        enabled: t.enabled,
                        featured: t.featured,
                      };
                      return (
                        <tr key={t.id}>
                          <td className="py-2.5 px-5 font-medium text-slate-900">{t.name}</td>
                          <td className="py-2.5 px-5 text-xs text-slate-500">{t.category}</td>
                          <td className="py-2.5 px-5">
                            <input
                              type="checkbox"
                              checked={draft.enabled}
                              onChange={(e) =>
                                setToolEdits((prev) => ({
                                  ...prev,
                                  [t.id]: { ...draft, enabled: e.target.checked },
                                }))
                              }
                            />
                          </td>
                          <td className="py-2.5 px-5">
                            <input
                              type="checkbox"
                              checked={draft.featured}
                              onChange={(e) =>
                                setToolEdits((prev) => ({
                                  ...prev,
                                  [t.id]: { ...draft, featured: e.target.checked },
                                }))
                              }
                            />
                          </td>
                          <td className="py-2.5 px-5">
                            <input
                              type="number"
                              min={1}
                              max={100}
                              value={draft.creditCost}
                              onChange={(e) =>
                                setToolEdits((prev) => ({
                                  ...prev,
                                  [t.id]: {
                                    ...draft,
                                    creditCost: Math.max(1, Number(e.target.value) || 1),
                                  },
                                }))
                              }
                              className="w-20 px-2 py-1 text-xs font-mono border border-slate-300 rounded"
                            />
                          </td>
                          <td className="py-2.5 px-5 text-right">
                            <button
                              type="button"
                              onClick={() => handleSaveTool(t.id)}
                              className="px-3 py-1 text-xs font-semibold text-indigo-700 bg-indigo-50 rounded hover:bg-indigo-100 cursor-pointer"
                            >
                              Save
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 4. Plans & Upgrade Requests Tab */}
      {tab === 'plans' && (
        <div className="space-y-8">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">User Upgrade Requests</h2>
            </div>
            {subRequests.length === 0 ? (
              <div className="p-6 text-sm text-slate-500">No subscription upgrade requests yet.</div>
            ) : (
              <div className="divide-y divide-slate-200">
                {subRequests.map((req) => (
                  <div key={req.id} className="px-6 py-4 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="text-sm font-semibold text-slate-900">{req.userEmail}</div>
                      <div className="text-xs text-slate-500">
                        Requested <span className="uppercase font-medium">{req.requestedPlanId}</span> ({req.billingCycle}) · Status:{' '}
                        <span className="font-semibold capitalize">{req.status}</span>
                      </div>
                    </div>
                    {req.status === 'pending' && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleResolveUpgrade(req, 'approved')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Approve &amp; Grant Credits
                        </button>
                        <button
                          type="button"
                          onClick={() => handleResolveUpgrade(req, 'declined')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                        >
                          Decline
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {planEdits.map((plan, idx) => (
              <div key={plan.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <h3 className="text-base font-bold text-slate-900 uppercase">{plan.id} Plan</h3>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Display Name</label>
                  <input
                    type="text"
                    value={plan.name}
                    onChange={(e) => {
                      const next = [...planEdits];
                      next[idx] = { ...plan, name: e.target.value };
                      setPlanEdits(next);
                    }}
                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Tagline</label>
                  <input
                    type="text"
                    value={plan.tagline}
                    onChange={(e) => {
                      const next = [...planEdits];
                      next[idx] = { ...plan, tagline: e.target.value };
                      setPlanEdits(next);
                    }}
                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Monthly $</label>
                    <input
                      type="number"
                      min={0}
                      value={plan.monthlyPrice}
                      onChange={(e) => {
                        const next = [...planEdits];
                        next[idx] = { ...plan, monthlyPrice: Number(e.target.value) || 0 };
                        setPlanEdits(next);
                      }}
                      className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Annual $</label>
                    <input
                      type="number"
                      min={0}
                      value={plan.annualPrice}
                      onChange={(e) => {
                        const next = [...planEdits];
                        next[idx] = { ...plan, annualPrice: Number(e.target.value) || 0 };
                        setPlanEdits(next);
                      }}
                      className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Monthly Credits</label>
                  <input
                    type="number"
                    min={0}
                    value={plan.monthlyCredits}
                    onChange={(e) => {
                      const next = [...planEdits];
                      next[idx] = { ...plan, monthlyCredits: Number(e.target.value) || 0 };
                      setPlanEdits(next);
                    }}
                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleSavePlan(plan)}
                  className="w-full py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 cursor-pointer"
                >
                  Save {plan.name} Plan
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. Site Content Tab */}
      {tab === 'content' && (
        <form
          onSubmit={handleSaveSiteContent}
          className="max-w-2xl bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-slate-900">Public Website Copy</h2>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Hero Headline</label>
            <input
              type="text"
              required
              value={contentForm.heroHeadline}
              onChange={(e) => setContentForm({ ...contentForm, heroHeadline: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Hero Subheadline</label>
            <textarea
              rows={3}
              required
              value={contentForm.heroSubheadline}
              onChange={(e) => setContentForm({ ...contentForm, heroSubheadline: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Primary CTA Label</label>
              <input
                type="text"
                required
                value={contentForm.ctaPrimaryText}
                onChange={(e) => setContentForm({ ...contentForm, ctaPrimaryText: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Secondary CTA Label</label>
              <input
                type="text"
                required
                value={contentForm.ctaSecondaryText}
                onChange={(e) => setContentForm({ ...contentForm, ctaSecondaryText: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Support Email</label>
              <input
                type="email"
                required
                value={contentForm.supportEmail}
                onChange={(e) => setContentForm({ ...contentForm, supportEmail: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Company Location</label>
              <input
                type="text"
                required
                value={contentForm.companyLocation}
                onChange={(e) => setContentForm({ ...contentForm, companyLocation: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            Save Website Content
          </button>
        </form>
      )}

      {/* 6. Contact Messages Tab */}
      {tab === 'messages' && (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
          {messages.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">No contact inquiries yet.</div>
          ) : (
            messages.map((msg) => (
              <div key={msg.id} className="p-6 space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">{msg.subject}</h3>
                    <p className="text-xs text-slate-500">
                      {msg.name} ({msg.email}) · Status: <span className="capitalize font-semibold">{msg.status}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={msg.status}
                      onChange={async (e) => {
                        const status = e.target.value as 'new' | 'reviewed' | 'resolved';
                        await adminUpdateContactStatus(msg.id, status);
                        setMessages((prev) =>
                          prev.map((m) => (m.id === msg.id ? { ...m, status } : m))
                        );
                        showToast('info', 'Message status updated.');
                      }}
                      className="px-2.5 py-1 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="new">New</option>
                      <option value="reviewed">Reviewed</option>
                      <option value="resolved">Resolved</option>
                    </select>
                    <button
                      type="button"
                      aria-label="Delete message"
                      onClick={async () => {
                        await adminDeleteContactMessage(msg.id);
                        setMessages((prev) => prev.filter((m) => m.id !== msg.id));
                        showToast('info', 'Message deleted.');
                      }}
                      className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{msg.message}</p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
