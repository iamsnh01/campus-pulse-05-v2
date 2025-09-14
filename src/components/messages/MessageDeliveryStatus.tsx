import React from 'react';
import { Check, CheckCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MessageDeliveryStatusProps {
  status: 'sent' | 'delivered' | 'read';
  className?: string;
}

export const MessageDeliveryStatus: React.FC<MessageDeliveryStatusProps> = ({
  status,
  className
}) => {
  if (status === 'sent') {
    return (
      <Check className={cn('h-3 w-3 text-muted-foreground', className)} />
    );
  }

  if (status === 'delivered') {
    return (
      <CheckCheck className={cn('h-3 w-3 text-muted-foreground', className)} />
    );
  }

  if (status === 'read') {
    return (
      <CheckCheck className={cn('h-3 w-3 text-primary', className)} />
    );
  }

  return null;
};