import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
  errorInfo?: ErrorInfo;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
    this.setState({ error, errorInfo });
    
    // Log to external service if needed
    if (process.env.NODE_ENV === 'production') {
      // You can log to your analytics service here
      console.log('Production error logged:', { error: error.message, stack: error.stack });
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: undefined, errorInfo: undefined });
    window.location.reload();
  };

  handleGoHome = () => {
    this.setState({ hasError: false, error: undefined, errorInfo: undefined });
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center p-4">
          <Card className="w-full max-w-md bg-gray-800/50 border-gray-600/50 text-white shadow-2xl">
            <CardHeader className="text-center space-y-4">
              <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mx-auto">
                <AlertTriangle className="w-10 h-10 text-red-400" />
              </div>
              <CardTitle className="text-2xl font-bold text-red-400">
                Something went wrong
              </CardTitle>
              <CardDescription className="text-gray-300">
                We encountered an unexpected error. This might be due to a network issue or navigation problem.
              </CardDescription>
            </CardHeader>
            
            <CardContent className="space-y-6">
              <div className="space-y-3 text-left bg-red-500/10 p-4 rounded border border-red-500/20">
                <div className="flex items-start space-x-2">
                  <span className="text-red-400 text-sm">⚠️</span>
                  <span className="text-red-300 text-sm">Navigation or network error detected</span>
                </div>
                <div className="flex items-start space-x-2">
                  <span className="text-red-400 text-sm">📱</span>
                  <span className="text-red-300 text-sm">Common on mobile devices with slow connections</span>
                </div>
                <div className="flex items-start space-x-2">
                  <span className="text-red-400 text-sm">🔄</span>
                  <span className="text-red-300 text-sm">Try refreshing or going back to home</span>
                </div>
              </div>

              <div className="space-y-3">
                <Button 
                  onClick={this.handleRetry}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 transition-all duration-200 shadow-lg hover:shadow-blue-500/25"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Try Again
                </Button>
                
                <Button 
                  onClick={this.handleGoHome}
                  variant="outline"
                  className="w-full border-gray-500/30 text-gray-300 hover:bg-gray-500/20"
                >
                  <Home className="w-4 h-4 mr-2" />
                  Go to Home
                </Button>
              </div>

              {process.env.NODE_ENV === 'development' && this.state.error && (
                <details className="text-xs text-gray-400 bg-gray-800/50 p-3 rounded border border-gray-600/30">
                  <summary className="cursor-pointer hover:text-gray-300">Error Details (Dev)</summary>
                  <div className="mt-2 space-y-1">
                    <div><strong>Message:</strong> {this.state.error.message}</div>
                    <div><strong>Stack:</strong></div>
                    <pre className="text-xs overflow-x-auto bg-gray-900/50 p-2 rounded">
                      {this.state.error.stack}
                    </pre>
                  </div>
                </details>
              )}
            </CardContent>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}

// Higher-order component for easier usage
export const withErrorBoundary = <P extends object>(
  Component: React.ComponentType<P>,
  fallback?: ReactNode
) => {
  return (props: P) => (
    <ErrorBoundary fallback={fallback}>
      <Component {...props} />
    </ErrorBoundary>
  );
};