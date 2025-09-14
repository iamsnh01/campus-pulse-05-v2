import React, { useState } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ProfilePictureViewer } from '@/components/ProfilePictureViewer';
import { cn } from '@/lib/utils';

interface ClickableAvatarProps {
  src?: string | null;
  fallback?: string;
  name?: string;
  className?: string;
  onClick?: () => void; // Optional custom click handler
  enableViewer?: boolean; // Allow disabling the viewer
}

export const ClickableAvatar: React.FC<ClickableAvatarProps> = ({
  src,
  fallback,
  name,
  className,
  onClick,
  enableViewer = true
}) => {
  const [viewerOpen, setViewerOpen] = useState(false);

  const handleClick = () => {
    if (onClick) {
      onClick();
    } else if (enableViewer && src) {
      setViewerOpen(true);
    }
  };

  const displayFallback = fallback || name?.[0]?.toUpperCase() || 'U';

  return (
    <>
      <Avatar 
        className={cn(
          className,
          enableViewer && src && "cursor-pointer hover:opacity-80 transition-opacity"
        )}
        onClick={handleClick}
      >
        <AvatarImage src={src || undefined} />
        <AvatarFallback>{displayFallback}</AvatarFallback>
      </Avatar>

      {enableViewer && (
        <ProfilePictureViewer
          isOpen={viewerOpen}
          onClose={() => setViewerOpen(false)}
          imageUrl={src}
          name={name}
        />
      )}
    </>
  );
};