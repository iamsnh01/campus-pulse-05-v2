import { ReactNode } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface MobileFriendlyCardProps {
  title?: string;
  description?: string;
  children: ReactNode;
  className?: string;
  compact?: boolean;
}

export const MobileFriendlyCard = ({ 
  title, 
  description, 
  children, 
  className,
  compact = false 
}: MobileFriendlyCardProps) => {
  return (
    <Card className={cn('overflow-hidden', className)}>
      {(title || description) && (
        <CardHeader className={cn(
          compact ? 'p-4 sm:p-6 pb-2 sm:pb-3' : 'p-4 sm:p-6'
        )}>
          {title && (
            <CardTitle className="text-lg sm:text-xl lg:text-2xl">
              {title}
            </CardTitle>
          )}
          {description && (
            <CardDescription className="text-sm sm:text-base">
              {description}
            </CardDescription>
          )}
        </CardHeader>
      )}
      <CardContent className={cn(
        compact ? 'p-4 sm:p-6 pt-0' : 'p-4 sm:p-6',
        !title && !description && 'pt-4 sm:pt-6'
      )}>
        {children}
      </CardContent>
    </Card>
  );
};