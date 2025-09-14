import { useState, useEffect } from 'react';
import { useAuth } from './useAuth';
import { supabase } from '@/integrations/supabase/client';

export type ConnectionStatus = 'connected' | 'pending' | 'received' | 'none';

export const useConnectionStatus = (targetUserId?: string) => {
  const { user } = useAuth();
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('none');
  const [connectionRequests, setConnectionRequests] = useState<any[]>([]);
  const [connectedUsers, setConnectedUsers] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchConnectionStatus = async () => {
    if (!user || !targetUserId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      
      // Fetch connection requests
      const { data: requests, error: requestsError } = await supabase
        .from('connection_requests')
        .select('*')
        .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`);

      if (requestsError) {
        console.error('Error fetching connection requests:', requestsError);
        return;
      }

      setConnectionRequests(requests || []);

      // Fetch connected users (followers)
      const { data: followers, error: followersError } = await supabase
        .from('followers')
        .select('*')
        .or(`follower_id.eq.${user.id},following_id.eq.${user.id}`);

      if (followersError) {
        console.error('Error fetching followers:', followersError);
        return;
      }

      const connectedUserIds = followers?.map(f => 
        f.follower_id === user.id ? f.following_id : f.follower_id
      ) || [];
      setConnectedUsers(connectedUserIds);

      // Determine connection status
      const getConnectionStatus = (): ConnectionStatus => {
        // Check if already connected
        if (connectedUserIds.includes(targetUserId)) {
          return 'connected';
        }
        
        // Check if request exists
        const sentRequest = requests?.find(
          req => req.sender_id === user.id && req.receiver_id === targetUserId && req.status === 'pending'
        );
        if (sentRequest) return 'pending';
        
        const receivedRequest = requests?.find(
          req => req.receiver_id === user.id && req.sender_id === targetUserId && req.status === 'pending'
        );
        if (receivedRequest) return 'received';
        
        // Check for accepted requests (both sent and received)
        const acceptedSentRequest = requests?.find(
          req => req.sender_id === user.id && req.receiver_id === targetUserId && req.status === 'accepted'
        );
        if (acceptedSentRequest) return 'connected';
        
        const acceptedReceivedRequest = requests?.find(
          req => req.receiver_id === user.id && req.sender_id === targetUserId && req.status === 'accepted'
        );
        if (acceptedReceivedRequest) return 'connected';
        
        return 'none';
      };

      setConnectionStatus(getConnectionStatus());
    } catch (error) {
      console.error('Error fetching connection status:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConnectionStatus();
  }, [user?.id, targetUserId]);

  return {
    connectionStatus,
    connectionRequests,
    connectedUsers,
    loading,
    refetch: fetchConnectionStatus
  };
}; 