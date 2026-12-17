import {
  AlertTriangle,
  BookmarkPlus,
  Copy,
  Loader2,
  MessageSquare,
  Plus,
  Send,
  Trash2,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { MarkdownRenderer } from '../components/MarkdownRenderer.tsx';
import { useApp } from '../context/AppContext.tsx';
import {
  createChatSession,
  deleteChatSession,
  getFreshIdToken,
  listChatMessages,
  listChatSessions,
  saveChatExchange,
  saveDocument,
} from '../lib/firestoreService.ts';
import type { ChatMessage, ChatSession } from '../shared/types.ts';

export function AIChatPage() {
  const { userAccount, isUnlimitedMode, geminiConfigured, showToast } = useApp();
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!userAccount?.uid) return;
    setLoadingSessions(true);
    listChatSessions(userAccount.uid)
      .then((list) => {
        setSessions(list);
        if (list.length > 0) {
          setActiveSessionId(list[0].id);
        }
      })
      .finally(() => setLoadingSessions(false));
  }, [userAccount?.uid]);

  useEffect(() => {
    if (!activeSessionId) {
      setMessages([]);
      return;
    }
    listChatMessages(activeSessionId).then(setMessages);
  }, [activeSessionId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, sending]);

  if (!userAccount) return null;

  const handleNewChat = async () => {
    try {
      const created = await createChatSession(userAccount.uid, 'New Strategy Chat');
      setSessions((prev) => [created, ...prev]);
      setActiveSessionId(created.id);
      setMessages([]);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to create chat session.');
    }
  };

  const handleDeleteSession = async (sessionId: string) => {
    try {
      await deleteChatSession(sessionId);
      const remaining = sessions.filter((s) => s.id !== sessionId);
      setSessions(remaining);
      if (activeSessionId === sessionId) {
        setActiveSessionId(remaining[0]?.id ?? null);
      }
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to delete thread.');
    }
  };

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || sending) return;

    if (!isUnlimitedMode && userAccount.credits < 1) {
      showToast('error', 'Insufficient credits. AI Chat requires 1 credit per reply.');
      return;
    }

    setSending(true);
    try {
      let targetSessionId = activeSessionId;
      let isFirstMessage = false;
      if (!targetSessionId) {
        const created = await createChatSession(userAccount.uid, trimmed.slice(0, 60));
        setSessions((prev) => [created, ...prev]);
        targetSessionId = created.id;
        setActiveSessionId(created.id);
        isFirstMessage = true;
      } else if (messages.length === 0) {
        isFirstMessage = true;
      }

      const optimisticUser: ChatMessage = {
        id: crypto.randomUUID(),
        sessionId: targetSessionId,
        userId: userAccount.uid,
        role: 'user',
        text: trimmed,
      };
      setMessages((prev) => [...prev, optimisticUser]);
      setInput('');

      const idToken = await getFreshIdToken();
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          message: trimmed,
          history: messages.map((m) => ({ role: m.role, text: m.text })),
          requestId: crypto.randomUUID(),
        }),
      });

      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        throw new Error(data.error || 'AI Chat failed.');
      }

      const assistantMsg: ChatMessage = {
        id: crypto.randomUUID(),
        sessionId: targetSessionId,
        userId: userAccount.uid,
        role: 'assistant',
        text: data.reply,
      };
      setMessages((prev) => [...prev, assistantMsg]);

      const nextTitle = isFirstMessage ? trimmed.slice(0, 60) : undefined;
      await saveChatExchange({
        sessionId: targetSessionId,
        userId: userAccount.uid,
        userText: trimmed,
        assistantText: data.reply,
        updateTitle: nextTitle,
      });

      if (nextTitle) {
        setSessions((prev) =>
          prev.map((s) => (s.id === targetSessionId ? { ...s, title: nextTitle } : s))
        );
      }
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSending(false);
    }
  };

  const handleSaveReply = async (text: string) => {
    try {
      await saveDocument({
        userId: userAccount.uid,
        title: `AI Chat Draft — ${text.slice(0, 45).replace(/\n/g, ' ')}`,
        content: text,
        toolId: 'ai-chatbot',
        toolName: 'AI Chat Assistant',
        category: 'AI Writing Tools',
      });
      showToast('success', 'Reply saved to My Documents.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not save document.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">AI Chat Assistant</h1>
          <p className="text-sm text-slate-600">
            {isUnlimitedMode
              ? 'Brainstorm campaigns, refine copy, and iterate interactively with Unlimited AI Access.'
              : 'Brainstorm campaigns, refine copy, and iterate interactively (1 credit per reply).'}
          </p>
        </div>
        <button
          type="button"
          onClick={handleNewChat}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 cursor-pointer self-start"
        >
          <Plus className="w-4 h-4" />
          New Chat
        </button>
      </div>

      {geminiConfigured === false && (
        <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-lg flex items-center gap-2.5 text-xs text-amber-900">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>GEMINI_API_KEY is not configured on the server. Add your key in Settings &gt; Secrets.</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-[560px]">
        {/* Threads Sidebar */}
        <div className="lg:col-span-3 bg-white border border-slate-200 rounded-xl p-3 flex flex-col">
          <div className="text-xs font-semibold text-slate-500 px-2 py-1.5">Conversations</div>
          <div className="flex-1 overflow-y-auto space-y-1 mt-1">
            {loadingSessions ? (
              <div className="p-3 text-xs text-slate-400">Loading threads...</div>
            ) : sessions.length === 0 ? (
              <div className="p-3 text-xs text-slate-500">Start typing below to begin a chat.</div>
            ) : (
              sessions.map((s) => (
                <div
                  key={s.id}
                  className={`group flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs cursor-pointer ${
                    activeSessionId === s.id
                      ? 'bg-indigo-50 text-indigo-800 font-semibold'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveSessionId(s.id)}
                    className="flex-1 text-left truncate cursor-pointer"
                  >
                    {s.title}
                  </button>
                  <button
                    type="button"
                    aria-label="Delete thread"
                    onClick={() => handleDeleteSession(s.id)}
                    className="opacity-60 hover:opacity-100 text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Chat Area */}
        <div className="lg:col-span-9 bg-white border border-slate-200 rounded-xl flex flex-col h-[580px]">
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-4">
                <MessageSquare className="w-8 h-8 text-slate-300 mb-3" />
                <p className="text-sm font-medium text-slate-800">Ask WriteGenius AI anything</p>
                <p className="text-xs text-slate-500 mt-1 max-w-md">
                  Draft product launches, outline blog clusters, rewrite landing copy, or brainstorm ad angles in a persistent thread.
                </p>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-xl px-4 py-3 ${
                      msg.role === 'user'
                        ? 'bg-slate-900 text-white text-sm leading-relaxed'
                        : 'bg-slate-50 border border-slate-200 text-slate-800'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <p className="whitespace-pre-wrap">{msg.text}</p>
                    ) : (
                      <div>
                        <MarkdownRenderer content={msg.text} />
                        <div className="mt-3 pt-2 border-t border-slate-200/80 flex items-center gap-3 text-xs text-slate-500">
                          <button
                            type="button"
                            onClick={() => {
                              void navigator.clipboard.writeText(msg.text);
                              showToast('info', 'Copied to clipboard.');
                            }}
                            className="inline-flex items-center gap-1 hover:text-slate-800 cursor-pointer"
                          >
                            <Copy className="w-3 h-3" />
                            Copy
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveReply(msg.text)}
                            className="inline-flex items-center gap-1 hover:text-indigo-700 cursor-pointer"
                          >
                            <BookmarkPlus className="w-3 h-3" />
                            Save to Documents
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
            {sending && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                Thinking...
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form onSubmit={handleSend} className="p-3.5 border-t border-slate-200 flex items-center gap-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask for copy ideas, outlines, or rewrites..."
              className="flex-1 px-4 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              Send
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
