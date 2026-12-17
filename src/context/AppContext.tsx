import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase.ts';
import {
  ensureUserAccount,
  getAiUsageMode,
  getSiteContent,
  listSubscriptionPlans,
  listToolConfigs,
} from '../lib/firestoreService.ts';
import {
  AI_TOOLS,
  DEFAULT_SITE_CONTENT,
  DEFAULT_SUBSCRIPTION_PLANS,
} from '../shared/tools.ts';
import type {
  AIUsageMode,
  ResolvedAITool,
  SiteContentConfig,
  SubscriptionPlan,
  ToolConfigOverride,
  UserAccount,
} from '../shared/types.ts';

export type AppRoute =
  | 'home'
  | 'about'
  | 'pricing'
  | 'contact'
  | 'tools-directory'
  | 'auth'
  | 'dashboard'
  | 'dashboard-tools'
  | 'dashboard-tool'
  | 'dashboard-chat'
  | 'dashboard-documents'
  | 'dashboard-history'
  | 'dashboard-favorites'
  | 'dashboard-subscription'
  | 'dashboard-settings'
  | 'dashboard-support'
  | 'admin';

export interface ToastNotice {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface AppContextValue {
  route: AppRoute;
  selectedToolId: string | null;
  authMode: 'login' | 'signup' | 'forgot';
  navigate: (route: AppRoute, options?: { toolId?: string; authMode?: 'login' | 'signup' | 'forgot' }) => void;
  firebaseUser: User | null;
  userAccount: UserAccount | null;
  authReady: boolean;
  isAdmin: boolean;
  tools: ResolvedAITool[];
  plans: SubscriptionPlan[];
  siteContent: SiteContentConfig;
  aiUsageMode: AIUsageMode;
  isUnlimitedMode: boolean;
  geminiConfigured: boolean | null;
  refreshPublicConfigs: () => Promise<void>;
  refreshUserAccount: () => Promise<void>;
  logout: () => Promise<void>;
  toast: ToastNotice | null;
  showToast: (type: ToastNotice['type'], message: string) => void;
  dismissToast: () => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [route, setRoute] = useState<AppRoute>('home');
  const [selectedToolId, setSelectedToolId] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'signup' | 'forgot'>('login');

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userAccount, setUserAccount] = useState<UserAccount | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [toolOverrides, setToolOverrides] = useState<ToolConfigOverride[]>([]);
  const [plans, setPlans] = useState<SubscriptionPlan[]>(DEFAULT_SUBSCRIPTION_PLANS);
  const [siteContent, setSiteContent] = useState<SiteContentConfig>(DEFAULT_SITE_CONTENT);
  const [aiUsageMode, setAiUsageMode] = useState<AIUsageMode>('unlimited');
  const [geminiConfigured, setGeminiConfigured] = useState<boolean | null>(null);
  const [toast, setToast] = useState<ToastNotice | null>(null);

  const showToast = useCallback((type: ToastNotice['type'], message: string) => {
    const id = crypto.randomUUID();
    setToast({ id, type, message });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 5000);
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  const navigate = useCallback(
    (
      nextRoute: AppRoute,
      options?: { toolId?: string; authMode?: 'login' | 'signup' | 'forgot' }
    ) => {
      if (options?.toolId !== undefined) {
        setSelectedToolId(options.toolId);
      }
      if (options?.authMode) {
        setAuthMode(options.authMode);
      }
      setRoute(nextRoute);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const refreshPublicConfigs = useCallback(async () => {
    try {
      const [remotePlans, remoteTools, remoteContent, remoteUsageMode] = await Promise.all([
        listSubscriptionPlans().catch(() => []),
        listToolConfigs().catch(() => []),
        getSiteContent().catch(() => null),
        getAiUsageMode().catch(() => 'unlimited' as AIUsageMode),
      ]);

      setAiUsageMode(remoteUsageMode);

      if (remotePlans.length > 0) {
        const order = { free: 0, pro: 1, business: 2 };
        const merged = DEFAULT_SUBSCRIPTION_PLANS.map(
          (def) => remotePlans.find((rp) => rp.id === def.id) ?? def
        ).sort((a, b) => order[a.id] - order[b.id]);
        setPlans(merged);
      } else {
        setPlans(DEFAULT_SUBSCRIPTION_PLANS);
      }

      setToolOverrides(remoteTools);

      if (remoteContent) {
        setSiteContent(remoteContent);
      } else {
        setSiteContent(DEFAULT_SITE_CONTENT);
      }
    } catch {
      // Fallback to defaults silently on public load
    }
  }, []);

  useEffect(() => {
    void refreshPublicConfigs();
    fetch('/api/health')
      .then((r) => r.json())
      .then((data: { geminiConfigured?: boolean }) => {
        setGeminiConfigured(Boolean(data.geminiConfigured));
      })
      .catch(() => setGeminiConfigured(null));
  }, [refreshPublicConfigs]);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setUserAccount(null);
        setAuthReady(true);
        return;
      }

      if (user.emailVerified) {
        try {
          const account = await ensureUserAccount(user);
          if (account) {
            setUserAccount(account);
          }
        } catch (err) {
          console.error('Failed to ensure user profile:', err);
        }
      }
      setAuthReady(true);
    });
    return unsubAuth;
  }, []);

  const uid = firebaseUser?.uid;
  const emailVerified = firebaseUser?.emailVerified;

  useEffect(() => {
    if (!authReady || !uid || !emailVerified) return;
    const path = `users/${uid}`;
    const unsubUser = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          setUserAccount(snap.data() as UserAccount);
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, path);
      }
    );
    return unsubUser;
  }, [authReady, uid, emailVerified]);

  const refreshUserAccount = useCallback(async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    setFirebaseUser(auth.currentUser);
    if (auth.currentUser.emailVerified) {
      const account = await ensureUserAccount(auth.currentUser);
      if (account) setUserAccount(account);
    }
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
    setUserAccount(null);
    navigate('home');
    showToast('info', 'You have been signed out.');
  }, [navigate, showToast]);

  const tools = useMemo<ResolvedAITool[]>(() => {
    const map = new Map(toolOverrides.map((t) => [t.id, t]));
    return AI_TOOLS.map((tool) => {
      const override = map.get(tool.id);
      return {
        ...tool,
        enabled: override ? override.enabled : true,
        creditCost: override ? override.creditCost : tool.defaultCreditCost,
        featured: override ? override.featured : tool.featured,
      };
    });
  }, [toolOverrides]);

  const isAdmin = Boolean(
    userAccount?.role === 'admin' ||
      (firebaseUser?.emailVerified &&
        firebaseUser.email?.toLowerCase() === 'aishorif68@gmail.com')
  );

  const value: AppContextValue = {
    route,
    selectedToolId,
    authMode,
    navigate,
    firebaseUser,
    userAccount,
    authReady,
    isAdmin,
    tools,
    plans,
    siteContent,
    aiUsageMode,
    isUnlimitedMode: aiUsageMode === 'unlimited',
    geminiConfigured,
    refreshPublicConfigs,
    refreshUserAccount,
    logout,
    toast,
    showToast,
    dismissToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
