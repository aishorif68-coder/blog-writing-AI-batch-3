import { Loader2, X } from 'lucide-react';
import { DashboardLayout } from './components/DashboardLayout.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { PublicLayout } from './components/PublicLayout.tsx';
import { ToolWorkspace } from './components/ToolWorkspace.tsx';
import { AppProvider, useApp } from './context/AppContext.tsx';
import { AboutPage } from './pages/AboutPage.tsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.tsx';
import { AIChatPage } from './pages/AIChatPage.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { ContactPage } from './pages/ContactPage.tsx';
import { DashboardOverviewPage } from './pages/DashboardOverviewPage.tsx';
import { DocumentsPage } from './pages/DocumentsPage.tsx';
import { FavoritesPage, GenerationHistoryPage } from './pages/HistoryFavoritesPages.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { PricingPage } from './pages/PricingPage.tsx';
import { AccountSettingsPage, HelpSupportPage } from './pages/SettingsSupportPages.tsx';
import { SubscriptionPage } from './pages/SubscriptionPage.tsx';
import { ToolsDirectoryPage } from './pages/ToolsDirectoryPage.tsx';

function AppRouter() {
  const { route, authReady, firebaseUser, toast, dismissToast } = useApp();

  const isDashboardRoute = route.startsWith('dashboard') || route === 'admin';

  let content = <HomePage />;

  if (!authReady && isDashboardRoute) {
    content = (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex items-center gap-2.5 text-sm text-slate-600">
          <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
          Loading workspace...
        </div>
      </div>
    );
  } else if (isDashboardRoute && (!firebaseUser || !firebaseUser.emailVerified)) {
    content = (
      <PublicLayout>
        <AuthPage />
      </PublicLayout>
    );
  } else if (isDashboardRoute) {
    let dashboardPage = <DashboardOverviewPage />;
    if (route === 'dashboard-tools') dashboardPage = <ToolsDirectoryPage inDashboard />;
    if (route === 'dashboard-tool') dashboardPage = <ToolWorkspace />;
    if (route === 'dashboard-chat') dashboardPage = <AIChatPage />;
    if (route === 'dashboard-documents') dashboardPage = <DocumentsPage />;
    if (route === 'dashboard-history') dashboardPage = <GenerationHistoryPage />;
    if (route === 'dashboard-favorites') dashboardPage = <FavoritesPage />;
    if (route === 'dashboard-subscription') dashboardPage = <SubscriptionPage />;
    if (route === 'dashboard-settings') dashboardPage = <AccountSettingsPage />;
    if (route === 'dashboard-support') dashboardPage = <HelpSupportPage />;
    if (route === 'admin') dashboardPage = <AdminDashboardPage />;

    content = <DashboardLayout>{dashboardPage}</DashboardLayout>;
  } else {
    let publicPage = <HomePage />;
    if (route === 'about') publicPage = <AboutPage />;
    if (route === 'pricing') publicPage = <PricingPage />;
    if (route === 'contact') publicPage = <ContactPage />;
    if (route === 'tools-directory') publicPage = <ToolsDirectoryPage />;
    if (route === 'auth') publicPage = <AuthPage />;
    content = <PublicLayout>{publicPage}</PublicLayout>;
  }

  return (
    <>
      {content}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 max-w-sm px-4 py-3 rounded-xl border shadow-lg flex items-center justify-between gap-3 text-sm font-medium ${
            toast.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : toast.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-slate-900 border-slate-800 text-white'
          }`}
        >
          <span>{toast.message}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={dismissToast}
            className="opacity-70 hover:opacity-100 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppRouter />
      </AppProvider>
    </ErrorBoundary>
  );
}
