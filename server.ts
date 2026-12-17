import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { getToolById } from './src/shared/tools.ts';
import {
  GeminiConfigError,
  GeminiUpstreamError,
  generateChatReply,
  generateToolContent,
  isGeminiConfigured,
  type ChatHistoryTurn,
} from './server/geminiService.ts';
import {
  commitUnlimitedGeneration,
  commitUsageLedger,
  getSystemAiUsageMode,
  getToolConfigOverride,
  getUserAccountWithToken,
  verifyUserToken,
} from './server/firestoreRest.ts';

const PORT = 3000;
const ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

// In-memory rate limit & request idempotency protections
const rateLimitMap = new Map<string, number[]>();
const idempotencyCache = new Map<string, { expiresAt: number; payload: unknown }>();
const inFlightRequests = new Set<string>();

function checkRateLimit(uid: string, limit = 25, windowMs = 60_000): boolean {
  const now = Date.now();
  const timestamps = (rateLimitMap.get(uid) ?? []).filter((t) => now - t < windowMs);
  if (timestamps.length >= limit) {
    rateLimitMap.set(uid, timestamps);
    return false;
  }
  timestamps.push(now);
  rateLimitMap.set(uid, timestamps);
  return true;
}

function getBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice('Bearer '.length).trim();
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '512kb' }));

  // Health check
  app.get('/api/health', async (_req: Request, res: Response) => {
    const aiUsageMode = await getSystemAiUsageMode();
    res.json({
      ok: true,
      geminiConfigured: isGeminiConfigured(),
      aiUsageMode,
    });
  });

  // AI Tool Content Generation Endpoint (Authenticated + Credit Verified + Idempotent)
  app.post('/api/ai/generate', async (req: Request, res: Response) => {
    const idToken = getBearerToken(req);
    if (!idToken) {
      res.status(401).json({ error: 'Authentication required. Please sign in to generate content.' });
      return;
    }

    let uid = '';
    try {
      const decoded = await verifyUserToken(idToken);
      if (!decoded.email_verified) {
        res.status(403).json({
          error: 'Please verify your email address before generating content.',
          code: 'EMAIL_NOT_VERIFIED',
        });
        return;
      }
      uid = decoded.uid;
    } catch {
      res.status(401).json({ error: 'Invalid or expired session token. Please sign in again.' });
      return;
    }

    if (!checkRateLimit(uid)) {
      res.status(429).json({ error: 'Too many generation requests. Please wait a minute and try again.' });
      return;
    }

    const { toolId, inputs, requestId } = req.body as {
      toolId?: unknown;
      inputs?: unknown;
      requestId?: unknown;
    };

    if (typeof toolId !== 'string' || !ID_REGEX.test(toolId)) {
      res.status(400).json({ error: 'Invalid tool identifier.' });
      return;
    }

    const tool = getToolById(toolId);
    if (!tool) {
      res.status(404).json({ error: 'Requested AI tool does not exist.' });
      return;
    }

    const safeRequestId =
      typeof requestId === 'string' && ID_REGEX.test(requestId) ? requestId : crypto.randomUUID();
    const idempKey = `${uid}:${safeRequestId}`;

    const cached = idempotencyCache.get(idempKey);
    if (cached && cached.expiresAt > Date.now()) {
      res.json(cached.payload);
      return;
    }

    if (inFlightRequests.has(idempKey)) {
      res.status(409).json({ error: 'A generation with this request ID is already in progress.' });
      return;
    }

    if (!inputs || typeof inputs !== 'object' || Array.isArray(inputs)) {
      res.status(400).json({ error: 'Tool inputs must be provided as an object.' });
      return;
    }

    const inputMap = inputs as Record<string, unknown>;
    const sanitizedLines: string[] = [];
    for (const field of tool.fields) {
      const rawVal = inputMap[field.name];
      const strVal = typeof rawVal === 'string' ? rawVal.trim() : '';
      if (field.required && !strVal) {
        res.status(400).json({ error: `Field "${field.label}" is required.` });
        return;
      }
      if (strVal.length > 6000) {
        res.status(400).json({ error: `Field "${field.label}" exceeds maximum length (6000 chars).` });
        return;
      }
      if (strVal) {
        sanitizedLines.push(`${field.label}: ${strVal}`);
      }
    }

    if (!isGeminiConfigured()) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured on the server. Add your Gemini API key in Settings > Secrets to enable AI generation.',
        code: 'GEMINI_NOT_CONFIGURED',
      });
      return;
    }

    inFlightRequests.add(idempKey);
    try {
      const [override, usageMode, userRecord] = await Promise.all([
        getToolConfigOverride(tool.id),
        getSystemAiUsageMode(),
        getUserAccountWithToken(uid, idToken),
      ]);

      if (override && !override.enabled) {
        res.status(403).json({ error: `${tool.name} is currently disabled by an administrator.` });
        return;
      }

      const userStatus = String(userRecord.data.status ?? 'active');
      if (userStatus === 'suspended') {
        res.status(403).json({ error: 'Your account is suspended. Please contact support.' });
        return;
      }

      const currentCredits = Number(userRecord.data.credits ?? 0);
      const currentTotalGenerations = Number(userRecord.data.totalGenerations ?? 0);
      const creditCost =
        usageMode === 'credits'
          ? override
            ? Math.max(1, Math.round(override.creditCost))
            : tool.defaultCreditCost
          : 0;

      if (usageMode === 'credits' && currentCredits < creditCost) {
        res.status(402).json({
          error: `Insufficient credits. This tool requires ${creditCost} credits, and you have ${currentCredits} remaining.`,
          code: 'INSUFFICIENT_CREDITS',
          creditsRemaining: currentCredits,
          creditCost,
        });
        return;
      }

      const formattedInput = sanitizedLines.join('\n');
      const output = await generateToolContent({
        toolName: tool.name,
        systemInstruction: tool.systemInstruction,
        formattedInput,
      });

      const newTotalGenerations = currentTotalGenerations + 1;
      const historyId = crypto.randomUUID();
      const transactionId = crypto.randomUUID();
      let newCredits = currentCredits;

      if (usageMode === 'credits') {
        newCredits = currentCredits - creditCost;
        await commitUsageLedger({
          idToken,
          uid,
          userUpdateTime: userRecord.updateTime,
          newCredits,
          newTotalGenerations,
          historyId,
          transactionId,
          toolId: tool.id,
          toolName: tool.name,
          category: tool.category,
          inputsSummary: formattedInput,
          output,
          creditsUsed: creditCost,
          requestId: safeRequestId,
          txDescription: `Generated with ${tool.name}`,
          recordHistory: true,
        });
      } else {
        await commitUnlimitedGeneration({
          idToken,
          uid,
          userUpdateTime: userRecord.updateTime,
          newTotalGenerations,
          historyId,
          toolId: tool.id,
          toolName: tool.name,
          category: tool.category,
          inputsSummary: formattedInput,
          output,
          requestId: safeRequestId,
          recordHistory: true,
        });
      }

      const responsePayload = {
        output,
        unlimited: usageMode === 'unlimited',
        creditsUsed: creditCost,
        creditsRemaining: newCredits,
        totalGenerations: newTotalGenerations,
        historyId,
        transactionId: usageMode === 'credits' ? transactionId : null,
        requestId: safeRequestId,
      };

      idempotencyCache.set(idempKey, {
        expiresAt: Date.now() + 10 * 60_000,
        payload: responsePayload,
      });

      res.json(responsePayload);
    } catch (err) {
      if (err instanceof GeminiConfigError) {
        res.status(503).json({ error: err.message, code: 'GEMINI_NOT_CONFIGURED' });
        return;
      }
      if (err instanceof GeminiUpstreamError) {
        res.status(err.status).json({ error: err.message });
        return;
      }
      const message = err instanceof Error ? err.message : 'Generation failed.';
      res.status(500).json({ error: message });
    } finally {
      inFlightRequests.delete(idempKey);
    }
  });

  // AI Chatbot Endpoint (Authenticated + 1 Credit per turn + Idempotent)
  app.post('/api/ai/chat', async (req: Request, res: Response) => {
    const idToken = getBearerToken(req);
    if (!idToken) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    let uid = '';
    try {
      const decoded = await verifyUserToken(idToken);
      if (!decoded.email_verified) {
        res.status(403).json({ error: 'Please verify your email address before using AI Chat.' });
        return;
      }
      uid = decoded.uid;
    } catch {
      res.status(401).json({ error: 'Invalid or expired session token.' });
      return;
    }

    if (!checkRateLimit(uid)) {
      res.status(429).json({ error: 'Too many chat messages. Please wait a minute.' });
      return;
    }

    const { message, history, requestId } = req.body as {
      message?: unknown;
      history?: unknown;
      requestId?: unknown;
    };

    if (typeof message !== 'string' || !message.trim() || message.trim().length > 6000) {
      res.status(400).json({ error: 'Message must be between 1 and 6000 characters.' });
      return;
    }

    const safeRequestId =
      typeof requestId === 'string' && ID_REGEX.test(requestId) ? requestId : crypto.randomUUID();
    const idempKey = `${uid}:chat:${safeRequestId}`;
    const cached = idempotencyCache.get(idempKey);
    if (cached && cached.expiresAt > Date.now()) {
      res.json(cached.payload);
      return;
    }

    if (inFlightRequests.has(idempKey)) {
      res.status(409).json({ error: 'Message already processing.' });
      return;
    }

    if (!isGeminiConfigured()) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured on the server. Add your Gemini API key in Settings > Secrets to enable AI Chat.',
        code: 'GEMINI_NOT_CONFIGURED',
      });
      return;
    }

    const safeHistory: ChatHistoryTurn[] = Array.isArray(history)
      ? history
          .filter(
            (h): h is ChatHistoryTurn =>
              Boolean(h) &&
              typeof h === 'object' &&
              ((h as ChatHistoryTurn).role === 'user' || (h as ChatHistoryTurn).role === 'assistant') &&
              typeof (h as ChatHistoryTurn).text === 'string'
          )
          .slice(-12)
      : [];

    inFlightRequests.add(idempKey);
    try {
      const [chatOverride, usageMode, userRecord] = await Promise.all([
        getToolConfigOverride('ai-chatbot'),
        getSystemAiUsageMode(),
        getUserAccountWithToken(uid, idToken),
      ]);

      if (chatOverride && !chatOverride.enabled) {
        res.status(403).json({ error: 'AI Chat Assistant is currently disabled by an administrator.' });
        return;
      }

      if (String(userRecord.data.status ?? 'active') === 'suspended') {
        res.status(403).json({ error: 'Your account is suspended.' });
        return;
      }

      const currentCredits = Number(userRecord.data.credits ?? 0);
      const currentTotalGenerations = Number(userRecord.data.totalGenerations ?? 0);
      const creditCost =
        usageMode === 'credits'
          ? chatOverride
            ? Math.max(1, Math.round(chatOverride.creditCost))
            : 1
          : 0;

      if (usageMode === 'credits' && currentCredits < creditCost) {
        res.status(402).json({
          error: `Insufficient credits. AI Chat requires ${creditCost} credit per reply.`,
          code: 'INSUFFICIENT_CREDITS',
          creditsRemaining: currentCredits,
          creditCost,
        });
        return;
      }

      const reply = await generateChatReply({
        history: safeHistory,
        message: message.trim(),
      });

      const newTotalGenerations = currentTotalGenerations + 1;
      const historyId = crypto.randomUUID();
      const transactionId = crypto.randomUUID();
      let newCredits = currentCredits;

      if (usageMode === 'credits') {
        newCredits = currentCredits - creditCost;
        await commitUsageLedger({
          idToken,
          uid,
          userUpdateTime: userRecord.updateTime,
          newCredits,
          newTotalGenerations,
          historyId,
          transactionId,
          toolId: 'ai-chatbot',
          toolName: 'AI Chat Assistant',
          category: 'AI Writing Tools',
          inputsSummary: message.trim().slice(0, 500),
          output: reply,
          creditsUsed: creditCost,
          requestId: safeRequestId,
          txDescription: 'AI Chat Assistant reply',
          recordHistory: false,
        });
      } else {
        await commitUnlimitedGeneration({
          idToken,
          uid,
          userUpdateTime: userRecord.updateTime,
          newTotalGenerations,
          historyId,
          toolId: 'ai-chatbot',
          toolName: 'AI Chat Assistant',
          category: 'AI Writing Tools',
          inputsSummary: message.trim().slice(0, 500),
          output: reply,
          requestId: safeRequestId,
          recordHistory: false,
        });
      }

      const payload = {
        reply,
        unlimited: usageMode === 'unlimited',
        creditsUsed: creditCost,
        creditsRemaining: newCredits,
        totalGenerations: newTotalGenerations,
        requestId: safeRequestId,
      };
      idempotencyCache.set(idempKey, {
        expiresAt: Date.now() + 10 * 60_000,
        payload,
      });

      res.json(payload);
    } catch (err) {
      if (err instanceof GeminiConfigError) {
        res.status(503).json({ error: err.message, code: 'GEMINI_NOT_CONFIGURED' });
        return;
      }
      if (err instanceof GeminiUpstreamError) {
        res.status(err.status).json({ error: err.message });
        return;
      }
      const errMsg = err instanceof Error ? err.message : 'Chat failed.';
      res.status(500).json({ error: errMsg });
    } finally {
      inFlightRequests.delete(idempKey);
    }
  });

  // Mount Vite in dev, or serve dist in production
  if (process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(process.cwd(), 'dist'))) {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`WriteGenius AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
