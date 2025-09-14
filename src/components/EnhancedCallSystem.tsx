import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { webrtcSignaling } from '@/services/webrtcSignaling';
import { createWebRTCManager } from '@/services/webrtcManager';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { 
  Phone, 
  PhoneOff, 
  Video, 
  VideoOff, 
  Mic, 
  MicOff, 
  Wifi, 
  WifiOff,
  AlertCircle,
  Clock,
  Users
} from 'lucide-react';

export enum CallState {
  IDLE = 'idle',
  CALLING = 'calling', 
  RINGING = 'ringing',
  CONNECTED = 'connected',
  RECONNECTING = 'reconnecting',
  ENDED = 'ended',
  FAILED = 'failed'
}

interface CallData {
  id: string;
  caller_id: string;
  receiver_id: string;
  call_type: 'audio' | 'video';
  status: 'pending' | 'answered' | 'rejected' | 'ended';
  created_at: string;
  caller_name?: string;
  caller_avatar?: string;
}

interface EnhancedCallSystemProps {
  onCallStateChange?: (state: CallState) => void;
}

export const EnhancedCallSystem: React.FC<EnhancedCallSystemProps> = ({
  onCallStateChange
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  
  // Call state management
  const [callState, setCallState] = useState<CallState>(CallState.IDLE);
  const [currentCall, setCurrentCall] = useState<CallData | null>(null);
  const [duration, setDuration] = useState(0);
  const [connectionQuality, setConnectionQuality] = useState<'excellent' | 'good' | 'poor' | 'offline'>('offline');
  
  // Media state
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  
  // Refs
  const webrtcManagerRef = useRef<any>(null);
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const remoteAudioRef = useRef<HTMLAudioElement>(null);
  const durationInterval = useRef<NodeJS.Timeout>();

  useEffect(() => {
    if (!user) return;

    setupIncomingCallListener();
    setupCallStatusListener();

    return () => {
      cleanupCall();
    };
  }, [user]);

  useEffect(() => {
    if (onCallStateChange) {
      onCallStateChange(callState);
    }
  }, [callState, onCallStateChange]);

  useEffect(() => {
    // Update duration when connected
    if (callState === CallState.CONNECTED) {
      durationInterval.current = setInterval(() => {
        setDuration(prev => prev + 1);
      }, 1000);
    } else {
      if (durationInterval.current) {
        clearInterval(durationInterval.current);
        durationInterval.current = undefined;
      }
      if (callState === CallState.IDLE || callState === CallState.ENDED) {
        setDuration(0);
      }
    }

    return () => {
      if (durationInterval.current) {
        clearInterval(durationInterval.current);
      }
    };
  }, [callState]);

  const setupIncomingCallListener = () => {
    if (!user) return;

    console.log('🔔 Setting up incoming call listener for user:', user.id);
    
    const channel = supabase
      .channel('incoming-calls')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'user_calls',
          filter: `receiver_id=eq.${user.id}`
        },
        async (payload) => {
          console.log('📞 Incoming call detected:', payload);
          await handleIncomingCall(payload.new as CallData);
        }
      )
      .subscribe();

    return () => supabase.removeChannel(channel);
  };

  const setupCallStatusListener = () => {
    if (!currentCall) return;

    const channel = supabase
      .channel(`call-${currentCall.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'user_calls',
          filter: `id=eq.${currentCall.id}`
        },
        (payload) => {
          console.log('📊 Call status updated:', payload);
          handleCallStatusUpdate(payload.new as CallData);
        }
      )
      .subscribe();

    return () => supabase.removeChannel(channel);
  };

  const handleIncomingCall = async (callData: CallData) => {
    console.log('📞 Processing incoming call:', callData);

    // Fetch caller info
    const { data: callerProfile } = await supabase
      .from('profiles')
      .select('full_name, username, avatar_url')
      .eq('id', callData.caller_id)
      .single();

    const enrichedCallData = {
      ...callData,
      caller_name: callerProfile?.full_name || callerProfile?.username || 'Unknown',
      caller_avatar: callerProfile?.avatar_url
    };

    setCurrentCall(enrichedCallData);
    setCallState(CallState.RINGING);

    // Play ringtone (implement as needed)
    playRingtone();

    // Auto-reject after 30 seconds
    setTimeout(() => {
      if (callState === CallState.RINGING) {
        rejectCall();
      }
    }, 30000);
  };

  const handleCallStatusUpdate = (callData: CallData) => {
    switch (callData.status) {
      case 'answered':
        if (callState === CallState.CALLING) {
          setCallState(CallState.CONNECTED);
          startWebRTCConnection();
        }
        break;
      case 'rejected':
        setCallState(CallState.ENDED);
        cleanupCall();
        break;
      case 'ended':
        setCallState(CallState.ENDED);
        cleanupCall();
        break;
    }
  };

  const startCall = async (recipientId: string, callType: 'audio' | 'video') => {
    if (!user || callState !== CallState.IDLE) return;

    try {
      setCallState(CallState.CALLING);

      // Create call record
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

      if (error) throw error;

      setCurrentCall(data as CallData);
      setIsVideoEnabled(callType === 'video');

      // Initialize media
      await initializeMedia(callType === 'video');

      toast({
        title: "Call Initiated",
        description: "Calling...",
      });

    } catch (error) {
      console.error('❌ Error starting call:', error);
      setCallState(CallState.FAILED);
      toast({
        title: "Call Failed",
        description: "Failed to start call. Please try again.",
        variant: "destructive"
      });
    }
  };

  const answerCall = async () => {
    if (!currentCall || callState !== CallState.RINGING) return;

    try {
      setCallState(CallState.CONNECTED);

      // Update call status
      const { error } = await supabase
        .from('user_calls')
        .update({ status: 'answered' })
        .eq('id', currentCall.id);

      if (error) throw error;

      // Initialize media
      await initializeMedia(currentCall.call_type === 'video');
      
      // Start WebRTC connection
      await startWebRTCConnection();

      stopRingtone();

      toast({
        title: "Call Connected",
        description: "Call answered successfully",
      });

    } catch (error) {
      console.error('❌ Error answering call:', error);
      toast({
        title: "Error",
        description: "Failed to answer call",
        variant: "destructive"
      });
    }
  };

  const rejectCall = async () => {
    if (!currentCall) return;

    try {
      await supabase
        .from('user_calls')
        .update({ status: 'rejected' })
        .eq('id', currentCall.id);

      setCallState(CallState.ENDED);
      stopRingtone();
      cleanupCall();

      toast({
        title: "Call Rejected",
        description: "Call was rejected",
      });

    } catch (error) {
      console.error('❌ Error rejecting call:', error);
    }
  };

  const endCall = async () => {
    if (!currentCall) return;

    try {
      await supabase
        .from('user_calls')
        .update({ 
          status: 'ended',
          ended_at: new Date().toISOString(),
          duration_seconds: duration
        })
        .eq('id', currentCall.id);

      setCallState(CallState.ENDED);
      cleanupCall();

      toast({
        title: "Call Ended",
        description: `Call duration: ${formatDuration(duration)}`,
      });

    } catch (error) {
      console.error('❌ Error ending call:', error);
    }
  };

  const initializeMedia = async (enableVideo: boolean) => {
    try {
      const constraints = {
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 48000
        },
        video: enableVideo ? {
          width: { ideal: 1280, max: 1920 },
          height: { ideal: 720, max: 1080 },
          frameRate: { ideal: 30 },
          facingMode: 'user'
        } : false
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      setLocalStream(stream);

      if (localVideoRef.current && enableVideo) {
        localVideoRef.current.srcObject = stream;
      }

      return stream;
    } catch (error) {
      console.error('❌ Error getting user media:', error);
      throw error;
    }
  };

  const startWebRTCConnection = async () => {
    if (!currentCall || !user) return;

    try {
      const manager = createWebRTCManager();
      webrtcManagerRef.current = manager;

      await manager.initializeCall({
        callId: currentCall.id,
        isVideoCall: currentCall.call_type === 'video',
        isIncoming: currentCall.receiver_id === user.id,
        localUserId: user.id,
        remoteUserId: currentCall.receiver_id === user.id ? currentCall.caller_id : currentCall.receiver_id,
        onRemoteStream: (stream) => {
          console.log('📹 Remote stream received');
          setRemoteStream(stream);
          
          if (currentCall.call_type === 'video' && remoteVideoRef.current) {
            remoteVideoRef.current.srcObject = stream;
          } else if (remoteAudioRef.current) {
            remoteAudioRef.current.srcObject = stream;
          }
        },
        onConnectionStateChange: (state) => {
          console.log('🔗 Connection state:', state);
          updateConnectionQuality(state);
        },
        onCallEnd: () => {
          setCallState(CallState.ENDED);
          cleanupCall();
        }
      });

    } catch (error) {
      console.error('❌ Error starting WebRTC:', error);
      setCallState(CallState.FAILED);
    }
  };

  const toggleMute = () => {
    if (webrtcManagerRef.current) {
      const muted = webrtcManagerRef.current.toggleAudio();
      setIsAudioMuted(muted);
    }
  };

  const toggleVideo = () => {
    if (webrtcManagerRef.current) {
      const disabled = webrtcManagerRef.current.toggleVideo();
      setIsVideoEnabled(!disabled);
    }
  };

  const updateConnectionQuality = (connectionState: RTCPeerConnectionState) => {
    switch (connectionState) {
      case 'connected':
        setConnectionQuality('excellent');
        break;
      case 'connecting':
        setConnectionQuality('good');
        break;
      case 'disconnected':
        setConnectionQuality('poor');
        break;
      case 'failed':
      case 'closed':
        setConnectionQuality('offline');
        break;
      default:
        setConnectionQuality('good');
    }
  };

  const cleanupCall = () => {
    console.log('🧹 Cleaning up call resources');

    if (webrtcManagerRef.current) {
      webrtcManagerRef.current.endCall();
      webrtcManagerRef.current = null;
    }

    if (localStream) {
      localStream.getTracks().forEach(track => track.stop());
      setLocalStream(null);
    }

    setRemoteStream(null);
    setCurrentCall(null);
    setIsAudioMuted(false);
    setIsVideoEnabled(true);
    setConnectionQuality('offline');
    
    if (durationInterval.current) {
      clearInterval(durationInterval.current);
      durationInterval.current = undefined;
    }

    setTimeout(() => {
      setCallState(CallState.IDLE);
    }, 1000);
  };

  const playRingtone = () => {
    // Implement ringtone playback
    console.log('🔔 Playing ringtone');
  };

  const stopRingtone = () => {
    // Implement ringtone stop
    console.log('🔕 Stopping ringtone');
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getCallStateText = () => {
    switch (callState) {
      case CallState.CALLING:
        return 'Calling...';
      case CallState.RINGING:
        return 'Incoming call...';
      case CallState.CONNECTED:
        return formatDuration(duration);
      case CallState.RECONNECTING:
        return 'Reconnecting...';
      case CallState.ENDED:
        return 'Call ended';
      case CallState.FAILED:
        return 'Call failed';
      default:
        return '';
    }
  };

  const getConnectionIcon = () => {
    switch (connectionQuality) {
      case 'excellent':
        return <Wifi className="h-4 w-4 text-green-500" />;
      case 'good':
        return <Wifi className="h-4 w-4 text-yellow-500" />;
      case 'poor':
        return <WifiOff className="h-4 w-4 text-red-500" />;
      default:
        return <WifiOff className="h-4 w-4 text-gray-400" />;
    }
  };

  // Don't render if no active call
  if (callState === CallState.IDLE) {
    return null;
  }

  return (
    <Dialog open={true} onOpenChange={() => {}}>
      <DialogContent className="sm:max-w-md bg-gradient-primary text-white border-0">
        <DialogHeader className="text-center">
          <DialogTitle className="text-white flex items-center justify-center gap-2">
            {currentCall?.call_type === 'video' ? <Video className="h-5 w-5" /> : <Phone className="h-5 w-5" />}
            {currentCall?.call_type === 'video' ? 'Video Call' : 'Voice Call'}
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col items-center space-y-6 py-6">
          {/* Caller/Receiver Info */}
          <div className="text-center">
            <Avatar className="h-24 w-24 ring-4 ring-white/20 mx-auto mb-4">
              <AvatarImage src={currentCall?.caller_avatar} />
              <AvatarFallback className="text-primary text-xl bg-white">
                {currentCall?.caller_name?.[0] || 'U'}
              </AvatarFallback>
            </Avatar>
            
            <h3 className="text-xl font-semibold text-white mb-2">
              {currentCall?.caller_name || 'Unknown User'}
            </h3>
            
            <div className="flex items-center justify-center gap-2 text-white/80">
              <Badge variant="secondary" className="bg-white/20 text-white">
                {callState.charAt(0).toUpperCase() + callState.slice(1)}
              </Badge>
              {getConnectionIcon()}
            </div>
            
            <p className="text-white/80 mt-2">{getCallStateText()}</p>
          </div>

          {/* Video Streams */}
          {currentCall?.call_type === 'video' && callState === CallState.CONNECTED && (
            <div className="w-full space-y-4">
              {/* Remote Video */}
              <div className="w-full h-48 bg-black rounded-lg overflow-hidden relative">
                {remoteStream ? (
                  <video
                    ref={remoteVideoRef}
                    autoPlay
                    playsInline
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <div className="text-center text-white/60">
                      <Users className="h-12 w-12 mx-auto mb-2" />
                      <p>Connecting video...</p>
                    </div>
                  </div>
                )}
                
                {/* Local Video PiP */}
                {localStream && (
                  <div className="absolute bottom-4 right-4 w-24 h-32 bg-black rounded-lg overflow-hidden">
                    <video
                      ref={localVideoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Audio for voice calls */}
          {currentCall?.call_type === 'audio' && (
            <audio
              ref={remoteAudioRef}
              autoPlay
              playsInline
              className="hidden"
            />
          )}

          {/* Call Controls */}
          <div className="flex items-center justify-center space-x-4">
            {/* Answer/Reject for incoming calls */}
            {callState === CallState.RINGING && (
              <>
                <Button
                  onClick={rejectCall}
                  size="lg"
                  className="h-16 w-16 rounded-full bg-red-500 hover:bg-red-600"
                >
                  <PhoneOff className="h-6 w-6" />
                </Button>
                
                <Button
                  onClick={answerCall}
                  size="lg"
                  className="h-16 w-16 rounded-full bg-green-500 hover:bg-green-600"
                >
                  <Phone className="h-6 w-6" />
                </Button>
              </>
            )}

            {/* Call controls for active calls */}
            {callState === CallState.CONNECTED && (
              <>
                <Button
                  onClick={toggleMute}
                  size="lg"
                  className={`h-12 w-12 rounded-full ${
                    isAudioMuted ? 'bg-red-500 hover:bg-red-600' : 'bg-white/20 hover:bg-white/30'
                  }`}
                >
                  {isAudioMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                </Button>

                {currentCall?.call_type === 'video' && (
                  <Button
                    onClick={toggleVideo}
                    size="lg"
                    className={`h-12 w-12 rounded-full ${
                      !isVideoEnabled ? 'bg-red-500 hover:bg-red-600' : 'bg-white/20 hover:bg-white/30'
                    }`}
                  >
                    {isVideoEnabled ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}
                  </Button>
                )}

                <Button
                  onClick={endCall}
                  size="lg"
                  className="h-12 w-12 rounded-full bg-red-500 hover:bg-red-600"
                >
                  <PhoneOff className="h-5 w-5" />
                </Button>
              </>
            )}

            {/* End call for outgoing calls */}
            {callState === CallState.CALLING && (
              <Button
                onClick={endCall}
                size="lg"
                className="h-16 w-16 rounded-full bg-red-500 hover:bg-red-600"
              >
                <PhoneOff className="h-6 w-6" />
              </Button>
            )}
          </div>

          {/* Connection Quality Indicator */}
          {callState === CallState.CONNECTED && (
            <div className="flex items-center gap-2 text-xs text-white/60">
              {getConnectionIcon()}
              <span className="capitalize">{connectionQuality} connection</span>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

// Hook for using the call system
export const useCallSystem = () => {
  const [callSystem, setCallSystem] = useState<any>(null);

  const initCall = (recipientId: string, callType: 'audio' | 'video') => {
    if (callSystem) {
      callSystem.startCall(recipientId, callType);
    }
  };

  return {
    EnhancedCallSystem,
    initCall,
    setCallSystem
  };
};