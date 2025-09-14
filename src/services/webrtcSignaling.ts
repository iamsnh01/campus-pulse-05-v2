import { supabase } from '@/integrations/supabase/client';

export interface SignalingMessage {
  type: 'offer' | 'answer' | 'ice-candidate' | 'call-ended' | 'call-rejected';
  payload: any;
  callId: string;
  senderId: string;
  receiverId: string;
  timestamp: number;
}

export interface CallMetadata {
  callId: string;
  callType: 'audio' | 'video';
  participants: string[];
  startTime: number;
}

export class WebRTCSignalingService {
  private channels: Map<string, any> = new Map();
  private messageQueue: SignalingMessage[] = [];
  private isConnected: boolean = false;

  constructor() {
    this.initializeConnection();
  }

  private async initializeConnection() {
    try {
      // Test connection
      const { data, error } = await supabase.from('user_calls').select('id').limit(1);
      if (!error) {
        this.isConnected = true;
        console.log('✅ WebRTC Signaling Service connected');
      }
    } catch (error) {
      console.error('❌ Failed to initialize signaling service:', error);
    }
  }

  /**
   * Create a signaling channel for a specific call
   */
  public createSignalingChannel(callId: string, userId: string): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        console.log('🔗 Creating signaling channel for call:', callId);
        
        const channel = supabase
          .channel(`webrtc-signaling-${callId}`)
          .on('broadcast', { event: 'signaling' }, (payload) => {
            this.handleIncomingMessage(payload.payload as SignalingMessage);
          })
          .on('broadcast', { event: 'call-metadata' }, (payload) => {
            this.handleCallMetadata(payload.payload as CallMetadata);
          })
          .subscribe((status) => {
            console.log(`📡 Signaling channel ${callId} status:`, status);
            
            if (status === 'SUBSCRIBED') {
              console.log('✅ Signaling channel established');
              this.channels.set(callId, channel);
              
              // Send any queued messages
              this.flushMessageQueue(callId);
              resolve();
            } else if (status === 'CHANNEL_ERROR') {
              console.error('❌ Signaling channel error');
              reject(new Error('Failed to establish signaling channel'));
            }
          });

      } catch (error) {
        console.error('❌ Error creating signaling channel:', error);
        reject(error);
      }
    });
  }

  /**
   * Send a signaling message
   */
  public async sendMessage(message: SignalingMessage): Promise<void> {
    const channel = this.channels.get(message.callId);
    
    if (!channel) {
      console.warn('⚠️ No channel for call, queuing message:', message.callId);
      this.messageQueue.push(message);
      return;
    }

    try {
      console.log('📤 Sending signaling message:', message.type);
      await channel.send({
        type: 'broadcast',
        event: 'signaling',
        payload: message
      });
      console.log('✅ Signaling message sent successfully');
    } catch (error) {
      console.error('❌ Error sending signaling message:', error);
      throw error;
    }
  }

  /**
   * Send call metadata
   */
  public async sendCallMetadata(metadata: CallMetadata): Promise<void> {
    const channel = this.channels.get(metadata.callId);
    
    if (!channel) {
      console.error('❌ No channel for call metadata:', metadata.callId);
      return;
    }

    try {
      console.log('📤 Sending call metadata:', metadata);
      await channel.send({
        type: 'broadcast',
        event: 'call-metadata',
        payload: metadata
      });
    } catch (error) {
      console.error('❌ Error sending call metadata:', error);
    }
  }

  /**
   * Handle incoming signaling messages
   */
  private handleIncomingMessage(message: SignalingMessage): void {
    console.log('📥 Received signaling message:', message.type);
    
    // Emit custom event for components to listen to
    const event = new CustomEvent('webrtc-signaling', {
      detail: message
    });
    window.dispatchEvent(event);
  }

  /**
   * Handle call metadata updates
   */
  private handleCallMetadata(metadata: CallMetadata): void {
    console.log('📥 Received call metadata:', metadata);
    
    // Emit custom event for call metadata
    const event = new CustomEvent('webrtc-metadata', {
      detail: metadata
    });
    window.dispatchEvent(event);
  }

  /**
   * Flush queued messages when channel becomes available
   */
  private flushMessageQueue(callId: string): void {
    const queuedMessages = this.messageQueue.filter(msg => msg.callId === callId);
    
    if (queuedMessages.length > 0) {
      console.log(`📤 Flushing ${queuedMessages.length} queued messages for call:`, callId);
      
      queuedMessages.forEach(async (message) => {
        try {
          await this.sendMessage(message);
          this.messageQueue = this.messageQueue.filter(msg => msg !== message);
        } catch (error) {
          console.error('❌ Error flushing queued message:', error);
        }
      });
    }
  }

  /**
   * Close signaling channel for a call
   */
  public closeChannel(callId: string): void {
    const channel = this.channels.get(callId);
    
    if (channel) {
      console.log('🔒 Closing signaling channel for call:', callId);
      supabase.removeChannel(channel);
      this.channels.delete(callId);
    }
  }

  /**
   * Close all signaling channels
   */
  public closeAllChannels(): void {
    console.log('🔒 Closing all signaling channels');
    this.channels.forEach((channel, callId) => {
      this.closeChannel(callId);
    });
  }

  /**
   * Get connection status
   */
  public getConnectionStatus(): boolean {
    return this.isConnected;
  }

  /**
   * Get active channels count
   */
  public getActiveChannelsCount(): number {
    return this.channels.size;
  }
}

// Singleton instance
export const webrtcSignaling = new WebRTCSignalingService();
