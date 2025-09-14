import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { headers } = req;
    const upgradeHeader = headers.get("upgrade") || "";

    // Handle WebSocket upgrade for real-time signaling
    if (upgradeHeader.toLowerCase() === "websocket") {
      const { socket, response } = Deno.upgradeWebSocket(req);
      
      // Initialize Supabase client
      const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
      const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
      const supabase = createClient(supabaseUrl, supabaseServiceKey);

      // Track connected users
      const connectedUsers = new Map();
      let currentUserId: string | null = null;

      socket.onopen = () => {
        console.log("WebSocket connection opened");
      };

      socket.onmessage = async (event) => {
        try {
          const message = JSON.parse(event.data);
          console.log("Received message:", message.type);

          switch (message.type) {
            case 'register':
              currentUserId = message.userId;
              connectedUsers.set(currentUserId, socket);
              console.log(`User ${currentUserId} registered`);
              
              // Send acknowledgment
              socket.send(JSON.stringify({
                type: 'registered',
                userId: currentUserId,
                timestamp: new Date().toISOString()
              }));
              break;

            case 'offer':
            case 'answer':
            case 'ice-candidate':
              // Store signaling message in database
              const { error: signalingError } = await supabase
                .from('call_signaling')
                .insert({
                  call_id: message.callId,
                  sender_id: message.senderId,
                  receiver_id: message.receiverId,
                  signal_type: message.type,
                  signal_data: message.data
                });

              if (signalingError) {
                console.error('Error storing signaling:', signalingError);
              }

              // Forward to receiver if connected
              const receiverSocket = connectedUsers.get(message.receiverId);
              if (receiverSocket && receiverSocket.readyState === WebSocket.OPEN) {
                receiverSocket.send(JSON.stringify(message));
                console.log(`Forwarded ${message.type} to ${message.receiverId}`);
              } else {
                console.log(`Receiver ${message.receiverId} not connected`);
              }
              break;

            case 'call-invite':
              // Create call record
              const { data: callData, error: callError } = await supabase
                .from('user_calls')
                .insert({
                  id: message.callId,
                  caller_id: message.callerId,
                  receiver_id: message.receiverId,
                  call_type: message.callType,
                  status: 'ringing'
                })
                .select()
                .single();

              if (callError) {
                console.error('Error creating call:', callError);
                socket.send(JSON.stringify({
                  type: 'error',
                  message: 'Failed to create call'
                }));
                return;
              }

              // Forward invite to receiver
              const targetSocket = connectedUsers.get(message.receiverId);
              if (targetSocket && targetSocket.readyState === WebSocket.OPEN) {
                targetSocket.send(JSON.stringify({
                  type: 'incoming-call',
                  callId: callData.id,
                  callerId: message.callerId,
                  callerName: message.callerName,
                  callType: message.callType
                }));
              }
              break;

            case 'call-accept':
              // Update call status
              await supabase
                .from('user_calls')
                .update({
                  status: 'answered',
                  answered_at: new Date().toISOString()
                })
                .eq('id', message.callId);

              // Notify caller
              const callerSocket = connectedUsers.get(message.callerId);
              if (callerSocket && callerSocket.readyState === WebSocket.OPEN) {
                callerSocket.send(JSON.stringify({
                  type: 'call-accepted',
                  callId: message.callId
                }));
              }
              break;

            case 'call-reject':
              // Update call status
              await supabase
                .from('user_calls')
                .update({
                  status: 'rejected',
                  rejection_reason: message.reason,
                  ended_at: new Date().toISOString()
                })
                .eq('id', message.callId);

              // Notify caller
              const rejectCallerSocket = connectedUsers.get(message.callerId);
              if (rejectCallerSocket && rejectCallerSocket.readyState === WebSocket.OPEN) {
                rejectCallerSocket.send(JSON.stringify({
                  type: 'call-rejected',
                  callId: message.callId,
                  reason: message.reason
                }));
              }
              break;

            case 'call-end':
              // Update call status
              await supabase
                .from('user_calls')
                .update({
                  status: 'ended',
                  ended_at: new Date().toISOString()
                })
                .eq('id', message.callId);

              // Notify other party
              const otherPartyId = message.callerId === currentUserId 
                ? message.receiverId 
                : message.callerId;
              
              const otherPartySocket = connectedUsers.get(otherPartyId);
              if (otherPartySocket && otherPartySocket.readyState === WebSocket.OPEN) {
                otherPartySocket.send(JSON.stringify({
                  type: 'call-ended',
                  callId: message.callId
                }));
              }
              break;

            case 'ping':
              // Heartbeat to keep connection alive
              socket.send(JSON.stringify({ type: 'pong' }));
              break;

            default:
              console.log('Unknown message type:', message.type);
          }
        } catch (error) {
          console.error('Error processing message:', error);
          socket.send(JSON.stringify({
            type: 'error',
            message: 'Failed to process message'
          }));
        }
      };

      socket.onclose = () => {
        if (currentUserId) {
          connectedUsers.delete(currentUserId);
          console.log(`User ${currentUserId} disconnected`);
        }
      };

      socket.onerror = (error) => {
        console.error('WebSocket error:', error);
      };

      return response;
    }

    // Handle regular HTTP requests
    const body = await req.json();
    const { action } = body;

    if (action === 'send-invite') {
      // Initialize Supabase client
      const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
      const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
      const supabase = createClient(supabaseUrl, supabaseServiceKey);

      const { callId, callerId, receiverId, callerName, callType } = body;

      // Create or update call record
      const { data: callData, error: callError } = await supabase
        .from('user_calls')
        .upsert({
          id: callId,
          caller_id: callerId,
          receiver_id: receiverId,
          call_type: callType,
          status: 'ringing'
        })
        .select()
        .single();

      if (callError) {
        console.error('Error creating call:', callError);
        return new Response(
          JSON.stringify({ error: 'Failed to create call', details: callError }),
          { 
            status: 500, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        );
      }

      // Note: In a real-world scenario, you'd send a push notification or 
      // use the WebSocket connection to notify the receiver
      return new Response(
        JSON.stringify({ 
          success: true, 
          callId: callData.id,
          message: 'Call invite sent successfully'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (action === 'get-turn-credentials') {
      // Return TURN server credentials
      // In production, you'd generate temporary credentials here
      return new Response(
        JSON.stringify({
          iceServers: [
            // Google's free STUN servers
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' },
            { urls: 'stun:stun2.l.google.com:19302' },
            { urls: 'stun:stun3.l.google.com:19302' },
            { urls: 'stun:stun4.l.google.com:19302' },
            // Twilio's free STUN server
            { urls: 'stun:global.stun.twilio.com:3478' },
            // For production, add TURN servers here
            // {
            //   urls: 'turn:your-turn-server.com:3478',
            //   username: 'username',
            //   credential: 'password'
            // }
          ]
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ error: 'Invalid action', receivedAction: action }),
      { 
        status: 400, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
