import { ReactNode } from 'react';
import { Navigation } from './navigation';
import { TrialStatus } from '@/components/TrialStatus';

interface LayoutProps {
  children: ReactNode;
  className?: string;
  fullWidth?: boolean;
  noPadding?: boolean;
}

export const Layout = ({ 
  children, 
  className = "", 
  fullWidth = false,
  noPadding = false 
}: LayoutProps) => {
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <div className={`${fullWidth ? 'w-full' : 'container mx-auto'} ${noPadding ? '' : 'px-3 sm:px-4 lg:px-6 xl:px-8'}`}>
        <div className={`${fullWidth ? '' : 'max-w-7xl mx-auto'}`}>
          <TrialStatus context="banner" />
        </div>
      </div>
      <main className={`
        ${fullWidth ? 'w-full' : 'container mx-auto'}
        ${noPadding ? '' : 'px-3 sm:px-4 lg:px-6 xl:px-8'}
        pb-16 sm:pb-20 md:pb-8 
        pt-2 sm:pt-3 md:pt-4 lg:pt-6
        ${className}
      `}>
        <div className={`${fullWidth ? '' : 'max-w-7xl mx-auto'}`}>
          {children}
        </div>
      </main>
    </div>
  );
};

// Enhanced responsive layout variants
export const ResponsiveLayout = ({ 
  children, 
  className = "",
  variant = "default" // default, compact, spacious, fullscreen
}: {
  children: ReactNode;
  className?: string;
  variant?: "default" | "compact" | "spacious" | "fullscreen";
}) => {
  const variantClasses = {
    default: "py-4 sm:py-6 lg:py-8",
    compact: "py-2 sm:py-3 lg:py-4",
    spacious: "py-6 sm:py-8 lg:py-12 xl:py-16",
    fullscreen: "py-0"
  };

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main className={`
        container mx-auto
        px-3 sm:px-4 lg:px-6 xl:px-8
        pb-16 sm:pb-20 md:pb-8 
        pt-2 sm:pt-3 md:pt-4 lg:pt-6
        ${variantClasses[variant]}
        ${className}
      `}>
        <div className="max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
};

// Mobile-first layout component
export const MobileFirstLayout = ({ 
  children, 
  className = "",
  sidebar,
  sidebarPosition = "left" // left, right
}: {
  children: ReactNode;
  className?: string;
  sidebar?: ReactNode;
  sidebarPosition?: "left" | "right";
}) => {
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <div className="flex flex-col lg:flex-row min-h-screen">
        {/* Sidebar - Hidden on mobile, shown on large screens */}
        {sidebar && (
          <div className={`
            hidden lg:block lg:w-80 xl:w-96
            bg-sidebar border-r border-border
            ${sidebarPosition === 'left' ? 'order-first' : 'order-last'}
          `}>
            {sidebar}
          </div>
        )}
        
        {/* Main content */}
        <main className={`
          flex-1
          px-3 sm:px-4 lg:px-6 xl:px-8
          pb-16 sm:pb-20 lg:pb-8 
          pt-2 sm:pt-3 lg:pt-4 xl:pt-6
          ${className}
        `}>
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

// Feed-specific layout with responsive grid
export const FeedLayout = ({ 
  children, 
  sidebar,
  className = ""
}: {
  children: ReactNode;
  sidebar?: ReactNode;
  className?: string;
}) => {
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <div className="container mx-auto px-3 sm:px-4 lg:px-6 xl:px-8 py-4 sm:py-6 lg:py-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
            {/* Main content */}
            <div className="lg:col-span-2 space-y-4 sm:space-y-6 min-w-0">
              {children}
            </div>
            
            {/* Sidebar - Hidden on mobile, shown on large screens */}
            {sidebar && (
              <div className="hidden lg:block space-y-6">
                {sidebar}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// Card layout for consistent spacing
export const CardLayout = ({ 
  children, 
  className = "",
  padding = "default" // none, small, default, large
}: {
  children: ReactNode;
  className?: string;
  padding?: "none" | "small" | "default" | "large";
}) => {
  const paddingClasses = {
    none: "",
    small: "p-3 sm:p-4",
    default: "p-4 sm:p-6 lg:p-8",
    large: "p-6 sm:p-8 lg:p-10 xl:p-12"
  };

  return (
    <div className={`
      bg-card border border-border rounded-lg shadow-sm
      ${paddingClasses[padding]}
      ${className}
    `}>
      {children}
    </div>
  );
};

// Section layout for consistent vertical spacing
export const SectionLayout = ({ 
  children, 
  className = "",
  spacing = "default" // none, small, default, large
}: {
  children: ReactNode;
  className?: string;
  spacing?: "none" | "small" | "default" | "large";
}) => {
  const spacingClasses = {
    none: "",
    small: "space-y-3 sm:space-y-4",
    default: "space-y-4 sm:space-y-6 lg:space-y-8",
    large: "space-y-6 sm:space-y-8 lg:space-y-10 xl:space-y-12"
  };

  return (
    <section className={`
      ${spacingClasses[spacing]}
      ${className}
    `}>
      {children}
    </section>
  );
};