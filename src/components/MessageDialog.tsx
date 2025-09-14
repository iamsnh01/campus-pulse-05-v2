import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { MessageCircle, Phone, Video } from 'lucide-react';
import { CallDialog } from './CallDialog';

interface UserProfile {
  id: string;
  full_name: string;
  username: string;
  avatar_url: string;
}

interface MessageDialogProps {
  recipientProfile: UserProfile | null;
  showCallButtons?: boolean;
}

export const MessageDialog = ({ recipientProfile, showCallButtons = true }: MessageDialogProps) => {
  const navigate = useNavigate();
  const [showCallDialog, setShowCallDialog] = useState(false);
  const [callType, setCallType] = useState<'audio' | 'video'>('audio');

  // Don't render anything if no recipient profile
  if (!recipientProfile) {
    return null;
  }

  const handleStartChat = () => {
    console.log('MessageDialog - handleStartChat called');
    console.log('MessageDialog - recipientProfile:', recipientProfile);
    console.log('MessageDialog - navigating to:', `/messages?user=${recipientProfile.id}`);
    navigate(`/messages?user=${recipientProfile.id}`);
  };

  const handleCall = (type: 'audio' | 'video') => {
    setCallType(type);
    setShowCallDialog(true);
  };

  return (
    <div className="flex flex-col gap-1 w-full">
      <Button 
        size="sm" 
        variant="default" 
        onClick={handleStartChat} 
        className="bg-gradient-primary hover:opacity-90 w-full gap-1 text-xs h-8"
      >
        <MessageCircle className="h-3 w-3" />
        <span>Message</span>
      </Button>
      
      {showCallButtons && (
        <div className="flex gap-1">
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleCall('audio')}
            className="flex-1 gap-1 text-xs h-8"
          >
            <Phone className="h-3 w-3" />
            <span className="hidden sm:inline">Call</span>
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleCall('video')}
            className="flex-1 gap-1 text-xs h-8"
          >
            <Video className="h-3 w-3" />
            <span className="hidden sm:inline">Video</span>
          </Button>
        </div>
      )}

      <CallDialog
        isOpen={showCallDialog}
        onClose={() => setShowCallDialog(false)}
        recipientId={recipientProfile.id}
        recipientName={recipientProfile.full_name || recipientProfile.username}
        recipientAvatar={recipientProfile.avatar_url}
        callType={callType}
      />
    </div>
  );
};