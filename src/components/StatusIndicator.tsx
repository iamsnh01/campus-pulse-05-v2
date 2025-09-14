import { usePresence } from '@/hooks/usePresence';

interface StatusIndicatorProps {
  userId: string;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  className?: string;
}

const sizeClasses = {
  sm: 'w-2 h-2',
  md: 'w-3 h-3',
  lg: 'w-4 h-4',
};

const statusColors = {
  available: 'bg-success border-success/20',
  vibing: 'bg-primary border-primary/20',
  studying: 'bg-warning border-warning/20',
  offline: 'bg-muted border-muted/20',
};

const statusLabels = {
  available: 'Available',
  vibing: 'Vibing',
  studying: 'Studying',
  offline: 'Offline',
};

export const StatusIndicator = ({ 
  userId, 
  size = 'md', 
  showLabel = false,
  className = ""
}: StatusIndicatorProps) => {
  const { isUserOnline, getUserPresence } = usePresence();
  
  const presence = getUserPresence(userId);
  const isOnline = isUserOnline(userId);
  
  // Determine status - prioritize presence system, fallback to offline
  let status: keyof typeof statusColors = 'offline';
  if (presence && isOnline) {
    status = presence.status;
  }

  const sizeClass = sizeClasses[size];
  const colorClass = statusColors[status];
  const label = statusLabels[status];

  if (showLabel) {
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        <div className={`${sizeClass} rounded-full border-2 ${colorClass}`} />
        <span className="text-sm text-muted-foreground">{label}</span>
      </div>
    );
  }

  return (
    <div 
      className={`${sizeClass} rounded-full border-2 ${colorClass} ${className}`}
      title={label}
    />
  );
};