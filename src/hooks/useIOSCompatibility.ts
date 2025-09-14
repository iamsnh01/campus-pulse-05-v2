import { useEffect, useState } from 'react';
import {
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
  safeWebRTC
} from '@/utils/iosCompatibility';

/**
 * Hook for using iOS compatibility features throughout the app
 * Provides iOS detection, fallbacks, and performance optimizations
 */
export const useIOSCompatibility = () => {
  const [isIOSDevice, setIsIOSDevice] = useState(false);
  const [iosVersion, setIOSVersion] = useState<number | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    // Initialize iOS compatibility
    if (isWindowAvailable()) {
      const deviceIsIOS = isIOS();
      setIsIOSDevice(deviceIsIOS);
      
      if (deviceIsIOS) {
        const version = getIOSVersion();
        setIOSVersion(version);
        
        // Apply iOS optimizations
        optimizeForIOS();
      }
      
      setIsInitialized(true);
    }
  }, []);

  // Safe notification creation with fallbacks
  const showNotification = (title: string, options?: NotificationOptions) => {
    createNotificationFallback(title, options);
  };

  // Safe localStorage operations
  const getLocalStorageItem = (key: string): string | null => {
    return safeLocalStorage.getItem(key);
  };

  const setLocalStorageItem = (key: string, value: string): boolean => {
    return safeLocalStorage.setItem(key, value);
  };

  const removeLocalStorageItem = (key: string): boolean => {
    return safeLocalStorage.removeItem(key);
  };

  const clearLocalStorage = (): boolean => {
    return safeLocalStorage.clear();
  };

  // Safe sessionStorage operations
  const getSessionStorageItem = (key: string): string | null => {
    return safeSessionStorage.getItem(key);
  };

  const setSessionStorageItem = (key: string, value: string): boolean => {
    return safeSessionStorage.setItem(key, value);
  };

  const removeSessionStorageItem = (key: string): boolean => {
    return safeSessionStorage.removeItem(key);
  };

  const clearSessionStorage = (): boolean => {
    return safeSessionStorage.clear();
  };

  // WebRTC operations
  const createPeerConnection = (config?: RTCConfiguration): RTCPeerConnection | null => {
    return safeWebRTC.createPeerConnection(config);
  };

  return {
    // Device information
    isIOSDevice,
    iosVersion,
    isInitialized,
    
    // Browser capability checks
    isWindowAvailable: isWindowAvailable(),
    isNotificationSupported: isNotificationSupported(),
    isServiceWorkerSupported: isServiceWorkerSupported(),
    isWebRTCSupported: isWebRTCSupported(),
    isLocalStorageSupported: isLocalStorageSupported(),
    isSessionStorageSupported: isSessionStorageSupported(),
    
    // Event listener utilities
    addPassiveEventListener,
    addIOSOptimizedEventListener,
    
    // Safe storage operations
    getLocalStorageItem,
    setLocalStorageItem,
    removeLocalStorageItem,
    clearLocalStorage,
    getSessionStorageItem,
    setSessionStorageItem,
    removeSessionStorageItem,
    clearSessionStorage,
    
    // Notification utilities
    showNotification,
    
    // WebRTC utilities
    createPeerConnection,
    
    // Utility functions
    optimizeForIOS
  };
};

export default useIOSCompatibility;
