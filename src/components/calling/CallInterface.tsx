import { useState, useEffect, useRef } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { WebRTCService } from '@/services/webrtc/WebRTCService';
import { supabase } from '@/integrations/supabase/client';
import { useRingtone } from '@/hooks/useRingtone';
import {
  Phone, 
  PhoneOff, 
  Video, 
  VideoOff, 
  Mic, 
  MicOff, 
  Volume2,
  Maximize2,
  Minimize2,
  SwitchCamera,
  Monitor,
  Settings,
  Wifi,
  WifiOff
} from 'lucide-react';

interface CallInterfaceProps {
  isOpen: boolean;
  onClose: () => void;
  callType: 'audio' | 'video';
  recipientId: string;
  recipientName: string;
  recipientAvatar?: string;
  isIncoming?: boolean;
  callId?: string;
}

export const CallInterface = ({
  isOpen,
  onClose,
  callType,
  recipientId,
  recipientName,
  recipientAvatar,
  isIncoming = false,
  callId
}: CallInterfaceProps) => {
  const { toast } = useToast();
  const { startRinging, stopRinging } = useRingtone();
  const [callStatus, setCallStatus] = useState<'idle' | 'calling' | 'ringing' | 'connected' | 'ended'>('idle');
  const [duration, setDuration] = useState(0);
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [isVideoMuted, setIsVideoMuted] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [connectionQuality, setConnectionQuality] = useState<'excellent' | 'good' | 'poor'>('good');
  const [networkStats, setNetworkStats] = useState<any>(null);
  
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const remoteAudioRef = useRef<HTMLAudioElement>(null);
  const webrtcService = useRef<WebRTCService | null>(null);
  const durationInterval = useRef<number | null>(null);
  const statsInterval = useRef<number | null>(null);
  const currentCallId = useRef<string>(callId || crypto.randomUUID());

  useEffect(() => {
    if (!webrtcService.current) {
      webrtcService.current = new WebRTCService();
    }

    if (isOpen) {
      if (isIncoming) {
        setCallStatus('ringing');
      } else {
        initiateCall();
      }
    }

    return () => {
      cleanup();
    };
  }, [isOpen]);

  useEffect(() => {
    if (callStatus === 'connected') {
      stopRinging();
      startDurationTimer();
      startStatsMonitoring();
    } else if (callStatus === 'calling') {
      startRinging();
    } else {
      stopRinging();
      stopDurationTimer();
      stopStatsMonitoring();
    }
  }, [callStatus]);

  const initiateCall = async () => {
    try {
      setCallStatus('calling');
      startRinging(); // Start ringing for outgoing call

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Generate call ID locally
      const callId = crypto.randomUUID();
      currentCallId.current = callId;

      // Create call record in database
      const { data: callData, error: callError } = await supabase
        .from('user_calls')
        .insert({
          id: callId,
          caller_id: user.id,
          receiver_id: recipientId,
          call_type: callType,
          status: 'ringing'
        })
        .select()
        .single();

      if (callError) {
        console.error('Database error creating call:', callError);
        throw callError;
      }

      // Send call invite through WebSocket signaling
      await sendCallInvite(user.id, callData.id);

      // Start WebRTC connection
      await webrtcService.current?.startCall({
        callId: callData.id,
        callType,
        isInitiator: true,
        localUserId: user.id,
        remoteUserId: recipientId,
        onRemoteStream: handleRemoteStream,
        onConnectionStateChange: handleConnectionStateChange,
        onCallEnd: handleCallEnd,
        onError: handleError
      });

      // Bind local stream to video element
      const localStream = webrtcService.current?.getLocalStream();
      if (localStream && localVideoRef.current) {
        localVideoRef.current.srcObject = localStream;
      }

    } catch (error) {
      console.error('Failed to initiate call:', error);
      toast({
        title: 'Call Failed',
        description: 'Unable to start the call. Please try again.',
        variant: 'destructive'
      });
      endCall();
    }
  };

  const sendCallInvite = async (userId: string, callId: string) => {
    try {
      // Get recipient profile for caller info
      const { data: callerProfile } = await supabase
        .from('profiles')
        .select('full_name, avatar_url')
        .eq('id', userId)
        .single();

      // Send call invite through edge function
      const { error } = await supabase.functions.invoke('webrtc-signaling', {
        body: { 
          action: 'send-invite',
          callId,
          callerId: userId,
          receiverId: recipientId,
          callerName: callerProfile?.full_name || 'User',
          callType
        }
      });

      if (error) throw error;
    } catch (error) {
      console.error('Failed to send call invite:', error);
    }
  };

  const answerCall = async () => {
    try {
      stopRinging(); // Stop ringing when answering
      setCallStatus('connected');

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Update call status
      await supabase
        .from('user_calls')
        .update({
          status: 'answered',
          answered_at: new Date().toISOString()
        })
        .eq('id', currentCallId.current);

      // Start WebRTC connection
      await webrtcService.current?.startCall({
        callId: currentCallId.current,
        callType,
        isInitiator: false,
        localUserId: user.id,
        remoteUserId: recipientId,
        onRemoteStream: handleRemoteStream,
        onConnectionStateChange: handleConnectionStateChange,
        onCallEnd: handleCallEnd,
        onError: handleError
      });

      // Bind local stream to video element
      const localStream = webrtcService.current?.getLocalStream();
      if (localStream && localVideoRef.current) {
        localVideoRef.current.srcObject = localStream;
      }

    } catch (error) {
      console.error('Failed to answer call:', error);
      toast({
        title: 'Call Failed',
        description: 'Unable to answer the call.',
        variant: 'destructive'
      });
      endCall();
    }
  };

  const rejectCall = async () => {
    try {
      await supabase
        .from('user_calls')
        .update({
          status: 'rejected',
          rejection_reason: 'User declined',
          ended_at: new Date().toISOString()
        })
        .eq('id', currentCallId.current);

      endCall();
    } catch (error) {
      console.error('Failed to reject call:', error);
    }
  };

  const endCall = async () => {
    try {
      stopRinging(); // Stop any ringing sound
      
      // Update call record
      if (callStatus === 'connected' || callStatus === 'calling' || callStatus === 'ringing') {
        await supabase
          .from('user_calls')
          .update({
            status: 'ended',
            ended_at: new Date().toISOString(),
            duration: callStatus === 'connected' ? duration : 0
          })
          .eq('id', currentCallId.current);
      }

      webrtcService.current?.endCall();
      cleanup();
      onClose();
    } catch (error) {
      console.error('Failed to end call:', error);
      cleanup();
      onClose();
    }
  };

  const handleRemoteStream = (stream: MediaStream) => {
    console.log('Received remote stream:', stream);
    
    if (callType === 'video' && remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = stream;
      remoteVideoRef.current.play().catch(e => console.log('Video play error:', e));
    } else if (callType === 'audio' && remoteAudioRef.current) {
      remoteAudioRef.current.srcObject = stream;
      remoteAudioRef.current.play().catch(e => console.log('Audio play error:', e));
    }
  };

  const handleConnectionStateChange = (state: RTCPeerConnectionState) => {
    console.log('Connection state:', state);
    
    switch (state) {
      case 'connected':
        setCallStatus('connected');
        toast({
          title: 'Connected',
          description: 'Call connected successfully'
        });
        break;
      case 'failed':
        toast({
          title: 'Connection Failed',
          description: 'Unable to establish connection',
          variant: 'destructive'
        });
        endCall();
        break;
      case 'disconnected':
        setConnectionQuality('poor');
        break;
    }
  };

  const handleCallEnd = () => {
    setCallStatus('ended');
    cleanup();
    onClose();
  };

  const handleError = (error: Error) => {
    console.error('Call error:', error);
    toast({
      title: 'Call Error',
      description: error.message,
      variant: 'destructive'
    });
  };

  const toggleAudio = () => {
    const enabled = webrtcService.current?.toggleAudio();
    setIsAudioMuted(!enabled);
  };

  const toggleVideo = () => {
    const enabled = webrtcService.current?.toggleVideo();
    setIsVideoMuted(!enabled);
  };

  const toggleSpeaker = () => {
    setIsSpeakerOn(!isSpeakerOn);
    // Implement speaker toggle logic
  };

  const toggleFullscreen = () => {
    if (!isFullscreen) {
      document.documentElement.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
    setIsFullscreen(!isFullscreen);
  };

  const switchCamera = async () => {
    try {
      await webrtcService.current?.switchCamera();
    } catch (error) {
      console.error('Failed to switch camera:', error);
    }
  };

  const startDurationTimer = () => {
    durationInterval.current = window.setInterval(() => {
      setDuration(prev => prev + 1);
    }, 1000);
  };

  const stopDurationTimer = () => {
    if (durationInterval.current) {
      clearInterval(durationInterval.current);
      durationInterval.current = null;
    }
  };

  const startStatsMonitoring = () => {
    statsInterval.current = window.setInterval(async () => {
      const stats = await webrtcService.current?.getConnectionStats();
      if (stats) {
        setNetworkStats(stats);
        
        // Update connection quality based on RTT
        const rtt = stats.connection?.rtt;
        if (rtt) {
          if (rtt < 100) setConnectionQuality('excellent');
          else if (rtt < 300) setConnectionQuality('good');
          else setConnectionQuality('poor');
        }
      }
    }, 2000);
  };

  const stopStatsMonitoring = () => {
    if (statsInterval.current) {
      clearInterval(statsInterval.current);
      statsInterval.current = null;
    }
  };

  const cleanup = () => {
    stopDurationTimer();
    stopStatsMonitoring();
    setCallStatus('idle');
    setDuration(0);
    setIsAudioMuted(false);
    setIsVideoMuted(false);
  };

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getConnectionIcon = () => {
    switch (connectionQuality) {
      case 'excellent':
        return <Wifi className="h-4 w-4 text-green-500" />;
      case 'good':
        return <Wifi className="h-4 w-4 text-yellow-500" />;
      case 'poor':
        return <WifiOff className="h-4 w-4 text-red-500" />;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl h-[600px] p-0 overflow-hidden">
        <DialogTitle className="sr-only">
          {callType === 'video' ? 'Video' : 'Audio'} Call with {recipientName}
        </DialogTitle>
        <div className="relative w-full h-full bg-background">
          {/* Main video area */}
          <div className="relative w-full h-full">
            {callType === 'video' ? (
              <>
                {/* Remote video (full screen) */}
                <video
                  ref={remoteVideoRef}
                  autoPlay
                  playsInline
                  className="w-full h-full object-cover bg-secondary"
                />
                
                {/* Local video (picture-in-picture) */}
                <div className="absolute top-4 right-4 w-48 h-36 rounded-lg overflow-hidden shadow-lg">
                  <video
                    ref={localVideoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover bg-secondary/80"
                  />
                </div>
              </>
            ) : (
              /* Audio call interface */
              <div className="flex flex-col items-center justify-center h-full bg-gradient-to-b from-primary/10 to-background">
                <Avatar className="h-32 w-32 mb-6">
                  <AvatarImage src={recipientAvatar} />
                  <AvatarFallback className="text-3xl">
                    {recipientName?.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                
                <h2 className="text-2xl font-semibold mb-2">{recipientName}</h2>
                
                <div className="flex items-center gap-2 mb-8">
                  {callStatus === 'calling' && (
                    <Badge variant="outline" className="animate-pulse">
                      Calling...
                    </Badge>
                  )}
                  {callStatus === 'ringing' && (
                    <Badge variant="outline" className="animate-pulse">
                      Incoming call...
                    </Badge>
                  )}
                  {callStatus === 'connected' && (
                    <>
                      <Badge className="bg-green-500 text-white">Connected</Badge>
                      <span className="text-muted-foreground">
                        {formatDuration(duration)}
                      </span>
                    </>
                  )}
                </div>

                {/* Connection quality indicator */}
                {callStatus === 'connected' && (
                  <div className="flex items-center gap-2 mb-4">
                    {getConnectionIcon()}
                    <span className="text-sm text-muted-foreground capitalize">
                      {connectionQuality} connection
                    </span>
                  </div>
                )}
                
                {/* Hidden audio element for audio calls */}
                <audio
                  ref={remoteAudioRef}
                  autoPlay
                  playsInline
                  className="hidden"
                />
              </div>
            )}
            
            {/* Call info overlay */}
            <div className="absolute top-4 left-4 flex items-center gap-4">
              <Badge className={callStatus === 'connected' ? 'bg-green-500 text-white' : ''} variant={callStatus === 'connected' ? 'default' : 'outline'}>
                {callStatus === 'connected' ? formatDuration(duration) : callStatus}
              </Badge>
              {callStatus === 'connected' && getConnectionIcon()}
            </div>

            {/* Call controls */}
            <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-background/95 via-background/80 to-transparent">
              <div className="flex items-center justify-center gap-4">
                {callStatus === 'ringing' && isIncoming ? (
                  <>
                    <Button
                      size="lg"
                      className="rounded-full h-14 w-14 bg-green-500 hover:bg-green-600 text-white"
                      onClick={answerCall}
                    >
                      <Phone className="h-6 w-6" />
                    </Button>
                    <Button
                      size="lg"
                      variant="destructive"
                      className="rounded-full h-14 w-14"
                      onClick={rejectCall}
                    >
                      <PhoneOff className="h-6 w-6" />
                    </Button>
                  </>
                ) : callStatus === 'connected' ? (
                  <>
                    {/* Audio toggle */}
                    <Button
                      size="lg"
                      variant={isAudioMuted ? 'destructive' : 'secondary'}
                      className="rounded-full h-14 w-14"
                      onClick={toggleAudio}
                    >
                      {isAudioMuted ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
                    </Button>

                    {/* Video toggle (for video calls) */}
                    {callType === 'video' && (
                      <>
                        <Button
                          size="lg"
                          variant={isVideoMuted ? 'destructive' : 'secondary'}
                          className="rounded-full h-14 w-14"
                          onClick={toggleVideo}
                        >
                          {isVideoMuted ? <VideoOff className="h-6 w-6" /> : <Video className="h-6 w-6" />}
                        </Button>

                        <Button
                          size="lg"
                          variant="secondary"
                          className="rounded-full h-14 w-14"
                          onClick={switchCamera}
                        >
                          <SwitchCamera className="h-6 w-6" />
                        </Button>
                      </>
                    )}

                    {/* Speaker toggle */}
                    <Button
                      size="lg"
                      variant="secondary"
                      className="rounded-full h-14 w-14"
                      onClick={toggleSpeaker}
                    >
                      <Volume2 className={`h-6 w-6 ${!isSpeakerOn && 'opacity-50'}`} />
                    </Button>

                    {/* Fullscreen toggle */}
                    {callType === 'video' && (
                      <Button
                        size="lg"
                        variant="secondary"
                        className="rounded-full h-14 w-14"
                        onClick={toggleFullscreen}
                      >
                        {isFullscreen ? <Minimize2 className="h-6 w-6" /> : <Maximize2 className="h-6 w-6" />}
                      </Button>
                    )}

                    {/* End call */}
                    <Button
                      size="lg"
                      variant="destructive"
                      className="rounded-full h-14 w-14"
                      onClick={endCall}
                    >
                      <PhoneOff className="h-6 w-6" />
                    </Button>
                  </>
                ) : null}
              </div>
            </div>

            {/* Network stats (debug mode) */}
            {networkStats && (
              <div className="absolute top-16 left-4 bg-background/90 p-2 rounded text-xs">
                <div>RTT: {networkStats.connection?.rtt?.toFixed(0)}ms</div>
                <div>Bandwidth: {(networkStats.connection?.bandwidth / 1000)?.toFixed(0)}kbps</div>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};