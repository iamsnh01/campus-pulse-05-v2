import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Phone, PhoneOff, Video } from 'lucide-react';
import { useRingtone } from '@/hooks/useRingtone';

interface IncomingCallDialogProps {
  isOpen: boolean;
  callerName: string;
  callerAvatar?: string;
  callType: 'audio' | 'video';
  onAccept: () => void;
  onReject: () => void;
}

export const IncomingCallDialog = ({
  isOpen,
  callerName,
  callerAvatar,
  callType,
  onAccept,
  onReject
}: IncomingCallDialogProps) => {
  const { startRinging, stopRinging } = useRingtone();
  const [isRinging, setIsRinging] = useState(false);

  // Start ringing when dialog opens
  useEffect(() => {
    const handleRinging = async () => {
      if (isOpen && !isRinging) {
        await startRinging();
        setIsRinging(true);
      } else if (!isOpen && isRinging) {
        stopRinging();
        setIsRinging(false);
      }
    };
    
    handleRinging();
    
    return () => {
      if (isRinging) {
        stopRinging();
      }
    };
  }, [isOpen, isRinging, startRinging, stopRinging]);

  const handleAccept = () => {
    console.log('Accepting incoming call');
    stopRinging();
    setIsRinging(false);
    onAccept();
  };

  const handleReject = () => {
    console.log('Rejecting incoming call');
    stopRinging();
    setIsRinging(false);
    onReject();
  };

  console.log('Rendering IncomingCallDialog:', { isOpen, callerName, callType });

  return (
    <Dialog open={isOpen} onOpenChange={handleReject}>
      <DialogContent className="sm:max-w-md bg-gradient-primary text-white border-0 animate-bounce">
        <DialogDescription className="sr-only">
          Incoming {callType} call from {callerName}
        </DialogDescription>
        <div className="flex flex-col items-center space-y-6 py-6">
          {/* Pulsing Avatar */}
          <div className="relative">
            <Avatar className="h-32 w-32 ring-4 ring-white/20 animate-pulse">
              <AvatarImage src={callerAvatar} />
              <AvatarFallback className="text-primary text-2xl bg-white">
                {callerName[0]}
              </AvatarFallback>
            </Avatar>
            <div className="absolute inset-0 h-32 w-32 rounded-full border-4 border-white animate-ping"></div>
          </div>

          {/* Caller Info */}
          <div className="text-center">
            <h2 className="text-2xl font-bold text-white mb-2">Incoming Call</h2>
            <h3 className="text-xl font-semibold text-white">{callerName}</h3>
            <p className="text-white/80 flex items-center justify-center space-x-2">
              {callType === 'video' ? <Video className="h-4 w-4" /> : <Phone className="h-4 w-4" />}
              <span>{callType === 'video' ? 'Video Call' : 'Voice Call'}</span>
            </p>
          </div>

          {/* Call Actions */}
          <div className="flex items-center space-x-8">
            <Button
              variant="ghost"
              size="icon"
              onClick={handleReject}
              className="h-16 w-16 rounded-full bg-red-500 hover:bg-red-600 animate-pulse"
            >
              <PhoneOff className="h-8 w-8" />
            </Button>
            
            <Button
              variant="ghost"
              size="icon"
              onClick={handleAccept}
              className="h-16 w-16 rounded-full bg-green-500 hover:bg-green-600 animate-pulse"
            >
              <Phone className="h-8 w-8" />
            </Button>
          </div>

          <p className="text-white/60 text-sm animate-pulse">
            Ringing...
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
};