import React from 'react';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';

interface LastSeenStatusProps {
  lastSeen?: string;
  isOnline?: boolean;
  className?: string;
}

export const LastSeenStatus: React.FC<LastSeenStatusProps> = ({
  lastSeen,
  isOnline,
  className
}) => {
  if (isOnline) {
    return (
      <span className={cn('text-xs text-green-500', className)}>
        Online
      </span>
    );
  }

  if (lastSeen) {
    return (
      <span className={cn('text-xs text-muted-foreground', className)}>
        Last seen {formatDistanceToNow(new Date(lastSeen), { addSuffix: true })}
      </span>
    );
  }

  return null;
};