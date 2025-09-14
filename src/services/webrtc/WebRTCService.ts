import { supabase } from '@/integrations/supabase/client';

export interface RTCConfig {
  iceServers: RTCIceServer[];
}

export interface CallConfig {
  callId: string;
  callType: 'audio' | 'video';
  isInitiator: boolean;
  localUserId: string;
  remoteUserId: string;
  onRemoteStream?: (stream: MediaStream) => void;
  onConnectionStateChange?: (state: RTCPeerConnectionState) => void;
  onIceCandidate?: (candidate: RTCIceCandidate) => void;
  onCallEnd?: () => void;
  onError?: (error: Error) => void;
}

export interface MediaConstraintsConfig {
  audio: boolean | MediaTrackConstraints;
  video: boolean | MediaTrackConstraints;
}

export class WebRTCService {
  private pc: RTCPeerConnection | null = null;
  private localStream: MediaStream | null = null;
  private remoteStream: MediaStream | null = null;
  private ws: WebSocket | null = null;
  private config: CallConfig | null = null;
  private rtcConfig: RTCConfig | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 3;
  private heartbeatInterval: number | null = null;
  private isNegotiating = false;
  private makingOffer = false;
  private ignoreOffer = false;
  private polite = false;

  constructor() {
    this.initialize();
  }

  private async initialize() {
    try {
      // Get TURN server credentials from edge function
      const { data, error } = await supabase.functions.invoke('webrtc-signaling', {
        body: { action: 'get-turn-credentials' }
      });

      if (error) throw error;
      
      this.rtcConfig = data;
      console.log('✅ WebRTC Service initialized with ICE servers');
    } catch (error) {
      console.error('❌ Failed to get TURN credentials:', error);
      // Use fallback STUN servers
      this.rtcConfig = {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' }
        ]
      };
    }
  }

  public async startCall(config: CallConfig): Promise<void> {
    try {
      this.config = config;
      this.polite = !config.isInitiator;

      // Connect to signaling server
      await this.connectSignaling();

      // Get user media
      await this.getUserMedia(config.callType);

      // Create peer connection
      await this.createPeerConnection();

      // Start call if initiator
      if (config.isInitiator) {
        await this.createOffer();
      }

      console.log('✅ Call started successfully');
    } catch (error) {
      console.error('❌ Failed to start call:', error);
      this.config?.onError?.(error as Error);
      throw error;
    }
  }

  private async connectSignaling(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        const wsUrl = `wss://lldlumlmvfpalcliubvr.functions.supabase.co/functions/v1/webrtc-signaling`;
        
        this.ws = new WebSocket(wsUrl);

        this.ws.onopen = () => {
          console.log('✅ WebSocket connected');
          
          // Register user
          this.ws?.send(JSON.stringify({
            type: 'register',
            userId: this.config?.localUserId
          }));

          // Start heartbeat
          this.startHeartbeat();
          
          resolve();
        };

        this.ws.onmessage = async (event) => {
          try {
            const message = JSON.parse(event.data);
            await this.handleSignalingMessage(message);
          } catch (error) {
            console.error('Error handling message:', error);
          }
        };

        this.ws.onerror = (error) => {
          console.error('❌ WebSocket error:', error);
          reject(error);
        };

        this.ws.onclose = () => {
          console.log('WebSocket closed');
          this.stopHeartbeat();
          this.handleDisconnect();
        };

      } catch (error) {
        reject(error);
      }
    });
  }

  private async handleSignalingMessage(message: any) {
    console.log('📥 Received signaling message:', message.type);

    switch (message.type) {
      case 'registered':
        console.log('✅ Registered with signaling server');
        break;

      case 'offer':
        await this.handleOffer(message.data);
        break;

      case 'answer':
        await this.handleAnswer(message.data);
        break;

      case 'ice-candidate':
        await this.handleIceCandidate(message.data);
        break;

      case 'call-ended':
        this.endCall();
        break;

      case 'pong':
        // Heartbeat response
        break;

      default:
        console.log('Unknown message type:', message.type);
    }
  }

  private async getUserMedia(callType: 'audio' | 'video'): Promise<void> {
    try {
      const constraints: MediaStreamConstraints = {
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 48000
        },
        video: callType === 'video' ? {
          width: { ideal: 1280, max: 1920 },
          height: { ideal: 720, max: 1080 },
          frameRate: { ideal: 30, max: 60 },
          facingMode: 'user'
        } : false
      };

      this.localStream = await navigator.mediaDevices.getUserMedia(constraints);
      console.log('✅ Got user media');
    } catch (error) {
      console.error('❌ Failed to get user media:', error);
      throw error;
    }
  }

  private async createPeerConnection(): Promise<void> {
    if (!this.rtcConfig) {
      throw new Error('RTC configuration not available');
    }

    // Enhanced RTC configuration
    const configuration: RTCConfiguration = {
      ...this.rtcConfig,
      iceCandidatePoolSize: 10,
      bundlePolicy: 'max-bundle',
      rtcpMuxPolicy: 'require',
      iceTransportPolicy: 'all'
    };

    this.pc = new RTCPeerConnection(configuration);

    // Add local stream tracks
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => {
        this.pc?.addTrack(track, this.localStream!);
      });
    }

    // Handle remote stream
    this.pc.ontrack = (event) => {
      console.log('📹 Received remote track');
      if (!this.remoteStream) {
        this.remoteStream = new MediaStream();
      }
      this.remoteStream.addTrack(event.track);
      this.config?.onRemoteStream?.(this.remoteStream);
    };

    // Handle ICE candidates
    this.pc.onicecandidate = (event) => {
      if (event.candidate) {
        this.sendSignalingMessage({
          type: 'ice-candidate',
          callId: this.config?.callId,
          senderId: this.config?.localUserId,
          receiverId: this.config?.remoteUserId,
          data: event.candidate.toJSON()
        });
      }
    };

    // Handle connection state changes
    this.pc.onconnectionstatechange = () => {
      const state = this.pc?.connectionState;
      console.log('🔗 Connection state:', state);
      this.config?.onConnectionStateChange?.(state as RTCPeerConnectionState);

      if (state === 'failed') {
        this.handleConnectionFailure();
      }
    };

    // Handle negotiation needed
    this.pc.onnegotiationneeded = async () => {
      console.log('🔄 Negotiation needed');
      if (!this.makingOffer && this.config?.isInitiator) {
        await this.createOffer();
      }
    };

    // Handle ICE connection state
    this.pc.oniceconnectionstatechange = () => {
      console.log('🧊 ICE connection state:', this.pc?.iceConnectionState);
      if (this.pc?.iceConnectionState === 'failed') {
        this.pc.restartIce();
      }
    };

    console.log('✅ Peer connection created');
  }

  private async createOffer(): Promise<void> {
    if (!this.pc) return;

    try {
      this.makingOffer = true;
      
      const offer = await this.pc.createOffer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: this.config?.callType === 'video'
      });

      await this.pc.setLocalDescription(offer);

      this.sendSignalingMessage({
        type: 'offer',
        callId: this.config?.callId,
        senderId: this.config?.localUserId,
        receiverId: this.config?.remoteUserId,
        data: offer
      });

      console.log('📤 Sent offer');
    } catch (error) {
      console.error('❌ Failed to create offer:', error);
      throw error;
    } finally {
      this.makingOffer = false;
    }
  }

  private async handleOffer(offer: RTCSessionDescriptionInit): Promise<void> {
    if (!this.pc) return;

    try {
      const offerCollision = this.makingOffer || this.pc.signalingState !== 'stable';

      this.ignoreOffer = !this.polite && offerCollision;
      if (this.ignoreOffer) {
        console.log('Ignoring offer due to collision');
        return;
      }

      await this.pc.setRemoteDescription(offer);
      
      const answer = await this.pc.createAnswer();
      await this.pc.setLocalDescription(answer);

      this.sendSignalingMessage({
        type: 'answer',
        callId: this.config?.callId,
        senderId: this.config?.localUserId,
        receiverId: this.config?.remoteUserId,
        data: answer
      });

      console.log('📤 Sent answer');
    } catch (error) {
      console.error('❌ Failed to handle offer:', error);
    }
  }

  private async handleAnswer(answer: RTCSessionDescriptionInit): Promise<void> {
    if (!this.pc) return;

    try {
      await this.pc.setRemoteDescription(answer);
      console.log('✅ Set remote description (answer)');
    } catch (error) {
      console.error('❌ Failed to handle answer:', error);
    }
  }

  private async handleIceCandidate(candidate: RTCIceCandidateInit): Promise<void> {
    if (!this.pc) return;

    try {
      await this.pc.addIceCandidate(candidate);
      console.log('✅ Added ICE candidate');
    } catch (error) {
      console.error('❌ Failed to add ICE candidate:', error);
    }
  }

  private sendSignalingMessage(message: any): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    } else {
      console.warn('WebSocket not ready, queuing message');
      // Implement message queue if needed
    }
  }

  private startHeartbeat(): void {
    this.heartbeatInterval = window.setInterval(() => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: 'ping' }));
      }
    }, 30000); // Ping every 30 seconds
  }

  private stopHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  private handleDisconnect(): void {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      console.log(`Reconnecting... Attempt ${this.reconnectAttempts}`);
      setTimeout(() => this.reconnect(), 2000 * this.reconnectAttempts);
    } else {
      console.error('Max reconnection attempts reached');
      this.config?.onError?.(new Error('Connection lost'));
    }
  }

  private async reconnect(): Promise<void> {
    try {
      await this.connectSignaling();
      console.log('✅ Reconnected successfully');
      this.reconnectAttempts = 0;
    } catch (error) {
      console.error('❌ Reconnection failed:', error);
      this.handleDisconnect();
    }
  }

  private handleConnectionFailure(): void {
    console.error('Connection failed, attempting ICE restart');
    this.pc?.restartIce();
  }

  public toggleAudio(): boolean {
    if (this.localStream) {
      const audioTrack = this.localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        return audioTrack.enabled;
      }
    }
    return false;
  }

  public toggleVideo(): boolean {
    if (this.localStream) {
      const videoTrack = this.localStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        return videoTrack.enabled;
      }
    }
    return false;
  }

  public async switchCamera(): Promise<void> {
    if (this.localStream && this.config?.callType === 'video') {
      const videoTrack = this.localStream.getVideoTracks()[0];
      if (videoTrack) {
        const constraints = videoTrack.getConstraints();
        const currentFacingMode = constraints.facingMode as string;
        const newFacingMode = currentFacingMode === 'user' ? 'environment' : 'user';

        const newStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: newFacingMode }
        });

        const newVideoTrack = newStream.getVideoTracks()[0];
        const sender = this.pc?.getSenders().find(s => s.track === videoTrack);
        
        if (sender) {
          await sender.replaceTrack(newVideoTrack);
        }

        videoTrack.stop();
        this.localStream.removeTrack(videoTrack);
        this.localStream.addTrack(newVideoTrack);
      }
    }
  }

  public async getConnectionStats(): Promise<any> {
    if (!this.pc) return null;

    const stats = await this.pc.getStats();
    const report: any = {
      bandwidth: {},
      codecs: {},
      connection: {},
      media: {}
    };

    stats.forEach((stat) => {
      if (stat.type === 'candidate-pair' && stat.state === 'succeeded') {
        report.connection = {
          rtt: stat.currentRoundTripTime,
          bandwidth: stat.availableOutgoingBitrate
        };
      } else if (stat.type === 'inbound-rtp') {
        report.media[stat.mediaType] = {
          packetsLost: stat.packetsLost,
          jitter: stat.jitter,
          bytesReceived: stat.bytesReceived
        };
      }
    });

    return report;
  }

  public endCall(): void {
    console.log('🔚 Ending call');

    // Send end signal
    if (this.config) {
      this.sendSignalingMessage({
        type: 'call-end',
        callId: this.config.callId,
        callerId: this.config.localUserId,
        receiverId: this.config.remoteUserId
      });
    }

    // Clean up
    this.cleanup();
    this.config?.onCallEnd?.();
  }

  private cleanup(): void {
    // Stop local stream
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => track.stop());
      this.localStream = null;
    }

    // Close peer connection
    if (this.pc) {
      this.pc.close();
      this.pc = null;
    }

    // Close WebSocket
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }

    // Stop heartbeat
    this.stopHeartbeat();

    // Clear remote stream
    this.remoteStream = null;
    this.config = null;
    this.reconnectAttempts = 0;
  }

  public getLocalStream(): MediaStream | null {
    return this.localStream;
  }

  public getRemoteStream(): MediaStream | null {
    return this.remoteStream;
  }
}