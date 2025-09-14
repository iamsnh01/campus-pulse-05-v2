import React from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ProfilePictureViewerProps {
  isOpen: boolean;
  onClose: () => void;
  imageUrl?: string | null;
  name?: string;
}

export const ProfilePictureViewer: React.FC<ProfilePictureViewerProps> = ({
  isOpen,
  onClose,
  imageUrl,
  name = 'User'
}) => {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl p-0 overflow-hidden bg-background/95 backdrop-blur">
        <div className="relative">
          <Button
            onClick={onClose}
            variant="ghost"
            size="icon"
            className="absolute top-2 right-2 z-10 rounded-full bg-background/80 hover:bg-background"
          >
            <X className="h-4 w-4" />
          </Button>
          
          <div className="flex items-center justify-center p-8 bg-gradient-to-b from-background/50 to-background">
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={`${name}'s profile picture`}
                className="max-w-full max-h-[70vh] rounded-lg shadow-2xl object-contain"
                onError={(e) => {
                  // If image fails to load, show avatar fallback
                  e.currentTarget.style.display = 'none';
                  const fallback = e.currentTarget.nextElementSibling;
                  if (fallback) {
                    (fallback as HTMLElement).style.display = 'flex';
                  }
                }}
              />
            ) : null}
            
            <Avatar 
              className="h-64 w-64 shadow-2xl"
              style={{ display: imageUrl ? 'none' : 'flex' }}
            >
              <AvatarImage src={imageUrl || undefined} />
              <AvatarFallback className="text-6xl">
                {name?.[0]?.toUpperCase() || 'U'}
              </AvatarFallback>
            </Avatar>
          </div>
          
          {name && (
            <div className="text-center pb-4 px-4">
              <p className="text-lg font-semibold">{name}</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};