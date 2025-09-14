import { useCallback, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

interface NavigationGuardOptions {
  minDelay?: number; // Minimum delay between navigations in ms
  showWarning?: boolean; // Whether to show a warning for rapid navigation
}

export const useNavigationGuard = (options: NavigationGuardOptions = {}) => {
  const { minDelay = 1000, showWarning = true } = options;
  const navigate = useNavigate();
  const location = useLocation();
  const lastNavigationTime = useRef<number>(0);
  const isNavigating = useRef<boolean>(false);
  const navigationTimeout = useRef<NodeJS.Timeout | null>(null);

  // Clear any pending navigation timeout when component unmounts
  useEffect(() => {
    return () => {
      if (navigationTimeout.current) {
        clearTimeout(navigationTimeout.current);
      }
    };
  }, []);

  // Handle iOS web view errors
  useEffect(() => {
    const handleError = (event: ErrorEvent) => {
      // Check if it's an iOS navigation error
      if (event.error && event.error.message && 
          (event.error.message.includes('NSURLErrorDomain') || 
           event.error.message.includes('code=-999'))) {
        console.warn('iOS navigation error detected:', event.error);
        
        // Reset navigation state
        isNavigating.current = false;
        if (navigationTimeout.current) {
          clearTimeout(navigationTimeout.current);
        }
        
        // Show user-friendly message
        if (showWarning) {
          // You can integrate this with your toast system
          console.log('Navigation was interrupted. Please try again.');
        }
      }
    };

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      if (event.reason && event.reason.message && 
          (event.reason.message.includes('NSURLErrorDomain') || 
           event.reason.message.includes('code=-999'))) {
        console.warn('iOS navigation promise rejection:', event.reason);
        isNavigating.current = false;
      }
    };

    window.addEventListener('error', handleError);
    window.addEventListener('unhandledrejection', handleUnhandledRejection);

    return () => {
      window.removeEventListener('error', handleError);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, [showWarning]);

  const safeNavigate = useCallback((to: string, options?: any) => {
    const now = Date.now();
    const timeSinceLastNavigation = now - lastNavigationTime.current;

    // Prevent rapid navigation
    if (timeSinceLastNavigation < minDelay) {
      if (showWarning) {
        console.warn(`Navigation blocked: Please wait ${Math.ceil((minDelay - timeSinceLastNavigation) / 1000)}s before navigating again`);
      }
      return false;
    }

    // Prevent multiple simultaneous navigations
    if (isNavigating.current) {
      if (showWarning) {
        console.warn('Navigation already in progress. Please wait.');
      }
      return false;
    }

    // Set navigation state
    isNavigating.current = true;
    lastNavigationTime.current = now;

    // Clear any existing timeout
    if (navigationTimeout.current) {
      clearTimeout(navigationTimeout.current);
    }

    // Set a timeout to reset navigation state
    navigationTimeout.current = setTimeout(() => {
      isNavigating.current = false;
    }, minDelay);

    try {
      // Perform navigation
      navigate(to, options);
      return true;
    } catch (error) {
      console.error('Navigation error:', error);
      isNavigating.current = false;
      if (navigationTimeout.current) {
        clearTimeout(navigationTimeout.current);
      }
      return false;
    }
  }, [navigate, minDelay, showWarning]);

  const safeNavigateWithDelay = useCallback((to: string, delay: number = minDelay, options?: any) => {
    setTimeout(() => {
      safeNavigate(to, options);
    }, delay);
  }, [safeNavigate, minDelay]);

  const isNavigationBlocked = useCallback(() => {
    const now = Date.now();
    const timeSinceLastNavigation = now - lastNavigationTime.current;
    return timeSinceLastNavigation < minDelay || isNavigating.current;
  }, [minDelay]);

  const getNavigationDelay = useCallback(() => {
    const now = Date.now();
    const timeSinceLastNavigation = now - lastNavigationTime.current;
    return Math.max(0, minDelay - timeSinceLastNavigation);
  }, [minDelay]);

  return {
    safeNavigate,
    safeNavigateWithDelay,
    isNavigationBlocked,
    getNavigationDelay,
    isNavigating: isNavigating.current,
    currentLocation: location.pathname
  };
};
