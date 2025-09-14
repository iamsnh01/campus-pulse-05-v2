/**
 * iOS Safari JavaScript Compatibility Utilities
 * Provides iOS detection, fallbacks, and performance optimizations
 */

// iOS Detection
export const isIOS = (): boolean => {
  if (typeof window === 'undefined') return false;
  
  return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
         (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
};

// iOS Version Detection
export const getIOSVersion = (): number | null => {
  if (!isIOS()) return null;
  
  const match = navigator.userAgent.match(/OS (\d+)_(\d+)_?(\d+)?/);
  if (match) {
    return parseInt(match[1], 10);
  }
  return null;
};

// Check for window object availability
export const isWindowAvailable = (): boolean => {
  return typeof window !== 'undefined';
};

// Check for specific browser APIs
export const isNotificationSupported = (): boolean => {
  return isWindowAvailable() && 'Notification' in window;
};

export const isServiceWorkerSupported = (): boolean => {
  return isWindowAvailable() && 'serviceWorker' in navigator;
};

export const isWebRTCSupported = (): boolean => {
  return isWindowAvailable() && 
         ('RTCPeerConnection' in window || 'webkitRTCPeerConnection' in window);
};

export const isLocalStorageSupported = (): boolean => {
  if (!isWindowAvailable()) return false;
  
  try {
    const test = '__localStorage_test__';
    localStorage.setItem(test, test);
    localStorage.removeItem(test);
    return true;
  } catch {
    return false;
  }
};

export const isSessionStorageSupported = (): boolean => {
  if (!isWindowAvailable()) return false;
  
  try {
    const test = '__sessionStorage_test__';
    sessionStorage.setItem(test, test);
    sessionStorage.removeItem(test);
    return true;
  } catch {
    return false;
  }
};

// Passive Event Listeners for better performance
export const addPassiveEventListener = (
  element: EventTarget,
  event: string,
  handler: EventListenerOrEventListenerObject,
  options: boolean | AddEventListenerOptions = {}
): void => {
  if (!isWindowAvailable()) return;
  
  // Use passive listeners for better performance on iOS
  let passiveOptions: AddEventListenerOptions = { passive: true };
  
  // Handle boolean options
  if (typeof options === 'boolean') {
    passiveOptions.capture = options;
  } else if (typeof options === 'object' && options !== null) {
    passiveOptions = { ...options, passive: true };
  }
  
  element.addEventListener(event, handler, passiveOptions);
};

// iOS-specific event handling
export const addIOSOptimizedEventListener = (
  element: EventTarget,
  event: string,
  handler: EventListenerOrEventListenerObject,
  options: boolean | AddEventListenerOptions = {}
): void => {
  if (!isWindowAvailable()) return;
  
  let optimizedOptions: AddEventListenerOptions = {};
  
  // Handle boolean options
  if (typeof options === 'boolean') {
    optimizedOptions = { capture: options };
  } else if (typeof options === 'object' && options !== null) {
    optimizedOptions = { ...options };
  }
  
  // iOS-specific optimizations
  if (isIOS()) {
    // Use passive listeners for touch events on iOS
    if (event.startsWith('touch') || event === 'scroll' || event === 'wheel') {
      optimizedOptions.passive = true;
    }
    
    // Prevent zoom on double tap for touch events
    if (event === 'touchend') {
      let lastTouchEnd = 0;
      const originalHandler = handler;
      
      handler = (e: Event) => {
        const now = Date.now();
        if (now - lastTouchEnd <= 300) {
          e.preventDefault();
        }
        lastTouchEnd = now;
        
        if (typeof originalHandler === 'function') {
          originalHandler.call(element, e);
        }
      };
    }
  }
  
  element.addEventListener(event, handler, optimizedOptions);
};

// Safe localStorage operations with fallbacks
export const safeLocalStorage = {
  getItem: (key: string): string | null => {
    if (!isLocalStorageSupported()) return null;
    
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  
  setItem: (key: string, value: string): boolean => {
    if (!isLocalStorageSupported()) return false;
    
    try {
      localStorage.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  },
  
  removeItem: (key: string): boolean => {
    if (!isLocalStorageSupported()) return false;
    
    try {
      localStorage.removeItem(key);
      return true;
    } catch {
      return false;
    }
  },
  
  clear: (): boolean => {
    if (!isLocalStorageSupported()) return false;
    
    try {
      localStorage.clear();
      return true;
    } catch {
      return false;
    }
  }
};

// Safe sessionStorage operations with fallbacks
export const safeSessionStorage = {
  getItem: (key: string): string | null => {
    if (!isSessionStorageSupported()) return null;
    
    try {
      return sessionStorage.getItem(key);
    } catch {
      return null;
    }
  },
  
  setItem: (key: string, value: string): boolean => {
    if (!isSessionStorageSupported()) return false;
    
    try {
      sessionStorage.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  },
  
  removeItem: (key: string): boolean => {
    if (!isSessionStorageSupported()) return false;
    
    try {
      sessionStorage.removeItem(key);
      return true;
    } catch {
      return false;
    }
  },
  
  clear: (): boolean => {
    if (!isSessionStorageSupported()) return false;
    
    try {
      sessionStorage.clear();
      return true;
    } catch {
      return false;
    }
  }
};

// iOS-specific performance optimizations
export const optimizeForIOS = (): void => {
  if (!isIOS() || !isWindowAvailable()) return;
  
  // Disable viewport zoom on iOS
  const viewport = document.querySelector('meta[name="viewport"]');
  if (viewport) {
    viewport.setAttribute('content', 
      'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover'
    );
  }
  
  // Add iOS-specific CSS classes
  document.documentElement.classList.add('ios-device');
  
  // Optimize touch events
  document.addEventListener('touchstart', () => {}, { passive: true });
  document.addEventListener('touchmove', () => {}, { passive: true });
  document.addEventListener('touchend', () => {}, { passive: true });
};

// Graceful API fallbacks
export const createNotificationFallback = (title: string, options?: NotificationOptions): void => {
  if (isNotificationSupported()) {
    try {
      new (window as any).Notification(title, options);
    } catch (error) {
      console.log('Could not create notification, using fallback:', error);
      // Fallback to console or custom notification
      console.log(`[Notification] ${title}: ${options?.body || ''}`);
    }
  } else {
    // Fallback to console or custom notification
    console.log(`[Notification] ${title}: ${options?.body || ''}`);
    // You can implement a custom notification UI here
  }
};

// Safe WebRTC operations
export const safeWebRTC = {
  createPeerConnection: (config?: RTCConfiguration): RTCPeerConnection | null => {
    if (!isWebRTCSupported()) return null;
    
    try {
      if ('RTCPeerConnection' in window) {
        return new RTCPeerConnection(config);
      } else if ('webkitRTCPeerConnection' in window) {
        return new (window as any).webkitRTCPeerConnection(config);
      }
    } catch {
      return null;
    }
    
    return null;
  }
};

// Safe notification wrapper to prevent "Can't find variable: Notification" errors
export const safeNotification = {
  permission: 'denied' as NotificationPermission,
  requestPermission: async (): Promise<NotificationPermission> => 'denied',
  constructor: function(title: string, options?: NotificationOptions) {
    // Do nothing - silent fallback
    console.log('Notification fallback:', title, options);
  }
};

// Safe Notification constructor that won't crash
export const SafeNotification = isNotificationSupported ? Notification : safeNotification.constructor as any;

// Safe permission check
export const getNotificationPermission = (): NotificationPermission => {
  if (!isWindowAvailable() || !isNotificationSupported()) {
    return 'denied';
  }
  try {
    return (window as any).Notification?.permission || 'denied';
  } catch (error) {
    console.log('Could not access Notification.permission:', error);
    return 'denied';
  }
};

// Safe permission request
export const requestNotificationPermission = async (): Promise<NotificationPermission> => {
  if (!isWindowAvailable() || !isNotificationSupported()) {
    return 'denied';
  }
  try {
    return await (window as any).Notification?.requestPermission() || 'denied';
  } catch (error) {
    console.log('Could not request notification permission:', error);
    return 'denied';
  }
};

// Safe notification creation
export const createSafeNotification = (title: string, options?: NotificationOptions): void => {
  if (!isWindowAvailable() || !isNotificationSupported()) {
    console.log('Notification fallback:', title, options);
    return;
  }
  
  try {
    const permission = getNotificationPermission();
    if (permission === 'granted') {
      new (window as any).Notification(title, options);
    } else {
      console.log('Notification permission not granted:', title, options);
    }
  } catch (error) {
    console.log('Could not create notification:', error);
    console.log('Notification fallback:', title, options);
  }
};

// Export all utilities
export default {
  isIOS,
  getIOSVersion,
  isWindowAvailable,
  isNotificationSupported,
  isServiceWorkerSupported,
  isWebRTCSupported,
  isLocalStorageSupported,
  isSessionStorageSupported,
  addPassiveEventListener,
  addIOSOptimizedEventListener,
  safeLocalStorage,
  safeSessionStorage,
  optimizeForIOS,
  createNotificationFallback,
  safeWebRTC,
  safeNotification,
  SafeNotification,
  getNotificationPermission,
  requestNotificationPermission,
  createSafeNotification
};
