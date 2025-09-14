import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useEnhancedWebRTC } from '@/hooks/useEnhancedWebRTC';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Phone, PhoneOff, Video, VideoOff, Mic, MicOff, AlertCircle, Wifi, WifiOff } from 'lucide-react';

interface CallDialogProps {
  isOpen: boolean;
  onClose: () => void;
  recipientId: string;
  recipientName: string;
  recipientAvatar?: string;
  callType: 'audio' | 'video';
  isIncoming?: boolean;
  callId?: string;
}

export const CallDialog = ({
  isOpen,
  onClose,
  recipientId,
  recipientName,
  recipientAvatar,
  callType,
  isIncoming = false,
  callId
}: CallDialogProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [callStatus, setCallStatus] = useState<'connecting' | 'connected' | 'ended'>('connecting');
  const [duration, setDuration] = useState(0);
  const [currentCallId, setCurrentCallId] = useState(callId);
  const [callerInfo, setCallerInfo] = useState<{name: string, avatar?: string} | null>(null);

  const endCall = async () => {
    if (!currentCallId) {
      console.log('📞 No call ID, closing dialog directly');
      onClose();
      return;
    }

    console.log('📞 Ending call:', currentCallId, 'duration:', duration);
    try {
      const { error } = await supabase
        .from('user_calls')
        .update({ 
          status: 'ended',
          ended_at: new Date().toISOString(),
          duration_seconds: duration
        })
        .eq('id', currentCallId);

      if (error) {
        console.error('❌ Database error ending call:', error);
      } else {
        console.log('✅ Call ended successfully in database');
      }

      setCallStatus('ended');
      webrtcEndCall(); // Clean up WebRTC resources
      setTimeout(() => {
        onClose();
      }, 1000);
    } catch (error) {
      console.error('❌ Error ending call:', error);
      onClose();
    }
  };

  // Enhanced WebRTC hook for media handling
  const {
    localStream,
    remoteStream,
    isConnected,
    isConnecting,
    isMuted,
    isVideoEnabled,
    mediaError,
    connectionState,
    localVideoRef,
    remoteVideoRef,
    remoteAudioRef,
    toggleMute,
    toggleVideo,
    endCall: webrtcEndCall
  } = useEnhancedWebRTC({
    callId: currentCallId,
    isVideoCall: callType === 'video',
    isIncoming,
    localUserId: user?.id || '',
    remoteUserId: recipientId,
    onCallEnd: endCall
  });

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (callStatus === 'connected') {
      interval = setInterval(() => {
        setDuration(prev => prev + 1);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [callStatus]);

  useEffect(() => {
    if (isOpen && !isIncoming && !currentCallId) {
      console.log('🚀 Starting call automatically...');
      startCall();
    }
  }, [isOpen, isIncoming, currentCallId]);

  // Add call timeout for pending calls
  useEffect(() => {
    if (callStatus === 'connecting' && !isIncoming && currentCallId) {
      console.log('⏰ Setting call timeout...');
      const timeout = setTimeout(() => {
        console.log('⏰ Call timeout - no answer after 30 seconds');
        endCall();
      }, 30000); // 30 seconds timeout

      return () => clearTimeout(timeout);
    }
  }, [callStatus, isIncoming, currentCallId]);

  useEffect(() => {
    if (currentCallId) {
      console.log('📡 Setting up call status listener for:', currentCallId);
      // Listen for call status updates
      const channel = supabase
        .channel(`call-${currentCallId}`)
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'user_calls',
            filter: `id=eq.${currentCallId}`
          },
          (payload) => {
            console.log('📡 Call status updated in dialog:', payload.new);
            if (payload.new && payload.new.status === 'answered') {
              console.log('✅ Call answered, setting status to connected');
              setCallStatus('connected');
            } else if (payload.new && payload.new.status === 'rejected') {
              console.log('❌ Call rejected, ending call');
              setCallStatus('ended');
              setTimeout(() => onClose(), 1000);
            } else if (payload.new && payload.new.status === 'ended') {
              console.log('📞 Call ended, closing dialog');
              setCallStatus('ended');
              setTimeout(() => onClose(), 1000);
            }
          }
        )
        .subscribe((status) => {
          console.log('📡 Call status channel status:', status);
        });

      return () => {
        console.log('🧹 Cleaning up call status channel');
        supabase.removeChannel(channel);
      };
    }
  }, [currentCallId, onClose]);

  useEffect(() => {
    if (isIncoming && recipientId && recipientName === "Unknown User") {
      fetchCallerInfo();
    }
  }, [isIncoming, recipientId, recipientName]);

  const fetchCallerInfo = async () => {
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name, username, avatar_url')
        .eq('id', recipientId)
        .single();
      
      if (profile) {
        setCallerInfo({
          name: profile.full_name || profile.username || 'Unknown User',
          avatar: profile.avatar_url
        });
      }
    } catch (error) {
      console.error('Error fetching caller info:', error);
    }
  };

  const startCall = async () => {
    if (!user) {
      console.error('❌ No user authenticated for call');
      return;
    }

    console.log('🚀 Starting call to:', recipientId, 'type:', callType, 'user:', user.id);
    try {
      console.log('📋 Creating call record in database...');
      const { data, error } = await supabase
        .from('user_calls')
        .insert({
          caller_id: user.id,
          receiver_id: recipientId,
          call_type: callType,
          status: 'pending'
        })
        .select()
        .single();

      if (error) {
        console.error('❌ Database error creating call:', error);
        throw error;
      }
      
      console.log('✅ Call created successfully:', data);
      setCurrentCallId(data.id);

      // Wait for the other user to answer
      console.log('⏳ Call created, waiting for answer...');
    } catch (error) {
      console.error('❌ Error starting call:', error);
      toast({
        title: "Error",
        description: "Failed to start call. Please try again.",
        variant: "destructive"
      });
      onClose();
    }
  };

  const answerCall = async () => {
    if (!currentCallId) {
      console.error('❌ No call ID for answering call');
      return;
    }

    console.log('📞 Answering call:', currentCallId);
    try {
      const { error } = await supabase
        .from('user_calls')
        .update({ status: 'answered' })
        .eq('id', currentCallId);

      if (error) {
        console.error('❌ Database error answering call:', error);
        throw error;
      }

      console.log('✅ Call answered successfully');
      setCallStatus('connected');
    } catch (error) {
      console.error('❌ Error answering call:', error);
      toast({
        title: "Error",
        description: "Failed to answer call.",
        variant: "destructive"
      });
    }
  };

  const rejectCall = async () => {
    if (!currentCallId) {
      console.log('📞 No call ID, closing dialog directly');
      onClose();
      return;
    }

    console.log('❌ Rejecting call:', currentCallId);
    try {
      const { error } = await supabase
        .from('user_calls')
        .update({ status: 'rejected' })
        .eq('id', currentCallId);

      if (error) {
        console.error('❌ Database error rejecting call:', error);
      } else {
        console.log('✅ Call rejected successfully');
      }

      onClose();
    } catch (error) {
      console.error('❌ Error rejecting call:', error);
      onClose();
    }
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getStatusText = () => {
    if (isIncoming && callStatus === 'connecting') return 'Incoming call...';
    if (callStatus === 'connecting') return 'Connecting...';
    if (callStatus === 'connected') return formatDuration(duration);
    if (callStatus === 'ended') return 'Call ended';
    return '';
  };

  const displayName = isIncoming && callerInfo ? callerInfo.name : recipientName || 'Unknown User';
  const displayAvatar = isIncoming && callerInfo ? callerInfo.avatar : recipientAvatar;

  // Monitor video streams
  useEffect(() => {
    // Video stream monitoring logic can be added here if needed
  }, [localStream, remoteStream, callStatus, callType, isIncoming]);

  // Ensure local video is displayed when call starts
  useEffect(() => {
    if (isOpen && callType === 'video' && !isIncoming && callStatus === 'connecting') {
      console.log('Call started, ensuring local video is displayed');
      // Force a re-render to ensure video elements are properly mounted
      const timer = setTimeout(() => {
        if (localVideoRef.current && localStream) {
          console.log('Setting local video srcObject in CallDialog');
          localVideoRef.current.srcObject = localStream;
        }
      }, 100);
      
      return () => clearTimeout(timer);
    }
  }, [isOpen, callType, isIncoming, callStatus, localStream]);

  // Additional effect to ensure video elements are properly configured
  useEffect(() => {
    if (localStream && localVideoRef.current) {
      console.log('Local stream available, configuring video element');
      localVideoRef.current.srcObject = localStream;
      localVideoRef.current.play().catch(e => console.log('Video play error:', e));
    }
  }, [localStream]);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md bg-gradient-primary text-white border-0">
        <DialogHeader className="text-center">
          <DialogTitle className="text-white">
            {callType === 'video' ? 'Video Call' : 'Voice Call'}
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col items-center space-y-6 py-6">
          {/* Avatar */}
          <Avatar className="h-24 w-24 ring-4 ring-white/20">
            <AvatarImage src={displayAvatar} />
            <AvatarFallback className="text-primary text-xl bg-white">
              {displayName ? displayName[0] : 'U'}
            </AvatarFallback>
          </Avatar>

          {/* Name and Status */}
          <div className="text-center">
            <h3 className="text-xl font-semibold text-white">{displayName}</h3>
            <p className="text-white/80">{getStatusText()}</p>
          </div>

          {/* Media Permission Error */}
          {mediaError && (
            <div className="w-full p-4 bg-red-500/20 rounded-lg flex items-center space-x-2">
              <AlertCircle className="h-5 w-5 text-red-400" />
              <p className="text-sm text-red-200">{mediaError}</p>
            </div>
          )}

          {/* Connection Status */}
          {connectionState && (
            <div className="flex items-center space-x-2 text-white/80 text-sm">
              {isConnected ? (
                <Wifi className="h-4 w-4 text-green-400" />
              ) : (
                <WifiOff className="h-4 w-4 text-yellow-400" />
              )}
              <span className="capitalize">{connectionState}</span>
              {isConnecting && <div className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse ml-1"></div>}
            </div>
          )}

          {/* Remote Audio for Audio Calls */}
          {callType === 'audio' && remoteStream && (
            <audio
              ref={remoteAudioRef}
              autoPlay
              playsInline
              className="hidden"
            />
          )}

          {/* Video Streams */}
          {callType === 'video' && !mediaError && (
            <div className="w-full space-y-4">
              {/* Main Video Area */}
              <div className="w-full h-48 bg-black rounded-lg overflow-hidden relative">
                {/* Remote Video (when available) */}
                {remoteStream ? (
                  <video
                    ref={remoteVideoRef}
                    autoPlay
                    playsInline
                    className="w-full h-full object-cover"
                  />
                ) : (
                  /* Show local video while dialing/connecting */
                  localStream ? (
                    <video
                      ref={localVideoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    /* Placeholder while loading */
                    <div className="w-full h-full flex items-center justify-center">
                      <div className="text-center">
                        <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin mx-auto mb-2"></div>
                        <p className="text-white/60 text-sm">Starting camera...</p>
                      </div>
                    </div>
                  )
                )}
                
                {/* Overlay labels */}
                {remoteStream && (
                  <div className="absolute top-2 left-2 bg-black/50 text-white text-xs px-2 py-1 rounded">
                    {displayName}
                  </div>
                )}
                {localStream && !remoteStream && (
                  <div className="absolute top-2 left-2 bg-black/50 text-white text-xs px-2 py-1 rounded">
                    You (Dialing...)
                  </div>
                )}
              </div>
              
              {/* Local Video Picture-in-Picture (when remote is available) */}
              {localStream && remoteStream && (
                <div className="w-24 h-32 bg-black rounded-lg overflow-hidden relative ml-auto">
                  <video
                    ref={localVideoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-1 left-1 bg-black/50 text-white text-xs px-1 rounded">
                    You
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Audio Call Status */}
          {callType === 'audio' && callStatus === 'connected' && (
            <div className="flex items-center justify-center space-x-2 text-white/80">
              <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
              <span>Audio connected</span>
            </div>
          )}



          {/* Call Controls */}
          <div className="flex items-center space-x-4">
            {callStatus === 'connected' && (
              <>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={toggleMute}
                  className={`h-12 w-12 rounded-full ${
                    isMuted ? 'bg-red-500 hover:bg-red-600' : 'bg-white/20 hover:bg-white/30'
                  }`}
                >
                  {isMuted ? (
                    <MicOff className="h-6 w-6" />
                  ) : (
                    <Mic className="h-6 w-6" />
                  )}
                </Button>

                {callType === 'video' && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={toggleVideo}
                    className={`h-12 w-12 rounded-full ${
                      !isVideoEnabled ? 'bg-red-500 hover:bg-red-600' : 'bg-white/20 hover:bg-white/30'
                    }`}
                  >
                    {isVideoEnabled ? (
                      <Video className="h-6 w-6" />
                    ) : (
                      <VideoOff className="h-6 w-6" />
                    )}
                  </Button>
                )}
              </>
            )}

            {isIncoming && callStatus === 'connecting' ? (
              <div className="flex space-x-4">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={answerCall}
                  className="h-12 w-12 rounded-full bg-green-500 hover:bg-green-600"
                >
                  <Phone className="h-6 w-6" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={rejectCall}
                  className="h-12 w-12 rounded-full bg-red-500 hover:bg-red-600"
                >
                  <PhoneOff className="h-6 w-6" />
                </Button>
              </div>
            ) : (
              <Button
                variant="ghost"
                size="icon"
                onClick={webrtcEndCall}
                className="h-12 w-12 rounded-full bg-red-500 hover:bg-red-600"
              >
                <PhoneOff className="h-6 w-6" />
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};