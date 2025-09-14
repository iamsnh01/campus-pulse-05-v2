import { useState, useEffect, useRef } from 'react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface UseWebRTCProps {
  isVideoCall: boolean;
  isIncoming: boolean;
  callId: string | null;
  onCallEnd: () => void;
}

interface SignalingMessage {
  type: 'offer' | 'answer' | 'ice-candidate';
  payload: any;
  callId: string;
  senderId: string;
}

export const useWebRTC = ({ isVideoCall, isIncoming, callId, onCallEnd }: UseWebRTCProps) => {
  const { toast } = useToast();
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoEnabled, setIsVideoEnabled] = useState(isVideoCall);
  const [mediaPermissionError, setMediaPermissionError] = useState<string | null>(null);
  
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const remoteAudioRef = useRef<HTMLAudioElement>(null);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  // Get current user
  useEffect(() => {
    const getCurrentUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setCurrentUserId(user?.id || null);
    };
    getCurrentUser();
  }, []);

  // Initialize media stream and signaling
  useEffect(() => {
    let signalingCleanup: (() => void) | undefined;
    
    console.log('🔧 useWebRTC useEffect triggered:', { callId, currentUserId, isVideoCall, isIncoming });
    
    if (callId && currentUserId) {
      console.log('✅ Initializing media and signaling...');
      initializeMedia();
      signalingCleanup = setupSignaling();
    } else {
      console.log('⏳ Waiting for callId or currentUserId:', { callId, currentUserId });
    }
    
    return () => {
      console.log('🧹 Cleaning up WebRTC resources');
      cleanup();
      if (signalingCleanup) {
        console.log('🧹 Cleaning up signaling');
        signalingCleanup();
      }
    };
  }, [callId, isVideoCall, currentUserId]);

  const initializeMedia = async () => {
    console.log('🎥 initializeMedia called with:', { isVideoCall, isIncoming });
    try {
      const constraints: MediaStreamConstraints = {
        audio: true,
        video: isVideoCall
      };

      console.log('📱 Requesting media permissions with constraints:', constraints);
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      console.log('✅ Media stream obtained:', stream);
      
      setLocalStream(stream);
      setMediaPermissionError(null);

      if (localVideoRef.current) {
        console.log('📹 Setting local video srcObject');
        localVideoRef.current.srcObject = stream;
      } else {
        console.warn('⚠️ localVideoRef.current is null');
      }

      // Initialize WebRTC peer connection
      console.log('🔗 Initializing WebRTC peer connection');
      initializePeerConnection(stream);
      
      // Start call process if not incoming
      if (!isIncoming && currentUserId) {
        console.log('📞 Creating offer for outgoing call');
        createOffer();
      }
    } catch (error) {
      console.error('❌ Media access error:', error);
      let errorMessage = 'Failed to access camera/microphone';
      
      if (error instanceof DOMException) {
        switch (error.name) {
          case 'NotAllowedError':
            errorMessage = 'Camera/microphone access denied. Please allow permissions and try again.';
            break;
          case 'NotFoundError':
            errorMessage = 'No camera/microphone found on this device.';
            break;
          case 'NotReadableError':
            errorMessage = 'Camera/microphone is already in use by another application.';
            break;
        }
      }
      
      setMediaPermissionError(errorMessage);
      toast({
        title: "Media Access Error",
        description: errorMessage,
        variant: "destructive"
      });
    }
  };

  const initializePeerConnection = (stream: MediaStream) => {
    console.log('🔗 Creating RTCPeerConnection...');
    const configuration: RTCConfiguration = {
      iceServers: [
        // Google STUN servers
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' },
        { urls: 'stun:stun3.l.google.com:19302' },
        { urls: 'stun:stun4.l.google.com:19302' },
        
        // Additional STUN servers for redundancy
        { urls: 'stun:stun.cloudflare.com:3478' },
        { urls: 'stun:stun.nextcloud.com:443' },
        
        // TODO: Add TURN servers for better NAT traversal
        // { 
        //   urls: 'turn:your-turn-server.com:3478',
        //   username: 'your-username',
        //   credential: 'your-password'
        // }
      ],
      iceCandidatePoolSize: 10,
      iceTransportPolicy: 'all',
      bundlePolicy: 'balanced',
      rtcpMuxPolicy: 'require'
    };

    const peerConnection = new RTCPeerConnection(configuration);
    peerConnectionRef.current = peerConnection;
    console.log('✅ RTCPeerConnection created');

    // Add local stream tracks to peer connection
    console.log('📡 Adding local stream tracks to peer connection');
    stream.getTracks().forEach(track => {
      peerConnection.addTrack(track, stream);
      console.log('✅ Added track:', track.kind);
    });

    // Handle remote stream
    peerConnection.ontrack = (event) => {
      const [remoteStream] = event.streams;
      console.log('📹 Received remote stream:', remoteStream);
      setRemoteStream(remoteStream);
      
      if (isVideoCall && remoteVideoRef.current) {
        console.log('📹 Setting remote video srcObject');
        remoteVideoRef.current.srcObject = remoteStream;
      } else if (!isVideoCall && remoteAudioRef.current) {
        console.log('🔊 Setting remote audio srcObject');
        remoteAudioRef.current.srcObject = remoteStream;
      }
    };

    // Handle connection state changes
    peerConnection.onconnectionstatechange = () => {
      const state = peerConnection.connectionState;
      console.log('🔗 Connection state changed:', state);
      
      if (state === 'connected') {
        console.log('✅ WebRTC connection established');
        setIsConnected(true);
      } else if (state === 'disconnected' || state === 'failed' || state === 'closed') {
        console.log('❌ WebRTC connection lost:', state);
        setIsConnected(false);
        if (state === 'failed') {
          console.log('❌ WebRTC connection failed, ending call');
          onCallEnd();
        }
      }
    };

    // Handle ICE candidates
    peerConnection.onicecandidate = (event) => {
      if (event.candidate && callId && currentUserId) {
        console.log('🧊 ICE candidate generated:', event.candidate);
        sendSignalingMessage({
          type: 'ice-candidate',
          payload: event.candidate,
          callId,
          senderId: currentUserId
        });
      }
    };

    console.log('✅ Peer connection initialized successfully');
  };

  const toggleMute = () => {
    if (localStream) {
      const audioTrack = localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = isMuted;
        setIsMuted(!isMuted);
      }
    }
  };

  const toggleVideo = () => {
    if (localStream) {
      const videoTrack = localStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !isVideoEnabled;
        setIsVideoEnabled(!isVideoEnabled);
      }
    }
  };

  const setupSignaling = () => {
    if (!callId) return;

    console.log('Setting up signaling for call:', callId);
    const channel = supabase
      .channel(`call-signaling-${callId}`)
      .on('broadcast', { event: 'signaling' }, (payload) => {
        const message = payload.payload as SignalingMessage;
        console.log('Received signaling message:', message);
        
        // Ignore messages from self
        if (message.senderId === currentUserId) return;
        
        handleSignalingMessage(message);
      })
      .subscribe((status) => {
        console.log('Signaling channel status:', status);
        if (status === 'SUBSCRIBED') {
          console.log('✅ Signaling channel connected');
        } else if (status === 'CHANNEL_ERROR') {
          console.error('❌ Signaling channel error');
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const sendSignalingMessage = async (message: SignalingMessage) => {
    if (!callId) return;
    
    console.log('Sending signaling message:', message);
    try {
      await supabase
        .channel(`call-signaling-${callId}`)
        .send({
          type: 'broadcast',
          event: 'signaling',
          payload: message
        });
      console.log('✅ Signaling message sent successfully');
    } catch (error) {
      console.error('❌ Error sending signaling message:', error);
    }
  };

  const handleSignalingMessage = async (message: SignalingMessage) => {
    const peerConnection = peerConnectionRef.current;
    if (!peerConnection) return;

    try {
      switch (message.type) {
        case 'offer':
          console.log('Handling offer:', message.payload);
          await peerConnection.setRemoteDescription(new RTCSessionDescription(message.payload));
          const answer = await peerConnection.createAnswer();
          await peerConnection.setLocalDescription(answer);
          
          if (currentUserId && callId) {
            sendSignalingMessage({
              type: 'answer',
              payload: answer,
              callId,
              senderId: currentUserId
            });
          }
          break;

        case 'answer':
          console.log('Handling answer:', message.payload);
          await peerConnection.setRemoteDescription(new RTCSessionDescription(message.payload));
          break;

        case 'ice-candidate':
          console.log('Handling ICE candidate:', message.payload);
          await peerConnection.addIceCandidate(new RTCIceCandidate(message.payload));
          break;
      }
    } catch (error) {
      console.error('Error handling signaling message:', error);
    }
  };

  const createOffer = async () => {
    const peerConnection = peerConnectionRef.current;
    if (!peerConnection || !currentUserId || !callId) return;

    try {
      console.log('Creating offer...');
      const offer = await peerConnection.createOffer();
      await peerConnection.setLocalDescription(offer);
      
      sendSignalingMessage({
        type: 'offer',
        payload: offer,
        callId,
        senderId: currentUserId
      });
    } catch (error) {
      console.error('Error creating offer:', error);
    }
  };

  const cleanup = () => {
    if (localStream) {
      localStream.getTracks().forEach(track => track.stop());
    }
    
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
    }
    
    setLocalStream(null);
    setRemoteStream(null);
    setIsConnected(false);
  };

  return {
    localStream,
    remoteStream,
    isConnected,
    isMuted,
    isVideoEnabled,
    mediaPermissionError,
    localVideoRef,
    remoteVideoRef,
    remoteAudioRef,
    toggleMute,
    toggleVideo,
    cleanup
  };
};