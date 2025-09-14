import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { RealtimeChannel } from '@supabase/supabase-js';

interface UserPresence {
  user_id: string;
  username: string;
  full_name: string;
  avatar_url: string;
  status: 'available' | 'vibing' | 'studying' | 'offline';
  last_seen: string;
}

interface UsePresenceReturn {
  presenceState: Record<string, UserPresence[]>;
  updateStatus: (status: Partial<UserPresence>) => Promise<void>;
  isUserOnline: (userId: string) => boolean;
  getUserPresence: (userId: string) => UserPresence | null;
}

export const usePresence = (channelName: string = 'global'): UsePresenceReturn => {
  const { user } = useAuth();
  const [channel, setChannel] = useState<RealtimeChannel | null>(null);
  const [presenceState, setPresenceState] = useState<Record<string, UserPresence[]>>({});

  useEffect(() => {
    if (!user) return;

    // Create channel
    const presenceChannel = supabase.channel(channelName, {
      config: {
        presence: {
          key: user.id,
        },
      },
    });

    // Listen to presence events
    presenceChannel
      .on('presence', { event: 'sync' }, () => {
        const newState = presenceChannel.presenceState<UserPresence>();
        setPresenceState(newState);
      })
      .on('presence', { event: 'join' }, ({ key, newPresences }) => {
        console.log('User joined:', key, newPresences);
      })
      .on('presence', { event: 'leave' }, ({ key, leftPresences }) => {
        console.log('User left:', key, leftPresences);
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          // Get user profile info
          const { data: profile } = await supabase
            .from('profiles')
            .select('username, full_name, avatar_url, status')
            .eq('id', user.id)
            .single();

          // Track initial presence
          await presenceChannel.track({
            user_id: user.id,
            username: profile?.username || '',
            full_name: profile?.full_name || '',
            avatar_url: profile?.avatar_url || '',
            status: profile?.status || 'available',
            last_seen: new Date().toISOString(),
          });
        }
      });

    setChannel(presenceChannel);

    // Update presence periodically
    const interval = setInterval(async () => {
      if (presenceChannel && document.visibilityState === 'visible') {
        await presenceChannel.track({
          user_id: user.id,
          last_seen: new Date().toISOString(),
        });
      }
    }, 30000); // Update every 30 seconds

    // Handle page visibility changes
    const handleVisibilityChange = async () => {
      if (!presenceChannel) return;

      if (document.visibilityState === 'hidden') {
        await presenceChannel.track({
          user_id: user.id,
          status: 'offline',
          last_seen: new Date().toISOString(),
        });
      } else {
        const { data: profile } = await supabase
          .from('profiles')
          .select('status')
          .eq('id', user.id)
          .single();

        await presenceChannel.track({
          user_id: user.id,
          status: profile?.status || 'available',
          last_seen: new Date().toISOString(),
        });
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Cleanup
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      supabase.removeChannel(presenceChannel);
    };
  }, [user, channelName]);

  const updateStatus = async (statusUpdate: Partial<UserPresence>) => {
    if (!channel || !user) {
      throw new Error('No channel or user available');
    }

    console.log('Updating status:', statusUpdate);

    // Update local database
    const { error } = await supabase
      .from('profiles')
      .update({
        status: statusUpdate.status,
        last_active_at: new Date().toISOString(),
      })
      .eq('id', user.id);

    if (error) {
      console.error('Error updating status in database:', error);
      throw new Error(`Failed to update status: ${error.message}`);
    }

    console.log('Status updated in database successfully');

    // Update presence
    try {
      await channel.track({
        user_id: user.id,
        ...statusUpdate,
        last_seen: new Date().toISOString(),
      });
      console.log('Status updated in presence system successfully');
    } catch (presenceError) {
      console.error('Error updating presence:', presenceError);
      // Don't throw here as the database update succeeded
    }
  };

  const isUserOnline = (userId: string): boolean => {
    const userPresences = presenceState[userId];
    if (!userPresences || userPresences.length === 0) return false;
    
    const presence = userPresences[0];
    const lastSeen = new Date(presence.last_seen);
    const now = new Date();
    const diffMinutes = (now.getTime() - lastSeen.getTime()) / (1000 * 60);
    
    return presence.status === 'available' && diffMinutes < 5;
  };

  const getUserPresence = (userId: string): UserPresence | null => {
    const userPresences = presenceState[userId];
    return userPresences && userPresences.length > 0 ? userPresences[0] : null;
  };

  return {
    presenceState,
    updateStatus,
    isUserOnline,
    getUserPresence,
  };
};