// Ultra-aggressive cache busting and force update system
let lastVersion: string | null = null;
let updateCheckInterval: number | null = null;

export const initVersionCheck = () => {
  // Check immediately on load
  checkVersion();
  
  // Check every 5 seconds (more aggressive)
  if (updateCheckInterval) clearInterval(updateCheckInterval);
  updateCheckInterval = setInterval(checkVersion, 5000) as unknown as number;
  
  // Check on visibility change
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      checkVersion();
    }
  });
  
  // Check on focus
  window.addEventListener('focus', checkVersion);
  
  // Check on online
  window.addEventListener('online', checkVersion);
  
  // Check on any navigation
  window.addEventListener('popstate', checkVersion);
  
  // Force clear cache on load
  clearBrowserCache();
};

const checkVersion = async () => {
  try {
    // Fetch with ultra-aggressive cache busting
    const timestamp = Date.now();
    const randomStr = Math.random().toString(36).substring(7);
    const response = await fetch(`/version.json?t=${timestamp}&r=${randomStr}`, {
      method: 'GET',
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate, max-age=0, s-maxage=0, proxy-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
        'Surrogate-Control': 'no-store',
        'Clear-Site-Data': '"cache"'
      },
      cache: 'no-store',
      mode: 'cors',
      credentials: 'same-origin'
    });
    
    if (!response.ok) return;
    
    const data = await response.json();
    const currentVersion = `${data.version}-${data.buildTime}`;
    
    // First visit - store version
    if (!lastVersion) {
      lastVersion = currentVersion;
      localStorage.setItem('app-version', currentVersion);
      localStorage.setItem('app-version-time', Date.now().toString());
      return;
    }
    
    // Check for version change or force reload flag
    const storedVersion = localStorage.getItem('app-version');
    const storedTime = localStorage.getItem('app-version-time');
    const timeSinceLastVersion = storedTime ? Date.now() - parseInt(storedTime) : Infinity;
    
    // Force reload if:
    // 1. Version changed
    // 2. Force reload flag is set
    // 3. Version check is older than 1 hour (fallback)
    if (
      currentVersion !== lastVersion || 
      currentVersion !== storedVersion || 
      data.forceReload ||
      timeSinceLastVersion > 3600000 // 1 hour
    ) {
      console.log('New version detected! Forcing reload...');
      console.log('Previous:', lastVersion, 'Current:', currentVersion);
      
      // Clear all caches aggressively
      await clearAllCaches();
      
      // Clear storage
      clearBrowserCache();
      
      // Store new version
      localStorage.setItem('app-version', currentVersion);
      localStorage.setItem('app-version-time', Date.now().toString());
      
      // Force hard reload with multiple cache-busting techniques
      const url = new URL(window.location.href);
      url.searchParams.set('v', Date.now().toString());
      url.searchParams.set('cache', 'false');
      url.searchParams.set('r', Math.random().toString(36));
      
      // Use location.replace to prevent back button issues
      window.location.replace(url.toString());
    }
  } catch (error) {
    console.error('Version check failed:', error);
  }
};

const clearAllCaches = async () => {
  // Clear all browser caches
  if ('caches' in window) {
    try {
      const cacheNames = await caches.keys();
      await Promise.all(cacheNames.map(name => caches.delete(name)));
    } catch (e) {
      console.error('Failed to clear caches:', e);
    }
  }
  
  // Unregister all service workers
  if ('serviceWorker' in navigator) {
    try {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map(reg => reg.unregister()));
    } catch (e) {
      console.error('Failed to unregister service workers:', e);
    }
  }
};

const clearBrowserCache = () => {
  // Clear local storage except auth data
  const authData = localStorage.getItem('sb-lldlumlmvfpalcliubvr-auth-token');
  localStorage.clear();
  if (authData) {
    localStorage.setItem('sb-lldlumlmvfpalcliubvr-auth-token', authData);
  }
  
  // Clear session storage
  sessionStorage.clear();
  
  // Try to clear IndexedDB
  if ('indexedDB' in window) {
    indexedDB.databases().then(databases => {
      databases.forEach(db => {
        if (db.name && !db.name.includes('auth')) {
          indexedDB.deleteDatabase(db.name);
        }
      });
    }).catch(e => console.error('Failed to clear IndexedDB:', e));
  }
  
  // Force memory cleanup
  if (typeof (window as any).gc === 'function') {
    (window as any).gc();
  }
};

// Also add version to all fetch requests
const originalFetch = window.fetch;
window.fetch = function(...args) {
  const [resource, config] = args;
  
  // Add cache busting to all requests
  if (typeof resource === 'string' && !resource.includes('supabase')) {
    const url = new URL(resource, window.location.origin);
    if (!url.searchParams.has('cb')) {
      url.searchParams.set('cb', Date.now().toString());
    }
    args[0] = url.toString();
  }
  
  // Add no-cache headers
  const newConfig = {
    ...config,
    headers: {
      ...((config as any)?.headers || {}),
      'Cache-Control': 'no-cache'
    }
  };
  
  return originalFetch.apply(this, [args[0], newConfig]);
};