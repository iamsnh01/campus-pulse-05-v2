interface RetryOptions {
  maxRetries?: number;
  baseDelay?: number;
  maxDelay?: number;
  backoffMultiplier?: number;
  retryCondition?: (error: any) => boolean;
}

interface RetryResult<T> {
  success: boolean;
  data?: T;
  error?: any;
  retryCount: number;
}

export class NetworkRetry {
  private static defaultOptions: Required<RetryOptions> = {
    maxRetries: 3,
    baseDelay: 1000,
    maxDelay: 10000,
    backoffMultiplier: 2,
    retryCondition: (error: any) => {
      // Retry on network errors, iOS errors, and 5xx server errors
      if (error?.code === -999 || error?.message?.includes('NSURLErrorDomain')) {
        return true; // iOS navigation error
      }
      if (error?.status >= 500 && error?.status < 600) {
        return true; // Server error
      }
      if (error?.name === 'NetworkError' || error?.message?.includes('network')) {
        return true; // Network error
      }
      return false;
    }
  };

  static async retry<T>(
    operation: () => Promise<T>,
    options: RetryOptions = {}
  ): Promise<RetryResult<T>> {
    const opts = { ...this.defaultOptions, ...options };
    let lastError: any;
    let delay = opts.baseDelay;

    for (let attempt = 0; attempt <= opts.maxRetries; attempt++) {
      try {
        const result = await operation();
        return {
          success: true,
          data: result,
          retryCount: attempt
        };
      } catch (error) {
        lastError = error;
        
        // Don't retry if we've reached max retries or if error doesn't meet retry condition
        if (attempt === opts.maxRetries || !opts.retryCondition(error)) {
          break;
        }

        // Log retry attempt
        console.warn(`Network operation failed (attempt ${attempt + 1}/${opts.maxRetries + 1}):`, error);
        console.log(`Retrying in ${delay}ms...`);

        // Wait before retrying
        await this.delay(delay);

        // Calculate next delay with exponential backoff
        delay = Math.min(delay * opts.backoffMultiplier, opts.maxDelay);
      }
    }

    return {
      success: false,
      error: lastError,
      retryCount: opts.maxRetries
    };
  }

  private static delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Special handler for iOS-specific errors
  static async handleIOSError<T>(
    operation: () => Promise<T>,
    fallback?: () => T
  ): Promise<T | null> {
    try {
      return await operation();
    } catch (error) {
      if (this.isIOSNavigationError(error)) {
        console.warn('iOS navigation error detected, attempting recovery...');
        
        // Wait a bit and try once more
        await this.delay(2000);
        
        try {
          return await operation();
        } catch (retryError) {
          console.error('Recovery attempt failed:', retryError);
          if (fallback) {
            return fallback();
          }
          return null;
        }
      }
      
      throw error;
    }
  }

  private static isIOSNavigationError(error: any): boolean {
    return error?.code === -999 || 
           error?.message?.includes('NSURLErrorDomain') ||
           error?.message?.includes('cancelled') ||
           error?.message?.includes('interrupted');
  }

  // Debounce function to prevent rapid API calls
  static debounce<T extends (...args: any[]) => any>(
    func: T,
    wait: number
  ): (...args: Parameters<T>) => void {
    let timeout: NodeJS.Timeout;
    
    return (...args: Parameters<T>) => {
      clearTimeout(timeout);
      timeout = setTimeout(() => func(...args), wait);
    };
  }

  // Throttle function to limit API call frequency
  static throttle<T extends (...args: any[]) => any>(
    func: T,
    limit: number
  ): (...args: Parameters<T>) => void {
    let inThrottle: boolean;
    
    return (...args: Parameters<T>) => {
      if (!inThrottle) {
        func(...args);
        inThrottle = true;
        setTimeout(() => inThrottle = false, limit);
      }
    };
  }
}
