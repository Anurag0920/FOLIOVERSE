import React, { Suspense, lazy, useEffect } from 'react';
import { X } from 'lucide-react';
import { useAppStore } from './store/useAppStore';
import { parseRouteFromHash } from './utils/documentUtils';
import { AppShell } from './components/AppShell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PrintHost } from './components/PrintHost';

const HomePage = lazy(() => import('./pages/HomePage').then((m) => ({ default: m.HomePage })));
const TemplateGalleryPage = lazy(() =>
  import('./pages/TemplateGalleryPage').then((m) => ({ default: m.TemplateGalleryPage }))
);
const BuilderIntroPage = lazy(() =>
  import('./pages/BuilderIntroPage').then((m) => ({ default: m.BuilderIntroPage }))
);
const CoverLetterStudioPage = lazy(() =>
  import('./pages/CoverLetterStudioPage').then((m) => ({ default: m.CoverLetterStudioPage }))
);
const MyDocumentsPage = lazy(() =>
  import('./pages/MyDocumentsPage').then((m) => ({ default: m.MyDocumentsPage }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const HelpPage = lazy(() => import('./pages/HelpPage').then((m) => ({ default: m.HelpPage })));
const AboutPage = lazy(() => import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })));
const EditorWorkspace = lazy(() =>
  import('./components/editor/EditorWorkspace').then((m) => ({ default: m.EditorWorkspace }))
);

const DEFAULT_META_DESCRIPTION =
  'Create, customize, and export resumes, CVs, and cover letters in your browser with 206 templates, live preview, automatic draft saving, and PDF export.';

function getRouteMeta(page: string): { title: string; description: string } {
  switch (page) {
    case 'templates':
      return {
        title: 'Template Gallery — FOLIOVERSE',
        description: 'Browse 150 resume templates, 20 multi-page CV layouts, and 36 cover letter designs. Filter by style, column count, and ATS compatibility.',
      };
    case 'resume-builder':
      return {
        title: 'Resume Builder — FOLIOVERSE',
        description: 'Build one-page or two-page resumes with live preview, drag-and-drop section ordering, custom typography, and selectable-text PDF export.',
      };
    case 'cv-builder':
      return {
        title: 'CV Builder — FOLIOVERSE',
        description: 'Create multi-page academic, research, executive, or clinical CVs with publications, manual page breaks, headers, footers, and page numbers.',
      };
    case 'cover-letter-builder':
      return {
        title: 'Cover Letter Studio — FOLIOVERSE',
        description: 'Write structured cover letters across 36 templates, match styling with any saved resume or CV, and add a drawn or uploaded signature.',
      };
    case 'documents':
      return {
        title: 'My Documents — FOLIOVERSE',
        description: 'Manage saved resumes, CVs, and cover letters. Duplicate, rename, delete, export JSON backups, and restore unsaved drafts.',
      };
    case 'settings':
      return {
        title: 'Design & Page Settings — FOLIOVERSE',
        description: 'Configure default paper size, margins, typography, accent color, and browser storage settings for new FOLIOVERSE documents.',
      };
    case 'help':
      return {
        title: 'Help & Guide — FOLIOVERSE',
        description: 'Search 35 practical FAQs and 11 step-by-step guides covering editing, templates, draft saving, backups, printing, and PDF export in FOLIOVERSE.',
      };
    case 'about':
      return {
        title: 'About FOLIOVERSE — Created by Anurag Chaudhary',
        description: 'Learn why FOLIOVERSE was created, what it helps you build, and how it keeps your documents accessible and stored in your browser.',
      };
    case 'editor':
      return {
        title: 'Editor — FOLIOVERSE',
        description: DEFAULT_META_DESCRIPTION,
      };
    case 'not-found':
      return {
        title: 'Page Not Found — FOLIOVERSE',
        description: 'The requested page could not be found in FOLIOVERSE. Return home or open My Documents.',
      };
    default:
      return {
        title: 'FOLIOVERSE — Resume, CV & Cover Letter Editor',
        description: DEFAULT_META_DESCRIPTION,
      };
  }
}

function RouteFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-[60vh] flex items-center justify-center text-zinc-600 text-sm"
    >
      Loading view…
    </div>
  );
}

export default function App() {
  const {
    route,
    initialized,
    toast,
    init,
    syncRouteFromHash,
    dismissToast,
    flushSave,
    setConnectivityStatus,
  } = useAppStore();

  useEffect(() => {
    void init();
  }, [init]);

  useEffect(() => {
    const onHashChange = () => {
      syncRouteFromHash(parseRouteFromHash(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [syncRouteFromHash]);

  useEffect(() => {
    if (typeof document === 'undefined' || document.body.classList.contains('ff-printing')) return;
    const meta = getRouteMeta(route.page);
    document.title = meta.title;
    const descEl = document.querySelector('meta[name="description"]');
    if (descEl) descEl.setAttribute('content', meta.description);

    // Keep canonical URL strictly pointing to the base origin + pathname for hash-based SPA
    const baseHref = window.location.origin + window.location.pathname;
    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = baseHref;
  }, [route.page]);

  useEffect(() => {
    const handleFlush = () => {
      if (useAppStore.getState().hasPendingChanges()) {
        void flushSave({ silent: true });
      }
    };
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      const state = useAppStore.getState();
      const hasPending = state.hasPendingChanges();
      if (hasPending) {
        void flushSave({ silent: true });
      }
      if (hasPending || state.saveStatus === 'error' || state.saveStatus === 'unsaved') {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') handleFlush();
    };
    const handleOnline = () => setConnectivityStatus(true);
    const handleOffline = () => setConnectivityStatus(false);

    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('pagehide', handleFlush);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('pagehide', handleFlush);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [flushSave, setConnectivityStatus]);

  if (!initialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F5F2] text-zinc-600 text-sm">
        Loading FOLIOVERSE…
      </div>
    );
  }

  const renderPage = () => {
    switch (route.page) {
      case 'home':
        return <HomePage />;
      case 'templates':
        return <TemplateGalleryPage />;
      case 'resume-builder':
        return <BuilderIntroPage mode="resume" />;
      case 'cv-builder':
        return <BuilderIntroPage mode="cv" />;
      case 'cover-letter-builder':
        return <CoverLetterStudioPage />;
      case 'documents':
        return <MyDocumentsPage />;
      case 'settings':
        return <SettingsPage />;
      case 'help':
        return <HelpPage />;
      case 'about':
        return <AboutPage />;
      case 'not-found':
        return <NotFoundPage path={route.path} />;
      default:
        return <NotFoundPage />;
    }
  };

  return (
    <ErrorBoundary>
      <Suspense fallback={<RouteFallback />}>
        {route.page === 'editor' ? <EditorWorkspace /> : <AppShell>{renderPage()}</AppShell>}
      </Suspense>

      {toast && (
        <div
          role={toast.tone === 'error' ? 'alert' : 'status'}
          aria-live={toast.tone === 'error' ? 'assertive' : 'polite'}
          className={`no-print ff-toast-enter fixed bottom-5 right-5 z-50 flex items-center gap-3 px-4 py-2.5 rounded-md shadow-lg border text-xs font-medium max-w-sm ${
            toast.tone === 'error'
              ? 'bg-red-50 text-red-900 border-red-200'
              : toast.tone === 'success'
              ? 'bg-zinc-900 text-white border-zinc-800'
              : 'bg-white text-zinc-900 border-zinc-200'
          }`}
        >
          <span>{toast.message}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={dismissToast}
            className="opacity-70 hover:opacity-100 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
      <PrintHost />
    </ErrorBoundary>
  );
}
