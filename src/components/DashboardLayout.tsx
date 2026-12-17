import {
  ChevronLeft,
  ChevronRight,
  CreditCard,
  FileText,
  HelpCircle,
  History,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Menu,
  MessageSquare,
  Settings,
  Shield,
  Star,
  X,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useApp, type AppRoute } from '../context/AppContext.tsx';

const ROUTE_TITLES: Record<string, string> = {
  dashboard: 'Dashboard Overview',
  'dashboard-tools': 'All AI Tools',
  'dashboard-tool': 'AI Tool Studio',
  'dashboard-chat': 'AI Chat Assistant',
  'dashboard-documents': 'My Documents',
  'dashboard-history': 'Generation History',
  'dashboard-favorites': 'Favorite Tools',
  'dashboard-subscription': 'Subscription & Credits',
  'dashboard-settings': 'Account Settings',
  'dashboard-support': 'Help & Support',
  admin: 'Admin Console',
};

export function DashboardLayout({ children }: { children: ReactNode }) {
  const { route, navigate, userAccount, firebaseUser, isAdmin, isUnlimitedMode, logout } = useApp();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks: { label: string; target: AppRoute; icon: typeof LayoutDashboard }[] = [
    { label: 'Dashboard', target: 'dashboard', icon: LayoutDashboard },
    { label: 'All AI Tools', target: 'dashboard-tools', icon: LayoutGrid },
    { label: 'AI Chat', target: 'dashboard-chat', icon: MessageSquare },
    { label: 'My Documents', target: 'dashboard-documents', icon: FileText },
    { label: 'Generation History', target: 'dashboard-history', icon: History },
    { label: 'Favorites', target: 'dashboard-favorites', icon: Star },
    { label: 'Subscription', target: 'dashboard-subscription', icon: CreditCard },
    { label: 'Account Settings', target: 'dashboard-settings', icon: Settings },
    { label: 'Help & Support', target: 'dashboard-support', icon: HelpCircle },
  ];

  const handleNav = (target: AppRoute) => {
    setMobileOpen(false);
    navigate(target);
  };

  const SidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200">
        {!collapsed && (
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap cursor-pointer"
          >
            WriteGenius AI
          </button>
        )}
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden lg:inline-flex p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close sidebar"
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 px-2.5 py-4 space-y-1 overflow-y-auto">
        {navLinks.map((item) => {
          const Icon = item.icon;
          const active =
            route === item.target ||
            (item.target === 'dashboard-tools' && route === 'dashboard-tool');
          return (
            <button
              key={item.target}
              type="button"
              onClick={() => handleNav(item.target)}
              title={collapsed ? item.label : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                active
                  ? 'bg-indigo-50 text-indigo-700 font-semibold'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}

        {isAdmin && (
          <div className="pt-3 mt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => handleNav('admin')}
              title={collapsed ? 'Admin Console' : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                route === 'admin'
                  ? 'bg-slate-900 text-white font-semibold'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Shield className="w-4 h-4 shrink-0" />
              {!collapsed && <span className="truncate">Admin Console</span>}
            </button>
          </div>
        )}
      </nav>

      <div className="p-2.5 border-t border-slate-200 space-y-1">
        {!collapsed && userAccount && (
          <div className="px-3 py-2 mb-1">
            <div className="text-xs font-semibold text-slate-900 truncate">
              {userAccount.displayName}
            </div>
            <div className="text-[11px] text-slate-500 truncate">
              {isUnlimitedMode
                ? 'Unlimited AI Access'
                : `${userAccount.planId.toUpperCase()} Plan · ${userAccount.credits} cr`}
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={logout}
          title={collapsed ? 'Logout' : undefined}
          className="w-full flex items-center gap-3 px-3 py-2 text-sm font-medium text-rose-700 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className={`hidden lg:block shrink-0 transition-all duration-150 ${collapsed ? 'w-[68px]' : 'w-60'}`}>
        <div className={`fixed top-0 bottom-0 left-0 z-30 ${collapsed ? 'w-[68px]' : 'w-60'}`}>
          {SidebarContent}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setMobileOpen(false)} />
          <div className="relative w-64 max-w-[80vw] h-full z-10">{SidebarContent}</div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open workspace navigation"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm font-medium text-slate-500 truncate">
              <span>Workspace</span>
              <span className="mx-2" aria-hidden="true">/</span>
              <span className="text-slate-900 font-semibold">{ROUTE_TITLES[route] || 'Dashboard'}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('dashboard-subscription')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border whitespace-nowrap cursor-pointer ${
                isUnlimitedMode
                  ? 'text-indigo-800 bg-indigo-50 border-indigo-200 hover:bg-indigo-100'
                  : 'text-slate-800 bg-slate-100 border-slate-200 hover:bg-slate-200 tabular-nums'
              }`}
            >
              {isUnlimitedMode ? 'Unlimited AI Access' : `${userAccount?.credits ?? 0} Credits`}
            </button>
            <button
              type="button"
              onClick={() => navigate('home')}
              className="hidden sm:inline-flex px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap cursor-pointer"
            >
              Public Site
            </button>
            <div className="hidden md:block text-xs text-slate-500 truncate max-w-[160px]">
              {firebaseUser?.email}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
