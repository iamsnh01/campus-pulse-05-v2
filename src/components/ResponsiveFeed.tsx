import React from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { 
  Heart, 
  MessageCircle, 
  Share2, 
  Bookmark,
  MoreHorizontal,
  Video,
  Smile,
  TrendingUp,
  Trophy,
  Users,
  Image as ImageIcon,
  MessageSquare,
  Filter
} from 'lucide-react';

interface ResponsiveFeedProps {
  children: React.ReactNode;
  sidebar?: React.ReactNode;
}

export const ResponsiveFeed: React.FC<ResponsiveFeedProps> = ({ children, sidebar }) => {
  return (
    <div className="container mx-auto px-3 sm:px-4 lg:px-6 xl:px-8 py-4 sm:py-6 lg:py-8">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          {/* Main Feed Content */}
          <div className="lg:col-span-2 space-y-4 sm:space-y-6">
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
  );
};

// Responsive card component
export const ResponsiveCard: React.FC<{
  children: React.ReactNode;
  className?: string;
  padding?: 'small' | 'default' | 'large';
}> = ({ children, className = '', padding = 'default' }) => {
  const paddingClasses = {
    small: 'p-3 sm:p-4',
    default: 'p-4 sm:p-6 lg:p-8',
    large: 'p-6 sm:p-8 lg:p-10 xl:p-12'
  };

  return (
    <Card className={`overflow-hidden ${className}`}>
      <CardContent className={`p-0 ${paddingClasses[padding]}`}>
        {children}
      </CardContent>
    </Card>
  );
};

// Responsive button component
export const ResponsiveButton: React.FC<{
  children: React.ReactNode;
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
  size?: 'default' | 'sm' | 'lg' | 'icon';
  className?: string;
  onClick?: () => void;
  disabled?: boolean;
}> = ({ 
  children, 
  variant = 'default', 
  size = 'default', 
  className = '', 
  onClick, 
  disabled = false 
}) => {
  return (
    <Button
      variant={variant}
      size={size}
      className={`touch-target mobile-button ${className}`}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </Button>
  );
};

// Responsive avatar component
export const ResponsiveAvatar: React.FC<{
  src?: string;
  fallback: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}> = ({ src, fallback, size = 'md' }) => {
  const sizeClasses = {
    sm: 'w-6 h-6 sm:w-8 sm:h-8',
    md: 'w-8 h-8 sm:w-10 sm:h-10 lg:w-12 lg:h-12',
    lg: 'w-10 h-10 sm:w-12 sm:h-12 lg:w-16 lg:h-16',
    xl: 'w-12 h-12 sm:w-16 sm:h-16 lg:w-20 lg:h-20'
  };

  return (
    <Avatar className={`${sizeClasses[size]} flex-shrink-0`}>
      <AvatarImage src={src} />
      <AvatarFallback className="text-xs sm:text-sm">
        {fallback}
      </AvatarFallback>
    </Avatar>
  );
};

// Responsive text component
export const ResponsiveText: React.FC<{
  children: React.ReactNode;
  variant?: 'xs' | 'sm' | 'base' | 'lg' | 'xl' | '2xl';
  className?: string;
}> = ({ children, variant = 'base', className = '' }) => {
  const variantClasses = {
    xs: 'text-xs',
    sm: 'text-sm sm:text-base',
    base: 'text-sm sm:text-base lg:text-lg',
    lg: 'text-base sm:text-lg lg:text-xl',
    xl: 'text-lg sm:text-xl lg:text-2xl',
    '2xl': 'text-xl sm:text-2xl lg:text-3xl'
  };

  return (
    <span className={`${variantClasses[variant]} ${className}`}>
      {children}
    </span>
  );
};

// Responsive spacing component
export const ResponsiveSpacer: React.FC<{
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  axis?: 'x' | 'y' | 'both';
}> = ({ size = 'md', axis = 'y' }) => {
  const sizeClasses = {
    xs: 'space-2 sm:space-3',
    sm: 'space-3 sm:space-4',
    md: 'space-4 sm:space-6 lg:space-8',
    lg: 'space-6 sm:space-8 lg:space-10 xl:space-12',
    xl: 'space-8 sm:space-10 lg:space-12 xl:space-16'
  };

  const axisClasses = {
    x: 'space-x-2 sm:space-x-3 lg:space-x-4',
    y: 'space-y-2 sm:space-y-3 lg:space-y-4',
    both: 'space-2 sm:space-3 lg:space-4'
  };

  return (
    <div className={`${sizeClasses[size]} ${axisClasses[axis]}`} />
  );
};
