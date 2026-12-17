export type ToolCategory =
  | 'AI Writing Tools'
  | 'SEO Tools'
  | 'Marketing Tools'
  | 'Social Media Tools'
  | 'E-commerce Tools'
  | 'Creative Tools';

export interface ToolField {
  name: string;
  label: string;
  type: 'text' | 'textarea' | 'select';
  placeholder?: string;
  required?: boolean;
  options?: string[];
  defaultValue?: string;
}

export interface AIToolDefinition {
  id: string;
  name: string;
  description: string;
  category: ToolCategory;
  iconName: string;
  defaultCreditCost: number;
  featured: boolean;
  fields: ToolField[];
  systemInstruction: string;
}

export interface ToolConfigOverride {
  id: string;
  enabled: boolean;
  creditCost: number;
  featured: boolean;
  updatedAt?: unknown;
}

export interface ResolvedAITool extends AIToolDefinition {
  enabled: boolean;
  creditCost: number;
}

export type AIUsageMode = 'unlimited' | 'credits';

export interface SystemUsageSettings {
  id: string;
  aiUsageMode: AIUsageMode;
  updatedAt?: unknown;
}

export type PlanId = 'free' | 'pro' | 'business';

export interface SubscriptionPlan {
  id: PlanId;
  name: string;
  tagline: string;
  monthlyPrice: number;
  annualPrice: number;
  monthlyCredits: number;
  features: string[];
  isPopular: boolean;
  updatedAt?: unknown;
}

export interface SiteContentConfig {
  id: string;
  heroHeadline: string;
  heroSubheadline: string;
  ctaPrimaryText: string;
  ctaSecondaryText: string;
  supportEmail: string;
  companyLocation: string;
  updatedAt?: unknown;
}

export interface UserAccount {
  uid: string;
  email: string;
  displayName: string;
  company: string;
  bio: string;
  planId: PlanId;
  role: 'user' | 'admin';
  status: 'active' | 'suspended';
  credits: number;
  totalGenerations: number;
  favoriteToolIds: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SavedDocument {
  id: string;
  userId: string;
  title: string;
  content: string;
  toolId: string;
  toolName: string;
  category: string;
  wordCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface GenerationHistoryItem {
  id: string;
  userId: string;
  toolId: string;
  toolName: string;
  category: string;
  inputsSummary: string;
  output: string;
  creditsUsed: number;
  requestId: string;
  createdAt?: unknown;
}

export interface CreditTransaction {
  id: string;
  userId: string;
  amount: number;
  type: 'usage' | 'grant' | 'signup_bonus' | 'plan_change';
  description: string;
  toolId: string;
  requestId: string;
  createdAt?: unknown;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'new' | 'reviewed' | 'resolved';
  createdAt?: unknown;
}

export interface SubscriptionRequest {
  id: string;
  userId: string;
  userEmail: string;
  requestedPlanId: 'pro' | 'business';
  billingCycle: 'monthly' | 'annual';
  status: 'pending' | 'approved' | 'declined';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChatSession {
  id: string;
  userId: string;
  title: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChatMessage {
  id: string;
  sessionId: string;
  userId: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt?: unknown;
}
