import { GoogleGenAI } from '@google/genai';

export class GeminiConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GeminiConfigError';
  }
}

export class GeminiUpstreamError extends Error {
  status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.name = 'GeminiUpstreamError';
    this.status = status;
  }
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new GeminiConfigError(
      'GEMINI_API_KEY is not configured on the server. Add your Gemini API key in Settings > Secrets to enable AI generation.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

export function isGeminiConfigured(): boolean {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  return Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      // Do not retry auth/invalid/quota errors
      if (
        msg.includes('API_KEY_INVALID') ||
        msg.includes('PERMISSION_DENIED') ||
        msg.includes('403') ||
        msg.includes('400') ||
        msg.includes('RESOURCE_EXHAUSTED') ||
        msg.includes('429')
      ) {
        break;
      }
      if (attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 400 * Math.pow(2, attempt)));
      }
    }
  }
  throw lastError;
}

function mapGeminiError(err: unknown): never {
  if (err instanceof GeminiConfigError) {
    throw err;
  }
  const message = err instanceof Error ? err.message : String(err);
  if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED')) {
    throw new GeminiUpstreamError(
      'Your Gemini API key was rejected. Please verify GEMINI_API_KEY in Settings > Secrets.',
      503
    );
  }
  if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
    throw new GeminiUpstreamError(
      'Gemini API rate limit or quota reached. Please retry in a moment or check your API quota.',
      429
    );
  }
  throw new GeminiUpstreamError(`AI generation failed: ${message}`, 502);
}

export async function generateToolContent(params: {
  toolName: string;
  systemInstruction: string;
  formattedInput: string;
}): Promise<string> {
  const ai = getGeminiClient();
  try {
    const interaction = await withRetry(() =>
      ai.interactions.create({
        model: 'gemini-4-hydrogen',
        system_instruction: `${params.systemInstruction}\n\nRespond clearly in clean Markdown. Do not wrap the entire output in a markdown code block unless code is specifically requested.`,
        input: `Tool: ${params.toolName}\n\nUser Inputs:\n${params.formattedInput}`,
        store: false,
      })
    );
    const text = interaction.output_text?.trim();
    if (!text) {
      throw new GeminiUpstreamError('Gemini returned an empty response. Please try again.', 502);
    }
    return text;
  } catch (err) {
    return mapGeminiError(err);
  }
}

export interface ChatHistoryTurn {
  role: 'user' | 'assistant';
  text: string;
}

export async function generateChatReply(params: {
  history: ChatHistoryTurn[];
  message: string;
}): Promise<string> {
  const ai = getGeminiClient();
  const systemInstruction =
    'You are the WriteGenius AI Assistant—a sharp, practical editorial strategist, SEO specialist, and copywriter. Help users brainstorm ideas, refine drafts, structure campaigns, and write clear, persuasive content in Markdown.';

  const conversationTurns = [
    ...params.history.slice(-12).map((turn) => ({
      type: turn.role === 'user' ? ('user_input' as const) : ('model_output' as const),
      content: [{ type: 'text' as const, text: turn.text }],
    })),
    {
      type: 'user_input' as const,
      content: [{ type: 'text' as const, text: params.message }],
    },
  ];

  try {
    const interaction = await withRetry(() =>
      ai.interactions.create({
        model: 'gemini-4-hydrogen',
        system_instruction: systemInstruction,
        input: conversationTurns.length === 1 ? params.message : conversationTurns,
        store: false,
      })
    );
    const text = interaction.output_text?.trim();
    if (!text) {
      throw new GeminiUpstreamError('Gemini returned an empty response. Please try again.', 502);
    }
    return text;
  } catch (err) {
    return mapGeminiError(err);
  }
}
