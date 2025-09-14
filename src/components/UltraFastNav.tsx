import React, { memo, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { ultraFastDOM, ultraFastEvents, ultraFastAnimations } from '@/utils/ultraOptimized';

// Pre-computed navigation data
const NAV_ITEMS = [
  { path: '/feed', icon: '🏠', label: 'Feed' },
  { path: '/discover', icon: '🔍', label: 'Discover' },
  { path: '/clubs', icon: '👥', label: 'Clubs' },
  { path: '/messages', icon: '💬', label: 'Messages' },
  { path: '/lens-of-truth', icon: '👁️', label: 'Lens of Truth' },
  { path: '/campus-wall', icon: '📝', label: 'Campus Wall' },
] as const;

// Ultra-fast navigation item component
const NavItem = memo(({ 
  item, 
  isActive, 
  onClick 
}: {
  item: typeof NAV_ITEMS[0];
  isActive: boolean;
  onClick: () => void;
}) => {
  const itemRef = useRef<HTMLAnchorElement>(null);
  
  // Pre-computed classes for maximum performance
  const baseClasses = 'inline-flex items-center justify-center rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2';
  const activeClasses = isActive ? 'bg-accent/50 text-accent-foreground' : '';
  
  return (
    <Link
      ref={itemRef}
      to={item.path}
      onClick={onClick}
      className={`${baseClasses} ${activeClasses}`}
      style={{ 
        willChange: 'background-color, color',
        transform: 'translateZ(0)',
      }}
    >
      <span className="mr-2 text-base">{item.icon}</span>
      {item.label}
    </Link>
  );
});
NavItem.displayName = 'NavItem';

// Ultra-fast navigation component
export const UltraFastNav = memo(() => {
  const { user } = useAuth();
  const location = useLocation();
  const navRef = useRef<HTMLElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  
  // Ultra-fast active route check
  const isActiveRoute = (path: string) => location.pathname === path;
  
  // Ultra-fast scroll handler
  const handleScroll = ultraFastEvents.rafThrottle(() => {
    if (navRef.current) {
      const scrollY = window.scrollY;
      const shouldStick = scrollY > 10;
      ultraFastDOM.toggleClass(navRef.current, 'sticky-nav', shouldStick);
    }
  });
  
  // Ultra-fast mobile menu toggle
  const toggleMobileMenu = () => {
    if (mobileMenuRef.current) {
      const isHidden = mobileMenuRef.current.classList.contains('hidden');
      ultraFastDOM.toggleClass(mobileMenuRef.current, 'hidden', !isHidden);
      ultraFastDOM.toggleClass(mobileMenuRef.current, 'block', isHidden);
      
      if (isHidden) {
        ultraFastAnimations.slideIn(mobileMenuRef.current, 'right', 100);
      }
    }
  };
  
  // Ultra-fast theme toggle
  const toggleTheme = () => {
    const isDark = document.documentElement.classList.contains('dark');
    ultraFastDOM.toggleClass(document.documentElement, 'dark', !isDark);
  };
  
  // Attach scroll listener
  useEffect(() => {
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [handleScroll]);
  
  return (
    <nav 
      ref={navRef}
      className="bg-background/95 backdrop-blur-md border-b border-border/50 sticky top-0 z-[100] shadow-sm"
      style={{ 
        transform: 'translateZ(0)',
        willChange: 'transform, background-color',
      }}
    >
      <div className="container-responsive">
        <div className="flex justify-between items-center h-14 sm:h-16 lg:h-18">
          {/* Logo - Ultra-fast rendering */}
          <div className="flex items-center space-x-2 sm:space-x-4">
            <Link 
              to="/" 
              className="flex items-center space-x-2 group"
              style={{ willChange: 'transform' }}
            >
              <div 
                className="w-7 h-7 sm:w-8 sm:h-8 lg:w-10 lg:h-10 bg-gradient-to-br from-blue-500 via-purple-600 to-indigo-700 rounded-lg flex items-center justify-center shadow-lg group-hover:shadow-xl transition-all duration-300 relative overflow-hidden"
                style={{ willChange: 'transform, box-shadow' }}
              >
                <span className="text-white text-lg font-bold">X</span>
              </div>
              <span className="hidden sm:block text-lg sm:text-xl lg:text-2xl font-bold bg-gradient-to-r from-blue-500 to-purple-600 bg-clip-text text-transparent">
                Connect X
              </span>
            </Link>
          </div>

          {/* Desktop Navigation - Ultra-fast rendering */}
          <div className="hidden xl:flex items-center space-x-1">
            {NAV_ITEMS.map(item => (
              <NavItem
                key={item.path}
                item={item}
                isActive={isActiveRoute(item.path)}
                onClick={() => {
                  // Ultra-fast navigation feedback
                  if (navRef.current) {
                    ultraFastAnimations.scaleIn(navRef.current, 50);
                  }
                }}
              />
            ))}
          </div>

          {/* Right Side Actions - Ultra-fast rendering */}
          <div className="flex items-center space-x-2 sm:space-x-3 lg:space-x-4">
            {/* Theme Toggle - Ultra-fast */}
            <button
              className="inline-flex items-center justify-center rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              onClick={toggleTheme}
              style={{ willChange: 'background-color' }}
            >
              🌙
            </button>
            
            {/* User Menu - Ultra-fast rendering */}
            {user ? (
              <div className="relative">
                <button
                  className="inline-flex items-center justify-center rounded-full h-8 w-8 sm:h-9 sm:w-9 lg:h-10 lg:w-10 bg-gradient-to-br from-blue-500 to-purple-600 text-white font-medium transition-all duration-150 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  style={{ willChange: 'transform' }}
                >
                  {user.email?.charAt(0).toUpperCase() || 'U'}
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Link
                  to="/auth"
                  className="inline-flex items-center justify-center rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  style={{ willChange: 'background-color' }}
                >
                  Sign In
                </Link>
              </div>
            )}

            {/* Mobile Menu Button - Ultra-fast rendering */}
            <button
              className="xl:hidden inline-flex items-center justify-center rounded-md p-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              onClick={toggleMobileMenu}
              style={{ willChange: 'background-color' }}
            >
              ☰
            </button>
          </div>
        </div>
      </div>
      
      {/* Mobile Menu - Ultra-fast rendering */}
      <div 
        ref={mobileMenuRef}
        className="hidden xl:hidden border-t border-border/50 bg-background/95 backdrop-blur-md"
        style={{ willChange: 'opacity, transform' }}
      >
        <div className="p-4 space-y-2">
          {NAV_ITEMS.map(item => (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-colors hover:bg-accent hover:text-accent-foreground ${
                isActiveRoute(item.path) ? 'bg-accent/50 text-accent-foreground' : ''
              }`}
              onClick={() => {
                // Hide mobile menu after selection
                ultraFastDOM.toggleClass(mobileMenuRef.current!, 'hidden', true);
                ultraFastDOM.toggleClass(mobileMenuRef.current!, 'block', false);
              }}
              style={{ willChange: 'background-color' }}
            >
              <span className="mr-3 text-base">{item.icon}</span>
              {item.label}
            </Link>
          ))}
        </div>
      </div>
    </nav>
  );
});
UltraFastNav.displayName = 'UltraFastNav';
