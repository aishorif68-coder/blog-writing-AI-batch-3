import { Check, Copy, Download, FilePlus, FileText, Save, Search, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../context/AppContext.tsx';
import {
  countWords,
  deleteSavedDocument,
  listUserDocuments,
  saveDocument,
  updateSavedDocument,
} from '../lib/firestoreService.ts';
import type { SavedDocument } from '../shared/types.ts';

export function DocumentsPage() {
  const { userAccount, showToast } = useApp();
  const [docs, setDocs] = useState<SavedDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  const loadDocs = async () => {
    if (!userAccount?.uid) return;
    setLoading(true);
    try {
      const list = await listUserDocuments(userAccount.uid);
      setDocs(list);
      if (list.length > 0 && !selectedId) {
        setSelectedId(list[0].id);
        setEditTitle(list[0].title);
        setEditContent(list[0].content);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDocs();
  }, [userAccount?.uid]);

  const selectedDoc = useMemo(
    () => docs.find((d) => d.id === selectedId) ?? null,
    [docs, selectedId]
  );

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return docs;
    return docs.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.content.toLowerCase().includes(q) ||
        d.toolName.toLowerCase().includes(q)
    );
  }, [docs, search]);

  if (!userAccount) return null;

  const handleSelect = (docItem: SavedDocument) => {
    setSelectedId(docItem.id);
    setEditTitle(docItem.title);
    setEditContent(docItem.content);
  };

  const handleCreateBlank = async () => {
    try {
      const created = await saveDocument({
        userId: userAccount.uid,
        title: 'Untitled Draft',
        content: 'Start writing or paste your edited draft here...',
        toolId: 'manual-editor',
        toolName: 'Document Editor',
        category: 'AI Writing Tools',
      });
      setDocs((prev) => [created, ...prev]);
      handleSelect(created);
      showToast('success', 'Created new blank document.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to create document.');
    }
  };

  const handleSaveChanges = async () => {
    if (!selectedDoc || saving) return;
    setSaving(true);
    try {
      await updateSavedDocument(selectedDoc.id, {
        title: editTitle,
        content: editContent,
      });
      const updatedWords = countWords(editContent);
      setDocs((prev) =>
        prev.map((d) =>
          d.id === selectedDoc.id
            ? { ...d, title: editTitle.trim() || 'Untitled Document', content: editContent, wordCount: updatedWords }
            : d
        )
      );
      showToast('success', 'Document saved.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (docId: string) => {
    try {
      await deleteSavedDocument(docId);
      const remaining = docs.filter((d) => d.id !== docId);
      setDocs(remaining);
      if (selectedId === docId) {
        if (remaining[0]) {
          handleSelect(remaining[0]);
        } else {
          setSelectedId(null);
          setEditTitle('');
          setEditContent('');
        }
      }
      showToast('info', 'Document deleted.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Failed to delete document.');
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(editContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadTxt = () => {
    if (!editContent) return;
    const slug = (editTitle || 'document').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const blob = new Blob([`${editTitle}\n\n${editContent}`], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Documents</h1>
          <p className="text-sm text-slate-600">
            Edit, rename, search, and export your saved AI content as TXT files.
          </p>
        </div>
        <button
          type="button"
          onClick={handleCreateBlank}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 cursor-pointer self-start"
        >
          <FilePlus className="w-4 h-4" />
          New Document
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Document List */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search documents..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
          </div>

          <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
            {loading ? (
              <div className="py-8 text-center text-xs text-slate-400">Loading documents...</div>
            ) : filteredDocs.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                No documents found. Generate content with any tool and click Save to Documents.
              </div>
            ) : (
              filteredDocs.map((d) => (
                <div
                  key={d.id}
                  onClick={() => handleSelect(d)}
                  className={`p-3 rounded-lg cursor-pointer transition-colors ${
                    selectedId === d.id ? 'bg-indigo-50' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-sm font-semibold text-slate-900 truncate">{d.title}</div>
                    <button
                      type="button"
                      aria-label="Delete document"
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleDelete(d.id);
                      }}
                      className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="mt-1 text-xs text-slate-500 tabular-nums">
                    {d.toolName} · {d.wordCount} words
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Document Editor */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6">
          {!selectedDoc ? (
            <div className="h-96 flex flex-col items-center justify-center text-center">
              <FileText className="w-8 h-8 text-slate-300 mb-3" />
              <p className="text-sm font-medium text-slate-700">Select or create a document to edit</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
                <div className="text-xs text-slate-500 tabular-nums">
                  {selectedDoc.toolName} · {countWords(editContent)} words
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadTxt}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download TXT
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSaveChanges}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Document Title</label>
                <input
                  type="text"
                  maxLength={180}
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3.5 py-2 text-base font-semibold text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Content</label>
                <textarea
                  rows={16}
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  className="w-full px-3.5 py-3 text-sm text-slate-800 leading-relaxed font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
