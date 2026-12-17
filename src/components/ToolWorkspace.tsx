import {
  AlertTriangle,
  ArrowLeft,
  BookmarkPlus,
  Check,
  Copy,
  Download,
  Loader2,
  RotateCcw,
  Send,
  Star,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { MarkdownRenderer } from '../components/MarkdownRenderer.tsx';
import { ToolIcon } from '../components/ToolIcon.tsx';
import { useApp } from '../context/AppContext.tsx';
import {
  getFreshIdToken,
  saveDocument,
  toggleUserFavoriteTool,
} from '../lib/firestoreService.ts';

export function ToolWorkspace() {
  const {
    tools,
    selectedToolId,
    navigate,
    userAccount,
    isUnlimitedMode,
    showToast,
    geminiConfigured,
  } = useApp();

  const tool = useMemo(
    () => tools.find((t) => t.id === selectedToolId) ?? tools[0],
    [tools, selectedToolId]
  );

  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [output, setOutput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [savingDoc, setSavingDoc] = useState(false);
  const [savedDocSuccess, setSavedDocSuccess] = useState(false);

  useEffect(() => {
    if (!tool) return;
    const defaults: Record<string, string> = {};
    for (const field of tool.fields) {
      defaults[field.name] = field.defaultValue ?? (field.options?.[0] ?? '');
    }
    setFormValues(defaults);
    setOutput('');
    setError('');
    setSavedDocSuccess(false);
  }, [tool?.id]);

  if (!tool) return null;

  const isFavorite = (userAccount?.favoriteToolIds ?? []).includes(tool.id);
  const credits = userAccount?.credits ?? 0;

  const handleGenerate = async (e?: FormEvent) => {
    e?.preventDefault();
    if (loading) return;
    setError('');
    setSavedDocSuccess(false);

    if (!tool.enabled) {
      setError('This tool is currently disabled by an administrator.');
      return;
    }

    if (!isUnlimitedMode && credits < tool.creditCost) {
      setError(
        `Insufficient credits. You have ${credits} credits remaining, and this tool requires ${tool.creditCost}.`
      );
      return;
    }

    for (const field of tool.fields) {
      if (field.required && !(formValues[field.name] ?? '').trim()) {
        setError(`Please complete "${field.label}".`);
        return;
      }
    }

    setLoading(true);
    try {
      const idToken = await getFreshIdToken();
      const requestId = crypto.randomUUID();
      const res = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          toolId: tool.id,
          inputs: formValues,
          requestId,
        }),
      });

      const data = (await res.json()) as {
        output?: string;
        error?: string;
        creditsUsed?: number;
        creditsRemaining?: number;
      };

      if (!res.ok) {
        throw new Error(data.error || 'Generation failed.');
      }

      setOutput(data.output || '');
      showToast(
        'success',
        isUnlimitedMode
          ? `Generated with ${tool.name}.`
          : `Generated with ${tool.name} (-${data.creditsUsed ?? tool.creditCost} credits).`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to generate content.';
      setError(msg);
      showToast('error', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!output) return;
    await navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveToDocs = async () => {
    if (!output || !userAccount || savingDoc) return;
    setSavingDoc(true);
    try {
      const firstInput =
        Object.values(formValues).find((v) => v.trim().length > 0)?.slice(0, 60) || tool.name;
      await saveDocument({
        userId: userAccount.uid,
        title: `${tool.name} — ${firstInput}`,
        content: output,
        toolId: tool.id,
        toolName: tool.name,
        category: tool.category,
      });
      setSavedDocSuccess(true);
      showToast('success', 'Saved to My Documents.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to save document.');
    } finally {
      setSavingDoc(false);
    }
  };

  const handleDownloadTxt = () => {
    if (!output) return;
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${tool.id}-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleToggleFavorite = async () => {
    if (!userAccount) return;
    try {
      await toggleUserFavoriteTool(
        userAccount.uid,
        userAccount.favoriteToolIds ?? [],
        tool.id
      );
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not update favorite.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="flex items-start gap-3.5">
          <button
            type="button"
            onClick={() => navigate('dashboard-tools')}
            className="mt-1 p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 cursor-pointer"
            aria-label="Back to AI Tools"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>{tool.category}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums font-medium text-indigo-700">
                {isUnlimitedMode
                  ? 'Unlimited AI Access'
                  : `${tool.creditCost} ${tool.creditCost === 1 ? 'credit' : 'credits'} per run`}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mt-0.5 flex items-center gap-2.5">
              <ToolIcon name={tool.iconName} className="w-5 h-5 text-indigo-600 shrink-0" />
              {tool.name}
            </h1>
            <p className="text-sm text-slate-600 mt-1">{tool.description}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleToggleFavorite}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 self-start sm:self-auto cursor-pointer whitespace-nowrap shrink-0"
        >
          <Star className={`w-3.5 h-3.5 ${isFavorite ? 'fill-amber-500 text-amber-500' : 'text-slate-400'}`} />
          {isFavorite ? 'Favorited' : 'Add to Favorites'}
        </button>
      </div>

      {geminiConfigured === false && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3 text-sm text-amber-900">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold">Gemini API Key Configuration Required</div>
            <p className="text-xs text-amber-800 mt-0.5">
              Set <code className="font-mono">GEMINI_API_KEY</code> in Settings &gt; Secrets on the server to enable live AI generation.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Input Form */}
        <form
          onSubmit={handleGenerate}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h2 className="text-sm font-semibold text-slate-900">Input Brief</h2>
            <span className="text-xs text-slate-500 tabular-nums">
              {isUnlimitedMode ? 'Unlimited AI Access' : `Balance: ${credits} cr`}
            </span>
          </div>

          {tool.fields.map((field) => (
            <div key={field.name}>
              <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                {field.label}
                {field.required && <span className="text-rose-600 ml-0.5">*</span>}
              </label>

              {field.type === 'textarea' && (
                <textarea
                  rows={4}
                  required={field.required}
                  value={formValues[field.name] ?? ''}
                  onChange={(e) =>
                    setFormValues((prev) => ({ ...prev, [field.name]: e.target.value }))
                  }
                  placeholder={field.placeholder}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
              )}

              {field.type === 'text' && (
                <input
                  type="text"
                  required={field.required}
                  value={formValues[field.name] ?? ''}
                  onChange={(e) =>
                    setFormValues((prev) => ({ ...prev, [field.name]: e.target.value }))
                  }
                  placeholder={field.placeholder}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
              )}

              {field.type === 'select' && (
                <select
                  value={formValues[field.name] ?? ''}
                  onChange={(e) =>
                    setFormValues((prev) => ({ ...prev, [field.name]: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
                >
                  {(field.options ?? []).map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              )}
            </div>
          ))}

          {error && (
            <div className="p-3 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg space-y-2">
              <p>{error}</p>
              {!isUnlimitedMode && credits < tool.creditCost && (
                <button
                  type="button"
                  onClick={() => navigate('dashboard-subscription')}
                  className="font-semibold text-indigo-700 hover:underline cursor-pointer"
                >
                  View Subscription Plans
                </button>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Generating Content...
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                {isUnlimitedMode
                  ? 'Generate Content'
                  : `Generate (${tool.creditCost} ${tool.creditCost === 1 ? 'credit' : 'credits'})`}
              </>
            )}
          </button>
        </form>

        {/* Right: Output Panel */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl flex flex-col min-h-[460px]">
          <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900">Generated Output</h2>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!output || loading}
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>

              <button
                type="button"
                disabled={!output || loading}
                onClick={() => handleGenerate()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Regenerate
              </button>

              <button
                type="button"
                disabled={!output || loading || savingDoc}
                onClick={handleSaveToDocs}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-lg hover:bg-indigo-100 disabled:opacity-40 cursor-pointer"
              >
                <BookmarkPlus className="w-3.5 h-3.5" />
                {savedDocSuccess ? 'Saved' : savingDoc ? 'Saving...' : 'Save to Documents'}
              </button>

              <button
                type="button"
                disabled={!output || loading}
                onClick={handleDownloadTxt}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                TXT
              </button>
            </div>
          </div>

          <div className="p-6 flex-1 overflow-y-auto">
            {loading ? (
              <div className="h-64 flex flex-col items-center justify-center text-slate-500 gap-3">
                <Loader2 className="w-7 h-7 animate-spin text-indigo-600" />
                <p className="text-sm font-medium text-slate-700">Writing your content with Gemini...</p>
                <p className="text-xs text-slate-500">Credits are deducted only after generation succeeds.</p>
              </div>
            ) : output ? (
              <MarkdownRenderer content={output} />
            ) : (
              <div className="h-64 flex flex-col items-center justify-center text-center px-4">
                <ToolIcon name={tool.iconName} className="w-8 h-8 text-slate-300 mb-3" />
                <p className="text-sm font-medium text-slate-700">Your generated content will appear here</p>
                <p className="text-xs text-slate-500 mt-1 max-w-sm">
                  Fill out the brief on the left and click Generate. You can edit, save to Documents, or download as TXT.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
