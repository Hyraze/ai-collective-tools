/**
 * @license
 * MIT
 * Collective AI Tools (https://collectiveai.tools)
 */

import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { useLocale } from '../lib/i18n';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
}

type Translate = (key: string, vars?: Record<string, string>) => string;

interface State {
  hasError: boolean;
  error?: Error;
  errorInfo?: ErrorInfo;
}

/**
 * Error Boundary component that catches JavaScript errors anywhere in the child component tree
 * and displays a fallback UI instead of the component tree that crashed
 */
class ErrorBoundaryInner extends Component<Props & { t: Translate }, State> {
  constructor(props: Props & { t: Translate }) {
    super(props);
    this.state = { hasError: false };
  }

  /**
   * Update state so the next render will show the fallback UI
   */
  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  /**
   * Log error information when an error is caught
   */
  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
    
    this.setState({
      error,
      errorInfo
    });

    // Call the onError callback if provided
    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }
  }

  /**
   * Reset the error boundary state
   */
  private handleReset = () => {
    this.setState({ hasError: false, error: undefined, errorInfo: undefined });
  };

  /**
   * Reload the page
   */
  private handleReload = () => {
    window.location.reload();
  };

  /**
   * Navigate to home page
   */
  private handleGoHome = () => {
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      // Custom fallback UI
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // Default error UI
      return (
        <div className="flex min-h-screen items-center justify-center bg-amber-50/60 p-4 dark:bg-zinc-950">
          <Card className="w-full max-w-md rounded-xl shadow-[4px_4px_0_rgb(23_19_10/0.08)] dark:shadow-[4px_4px_0_rgb(255_176_32/0.16)]">
            <CardHeader className="text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-[5px] bg-zinc-950 shadow-[3px_3px_0_#ffb020] dark:bg-amber-400 dark:shadow-[3px_3px_0_rgb(255_255_255/0.35)]">
                <AlertTriangle className="h-6 w-6 text-amber-300 dark:text-zinc-950" aria-hidden="true" />
              </div>
              <CardTitle className="text-xl font-black tracking-tight text-zinc-950 dark:text-zinc-50">
                {this.props.t('somethingWentWrong')}
              </CardTitle>
              <CardDescription className="leading-relaxed text-zinc-600 dark:text-zinc-400">
                {this.props.t('unexpectedError')}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {process.env.NODE_ENV === 'development' && this.state.error && (
                <div className="rounded-lg border border-black/10 bg-amber-50/60 p-3 dark:border-white/10 dark:bg-zinc-950/50">
                  <h4 className="mb-2 text-sm font-bold text-zinc-950 dark:text-zinc-50">
                    {this.props.t('errorDetailsDev')}
                  </h4>
                  <pre className="max-h-32 overflow-auto whitespace-pre-wrap break-words font-mono text-xs text-red-700 dark:text-red-300">
                    {this.state.error.toString()}
                  </pre>
                </div>
              )}
              
              <div className="flex flex-col sm:flex-row gap-2">
                <Button
                  onClick={this.handleReset}
                  variant="outline"
                  className="flex-1 border-black/15 font-bold text-zinc-800 hover:border-amber-500 hover:bg-amber-50 hover:text-zinc-950 focus-visible:ring-amber-500 dark:border-white/15 dark:text-zinc-100 dark:hover:bg-amber-400/10 dark:hover:text-zinc-50"
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  {this.props.t('errorTryAgain')}
                </Button>
                <Button
                  onClick={this.handleReload}
                  variant="default"
                  className="flex-1 font-bold transition-transform hover:-translate-y-px focus-visible:ring-amber-500 bg-zinc-950 text-amber-300 shadow-[3px_3px_0_#ffb020] dark:bg-amber-400 dark:text-zinc-950 dark:shadow-[3px_3px_0_rgb(255_255_255/0.35)]"
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  {this.props.t('reloadPage')}
                </Button>
                <Button
                  onClick={this.handleGoHome}
                  variant="ghost"
                  className="flex-1 font-bold text-zinc-700 hover:bg-amber-50 hover:text-zinc-950 focus-visible:ring-amber-500 dark:text-zinc-200 dark:hover:bg-amber-400/10 dark:hover:text-zinc-50"
                >
                  <Home className="h-4 w-4 mr-2" />
                  {this.props.t('goHome')}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}

export default function ErrorBoundary(props: Props) {
  const { t } = useLocale();
  return <ErrorBoundaryInner {...props} t={t} />;
}
