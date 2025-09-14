import { toast } from '@/hooks/use-toast';

interface ErrorInfo {
  message: string;
  stack?: string;
  code?: number;
  name?: string;
}

class GlobalErrorHandler {
  private static instance: GlobalErrorHandler;
  private errorCount: Map<string, number> = new Map();
  private readonly maxErrorsPerMinute = 5;
  private readonly errorWindowMs = 60000; // 1 minute
  private isProcessingError = false; // Prevent infinite recursion

  private constructor() {
    this.setupGlobalHandlers();
  }

  static getInstance(): GlobalErrorHandler {
    if (!GlobalErrorHandler.instance) {
      GlobalErrorHandler.instance = new GlobalErrorHandler();
    }
    return GlobalErrorHandler.instance;
  }

  private setupGlobalHandlers() {
    // Handle unhandled promise rejections
    window.addEventListener('unhandledrejection', (event) => {
      this.handleError(event.reason, 'unhandledrejection');
    });

    // Handle global errors
    window.addEventListener('error', (event) => {
      this.handleError(event.error || new Error(event.message), 'error');
    });

    // Handle iOS-specific web view errors
    window.addEventListener('message', (event) => {
      if (event.data && typeof event.data === 'object') {
        if (event.data.type === 'error' && event.data.error) {
          this.handleError(event.data.error, 'ios-webview');
        }
      }
    });

    // Override console.error to catch errors - FIXED to prevent infinite recursion
    const originalConsoleError = console.error;
    console.error = (...args) => {
      // Call original console.error first
      originalConsoleError.apply(console, args);
      
      // Only process errors if we're not already processing one
      if (!this.isProcessingError) {
        this.isProcessingError = true;
        try {
          // Check if any of the arguments contain error information
          args.forEach(arg => {
            if (arg instanceof Error) {
              this.handleError(arg, 'console');
            } else if (arg && typeof arg === 'object' && arg.error) {
              this.handleError(arg.error, 'console');
            }
          });
        } finally {
          this.isProcessingError = false;
        }
      }
    };

    // Handle navigation errors
    window.addEventListener('popstate', () => {
      // Reset error count on navigation
      this.errorCount.clear();
    });
  }

  private handleError(error: Error | any, source: string) {
    // Prevent infinite recursion
    if (this.isProcessingError) {
      return;
    }

    const errorKey = this.getErrorKey(error);
    const now = Date.now();

    // Check if we're getting too many errors
    if (this.shouldThrottleError(errorKey, now)) {
      return;
    }

    // Increment error count
    this.incrementErrorCount(errorKey, now);

    // Handle iOS-specific errors
    if (this.isIOSNavigationError(error)) {
      this.handleIOSNavigationError(error, source);
      return;
    }

    // Handle network errors
    if (this.isNetworkError(error)) {
      this.handleNetworkError(error, source);
      return;
    }

    // Handle other errors
    this.handleGenericError(error, source);
  }

  private getErrorKey(error: Error | any): string {
    if (error?.code) {
      return `${error.code}-${error.message?.substring(0, 50)}`;
    }
    if (error?.message) {
      return error.message.substring(0, 50);
    }
    if (error?.name) {
      return error.name;
    }
    return 'unknown-error';
  }

  private shouldThrottleError(errorKey: string, now: number): boolean {
    const errorInfo = this.errorCount.get(errorKey);
    if (!errorInfo) return false;

    // Clean up old errors
    if (now - errorInfo > this.errorWindowMs) {
      this.errorCount.delete(errorKey);
      return false;
    }

    // Count errors in the current window
    let count = 0;
    for (const [key, timestamp] of this.errorCount.entries()) {
      if (now - timestamp <= this.errorWindowMs) {
        count++;
      } else {
        this.errorCount.delete(key);
      }
    }

    return count > this.maxErrorsPerMinute;
  }

  private incrementErrorCount(errorKey: string, now: number) {
    this.errorCount.set(errorKey, now);
  }

  private isIOSNavigationError(error: any): boolean {
    return error?.code === -999 || 
           error?.message?.includes('NSURLErrorDomain') ||
           error?.message?.includes('cancelled') ||
           error?.message?.includes('interrupted') ||
           error?.message?.includes('WebPageProxy');
  }

  private isNetworkError(error: any): boolean {
    return error?.name === 'NetworkError' ||
           error?.message?.includes('network') ||
           error?.message?.includes('timeout') ||
           error?.message?.includes('fetch') ||
           error?.status >= 500;
  }

  private handleIOSNavigationError(error: any, source: string) {
    console.warn('iOS Navigation Error detected:', { error, source });
    
    // Don't show toast for every iOS error to avoid spam
    if (this.shouldShowErrorToast()) {
      toast({
        title: "Navigation Interrupted",
        description: "The page navigation was interrupted. This is common on mobile devices. Please try again.",
        variant: "destructive",
      });
    }

    // Log to analytics or monitoring service
    this.logErrorToService(error, 'ios-navigation', source);
  }

  private handleNetworkError(error: any, source: string) {
    console.warn('Network Error detected:', { error, source });
    
    if (this.shouldShowErrorToast()) {
      toast({
        title: "Network Error",
        description: "Unable to connect to the server. Please check your internet connection and try again.",
        variant: "destructive",
      });
    }

    this.logErrorToService(error, 'network', source);
  }

  private handleGenericError(error: any, source: string) {
    console.error('Generic Error detected:', { error, source });
    
    if (this.shouldShowErrorToast()) {
      toast({
        title: "Something went wrong",
        description: "An unexpected error occurred. Please try refreshing the page.",
        variant: "destructive",
      });
    }

    this.logErrorToService(error, 'generic', source);
  }

  private shouldShowErrorToast(): boolean {
    // Only show error toasts occasionally to avoid spam
    return Math.random() < 0.3; // 30% chance
  }

  private logErrorToService(error: any, type: string, source: string) {
    // In production, you would send this to your error monitoring service
    if (process.env.NODE_ENV === 'production') {
      const errorInfo = {
        type,
        source,
        message: error?.message || 'Unknown error',
        stack: error?.stack,
        code: error?.code,
        name: error?.name,
        timestamp: new Date().toISOString(),
        userAgent: navigator.userAgent,
        url: window.location.href,
      };

      // Send to your error monitoring service (e.g., Sentry, LogRocket, etc.)
      console.log('Error logged to service:', errorInfo);
    }
  }

  // Public method to manually report errors
  public reportError(error: Error | any, source: string = 'manual') {
    this.handleError(error, source);
  }

  // Public method to check if an error is iOS-specific
  public isIOSError(error: any): boolean {
    return this.isIOSNavigationError(error);
  }

  // Public method to get error statistics
  public getErrorStats() {
    const now = Date.now();
    const stats = {
      totalErrors: 0,
      iosErrors: 0,
      networkErrors: 0,
      genericErrors: 0,
      recentErrors: [] as Array<{ key: string; timestamp: number; count: number }>
    };

    for (const [key, timestamp] of this.errorCount.entries()) {
      if (now - timestamp <= this.errorWindowMs) {
        stats.totalErrors++;
        stats.recentErrors.push({ key, timestamp, count: 1 });
      }
    }

    return stats;
  }
}

// Export singleton instance
export const globalErrorHandler = GlobalErrorHandler.getInstance();

// Export the class for testing purposes
export { GlobalErrorHandler };
