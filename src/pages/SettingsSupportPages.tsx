import { sendPasswordResetEmail } from 'firebase/auth';
import { HelpCircle, KeyRound, Mail, Save } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useApp } from '../context/AppContext.tsx';
import { auth } from '../lib/firebase.ts';
import { updateUserProfile } from '../lib/firestoreService.ts';

export function AccountSettingsPage() {
  const { userAccount, showToast } = useApp();
  const [displayName, setDisplayName] = useState(userAccount?.displayName ?? '');
  const [company, setCompany] = useState(userAccount?.company ?? '');
  const [bio, setBio] = useState(userAccount?.bio ?? '');
  const [saving, setSaving] = useState(false);

  if (!userAccount) return null;

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      showToast('error', 'Display name is required.');
      return;
    }
    setSaving(true);
    try {
      await updateUserProfile(userAccount.uid, { displayName, company, bio });
      showToast('success', 'Profile settings updated.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordReset = async () => {
    try {
      await sendPasswordResetEmail(auth, userAccount.email);
      showToast('success', `Password reset link sent to ${userAccount.email}.`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Could not send reset email.');
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Account Settings</h1>
        <p className="text-sm text-slate-600 mt-1">Manage your profile information and account security.</p>
      </div>

      <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1.5">Display Name</label>
            <input
              type="text"
              required
              maxLength={100}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1.5">Email Address</label>
            <input
              type="email"
              disabled
              value={userAccount.email}
              className="w-full px-3.5 py-2.5 text-sm bg-slate-100 text-slate-500 border border-slate-200 rounded-lg"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-800 mb-1.5">Company / Brand</label>
          <input
            type="text"
            maxLength={120}
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="Your company or agency name"
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-800 mb-1.5">Editorial Bio / Brand Voice Notes</label>
          <textarea
            rows={3}
            maxLength={400}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Optional notes about your writing focus..."
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </form>

      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Password &amp; Recovery</h2>
          <p className="text-xs text-slate-600 mt-1">
            Send a password reset link to your verified email address.
          </p>
        </div>
        <button
          type="button"
          onClick={handlePasswordReset}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-800 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer self-start"
        >
          <KeyRound className="w-3.5 h-3.5" />
          Send Reset Email
        </button>
      </div>
    </div>
  );
}

export function HelpSupportPage() {
  const { navigate, siteContent, isUnlimitedMode } = useApp();

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Help &amp; Support</h1>
        <p className="text-sm text-slate-600 mt-1">
          Guides for credits, document exports, and contacting our support team.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
          <HelpCircle className="w-5 h-5 text-indigo-600" />
          <h2 className="text-base font-semibold text-slate-900">
            {isUnlimitedMode ? 'Unlimited AI Access' : 'How Credit Deduction Works'}
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            {isUnlimitedMode
              ? 'All 42 AI writing tools and AI Chat operate with Unlimited internal usage. Requests remain subject to Google Gemini API rate limits and provider availability.'
              : 'Credits are only deducted on the server after a Gemini AI generation completes successfully. Failed or unconfigured requests never consume credits.'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
          <Mail className="w-5 h-5 text-indigo-600" />
          <h2 className="text-base font-semibold text-slate-900">Direct Support</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Reach us at <span className="font-semibold text-slate-900">{siteContent.supportEmail}</span> or submit an inquiry through the Contact page.
          </p>
          <button
            type="button"
            onClick={() => navigate('contact')}
            className="mt-2 text-xs font-semibold text-indigo-700 hover:underline cursor-pointer"
          >
            Open Contact Form
          </button>
        </div>
      </div>
    </div>
  );
}
