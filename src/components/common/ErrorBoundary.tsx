import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8F8F6] dark:bg-[#111110] text-[#141413] dark:text-[#F4F1EA] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white dark:bg-[#191816] border border-[#E4E2DC] dark:border-[#2D2B27] p-8 text-center">
            <h1 className="font-display text-3xl mb-3">Something paused unexpectedly</h1>
            <p className="text-sm text-[#5C5A55] dark:text-[#ABA69D] mb-6 leading-relaxed">
              We encountered an issue loading this view. Please refresh to continue browsing GAMMBAZ.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 bg-[#141413] dark:bg-[#F4F1EA] text-white dark:text-[#141413] text-xs font-medium tracking-wider uppercase hover:bg-[#7A5C38] dark:hover:bg-[#C49A6C] transition-colors cursor-pointer"
            >
              Reload Storefront
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
