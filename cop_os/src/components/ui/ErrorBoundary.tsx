import React, { Component, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  name?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error(`ErrorBoundary (${this.props.name || 'Unknown'}) caught an error:`, error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }
      return (
        <div className="p-4 border border-red-500/30 bg-red-500/10 rounded-lg text-red-500 dark:text-red-400 text-sm font-mono m-2">
          <p className="font-bold mb-2">Component Crashed: {this.props.name || 'Unknown'}</p>
          <p className="whitespace-pre-wrap opacity-80">{this.state.error?.message}</p>
          <button
            className="mt-4 px-3 py-1.5 bg-red-500/20 hover:bg-red-500/30 rounded transition-colors"
            onClick={() => this.setState({ hasError: false, error: null })}
          >
            Try Again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
