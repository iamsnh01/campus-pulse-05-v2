import { useState, useEffect, memo, useMemo, useCallback } from 'react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import { Button } from './button';
import { Badge } from './badge';
import { useAuth } from '@/hooks/useAuth';
import { useResponsive, useTouchDevice } from '@/hooks/use-mobile';
import { supabase } from '@/integrations/supabase/client';
import { ThemeToggle } from './ThemeToggle';
import {
  Home,
  Search,
  Users,
  MessageCircle,
  User,
  Settings,
  LogOut,
  Menu,
  Shield,
  Eye,
  MessageSquare,
  X,
  Plus
} from 'lucide-react';
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  NavigationMenu as NavigationMenuPrimitive,
} from '@/components/ui/navigation-menu';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Sheet, SheetContent, SheetTrigger, SheetClose } from '@/components/ui/sheet';

// Memoized navigation items to prevent re-creation on every render
const navigationItems = [
  { path: '/feed', icon: Home, label: 'Feed', description: 'View campus updates' },
  { path: '/discover', icon: Search, label: 'Discover', description: 'Find new connections' },
  { path: '/clubs', icon: Users, label: 'Clubs', description: 'Join student organizations' },
  { path: '/messages', icon: MessageCircle, label: 'Messages', description: 'Chat with friends' },
  { path: '/lens-of-truth', icon: Eye, label: 'Lens of Truth', description: 'Fact-checking platform' },
  { path: '/campus-wall', icon: MessageSquare, label: 'Campus Wall', description: 'Public discussions' },
];

const adminItems = [
  { path: '/admin/dashboard', icon: Shield, label: 'Admin', description: 'Administrative tools' },
];

// Memoized navigation item component
const NavigationItem = memo(({ item, isActive, onNavigate }: {
  item: typeof navigationItems[0];
  isActive: boolean;
  onNavigate: () => void;
}) => (
  <NavigationMenuItem>
    <NavigationMenuLink asChild>
      <Link
        to={item.path}
        onClick={onNavigate}
        className={`group inline-flex h-10 w-max items-center justify-center rounded-md bg-background px-3 lg:px-4 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground focus:outline-none disabled:pointer-events-none disabled:opacity-50 data-[active]:bg-accent/50 data-[state=open]:bg-accent/50 ${
          isActive ? 'bg-accent/50 text-accent-foreground' : ''
        }`}
      >
        <item.icon className="h-4 w-4 mr-2" />
        {item.label}
      </Link>
    </NavigationMenuLink>
  </NavigationMenuItem>
));
NavigationItem.displayName = 'NavigationItem';

// Memoized mobile navigation item component
const MobileNavigationItem = memo(({ item, isActive, onNavigate }: {
  item: typeof navigationItems[0];
  isActive: boolean;
  onNavigate: () => void;
}) => (
  <SheetClose asChild>
    <Link
      to={item.path}
      onClick={onNavigate}
      className={`flex items-center px-4 py-3 text-sm font-medium rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors touch-target ${
        isActive ? 'bg-accent/50 text-accent-foreground' : ''
      }`}
    >
      <item.icon className="mr-3 h-4 w-4" />
      <div className="flex-1">
        <div className="font-medium">{item.label}</div>
        <div className="text-xs text-muted-foreground">{item.description}</div>
      </div>
    </Link>
  </SheetClose>
));
MobileNavigationItem.displayName = 'MobileNavigationItem';

export const Navigation = memo(() => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [userProfile, setUserProfile] = useState<any>(null);
  const { isMobile, isTablet, isDesktop } = useResponsive();
  const isTouchDevice = useTouchDevice();

  const isActiveRoute = useCallback((path: string) => {
    return location.pathname === path;
  }, [location.pathname]);

  const handleSignOut = useCallback(async () => {
    await signOut();
    navigate('/');
  }, [signOut, navigate]);

  const fetchUserProfile = useCallback(async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (data && !error) {
        setUserProfile(data);
      }
    } catch (error) {
      console.error('Error fetching user profile:', error);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchUserProfile();
    }
  }, [user, fetchUserProfile]);

  // Memoize navigation items rendering
  const desktopNavigationItems = useMemo(() => 
    navigationItems.map((item) => (
      <NavigationItem
        key={item.path}
        item={item}
        isActive={isActiveRoute(item.path)}
        onNavigate={() => {}}
      />
    )), [isActiveRoute]
  );

  const mobileNavigationItems = useMemo(() => 
    navigationItems.map((item) => (
      <MobileNavigationItem
        key={item.path}
        item={item}
        isActive={isActiveRoute(item.path)}
        onNavigate={() => {}}
      />
    )), [isActiveRoute]
  );

  const isAdmin = useMemo(() => user?.email === 'iamsnh01@icloud.com', [user?.email]);

  return (
    <nav className="bg-background/95 backdrop-blur-md border-b border-border/50 sticky top-0 z-[100] shadow-sm will-change-transform">
      <div className="container-responsive">
        <div className="flex justify-between items-center h-14 sm:h-16 lg:h-18">
          {/* Logo and Brand */}
          <div className="flex items-center space-x-2 sm:space-x-4">
            <Link to="/" className="flex items-center space-x-2 group">
              <div className="w-7 h-7 sm:w-8 sm:h-8 lg:w-10 lg:h-10 bg-gradient-to-br from-blue-500 via-purple-600 to-indigo-700 rounded-lg flex items-center justify-center shadow-lg group-hover:shadow-xl transition-all duration-300 relative overflow-hidden">
                {/* Background glow effect */}
                <div className="absolute inset-0 bg-gradient-to-br from-blue-400/20 to-purple-500/20 rounded-lg group-hover:from-blue-300/30 group-hover:to-purple-400/30 transition-all duration-300"></div>
                
                {/* Network Nodes forming X */}
                <svg 
                  viewBox="0 0 24 24" 
                  className="w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6 text-white relative z-10"
                  fill="currentColor"
                >
                  {/* Top-left to bottom-right diagonal nodes */}
                  <circle cx="6" cy="6" r="1.5" className="animate-pulse" style={{animationDelay: '0s'}} />
                  <circle cx="9" cy="9" r="1" className="animate-pulse" style={{animationDelay: '0.2s'}} />
                  <circle cx="12" cy="12" r="1.2" className="animate-pulse" style={{animationDelay: '0.4s'}} />
                  <circle cx="15" cy="15" r="1" className="animate-pulse" style={{animationDelay: '0.6s'}} />
                  <circle cx="18" cy="18" r="1.5" className="animate-pulse" style={{animationDelay: '0.8s'}} />
                  
                  {/* Top-right to bottom-left diagonal nodes */}
                  <circle cx="18" cy="6" r="1.5" className="animate-pulse" style={{animationDelay: '0.1s'}} />
                  <circle cx="15" cy="9" r="1" className="animate-pulse" style={{animationDelay: '0.3s'}} />
                  <circle cx="12" cy="12" r="1.2" className="animate-pulse" style={{animationDelay: '0.4s'}} />
                  <circle cx="9" cy="15" r="1" className="animate-pulse" style={{animationDelay: '0.5s'}} />
                  <circle cx="6" cy="18" r="1.5" className="animate-pulse" style={{animationDelay: '0.7s'}} />
                  
                  {/* Connection lines with gradient effect */}
                  <defs>
                    <linearGradient id="lineGradient1" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="currentColor" stopOpacity="0.8" />
                      <stop offset="50%" stopColor="currentColor" stopOpacity="0.4" />
                      <stop offset="100%" stopColor="currentColor" stopOpacity="0.8" />
                    </linearGradient>
                    <linearGradient id="lineGradient2" x1="100%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="currentColor" stopOpacity="0.8" />
                      <stop offset="50%" stopColor="currentColor" stopOpacity="0.4" />
                      <stop offset="100%" stopColor="currentColor" stopOpacity="0.8" />
                    </linearGradient>
                  </defs>
                  
                  <line x1="6" y1="6" x2="18" y2="18" stroke="url(#lineGradient1)" strokeWidth="0.8" opacity="0.7" />
                  <line x1="18" y1="6" x2="6" y2="18" stroke="url(#lineGradient2)" strokeWidth="0.8" opacity="0.7" />
                </svg>
                
                {/* Hover effect overlay */}
                <div className="absolute inset-0 bg-foreground/10 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              </div>
              <span className="hidden sm:block text-lg sm:text-xl lg:text-2xl font-bold bg-gradient-to-r from-[hsl(210,100%,50%)] to-[hsl(264,83%,70%)] bg-clip-text text-transparent">
                Connect X
              </span>
            </Link>
          </div>

          {/* Desktop Navigation - Hidden on mobile and tablet */}
          <div className="hidden xl:flex items-center space-x-1">
            <NavigationMenu>
              <NavigationMenuList className="space-x-1">
                {desktopNavigationItems}
                
                {/* Admin Link - Only visible to specific user */}
                {isAdmin && (
                  <NavigationItem
                    item={adminItems[0]}
                    isActive={isActiveRoute('/admin/dashboard')}
                    onNavigate={() => {}}
                  />
                )}
              </NavigationMenuList>
            </NavigationMenu>
          </div>

          {/* Right Side Actions */}
          <div className="flex items-center space-x-2 sm:space-x-3 lg:space-x-4">
            
            {/* Theme Toggle */}
            <ThemeToggle />
            
            {/* User Menu */}
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-8 w-8 sm:h-9 sm:w-9 lg:h-10 lg:w-10 rounded-full touch-target">
                    <Avatar className="h-8 w-8 sm:h-9 sm:w-9 lg:h-10 lg:w-10">
                      <AvatarImage src={userProfile?.avatar_url || undefined} />
                      <AvatarFallback className="text-xs sm:text-sm">
                        {userProfile?.full_name || userProfile?.username || 'User'}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56 sm:w-64" align="end" forceMount>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">
                        {userProfile?.full_name || 'User'}
                      </p>
                      <p className="text-xs leading-none text-muted-foreground">
                        {user.email}
                      </p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link to="/profile" className="cursor-pointer touch-target">
                      <User className="mr-2 h-4 w-4" />
                      <span>Profile</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/settings" className="cursor-pointer touch-target">
                      <Settings className="mr-2 h-4 w-4" />
                      <span>Settings</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleSignOut} className="cursor-pointer touch-target">
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Log out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className="flex items-center space-x-2">
                <Button variant="ghost" asChild size="sm" className="hidden sm:inline-flex">
                  <Link to="/auth">Sign In</Link>
                </Button>
                <Button asChild size="sm" className="hidden sm:inline-flex">
                  <Link to="/auth">Sign Up</Link>
                </Button>
                {/* Mobile auth button */}
                <Button asChild size="sm" className="sm:hidden">
                  <Link to="/auth">Sign In</Link>
                </Button>
              </div>
            )}

            {/* Mobile Menu Button */}
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="sm" className="xl:hidden touch-target">
                  <Menu className="h-5 w-5" />
                  <span className="sr-only">Toggle menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[280px] sm:w-[320px] lg:w-[360px] p-0">
                <div className="flex flex-col h-full">
                  {/* Header */}
                  <div className="flex items-center justify-between p-4 border-b border-border">
                    <h2 className="text-lg font-semibold tracking-tight text-foreground">Menu</h2>
                    <SheetClose asChild>
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                        <X className="h-4 w-4" />
                      </Button>
                    </SheetClose>
                  </div>

                  {/* Navigation Items */}
                  <div className="flex-1 overflow-y-auto">
                    <div className="p-4 space-y-1">
                      {mobileNavigationItems}
                      
                      {/* Admin Link in Mobile Menu */}
                      {isAdmin && (
                        <MobileNavigationItem
                          item={adminItems[0]}
                          isActive={isActiveRoute('/admin/dashboard')}
                          onNavigate={() => {}}
                        />
                      )}
                    </div>

                    {/* User Section */}
                    {user && (
                      <div className="border-t border-border p-4 space-y-1">
                        <div className="px-4 py-2">
                          <p className="text-sm font-medium text-foreground">{userProfile?.full_name || 'User'}</p>
                          <p className="text-xs text-muted-foreground">{user.email}</p>
                        </div>
                        
                        <SheetClose asChild>
                          <Link
                            to="/profile"
                            className="flex items-center px-4 py-3 text-sm font-medium rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors touch-target"
                          >
                            <User className="mr-3 h-4 w-4" />
                            Profile
                          </Link>
                        </SheetClose>
                        
                        <SheetClose asChild>
                          <Link
                            to="/settings"
                            className="flex items-center px-4 py-3 text-sm font-medium rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors touch-target"
                          >
                            <Settings className="mr-3 h-4 w-4" />
                            Settings
                          </Link>
                        </SheetClose>
                        
                        <button
                          onClick={handleSignOut}
                          className="flex w-full items-center px-4 py-3 text-sm font-medium rounded-lg hover:bg-accent hover:text-accent-foreground transition-colors touch-target text-left"
                        >
                          <LogOut className="mr-3 h-4 w-4" />
                          Log out
                        </button>
                      </div>
                    )}

                    {/* Guest Section */}
                    {!user && (
                      <div className="border-t border-border p-4 space-y-3">
                        <SheetClose asChild>
                          <Link
                            to="/auth"
                            className="flex w-full items-center justify-center px-4 py-3 text-sm font-medium bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors touch-target"
                          >
                            <Plus className="mr-2 h-4 w-4" />
                            Get Started
                          </Link>
                        </SheetClose>
                      </div>
                    )}
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </nav>
  );
});
Navigation.displayName = 'Navigation';