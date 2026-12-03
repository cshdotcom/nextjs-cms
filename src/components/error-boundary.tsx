'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { AlertTriangle, RefreshCw, ArrowLeft, Home, Bug } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorCount: number;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null, errorCount: 0 };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo);
    this.setState((prev) => ({ errorCount: prev.errorCount + 1 }));

    // If too many errors, suggest a page reload
    if (this.state.errorCount >= 3) {
      console.warn('Multiple errors detected. Consider reloading the page.');
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      const isMultipleErrors = this.state.errorCount >= 3;

      return (
        <div className="flex flex-col items-center justify-center min-h-[400px] p-8">
          <div className="w-16 h-16 rounded-2xl bg-red-500/10 text-red-500 flex items-center justify-center mb-6">
            {isMultipleErrors ? (
              <Bug className="h-8 w-8" />
            ) : (
              <AlertTriangle className="h-8 w-8" />
            )}
          </div>
          <h2 className="text-xl font-bold mb-2">
            {isMultipleErrors ? '反复出错' : '出错了'}
          </h2>
          <p className="text-muted-foreground text-sm mb-6 text-center max-w-md">
            {isMultipleErrors
              ? '页面反复出现错误，建议刷新整个页面。如果问题持续，请联系管理员。'
              : '页面渲染时发生了错误。请尝试重试或返回上一页。'}
          </p>
          {this.state.error && process.env.NODE_ENV === 'development' && (
            <pre className="text-xs bg-muted p-3 rounded-lg mb-4 max-w-md overflow-auto text-red-500 max-h-32">
              {this.state.error.message}
            </pre>
          )}
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => window.history.back()}
              className="gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              返回
            </Button>
            <Button
              onClick={this.handleRetry}
              className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              <RefreshCw className="h-4 w-4" />
              重试
            </Button>
            {isMultipleErrors && (
              <Button
                onClick={this.handleReload}
                className="gap-2"
                variant="destructive"
              >
                <Home className="h-4 w-4" />
                刷新页面
              </Button>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

/**
 * Inline error display for smaller error states
 */
export function InlineError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex items-center gap-3 p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
      <AlertTriangle className="h-4 w-4 text-red-500 shrink-0" />
      <span className="text-sm text-red-600 dark:text-red-400 flex-1">{message}</span>
      {onRetry && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onRetry}
          className="text-red-500 hover:text-red-600 h-7"
        >
          <RefreshCw className="h-3 w-3" />
        </Button>
      )}
    </div>
  );
}
