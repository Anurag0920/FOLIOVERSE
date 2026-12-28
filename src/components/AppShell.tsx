import React, { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { VerseBackground } from './VerseBackground';

interface AppShellProps {
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const { route, documents, navigate, createDocument } = useAppStore();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [route.page]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  const navItems = [
    { label: 'Templates', active: route.page === 'templates', onClick: () => navigate({ page: 'templates' }) },
    { label: 'Resume', active: route.page === 'resume-builder', onClick: () => navigate({ page: 'resume-builder' }) },
    { label: 'CV', active: route.page === 'cv-builder', onClick: () => navigate({ page: 'cv-builder' }) },
    { label: 'Cover Letter', active: route.page === 'cover-letter-builder', onClick: () => navigate({ page: 'cover-letter-builder' }) },
    { label: 'Documents', active: route.page === 'documents', onClick: () => navigate({ page: 'documents' }) },
    { label: 'Help', active: route.page === 'help', onClick: () => navigate({ page: 'help' }) },
    { label: 'About', active: route.page === 'about', onClick: () => navigate({ page: 'about' }) },
  ];

  const handleOpenEditor = () => {
    if (documents.length > 0) {
      navigate({ page: 'editor', documentId: documents[0].id });
    } else {
      void createDocument('resume', undefined, { useSampleData: true });
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col bg-[#F5F5F2] text-zinc-900 overflow-x-clip">
      <VerseBackground />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-3 focus:py-2 focus:bg-[#1E40AF] focus:text-white focus:text-xs focus:font-semibold focus:rounded-md"
      >
        Skip to main content
      </a>
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-xs border-b border-zinc-200/90">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 h-14 md:h-16 flex items-center justify-between gap-3 lg:gap-8">
          {/* Zone 1: Single wordmark */}
          <button
            type="button"
            onClick={() => navigate({ page: 'home' })}
            className="font-display text-base md:text-lg font-extrabold tracking-tight text-zinc-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            FOLIOVERSE
          </button>

          {/* Zone 2: Concise single-line links */}
          <nav className="hidden md:flex items-center gap-3.5 lg:gap-6" aria-label="Primary navigation">
            {navItems.map((item) => (
              <button
                key={item.label}
                type="button"
                aria-current={item.active ? 'page' : undefined}
                onClick={item.onClick}
                className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 py-1 ${
                  item.active
                    ? 'text-[#1E40AF] border-[#1E40AF]'
                    : 'text-zinc-600 border-transparent hover:text-zinc-900 hover:border-zinc-300'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleOpenEditor}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white bg-[#1E40AF] rounded-md hover:bg-[#1D4ED8] active:scale-[0.99] transition-[background-color,transform] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open Editor
            </button>
            <button
              type="button"
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav"
              onClick={() => setMenuOpen((o) => !o)}
              className="md:hidden min-w-[40px] min-h-[40px] inline-flex items-center justify-center text-zinc-700 hover:bg-zinc-100 active:bg-zinc-200/70 rounded-md transition-colors cursor-pointer"
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {menuOpen && (
          <nav
            id="mobile-nav"
            className="ff-reveal md:hidden border-t border-zinc-200 bg-white/95 backdrop-blur-xs px-3 py-2.5 space-y-0.5 max-h-[calc(100dvh-3.5rem)] overflow-y-auto shadow-lg"
            aria-label="Mobile navigation"
          >
            {navItems.map((item) => (
              <button
                key={item.label}
                type="button"
                aria-current={item.active ? 'page' : undefined}
                onClick={() => {
                  item.onClick();
                  setMenuOpen(false);
                }}
                className={`w-full min-h-[44px] flex items-center text-left px-3 py-2.5 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                  item.active
                    ? 'bg-blue-50 text-[#1E40AF] border-l-2 border-[#1E40AF]'
                    : 'text-zinc-700 hover:bg-zinc-50 active:bg-zinc-100'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                handleOpenEditor();
                setMenuOpen(false);
              }}
              className="w-full min-h-[44px] mt-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#1E40AF] hover:bg-[#1D4ED8] active:scale-[0.99] rounded-md transition-[background-color,transform] cursor-pointer"
            >
              Open Editor
            </button>
          </nav>
        )}
      </header>

      <main key={route.page} id="main-content" className="relative z-10 flex-1 ff-page-enter" tabIndex={-1}>
        {children}
      </main>

      {/* Quiet Footer */}
      <footer className="relative z-10 bg-white/80 backdrop-blur-[1px] border-t border-zinc-200/90 mt-12 sm:mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 sm:gap-8">
            <div className="col-span-2 sm:col-span-1">
              <div className="font-display text-base font-extrabold tracking-tight text-zinc-900">
                FOLIOVERSE
              </div>
              <p className="text-xs text-zinc-500 mt-1.5 sm:mt-2 leading-relaxed max-w-xs">
                Resume, CV, and cover letter editor.
              </p>
            </div>
            <div>
              <h3 className="text-xs font-semibold text-zinc-900 mb-3">Builders</h3>
              <ul className="space-y-2 text-xs text-zinc-600">
                <li>
                  <button type="button" onClick={() => navigate({ page: 'resume-builder' })} className="hover:text-zinc-900 transition-colors cursor-pointer">
                    Resume Builder
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate({ page: 'cv-builder' })} className="hover:text-zinc-900 transition-colors cursor-pointer">
                    CV Builder
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate({ page: 'cover-letter-builder' })} className="hover:text-zinc-900 transition-colors cursor-pointer">
                    Cover Letter Builder
                  </button>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="text-xs font-semibold text-zinc-900 mb-3">Workspace</h3>
              <ul className="space-y-2 text-xs text-zinc-600">
                <li>
                  <button type="button" onClick={() => navigate({ page: 'templates' })} className="hover:text-zinc-900 transition-colors cursor-pointer">
                    Template Gallery
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate({ page: 'documents' })} className="hover:text-zinc-900 transition-colors cursor-pointer">
                    My Documents
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate({ page: 'settings' })} className="hover:text-zinc-900 transition-colors cursor-pointer">
                    Design & Page Settings
                  </button>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="text-xs font-semibold text-zinc-900 mb-3">Resources</h3>
              <ul className="space-y-2 text-xs text-zinc-600">
                <li>
                  <button type="button" onClick={() => navigate({ page: 'help' })} className="hover:text-zinc-900 transition-colors cursor-pointer">
                    Help & Guide
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate({ page: 'about' })} className="hover:text-zinc-900 transition-colors cursor-pointer">
                    About FOLIOVERSE
                  </button>
                </li>
              </ul>
            </div>
          </div>
          <div className="mt-7 sm:mt-10 pt-5 sm:pt-6 border-t border-zinc-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2 text-xs text-zinc-600">
            <span>Made by Anurag Chaudhary with 💙</span>
            <span>© 2026 Anurag Chaudhary. All rights reserved.</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
