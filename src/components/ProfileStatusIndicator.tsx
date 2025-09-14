import { Badge } from '@/components/ui/badge';
import { Circle } from 'lucide-react';

interface ProfileStatusIndicatorProps {
  status: 'available' | 'vibing' | 'studying' | 'offline';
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
  available: 'bg-green-500 border-green-500/20',
  vibing: 'bg-blue-500 border-blue-500/20',
  studying: 'bg-yellow-500 border-yellow-500/20',
  offline: 'bg-gray-400 border-gray-400/20',
};

const statusLabels = {
  available: 'Available',
  vibing: 'Vibing',
  studying: 'Studying',
  offline: 'Offline',
};

export const ProfileStatusIndicator = ({ 
  status, 
  size = 'md', 
  showLabel = false,
  className = ""
}: ProfileStatusIndicatorProps) => {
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
