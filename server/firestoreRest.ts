import fs from 'fs';
import path from 'path';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';

interface FirebaseAppletConfig {
  projectId: string;
  firestoreDatabaseId: string;
}

function loadFirebaseConfig(): FirebaseAppletConfig {
  const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  const raw = fs.readFileSync(configPath, 'utf-8');
  const parsed = JSON.parse(raw) as FirebaseAppletConfig;
  if (!parsed.projectId || parsed.projectId === 'remixed-project-id') {
    throw new Error('Firebase is not configured in firebase-applet-config.json');
  }
  return parsed;
}

const firebaseConfig = loadFirebaseConfig();

const adminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: firebaseConfig.projectId });

const adminAuth = getAuth(adminApp);

export async function verifyUserToken(idToken: string): Promise<DecodedIdToken> {
  return adminAuth.verifyIdToken(idToken);
}

const BASE_DOC_PATH = `projects/${firebaseConfig.projectId}/databases/${firebaseConfig.firestoreDatabaseId}/documents`;
const FIRESTORE_BASE_URL = `https://firestore.googleapis.com/v1/${BASE_DOC_PATH}`;

interface FirestoreValue {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  timestampValue?: string;
  arrayValue?: { values?: FirestoreValue[] };
  mapValue?: { fields?: Record<string, FirestoreValue> };
  nullValue?: null;
}

interface FirestoreDocument {
  name: string;
  fields?: Record<string, FirestoreValue>;
  createTime?: string;
  updateTime?: string;
}

function decodeValue(val?: FirestoreValue): unknown {
  if (!val) return undefined;
  if ('stringValue' in val) return val.stringValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('booleanValue' in val) return Boolean(val.booleanValue);
  if ('timestampValue' in val) return val.timestampValue;
  if ('nullValue' in val) return null;
  if ('arrayValue' in val) {
    return (val.arrayValue?.values ?? []).map((v) => decodeValue(v));
  }
  if ('mapValue' in val) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val.mapValue?.fields ?? {})) {
      out[k] = decodeValue(v);
    }
    return out;
  }
  return undefined;
}

function decodeDoc(doc: FirestoreDocument): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(doc.fields ?? {})) {
    out[k] = decodeValue(v);
  }
  return out;
}

export async function getToolConfigOverride(
  toolId: string
): Promise<{ enabled: boolean; creditCost: number; featured: boolean } | null> {
  const res = await fetch(`${FIRESTORE_BASE_URL}/toolConfigs/${encodeURIComponent(toolId)}`);
  if (res.status === 404) return null;
  if (!res.ok) return null;
  const doc = (await res.json()) as FirestoreDocument;
  const decoded = decodeDoc(doc);
  return {
    enabled: Boolean(decoded.enabled ?? true),
    creditCost: Number(decoded.creditCost ?? 1),
    featured: Boolean(decoded.featured ?? false),
  };
}

export async function getUserAccountWithToken(
  uid: string,
  idToken: string
): Promise<{
  data: Record<string, unknown>;
  updateTime: string;
}> {
  const res = await fetch(`${FIRESTORE_BASE_URL}/users/${encodeURIComponent(uid)}`, {
    headers: { Authorization: `Bearer ${idToken}` },
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Unable to load user profile (${res.status}): ${body}`);
  }
  const doc = (await res.json()) as FirestoreDocument;
  if (!doc.updateTime) {
    throw new Error('Missing updateTime on user profile');
  }
  return {
    data: decodeDoc(doc),
    updateTime: doc.updateTime,
  };
}

export async function commitUsageLedger(params: {
  idToken: string;
  uid: string;
  userUpdateTime: string;
  newCredits: number;
  newTotalGenerations: number;
  historyId: string;
  transactionId: string;
  toolId: string;
  toolName: string;
  category: string;
  inputsSummary: string;
  output: string;
  creditsUsed: number;
  requestId: string;
  txDescription: string;
  recordHistory: boolean;
}): Promise<void> {
  const writes: unknown[] = [
    {
      update: {
        name: `${BASE_DOC_PATH}/users/${params.uid}`,
        fields: {
          credits: { integerValue: String(params.newCredits) },
          totalGenerations: { integerValue: String(params.newTotalGenerations) },
        },
      },
      updateMask: {
        fieldPaths: ['credits', 'totalGenerations'],
      },
      updateTransforms: [
        {
          fieldPath: 'updatedAt',
          setToServerValue: 'REQUEST_TIME',
        },
      ],
      currentDocument: {
        updateTime: params.userUpdateTime,
      },
    },
    {
      update: {
        name: `${BASE_DOC_PATH}/creditTransactions/${params.transactionId}`,
        fields: {
          id: { stringValue: params.transactionId },
          userId: { stringValue: params.uid },
          amount: { integerValue: String(-params.creditsUsed) },
          type: { stringValue: 'usage' },
          description: { stringValue: params.txDescription.slice(0, 240) },
          toolId: { stringValue: params.toolId.slice(0, 80) },
          requestId: { stringValue: params.requestId },
        },
      },
      updateTransforms: [
        {
          fieldPath: 'createdAt',
          setToServerValue: 'REQUEST_TIME',
        },
      ],
      currentDocument: {
        exists: false,
      },
    },
  ];

  if (params.recordHistory) {
    writes.push({
      update: {
        name: `${BASE_DOC_PATH}/generationHistory/${params.historyId}`,
        fields: {
          id: { stringValue: params.historyId },
          userId: { stringValue: params.uid },
          toolId: { stringValue: params.toolId.slice(0, 80) },
          toolName: { stringValue: params.toolName.slice(0, 100) },
          category: { stringValue: params.category.slice(0, 60) },
          inputsSummary: { stringValue: params.inputsSummary.slice(0, 2000) },
          output: { stringValue: params.output.slice(0, 100000) },
          creditsUsed: { integerValue: String(params.creditsUsed) },
          requestId: { stringValue: params.requestId },
        },
      },
      updateTransforms: [
        {
          fieldPath: 'createdAt',
          setToServerValue: 'REQUEST_TIME',
        },
      ],
      currentDocument: {
        exists: false,
      },
    });
  }

  const res = await fetch(`${FIRESTORE_BASE_URL}:commit`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${params.idToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ writes }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to commit credit usage (${res.status}): ${errText}`);
  }
}

export async function getSystemAiUsageMode(): Promise<'unlimited' | 'credits'> {
  try {
    const res = await fetch(`${FIRESTORE_BASE_URL}/systemSettings/aiUsage`);
    if (!res.ok) return 'unlimited';
    const doc = (await res.json()) as FirestoreDocument;
    const decoded = decodeDoc(doc);
    return decoded.aiUsageMode === 'credits' ? 'credits' : 'unlimited';
  } catch {
    return 'unlimited';
  }
}

export async function commitUnlimitedGeneration(params: {
  idToken: string;
  uid: string;
  userUpdateTime: string;
  newTotalGenerations: number;
  historyId: string;
  toolId: string;
  toolName: string;
  category: string;
  inputsSummary: string;
  output: string;
  requestId: string;
  recordHistory: boolean;
}): Promise<void> {
  const writes: unknown[] = [
    {
      update: {
        name: `${BASE_DOC_PATH}/users/${params.uid}`,
        fields: {
          totalGenerations: { integerValue: String(params.newTotalGenerations) },
        },
      },
      updateMask: {
        fieldPaths: ['totalGenerations'],
      },
      updateTransforms: [
        {
          fieldPath: 'updatedAt',
          setToServerValue: 'REQUEST_TIME',
        },
      ],
      currentDocument: {
        updateTime: params.userUpdateTime,
      },
    },
  ];

  if (params.recordHistory) {
    writes.push({
      update: {
        name: `${BASE_DOC_PATH}/generationHistory/${params.historyId}`,
        fields: {
          id: { stringValue: params.historyId },
          userId: { stringValue: params.uid },
          toolId: { stringValue: params.toolId.slice(0, 80) },
          toolName: { stringValue: params.toolName.slice(0, 100) },
          category: { stringValue: params.category.slice(0, 60) },
          inputsSummary: { stringValue: params.inputsSummary.slice(0, 2000) },
          output: { stringValue: params.output.slice(0, 100000) },
          creditsUsed: { integerValue: '0' },
          requestId: { stringValue: params.requestId },
        },
      },
      updateTransforms: [
        {
          fieldPath: 'createdAt',
          setToServerValue: 'REQUEST_TIME',
        },
      ],
      currentDocument: {
        exists: false,
      },
    });
  }

  const res = await fetch(`${FIRESTORE_BASE_URL}:commit`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${params.idToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ writes }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to record generation (${res.status}): ${errText}`);
  }
}
