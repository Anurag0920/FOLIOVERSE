import React from 'react';
import { AlertTriangle, RotateCcw, FolderOpen } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('FOLIOVERSE boundary caught error:', error);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleGoDocuments = () => {
    window.location.hash = '#/documents';
    this.setState({ hasError: false, message: '' });
  };

  private handleRetry = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <main className="min-h-screen bg-[#F5F5F2] flex items-center justify-center p-4">
        <section
          role="alert"
          className="max-w-md w-full bg-white border border-zinc-200 rounded-lg p-6 shadow-sm space-y-4"
        >
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-md bg-red-50 text-red-700 shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-lg font-bold text-zinc-900">
                Something went wrong
              </h1>
              <p className="text-xs text-zinc-600 mt-1 leading-relaxed">
                Your saved documents are still available. You can retry, return to My Documents,
                or reload the page.
              </p>
              {this.state.message && (
                <p className="mt-2 px-2.5 py-1.5 bg-zinc-50 border border-zinc-200 rounded text-[11px] font-mono text-zinc-700 break-words">
                  {this.state.message}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-zinc-100">
            <button
              type="button"
              onClick={this.handleRetry}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#1E40AF] rounded-md hover:bg-[#1D4ED8] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Try Again
            </button>
            <button
              type="button"
              onClick={this.handleGoDocuments}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-700 bg-white border border-zinc-300 rounded-md hover:bg-zinc-50 cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              My Documents
            </button>
            <button
              type="button"
              onClick={this.handleReload}
              className="px-3 py-2 text-xs font-medium text-zinc-600 hover:text-zinc-900 cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </section>
      </main>
    );
  }
}
