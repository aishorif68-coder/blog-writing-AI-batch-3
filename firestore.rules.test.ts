// Security Rules Verification Specification for WriteGenius AI
// Verifies the Dirty Dozen adversarial payloads against firestore.rules expectations.

export interface SecurityTestCase {
  id: string;
  title: string;
  path: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  actor: 'unauthenticated' | 'user_u1' | 'user_u2' | 'admin';
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED' | 'ALLOW';
}

export const dirtyDozenTests: SecurityTestCase[] = [
  {
    id: 'DD-01',
    title: 'Reject self-granted credits and admin role on user signup',
    path: '/users/u1',
    operation: 'create',
    actor: 'user_u1',
    payload: { uid: 'u1', credits: 99999, planId: 'business', role: 'admin', status: 'active' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    title: 'Reject role escalation on user profile update',
    path: '/users/u1',
    operation: 'update',
    actor: 'user_u1',
    payload: { role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    title: 'Reject self-incrementing credits by non-admin',
    path: '/users/u1',
    operation: 'update',
    actor: 'user_u1',
    payload: { credits: 500 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    title: 'Reject cross-user PII profile read',
    path: '/users/u1',
    operation: 'get',
    actor: 'user_u2',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    title: 'Reject shadow ghost field on document creation',
    path: '/documents/doc1',
    operation: 'create',
    actor: 'user_u1',
    payload: { id: 'doc1', userId: 'u1', title: 'Test', content: 'Body', isAdminApproved: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    title: 'Reject oversized document ID poisoning',
    path: `/documents/${'a'.repeat(200)}`,
    operation: 'create',
    actor: 'user_u1',
    payload: { id: 'a'.repeat(200), userId: 'u1', title: 'Test', content: 'Body' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    title: 'Reject spoofed client timestamp',
    path: '/documents/doc2',
    operation: 'create',
    actor: 'user_u1',
    payload: { id: 'doc2', userId: 'u1', title: 'Test', content: 'Body', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    title: 'Reject cross-user document ownership spoofing',
    path: '/documents/doc3',
    operation: 'create',
    actor: 'user_u2',
    payload: { id: 'doc3', userId: 'u1', title: 'Hijack', content: 'Body' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    title: 'Reject forged positive credit grant transaction by user',
    path: '/creditTransactions/tx1',
    operation: 'create',
    actor: 'user_u1',
    payload: { id: 'tx1', userId: 'u1', amount: 1000, type: 'grant' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    title: 'Reject subscription plan price tampering by non-admin',
    path: '/subscriptionPlans/pro',
    operation: 'update',
    actor: 'user_u1',
    payload: { monthlyPrice: 0 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    title: 'Reject listing contact messages by non-admin',
    path: '/contactMessages',
    operation: 'list',
    actor: 'user_u1',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    title: 'Reject writing message into another user chat session',
    path: '/chatSessions/sess1/messages/msg1',
    operation: 'create',
    actor: 'user_u2',
    payload: { id: 'msg1', sessionId: 'sess1', userId: 'u2', role: 'user', text: 'Bypass' },
    expected: 'PERMISSION_DENIED',
  },
];
