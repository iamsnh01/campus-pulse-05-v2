import { useState, useEffect, useRef, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { createWebRTCManager, WebRTCManager } from '@/services/webrtcManager';

export interface UseEnhancedWebRTCProps {
  callId: string | null;
  isVideoCall: boolean;
  isIncoming: boolean;
  localUserId: string;
  remoteUserId: string;
  onCallEnd: () => void;
}

export interface EnhancedWebRTCState {
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  isConnected: boolean;
  isConnecting: boolean;
  isMuted: boolean;
  isVideoEnabled: boolean;
  connectionState: RTCPeerConnectionState | null;
  mediaError: string | null;
}

export const useEnhancedWebRTC = ({
  callId,
  isVideoCall,
  isIncoming,
  localUserId,
  remoteUserId,
  onCallEnd
}: UseEnhancedWebRTCProps) => {
  const { toast } = useToast();
  const managerRef = useRef<WebRTCManager | null>(null);
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const remoteAudioRef = useRef<HTMLAudioElement>(null);

  const [state, setState] = useState<EnhancedWebRTCState>({
    localStream: null,
    remoteStream: null,
    isConnected: false,
    isConnecting: false,
    isMuted: false,
    isVideoEnabled: isVideoCall,
    connectionState: null,
    mediaError: null
  });

  // Initialize WebRTC manager when call starts
  useEffect(() => {
    if (!callId || !localUserId || !remoteUserId) {
      console.log('⏳ Waiting for call parameters:', { callId, localUserId, remoteUserId });
      return;
    }

    console.log('🚀 Initializing enhanced WebRTC for call:', callId);
    initializeCall();

    return () => {
      console.log('🧹 Cleaning up enhanced WebRTC');
      if (managerRef.current) {
        managerRef.current.endCall();
        managerRef.current = null;
      }
    };
  }, [callId, localUserId, remoteUserId, isVideoCall, isIncoming]);

  // Update video elements when streams change
  useEffect(() => {
    if (state.localStream && localVideoRef.current) {
      console.log('📹 Setting local video element');
      localVideoRef.current.srcObject = state.localStream;
    }
  }, [state.localStream]);

  useEffect(() => {
    if (state.remoteStream) {
      console.log('📹 Setting remote media elements');
      
      if (isVideoCall && remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = state.remoteStream;
      } else if (!isVideoCall && remoteAudioRef.current) {
        remoteAudioRef.current.srcObject = state.remoteStream;
      }
    }
  }, [state.remoteStream, isVideoCall]);

  const initializeCall = async () => {
    try {
      setState(prev => ({ ...prev, isConnecting: true, mediaError: null }));

      const manager = createWebRTCManager();
      managerRef.current = manager;

      await manager.initializeCall({
        callId,
        isVideoCall,
        isIncoming,
        localUserId,
        remoteUserId,
        onRemoteStream: handleRemoteStream,
        onConnectionStateChange: handleConnectionStateChange,
        onCallEnd: handleCallEnd
      });

      const localStream = manager.getLocalStream();
      setState(prev => ({
        ...prev,
        localStream,
        isConnecting: false,
        isVideoEnabled: isVideoCall
      }));

      console.log('✅ Enhanced WebRTC initialized successfully');
    } catch (error) {
      console.error('❌ Error initializing enhanced WebRTC:', error);
      
      const errorMessage = error instanceof Error ? error.message : 'Failed to initialize call';
      setState(prev => ({
        ...prev,
        isConnecting: false,
        mediaError: errorMessage
      }));

      toast({
        title: "Call Error",
        description: errorMessage,
        variant: "destructive"
      });

      onCallEnd();
    }
  };

  const handleRemoteStream = useCallback((stream: MediaStream) => {
    console.log('📹 Remote stream received in hook');
    setState(prev => ({ ...prev, remoteStream: stream }));
  }, []);

  const handleConnectionStateChange = useCallback((connectionState: RTCPeerConnectionState) => {
    console.log('🔗 Connection state changed in hook:', connectionState);
    setState(prev => ({
      ...prev,
      connectionState,
      isConnected: connectionState === 'connected',
      isConnecting: connectionState === 'connecting'
    }));

    if (connectionState === 'connected') {
      toast({
        title: "Call Connected",
        description: "Call connection established successfully",
      });
    } else if (connectionState === 'failed') {
      toast({
        title: "Connection Failed",
        description: "Call connection failed. Please try again.",
        variant: "destructive"
      });
    }
  }, [toast]);

  const handleCallEnd = useCallback(() => {
    console.log('📞 Call ended in hook');
    setState(prev => ({
      ...prev,
      localStream: null,
      remoteStream: null,
      isConnected: false,
      isConnecting: false,
      connectionState: null
    }));
    onCallEnd();
  }, [onCallEnd]);

  const toggleMute = useCallback(() => {
    if (!managerRef.current) return false;

    const newMutedState = managerRef.current.toggleAudio();
    setState(prev => ({ ...prev, isMuted: newMutedState }));
    
    toast({
      title: newMutedState ? "Microphone Muted" : "Microphone Unmuted",
      description: `Audio ${newMutedState ? 'muted' : 'unmuted'}`,
    });
    
    return newMutedState;
  }, [toast]);

  const toggleVideo = useCallback(() => {
    if (!managerRef.current) return false;

    const newDisabledState = managerRef.current.toggleVideo();
    setState(prev => ({ ...prev, isVideoEnabled: !newDisabledState }));
    
    toast({
      title: newDisabledState ? "Camera Disabled" : "Camera Enabled",
      description: `Video ${newDisabledState ? 'disabled' : 'enabled'}`,
    });
    
    return !newDisabledState;
  }, [toast]);

  const endCall = useCallback(async () => {
    if (!managerRef.current) return;

    console.log('📞 Ending call via hook');
    await managerRef.current.endCall();
  }, []);

  const acceptCall = useCallback(async () => {
    if (!managerRef.current || !isIncoming) return;

    try {
      console.log('📞 Accepting incoming call');
      // For incoming calls, the manager will automatically handle the offer
      // when it receives it through signaling
      toast({
        title: "Call Accepted",
        description: "Connecting to caller...",
      });
    } catch (error) {
      console.error('❌ Error accepting call:', error);
      toast({
        title: "Error",
        description: "Failed to accept call",
        variant: "destructive"
      });
    }
  }, [isIncoming, toast]);

  const rejectCall = useCallback(async () => {
    if (!managerRef.current) return;

    console.log('❌ Rejecting call');
    await managerRef.current.endCall();
  }, []);

  // Get connection quality info
  const getConnectionQuality = useCallback(async (): Promise<{
    rtt?: number;
    packetsLost?: number;
    bandwidth?: number;
  }> => {
    if (!managerRef.current) return {};

    // This would require access to the peer connection's stats
    // Implementation would depend on RTCPeerConnection.getStats()
    return {};
  }, []);

  return {
    // State
    ...state,
    
    // Refs for video elements
    localVideoRef,
    remoteVideoRef,
    remoteAudioRef,
    
    // Actions
    toggleMute,
    toggleVideo,
    endCall,
    acceptCall,
    rejectCall,
    
    // Utilities
    getConnectionQuality,
    manager: managerRef.current
  };
};
