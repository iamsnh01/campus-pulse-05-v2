import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useRingtone } from '@/hooks/useRingtone';

export interface IncomingCallInfo {
  name: string;
  avatar?: string;
}

export const useGlobalCallListener = () => {
  const { user } = useAuth();
  const { startRinging, stopRinging } = useRingtone();
  const [incomingCall, setIncomingCall] = useState<any>(null);
  const [incomingCallInfo, setIncomingCallInfo] = useState<IncomingCallInfo | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<number | null>(null);

  const fetchIncomingCallerInfo = async (callerId: string) => {
    try {
      console.log('Fetching caller info for:', callerId);
      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name, username, avatar_url')
        .eq('id', callerId)
        .single();
      
      if (profile) {
        const callerInfo = {
          name: profile.full_name || profile.username || 'Unknown User',
          avatar: profile.avatar_url
        };
        console.log('Caller info fetched:', callerInfo);
        setIncomingCallInfo(callerInfo);
      }
    } catch (error) {
      console.error('Error fetching caller info:', error);
      setIncomingCallInfo({ name: 'Unknown User' });
    }
  };

  const connectWebSocket = () => {
    if (!user) return;

    try {
      const wsUrl = `wss://lldlumlmvfpalcliubvr.functions.supabase.co/functions/v1/webrtc-signaling`;
      wsRef.current = new WebSocket(wsUrl);

      wsRef.current.onopen = () => {
        console.log('✅ WebSocket connected for call listener');
        // Register user - only send if WebSocket is open
        if (wsRef.current?.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({
            type: 'register',
            userId: user.id
          }));
        }
      };

      wsRef.current.onmessage = async (event) => {
        try {
          const message = JSON.parse(event.data);
          console.log('📥 Received WebSocket message:', message.type);

          if (message.type === 'incoming-call') {
            console.log('Incoming call via WebSocket:', message);
            setIncomingCall({
              id: message.callId,
              caller_id: message.callerId,
              call_type: message.callType,
              status: 'pending'
            });
            setIncomingCallInfo({
              name: message.callerName || 'Unknown User',
              avatar: undefined
            });
            // Start ringing for incoming call
            startRinging();
          }
        } catch (error) {
          console.error('Error handling WebSocket message:', error);
        }
      };

      wsRef.current.onerror = (error) => {
        console.error('❌ WebSocket error:', error);
      };

      wsRef.current.onclose = () => {
        console.log('WebSocket closed, attempting reconnect...');
        reconnectTimeoutRef.current = window.setTimeout(() => {
          connectWebSocket();
        }, 3000);
      };
    } catch (error) {
      console.error('Failed to connect WebSocket:', error);
    }
  };

  useEffect(() => {
    if (!user) {
      console.log('No user authenticated for call listener');
      return;
    }

    console.log('Setting up global call listener for user:', user.id);

    // Connect WebSocket for real-time signaling
    connectWebSocket();

    const channel = supabase
      .channel('global-call-listener')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'user_calls',
          filter: `receiver_id=eq.${user.id}`
        },
        (payload) => {
          console.log('Incoming call detected globally:', payload.new);
          if (payload.new && payload.new.status === 'pending') {
            setIncomingCall(payload.new);
            // Fetch caller info immediately
            fetchIncomingCallerInfo(payload.new.caller_id);
            // Start ringing for incoming call
            startRinging();
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'user_calls',
          filter: `receiver_id=eq.${user.id}`
        },
        (payload) => {
          console.log('Call status updated globally for receiver:', payload.new);
          // Clear incoming call if it's ended/rejected/answered
          if (payload.new && ['ended', 'rejected', 'answered'].includes(payload.new.status)) {
            console.log('Clearing incoming call due to status:', payload.new.status);
            stopRinging();
            setIncomingCall(null);
            setIncomingCallInfo(null);
          }
        }
      )
      .subscribe();

    console.log('Global call listener subscribed');

    return () => {
      console.log('Cleaning up global call listener');
      stopRinging();
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }
      supabase.removeChannel(channel);
    };
  }, [user]);

  const acceptCall = async () => {
    if (!incomingCall) return;

    try {
      console.log('Accepting call:', incomingCall.id);
      await supabase
        .from('user_calls')
        .update({ status: 'answered' })
        .eq('id', incomingCall.id);

      // Keep the call info for the call dialog
      return {
        callId: incomingCall.id,
        callType: incomingCall.call_type,
        callerInfo: incomingCallInfo
      };
    } catch (error) {
      console.error('Error accepting call:', error);
      return null;
    }
  };

  const rejectCall = async () => {
    if (!incomingCall) return;

    try {
      console.log('Rejecting call:', incomingCall.id);
      await supabase
        .from('user_calls')
        .update({ status: 'rejected' })
        .eq('id', incomingCall.id);

      setIncomingCall(null);
      setIncomingCallInfo(null);
    } catch (error) {
      console.error('Error rejecting call:', error);
    }
  };

  return {
    incomingCall,
    incomingCallInfo,
    acceptCall,
    rejectCall
  };
};
