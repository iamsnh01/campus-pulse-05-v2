import { webrtcSignaling, SignalingMessage, CallMetadata } from './webrtcSignaling';

export interface WebRTCCallConfig {
  callId: string;
  isVideoCall: boolean;
  isIncoming: boolean;
  localUserId: string;
  remoteUserId: string;
  onRemoteStream?: (stream: MediaStream) => void;
  onConnectionStateChange?: (state: RTCPeerConnectionState) => void;
  onCallEnd?: () => void;
}

export interface MediaConstraintsConfig {
  audio: boolean | MediaTrackConstraints;
  video: boolean | MediaTrackConstraints;
}

export class WebRTCManager {
  private peerConnection: RTCPeerConnection | null = null;
  private localStream: MediaStream | null = null;
  private remoteStream: MediaStream | null = null;
  private config: WebRTCCallConfig | null = null;
  private signalingMessageHandler: ((event: CustomEvent) => void) | null = null;

  constructor() {
    this.setupSignalingListener();
  }

  /**
   * Initialize a WebRTC call
   */
  public async initializeCall(config: WebRTCCallConfig): Promise<void> {
    console.log('🚀 Initializing WebRTC call:', config.callId);
    this.config = config;

    try {
      // Create signaling channel
      await webrtcSignaling.createSignalingChannel(config.callId, config.localUserId);

      // Get user media
      await this.getUserMedia();

      // Create peer connection
      this.createPeerConnection();

      // Add local stream to peer connection
      if (this.localStream) {
        this.addLocalStreamToPeerConnection();
      }

      // If outgoing call, create offer
      if (!config.isIncoming) {
        await this.createOffer();
      }

      console.log('✅ WebRTC call initialized successfully');
    } catch (error) {
      console.error('❌ Error initializing WebRTC call:', error);
      throw error;
    }
  }

  /**
   * Get user media with proper constraints
   */
  private async getUserMedia(): Promise<MediaStream> {
    if (!this.config) throw new Error('Config not set');

    const constraints: MediaConstraintsConfig = {
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        sampleRate: 48000,
        channelCount: 1
      },
      video: this.config.isVideoCall ? {
        width: { ideal: 1280, max: 1920 },
        height: { ideal: 720, max: 1080 },
        frameRate: { ideal: 30, max: 60 },
        facingMode: 'user'
      } : false
    };

    console.log('📱 Requesting user media with constraints:', constraints);

    try {
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      this.localStream = stream;
      console.log('✅ User media obtained:', stream.getTracks().map(t => t.kind));
      return stream;
    } catch (error) {
      console.error('❌ Error getting user media:', error);
      throw this.createMediaError(error);
    }
  }

  /**
   * Create peer connection with enhanced configuration
   */
  private createPeerConnection(): void {
    console.log('🔗 Creating RTCPeerConnection with enhanced config');

    const configuration: RTCConfiguration = {
      iceServers: [
        // Google STUN servers
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' },
        
        // Additional STUN servers
        { urls: 'stun:stun.cloudflare.com:3478' },
        { urls: 'stun:stun.nextcloud.com:443' },
        
        // TODO: Add your TURN servers here
        // {
        //   urls: ['turn:turn.example.com:3478', 'turns:turn.example.com:5349'],
        //   username: 'your-turn-username',
        //   credential: 'your-turn-password'
        // }
      ],
      iceCandidatePoolSize: 10,
      iceTransportPolicy: 'all',
      bundlePolicy: 'balanced',
      rtcpMuxPolicy: 'require',
      
      // Enhanced configuration for better connectivity
    };

    this.peerConnection = new RTCPeerConnection(configuration);
    this.setupPeerConnectionHandlers();
    console.log('✅ RTCPeerConnection created with enhanced config');
  }

  /**
   * Setup peer connection event handlers
   */
  private setupPeerConnectionHandlers(): void {
    if (!this.peerConnection || !this.config) return;

    // Handle remote stream
    this.peerConnection.ontrack = (event) => {
      console.log('📹 Remote stream received');
      const [remoteStream] = event.streams;
      this.remoteStream = remoteStream;
      
      if (this.config.onRemoteStream) {
        this.config.onRemoteStream(remoteStream);
      }
    };

    // Handle connection state changes
    this.peerConnection.onconnectionstatechange = () => {
      const state = this.peerConnection!.connectionState;
      console.log('🔗 Connection state:', state);
      
      if (this.config?.onConnectionStateChange) {
        this.config.onConnectionStateChange(state);
      }

      if (state === 'failed' || state === 'closed') {
        this.handleCallEnd();
      }
    };

    // Handle ICE connection state
    this.peerConnection.oniceconnectionstatechange = () => {
      const state = this.peerConnection!.iceConnectionState;
      console.log('🧊 ICE connection state:', state);
      
      if (state === 'failed') {
        console.error('❌ ICE connection failed');
        this.handleCallEnd();
      }
    };

    // Handle ICE candidates
    this.peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        console.log('🧊 ICE candidate generated');
        this.sendSignalingMessage({
          type: 'ice-candidate',
          payload: event.candidate,
          callId: this.config!.callId,
          senderId: this.config!.localUserId,
          receiverId: this.config!.remoteUserId,
          timestamp: Date.now()
        });
      } else {
        console.log('🧊 ICE candidate gathering complete');
      }
    };

    // Handle data channel if needed
    this.peerConnection.ondatachannel = (event) => {
      console.log('📡 Data channel received:', event.channel.label);
    };
  }

  /**
   * Add local stream to peer connection
   */
  private addLocalStreamToPeerConnection(): void {
    if (!this.localStream || !this.peerConnection) return;

    console.log('📡 Adding local stream tracks to peer connection');
    this.localStream.getTracks().forEach(track => {
      this.peerConnection!.addTrack(track, this.localStream!);
      console.log('✅ Added track:', track.kind, track.label);
    });
  }

  /**
   * Create and send offer
   */
  public async createOffer(): Promise<void> {
    if (!this.peerConnection || !this.config) return;

    try {
      console.log('📤 Creating offer');
      const offer = await this.peerConnection.createOffer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: this.config.isVideoCall
      });

      await this.peerConnection.setLocalDescription(offer);
      console.log('✅ Local description set');

      await this.sendSignalingMessage({
        type: 'offer',
        payload: offer,
        callId: this.config.callId,
        senderId: this.config.localUserId,
        receiverId: this.config.remoteUserId,
        timestamp: Date.now()
      });

      console.log('✅ Offer sent');
    } catch (error) {
      console.error('❌ Error creating offer:', error);
      throw error;
    }
  }

  /**
   * Handle incoming offer
   */
  public async handleOffer(offer: RTCSessionDescriptionInit): Promise<void> {
    if (!this.peerConnection || !this.config) return;

    try {
      console.log('📥 Handling incoming offer');
      await this.peerConnection.setRemoteDescription(offer);
      console.log('✅ Remote description set');

      const answer = await this.peerConnection.createAnswer();
      await this.peerConnection.setLocalDescription(answer);
      console.log('✅ Answer created and local description set');

      await this.sendSignalingMessage({
        type: 'answer',
        payload: answer,
        callId: this.config.callId,
        senderId: this.config.localUserId,
        receiverId: this.config.remoteUserId,
        timestamp: Date.now()
      });

      console.log('✅ Answer sent');
    } catch (error) {
      console.error('❌ Error handling offer:', error);
      throw error;
    }
  }

  /**
   * Handle incoming answer
   */
  public async handleAnswer(answer: RTCSessionDescriptionInit): Promise<void> {
    if (!this.peerConnection) return;

    try {
      console.log('📥 Handling incoming answer');
      await this.peerConnection.setRemoteDescription(answer);
      console.log('✅ Remote description set for answer');
    } catch (error) {
      console.error('❌ Error handling answer:', error);
      throw error;
    }
  }

  /**
   * Handle incoming ICE candidate
   */
  public async handleIceCandidate(candidate: RTCIceCandidateInit): Promise<void> {
    if (!this.peerConnection) return;

    try {
      console.log('📥 Adding ICE candidate');
      await this.peerConnection.addIceCandidate(candidate);
      console.log('✅ ICE candidate added');
    } catch (error) {
      console.error('❌ Error adding ICE candidate:', error);
    }
  }

  /**
   * Setup signaling message listener
   */
  private setupSignalingListener(): void {
    this.signalingMessageHandler = (event: CustomEvent) => {
      const message = event.detail as SignalingMessage;
      
      if (!this.config || message.callId !== this.config.callId) return;
      if (message.senderId === this.config.localUserId) return; // Ignore own messages

      console.log('📥 Processing signaling message:', message.type);

      switch (message.type) {
        case 'offer':
          this.handleOffer(message.payload);
          break;
        case 'answer':
          this.handleAnswer(message.payload);
          break;
        case 'ice-candidate':
          this.handleIceCandidate(message.payload);
          break;
        case 'call-ended':
        case 'call-rejected':
          this.handleCallEnd();
          break;
      }
    };

    window.addEventListener('webrtc-signaling', this.signalingMessageHandler);
  }

  /**
   * Send signaling message
   */
  private async sendSignalingMessage(message: SignalingMessage): Promise<void> {
    try {
      await webrtcSignaling.sendMessage(message);
    } catch (error) {
      console.error('❌ Error sending signaling message:', error);
      throw error;
    }
  }

  /**
   * Toggle audio mute
   */
  public toggleAudio(): boolean {
    if (!this.localStream) return false;

    const audioTrack = this.localStream.getAudioTracks()[0];
    if (audioTrack) {
      audioTrack.enabled = !audioTrack.enabled;
      console.log('🎤 Audio', audioTrack.enabled ? 'unmuted' : 'muted');
      return !audioTrack.enabled; // Return muted state
    }
    return false;
  }

  /**
   * Toggle video
   */
  public toggleVideo(): boolean {
    if (!this.localStream) return false;

    const videoTrack = this.localStream.getVideoTracks()[0];
    if (videoTrack) {
      videoTrack.enabled = !videoTrack.enabled;
      console.log('📹 Video', videoTrack.enabled ? 'enabled' : 'disabled');
      return !videoTrack.enabled; // Return disabled state
    }
    return false;
  }

  /**
   * End call
   */
  public async endCall(): Promise<void> {
    console.log('📞 Ending call');

    if (this.config) {
      // Send call ended message
      await this.sendSignalingMessage({
        type: 'call-ended',
        payload: {},
        callId: this.config.callId,
        senderId: this.config.localUserId,
        receiverId: this.config.remoteUserId,
        timestamp: Date.now()
      });
    }

    this.handleCallEnd();
  }

  /**
   * Handle call end cleanup
   */
  private handleCallEnd(): void {
    console.log('🧹 Cleaning up call resources');

    // Stop local stream
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => {
        track.stop();
        console.log('🛑 Stopped track:', track.kind);
      });
      this.localStream = null;
    }

    // Close peer connection
    if (this.peerConnection) {
      this.peerConnection.close();
      this.peerConnection = null;
    }

    // Close signaling channel
    if (this.config) {
      webrtcSignaling.closeChannel(this.config.callId);
    }

    // Call end callback
    if (this.config?.onCallEnd) {
      this.config.onCallEnd();
    }

    // Remove signaling listener
    if (this.signalingMessageHandler) {
      window.removeEventListener('webrtc-signaling', this.signalingMessageHandler);
      this.signalingMessageHandler = null;
    }

    this.config = null;
    console.log('✅ Call cleanup complete');
  }

  /**
   * Create user-friendly media error
   */
  private createMediaError(error: any): Error {
    if (error instanceof DOMException) {
      switch (error.name) {
        case 'NotAllowedError':
          return new Error('Camera/microphone access denied. Please allow permissions and try again.');
        case 'NotFoundError':
          return new Error('No camera/microphone found on this device.');
        case 'NotReadableError':
          return new Error('Camera/microphone is already in use by another application.');
        case 'OverconstrainedError':
          return new Error('Camera/microphone constraints cannot be satisfied.');
        default:
          return new Error(`Media access error: ${error.message}`);
      }
    }
    return error;
  }

  /**
   * Get local stream
   */
  public getLocalStream(): MediaStream | null {
    return this.localStream;
  }

  /**
   * Get remote stream
   */
  public getRemoteStream(): MediaStream | null {
    return this.remoteStream;
  }

  /**
   * Get connection state
   */
  public getConnectionState(): RTCPeerConnectionState | null {
    return this.peerConnection?.connectionState || null;
  }
}

export const createWebRTCManager = () => new WebRTCManager();
