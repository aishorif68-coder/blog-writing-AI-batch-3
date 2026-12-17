import { Menu, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useApp } from '../context/AppContext.tsx';

export function PublicLayout({ children }: { children: ReactNode }) {
  const { route, navigate, firebaseUser, isAdmin, siteContent } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: { label: string; target: Parameters<typeof navigate>[0] }[] = [
    { label: 'AI Tools', target: 'tools-directory' },
    { label: 'Pricing', target: 'pricing' },
    { label: 'About', target: 'about' },
    { label: 'Contact', target: 'contact' },
  ];

  const handleNav = (target: Parameters<typeof navigate>[0], opts?: Parameters<typeof navigate>[1]) => {
    setMobileOpen(false);
    navigate(target, opts);
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 rounded"
          >
            WriteGenius AI
          </button>

          {/* Zone 2: 4-5 Concise Single-line Nav Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            {navItems.map((item) => (
              <button
                key={item.target}
                type="button"
                onClick={() => handleNav(item.target)}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer hover:text-slate-900 ${
                  route === item.target
                    ? 'text-indigo-700 font-semibold border-b-2 border-indigo-600'
                    : ''
                }`}
              >
                {item.label}
              </button>
            ))}
            {firebaseUser ? (
              isAdmin && (
                <button
                  type="button"
                  onClick={() => handleNav('admin')}
                  className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer hover:text-slate-900 ${
                    route === 'admin' ? 'text-indigo-700 font-semibold border-b-2 border-indigo-600' : ''
                  }`}
                >
                  Admin
                </button>
              )
            ) : (
              <button
                type="button"
                onClick={() => handleNav('auth', { authMode: 'login' })}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer hover:text-slate-900 ${
                  route === 'auth' ? 'text-indigo-700 font-semibold border-b-2 border-indigo-600' : ''
                }`}
              >
                Sign In
              </button>
            )}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            {firebaseUser ? (
              <button
                type="button"
                onClick={() => handleNav('dashboard')}
                className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Open Workspace
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleNav('auth', { authMode: 'signup' })}
                className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {siteContent.ctaPrimaryText}
              </button>
            )}

            <button
              type="button"
              aria-label="Toggle navigation menu"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="md:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
            <button
              type="button"
              onClick={() => handleNav('home')}
              className="block w-full text-left px-3 py-2.5 text-sm font-medium text-slate-700 rounded-lg hover:bg-slate-50"
            >
              Home
            </button>
            {navItems.map((item) => (
              <button
                key={item.target}
                type="button"
                onClick={() => handleNav(item.target)}
                className="block w-full text-left px-3 py-2.5 text-sm font-medium text-slate-700 rounded-lg hover:bg-slate-50"
              >
                {item.label}
              </button>
            ))}
            {firebaseUser ? (
              <>
                <button
                  type="button"
                  onClick={() => handleNav('dashboard')}
                  className="block w-full text-center px-4 py-2.5 text-sm font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700"
                >
                  Open Workspace
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => handleNav('admin')}
                    className="block w-full text-left px-3 py-2.5 text-sm font-medium text-indigo-700 rounded-lg hover:bg-indigo-50"
                  >
                    Admin Console
                  </button>
                )}
              </>
            ) : (
              <div className="pt-2 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => handleNav('auth', { authMode: 'login' })}
                  className="w-full px-4 py-2.5 text-sm font-medium text-slate-800 border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('auth', { authMode: 'signup' })}
                  className="w-full px-4 py-2.5 text-sm font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700"
                >
                  {siteContent.ctaPrimaryText}
                </button>
              </div>
            )}
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-slate-950 text-slate-300 border-t border-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10 pb-10 border-b border-slate-800">
            <div className="md:col-span-2 space-y-3">
              <div className="text-lg font-bold text-white tracking-tight">WriteGenius AI</div>
              <p className="text-sm text-slate-400 max-w-md leading-relaxed">
                Create Smarter. Write Faster. Grow Bigger. Purpose-built AI workflows for editorial teams, growth marketers, e-commerce brands, and independent creators.
              </p>
              <div className="text-xs text-slate-400 pt-1">
                <span>{siteContent.supportEmail}</span>
                <span className="mx-2" aria-hidden="true">·</span>
                <span>{siteContent.companyLocation}</span>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-white mb-3">Platform</h3>
              <ul className="space-y-2.5 text-sm text-slate-400">
                <li>
                  <button type="button" onClick={() => handleNav('tools-directory')} className="hover:text-white transition-colors cursor-pointer">
                    AI Tools Library
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => handleNav('pricing')} className="hover:text-white transition-colors cursor-pointer">
                    Pricing Plans
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => handleNav('dashboard')} className="hover:text-white transition-colors cursor-pointer">
                    User Workspace
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-white mb-3">Company</h3>
              <ul className="space-y-2.5 text-sm text-slate-400">
                <li>
                  <button type="button" onClick={() => handleNav('about')} className="hover:text-white transition-colors cursor-pointer">
                    About Us
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => handleNav('contact')} className="hover:text-white transition-colors cursor-pointer">
                    Contact Support
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => handleNav('auth', { authMode: 'signup' })} className="hover:text-white transition-colors cursor-pointer">
                    Create Free Account
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
            <p>© {new Date().getFullYear()} WriteGenius AI. All rights reserved.</p>
            <div className="flex items-center gap-4">
              <span>Built for International Content Teams</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
