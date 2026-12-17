import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { auth, db, handleFirestoreError, OperationType } from './firebase.ts';
import type {
  AIUsageMode,
  ChatMessage,
  ChatSession,
  ContactMessage,
  CreditTransaction,
  GenerationHistoryItem,
  PlanId,
  SavedDocument,
  SiteContentConfig,
  SubscriptionPlan,
  SubscriptionRequest,
  ToolConfigOverride,
  UserAccount,
} from '../shared/types.ts';

const BOOTSTRAPPED_ADMIN_EMAIL = 'aishorif68@gmail.com';

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export async function ensureUserAccount(firebaseUser: User): Promise<UserAccount | null> {
  const userPath = `users/${firebaseUser.uid}`;
  try {
    const userRef = doc(db, 'users', firebaseUser.uid);
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      return snap.data() as UserAccount;
    }

    if (!firebaseUser.emailVerified) {
      return null;
    }

    const isBootAdmin = firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL;
    const displayName = (
      firebaseUser.displayName ||
      firebaseUser.email?.split('@')[0] ||
      'WriteGenius User'
    ).slice(0, 100);

    const batch = writeBatch(db);
    const newUserPayload = {
      uid: firebaseUser.uid,
      email: (firebaseUser.email || '').slice(0, 200),
      displayName,
      company: '',
      bio: '',
      planId: 'free' as PlanId,
      role: isBootAdmin ? ('admin' as const) : ('user' as const),
      status: 'active' as const,
      credits: 50,
      totalGenerations: 0,
      favoriteToolIds: [] as string[],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    batch.set(userRef, newUserPayload);

    const bonusTxId = crypto.randomUUID();
    const txRef = doc(db, 'creditTransactions', bonusTxId);
    batch.set(txRef, {
      id: bonusTxId,
      userId: firebaseUser.uid,
      amount: 50,
      type: 'signup_bonus',
      description: 'Welcome starter credit allowance',
      toolId: 'signup',
      requestId: bonusTxId,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
    const createdSnap = await getDoc(userRef);
    return createdSnap.exists() ? (createdSnap.data() as UserAccount) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, userPath);
  }
}

export async function updateUserProfile(
  uid: string,
  updates: { displayName: string; company: string; bio: string }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: updates.displayName.trim().slice(0, 100),
      company: updates.company.trim().slice(0, 120),
      bio: updates.bio.trim().slice(0, 400),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function toggleUserFavoriteTool(
  uid: string,
  currentFavorites: string[],
  toolId: string
): Promise<string[]> {
  const path = `users/${uid}`;
  const exists = currentFavorites.includes(toolId);
  const next = exists
    ? currentFavorites.filter((id) => id !== toolId)
    : [...currentFavorites, toolId].slice(0, 50);
  try {
    await updateDoc(doc(db, 'users', uid), {
      favoriteToolIds: next,
      updatedAt: serverTimestamp(),
    });
    return next;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// Saved Documents
export async function listUserDocuments(uid: string): Promise<SavedDocument[]> {
  const path = 'documents';
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as SavedDocument);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveDocument(params: {
  userId: string;
  title: string;
  content: string;
  toolId: string;
  toolName: string;
  category: string;
}): Promise<SavedDocument> {
  const docId = crypto.randomUUID();
  const path = `documents/${docId}`;
  try {
    const payload = {
      id: docId,
      userId: params.userId,
      title: params.title.trim().slice(0, 180) || 'Untitled Document',
      content: params.content.slice(0, 100000),
      toolId: params.toolId.slice(0, 80),
      toolName: params.toolName.slice(0, 100),
      category: params.category.slice(0, 60),
      wordCount: Math.min(50000, countWords(params.content)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'documents', docId), payload);
    const snap = await getDoc(doc(db, 'documents', docId));
    return snap.data() as SavedDocument;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateSavedDocument(
  docId: string,
  updates: { title: string; content: string }
): Promise<void> {
  const path = `documents/${docId}`;
  try {
    const content = updates.content.slice(0, 100000);
    await updateDoc(doc(db, 'documents', docId), {
      title: updates.title.trim().slice(0, 180) || 'Untitled Document',
      content,
      wordCount: Math.min(50000, countWords(content)),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteSavedDocument(docId: string): Promise<void> {
  const path = `documents/${docId}`;
  try {
    await deleteDoc(doc(db, 'documents', docId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// Generation History
export async function listUserHistory(uid: string): Promise<GenerationHistoryItem[]> {
  const path = 'generationHistory';
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as GenerationHistoryItem);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function deleteHistoryItem(historyId: string): Promise<void> {
  const path = `generationHistory/${historyId}`;
  try {
    await deleteDoc(doc(db, 'generationHistory', historyId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// Credit Transactions
export async function listUserTransactions(uid: string): Promise<CreditTransaction[]> {
  const path = 'creditTransactions';
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CreditTransaction);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

// Public Configs (Plans, Tool Configs, Site Content)
export async function listSubscriptionPlans(): Promise<SubscriptionPlan[]> {
  const path = 'subscriptionPlans';
  try {
    const snap = await getDocs(query(collection(db, path), limit(10)));
    return snap.docs.map((d) => d.data() as SubscriptionPlan);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function listToolConfigs(): Promise<ToolConfigOverride[]> {
  const path = 'toolConfigs';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs.map((d) => d.data() as ToolConfigOverride);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function getSiteContent(): Promise<SiteContentConfig | null> {
  const path = 'siteContent/main';
  try {
    const snap = await getDoc(doc(db, 'siteContent', 'main'));
    return snap.exists() ? (snap.data() as SiteContentConfig) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

// Contact Form Submission (Public)
export async function submitContactMessage(params: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<void> {
  const id = crypto.randomUUID();
  const path = `contactMessages/${id}`;
  try {
    await setDoc(doc(db, 'contactMessages', id), {
      id,
      name: params.name.trim().slice(0, 100),
      email: params.email.trim().slice(0, 160),
      subject: params.subject.trim().slice(0, 180),
      message: params.message.trim().slice(0, 3000),
      status: 'new',
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

// Subscription Upgrade Request
export async function createSubscriptionRequest(params: {
  userId: string;
  userEmail: string;
  requestedPlanId: 'pro' | 'business';
  billingCycle: 'monthly' | 'annual';
}): Promise<void> {
  const id = crypto.randomUUID();
  const path = `subscriptionRequests/${id}`;
  try {
    await setDoc(doc(db, 'subscriptionRequests', id), {
      id,
      userId: params.userId,
      userEmail: params.userEmail.slice(0, 160),
      requestedPlanId: params.requestedPlanId,
      billingCycle: params.billingCycle,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function listUserSubscriptionRequests(uid: string): Promise<SubscriptionRequest[]> {
  const path = 'subscriptionRequests';
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as SubscriptionRequest);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

// AI Chat Sessions & Messages
export async function listChatSessions(uid: string): Promise<ChatSession[]> {
  const path = 'chatSessions';
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ChatSession);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createChatSession(uid: string, title: string): Promise<ChatSession> {
  const id = crypto.randomUUID();
  const path = `chatSessions/${id}`;
  try {
    await setDoc(doc(db, 'chatSessions', id), {
      id,
      userId: uid,
      title: title.trim().slice(0, 160) || 'New Conversation',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const snap = await getDoc(doc(db, 'chatSessions', id));
    return snap.data() as ChatSession;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteChatSession(sessionId: string): Promise<void> {
  const path = `chatSessions/${sessionId}`;
  try {
    await deleteDoc(doc(db, 'chatSessions', sessionId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function listChatMessages(sessionId: string): Promise<ChatMessage[]> {
  const path = `chatSessions/${sessionId}/messages`;
  try {
    const q = query(collection(db, 'chatSessions', sessionId, 'messages'), orderBy('createdAt', 'asc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ChatMessage);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveChatExchange(params: {
  sessionId: string;
  userId: string;
  userText: string;
  assistantText: string;
  updateTitle?: string;
}): Promise<void> {
  const userMsgId = crypto.randomUUID();
  const assistantMsgId = crypto.randomUUID();
  const path = `chatSessions/${params.sessionId}/messages`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'chatSessions', params.sessionId, 'messages', userMsgId), {
      id: userMsgId,
      sessionId: params.sessionId,
      userId: params.userId,
      role: 'user',
      text: params.userText.slice(0, 40000),
      createdAt: serverTimestamp(),
    });
    batch.set(doc(db, 'chatSessions', params.sessionId, 'messages', assistantMsgId), {
      id: assistantMsgId,
      sessionId: params.sessionId,
      userId: params.userId,
      role: 'assistant',
      text: params.assistantText.slice(0, 40000),
      createdAt: serverTimestamp(),
    });
    const sessionUpdates: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (params.updateTitle) {
      sessionUpdates.title = params.updateTitle.trim().slice(0, 160);
    }
    batch.update(doc(db, 'chatSessions', params.sessionId), sessionUpdates);
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// ==================== ADMIN OPERATIONS ====================

export async function adminListAllUsers(): Promise<UserAccount[]> {
  const path = 'users';
  try {
    const snap = await getDocs(query(collection(db, path), orderBy('createdAt', 'desc'), limit(200)));
    return snap.docs.map((d) => d.data() as UserAccount);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function adminListRecentGenerations(): Promise<GenerationHistoryItem[]> {
  const path = 'generationHistory';
  try {
    const snap = await getDocs(query(collection(db, path), orderBy('createdAt', 'desc'), limit(100)));
    return snap.docs.map((d) => d.data() as GenerationHistoryItem);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function adminListContactMessages(): Promise<ContactMessage[]> {
  const path = 'contactMessages';
  try {
    const snap = await getDocs(query(collection(db, path), orderBy('createdAt', 'desc'), limit(100)));
    return snap.docs.map((d) => d.data() as ContactMessage);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function adminUpdateContactStatus(
  messageId: string,
  status: 'new' | 'reviewed' | 'resolved'
): Promise<void> {
  const path = `contactMessages/${messageId}`;
  try {
    await updateDoc(doc(db, 'contactMessages', messageId), { status });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function adminDeleteContactMessage(messageId: string): Promise<void> {
  const path = `contactMessages/${messageId}`;
  try {
    await deleteDoc(doc(db, 'contactMessages', messageId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function adminListSubscriptionRequests(): Promise<SubscriptionRequest[]> {
  const path = 'subscriptionRequests';
  try {
    const snap = await getDocs(query(collection(db, path), orderBy('createdAt', 'desc'), limit(100)));
    return snap.docs.map((d) => d.data() as SubscriptionRequest);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function adminUpdateUserAccount(params: {
  user: UserAccount;
  creditsDelta: number;
  newPlanId: PlanId;
  newStatus: 'active' | 'suspended';
  newRole: 'user' | 'admin';
}): Promise<void> {
  const path = `users/${params.user.uid}`;
  try {
    const batch = writeBatch(db);
    const nextCredits = Math.max(0, Math.min(10_000_000, Math.round(params.user.credits + params.creditsDelta)));
    batch.update(doc(db, 'users', params.user.uid), {
      credits: nextCredits,
      planId: params.newPlanId,
      status: params.newStatus,
      role: params.newRole,
      updatedAt: serverTimestamp(),
    });

    if (params.creditsDelta !== 0) {
      const txId = crypto.randomUUID();
      batch.set(doc(db, 'creditTransactions', txId), {
        id: txId,
        userId: params.user.uid,
        amount: Math.round(params.creditsDelta),
        type: 'grant',
        description:
          params.creditsDelta > 0
            ? `Admin credit grant (+${params.creditsDelta})`
            : `Admin credit adjustment (${params.creditsDelta})`,
        toolId: 'admin',
        requestId: txId,
        createdAt: serverTimestamp(),
      });
    }

    if (params.newRole === 'admin') {
      batch.set(doc(db, 'admins', params.user.uid), {
        uid: params.user.uid,
        email: params.user.email,
        createdAt: serverTimestamp(),
      });
    } else if (params.user.email.toLowerCase() !== BOOTSTRAPPED_ADMIN_EMAIL) {
      batch.delete(doc(db, 'admins', params.user.uid));
    }

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function adminResolveSubscriptionRequest(params: {
  request: SubscriptionRequest;
  decision: 'approved' | 'declined';
  planMonthlyCredits: number;
}): Promise<void> {
  const path = `subscriptionRequests/${params.request.id}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'subscriptionRequests', params.request.id), {
      status: params.decision,
      updatedAt: serverTimestamp(),
    });

    if (params.decision === 'approved') {
      const userRef = doc(db, 'users', params.request.userId);
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        const userData = userSnap.data() as UserAccount;
        const addedCredits = params.planMonthlyCredits;
        batch.update(userRef, {
          planId: params.request.requestedPlanId,
          credits: userData.credits + addedCredits,
          updatedAt: serverTimestamp(),
        });
        const txId = crypto.randomUUID();
        batch.set(doc(db, 'creditTransactions', txId), {
          id: txId,
          userId: params.request.userId,
          amount: addedCredits,
          type: 'plan_change',
          description: `Upgraded to ${params.request.requestedPlanId.toUpperCase()} plan`,
          toolId: 'subscription',
          requestId: txId,
          createdAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function adminSaveToolConfig(config: ToolConfigOverride): Promise<void> {
  const path = `toolConfigs/${config.id}`;
  try {
    await setDoc(doc(db, 'toolConfigs', config.id), {
      id: config.id,
      enabled: config.enabled,
      creditCost: Math.max(1, Math.min(100, Math.round(config.creditCost))),
      featured: config.featured,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function adminSaveSubscriptionPlan(plan: SubscriptionPlan): Promise<void> {
  const path = `subscriptionPlans/${plan.id}`;
  try {
    await setDoc(doc(db, 'subscriptionPlans', plan.id), {
      id: plan.id,
      name: plan.name.trim().slice(0, 60),
      tagline: plan.tagline.trim().slice(0, 140),
      monthlyPrice: Number(plan.monthlyPrice),
      annualPrice: Number(plan.annualPrice),
      monthlyCredits: Math.round(Number(plan.monthlyCredits)),
      features: plan.features.map((f) => f.trim().slice(0, 160)).filter(Boolean).slice(0, 15),
      isPopular: Boolean(plan.isPopular),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function adminSaveSiteContent(content: SiteContentConfig): Promise<void> {
  const path = 'siteContent/main';
  try {
    await setDoc(doc(db, 'siteContent', 'main'), {
      id: 'main',
      heroHeadline: content.heroHeadline.trim().slice(0, 200),
      heroSubheadline: content.heroSubheadline.trim().slice(0, 500),
      ctaPrimaryText: content.ctaPrimaryText.trim().slice(0, 60),
      ctaSecondaryText: content.ctaSecondaryText.trim().slice(0, 60),
      supportEmail: content.supportEmail.trim().slice(0, 160),
      companyLocation: content.companyLocation.trim().slice(0, 160),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function getAiUsageMode(): Promise<AIUsageMode> {
  const path = 'systemSettings/aiUsage';
  try {
    const snap = await getDoc(doc(db, 'systemSettings', 'aiUsage'));
    if (!snap.exists()) return 'unlimited';
    const data = snap.data() as { aiUsageMode?: string };
    return data.aiUsageMode === 'credits' ? 'credits' : 'unlimited';
  } catch {
    return 'unlimited';
  }
}

export async function adminSetAiUsageMode(aiUsageMode: AIUsageMode): Promise<void> {
  const path = 'systemSettings/aiUsage';
  try {
    await setDoc(doc(db, 'systemSettings', 'aiUsage'), {
      id: 'aiUsage',
      aiUsageMode,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function getFreshIdToken(): Promise<string> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('You must be signed in to perform this action.');
  }
  return user.getIdToken();
}
