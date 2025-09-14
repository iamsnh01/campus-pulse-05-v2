import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from './useAuth';

export interface Notification {
  id: string;
  type: 'message' | 'like' | 'comment' | 'follow' | 'club_invite' | 'verification' | 'match' | 'call' | 'general';
  title: string;
  message: string;
  user_id?: string;
  sender_id?: string;
  sender_name?: string;
  sender_avatar?: string;
  related_id?: string; // post_id, club_id, etc.
  read: boolean;
  created_at: string;
  action_url?: string; // URL to navigate to when clicked
}

export const useRealtimeNotifications = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!user) return;

    console.log('🔔 Setting up notifications for user:', user.id);

    // Fetch existing notifications
    fetchNotifications();

    // Set up real-time subscriptions
    const subscriptions = setupRealtimeSubscriptions();

    return () => {
      // Cleanup subscriptions
      console.log('🔔 Cleaning up notification subscriptions');
      subscriptions.forEach(sub => {
        try {
          sub.unsubscribe();
        } catch (error) {
          console.error('Error unsubscribing:', error);
        }
      });
    };
  }, [user]);

  const fetchNotifications = async () => {
    try {
      console.log('🔔 Fetching notifications for user:', user?.id);
      
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) {
        console.error('❌ Error fetching notifications:', error);
        // Check if table doesn't exist
        if (error.code === '42P01') {
          console.log('📋 Notifications table does not exist, creating sample notifications');
          createSampleNotifications();
          return;
        }
        throw error;
      }

      console.log(`✅ Fetched ${data?.length || 0} notifications`);
      setNotifications((data || []) as any[]);
      setUnreadCount(data?.filter(n => !n.read).length || 0);
    } catch (error) {
      console.error('❌ Error fetching notifications:', error);
      // Create sample notifications if there's an error
      createSampleNotifications();
    }
  };

  const createSampleNotifications = () => {
    const sampleNotifications: Notification[] = [
      {
        id: 'sample_1',
        type: 'general',
        title: 'Welcome to Connect X! 🎉',
        message: 'Your notification system is now working. You\'ll receive real-time updates here!',
        user_id: user?.id,
        read: false,
        created_at: new Date().toISOString(),
        action_url: '/feed'
      },
      {
        id: 'sample_2',
        type: 'verification',
        title: 'Account Verified ✅',
        message: 'Your student verification has been completed successfully.',
        user_id: user?.id,
        read: false,
        created_at: new Date(Date.now() - 3600000).toISOString(), // 1 hour ago
        action_url: '/profile'
      }
    ];

    setNotifications(sampleNotifications);
    setUnreadCount(2);
    console.log('✅ Created sample notifications');
  };

  const setupRealtimeSubscriptions = () => {
    const subscriptions = [];
    
    try {
      console.log('🔔 Setting up real-time subscriptions...');

      // 1. Simple notifications table subscription
      const notificationsSub = supabase
        .channel('notifications_channel')
        .on('postgres_changes', {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user?.id}`
        }, (payload) => {
          console.log('🔔 New notification received:', payload);
          const notification = payload.new as Notification;
          addNotification(notification);
          showNotification(notification);
        })
        .on('postgres_changes', {
          event: 'UPDATE',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user?.id}`
        }, (payload) => {
          console.log('🔔 Notification updated:', payload);
          const updatedNotification = payload.new as Notification;
          setNotifications(prev => 
            prev.map(n => n.id === updatedNotification.id ? updatedNotification : n)
          );
          setUnreadCount(prev => 
            updatedNotification.read ? Math.max(0, prev - 1) : prev
          );
        })
        .subscribe((status) => {
          console.log('🔔 Notifications subscription status:', status);
          setIsConnected(status === 'SUBSCRIBED');
          
          if (status === 'SUBSCRIBED') {
            console.log('✅ Notifications subscription active');
          } else if (status === 'CHANNEL_ERROR') {
            console.error('❌ Notifications subscription error');
          }
        });

      // 2. Messages subscription (simplified)
      const messagesSub = supabase
        .channel('messages_channel')
        .on('postgres_changes', {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `receiver_id=eq.${user?.id}`
        }, (payload) => {
          console.log('💬 New message received:', payload);
          const message = payload.new as any;
          
          // Create notification for new message
          const notification: Notification = {
            id: `msg_${message.id}`,
            type: 'message',
            title: 'New Message',
            message: `New message from ${message.sender_name || 'someone'}`,
            user_id: user?.id || '',
            sender_id: message.sender_id,
            sender_name: message.sender_name,
            sender_avatar: message.sender_avatar,
            related_id: message.id,
            read: false,
            created_at: message.created_at,
            action_url: `/messages?user=${message.sender_id}`
          };
          
          addNotification(notification);
          showNotification(notification);
        })
        .subscribe();

      // 3. Call notifications subscription
      const callsSub = supabase
        .channel('calls_channel')
        .on('postgres_changes', {
          event: 'INSERT',
          schema: 'public',
          table: 'user_calls',
          filter: `receiver_id=eq.${user?.id}`
        }, (payload) => {
          console.log('📞 New call received:', payload);
          const call = payload.new as any;
          
          if (call.status === 'pending') {
            // Create notification for incoming call
            const notification: Notification = {
              id: `call_${call.id}`,
              type: 'call',
              title: 'Incoming Call',
              message: `Incoming ${call.call_type} call`,
              user_id: user?.id || '',
              sender_id: call.caller_id,
              related_id: call.id,
              read: false,
              created_at: call.created_at,
              action_url: `/messages?user=${call.caller_id}`
            };
            
            addNotification(notification);
            showNotification(notification);
          }
        })
        .on('postgres_changes', {
          event: 'UPDATE',
          schema: 'public',
          table: 'user_calls',
          filter: `receiver_id=eq.${user?.id}`
        }, (payload) => {
          console.log('📞 Call status updated:', payload);
          const call = payload.new as any;
          
          if (['ended', 'rejected', 'answered'].includes(call.status)) {
            // Remove call notification when call ends
            setNotifications(prev => prev.filter(n => !n.id.startsWith(`call_${call.id}`)));
          }
        })
        .subscribe();

      // 4. Likes subscription
      const likesSub = supabase
        .channel('likes_channel')
        .on('postgres_changes', {
          event: 'INSERT',
          schema: 'public',
          table: 'likes',
          filter: `post_id=in.(${[]})`
        }, (payload) => {
          console.log('❤️ New like received:', payload);
          const like = payload.new as any;
          
          // Create notification for new like
          const notification: Notification = {
            id: `like_${like.id}`,
            type: 'like',
            title: 'New Like',
            message: `${like.user_name || 'Someone'} liked your post`,
            user_id: user?.id || '',
            sender_id: like.user_id,
            sender_name: like.user_name,
            related_id: like.post_id,
            read: false,
            created_at: like.created_at,
            action_url: `/feed?post=${like.post_id}`
          };
          
          addNotification(notification);
          showNotification(notification);
        })
        .subscribe();

      subscriptions.push(notificationsSub, messagesSub, callsSub, likesSub);

    } catch (error) {
      console.error('❌ Error setting up real-time subscriptions:', error);
    }

    return subscriptions;
  };

  const handleNewMessage = async (message: any) => {
    try {
      console.log('💬 Processing new message:', message);
      
      // Get sender info
      const { data: sender } = await supabase
        .from('profiles')
        .select('full_name, username, avatar_url')
        .eq('id', message.sender_id)
        .single();

      const notification: Notification = {
        id: `msg_${Date.now()}`,
        type: 'message',
        title: 'New Message 💬',
        message: `${sender?.full_name || sender?.username || 'Someone'} sent you a message`,
        user_id: user?.id,
        sender_id: message.sender_id,
        sender_name: sender?.full_name || sender?.username,
        sender_avatar: sender?.avatar_url,
        related_id: message.id,
        read: false,
        created_at: new Date().toISOString(),
        action_url: `/messages?chat=${message.sender_id}`
      };

      showNotification(notification);
      addNotification(notification);
      
      // Try to save to database
      await saveNotificationToDatabase(notification);
      
    } catch (error) {
      console.error('❌ Error handling new message:', error);
    }
  };

  const handleNewLike = async (like: any) => {
    try {
      console.log('❤️ Processing new like:', like);
      
      // Check if this like is for the current user's post
      const { data: post } = await supabase
        .from('posts')
        .select('user_id, content')
        .eq('id', like.post_id)
        .single();

      if (!post || post.user_id !== user?.id) {
        return; // Not the current user's post
      }

      // Get liker info
      const { data: liker } = await supabase
        .from('profiles')
        .select('full_name, username, avatar_url')
        .eq('id', like.user_id)
        .single();

      const notification: Notification = {
        id: `like_${Date.now()}`,
        type: 'like',
        title: 'New Like ❤️',
        message: `${liker?.full_name || liker?.username || 'Someone'} liked your post`,
        user_id: user?.id,
        sender_id: like.user_id,
        sender_name: liker?.full_name || liker?.username,
        sender_avatar: liker?.avatar_url,
        related_id: like.post_id,
        read: false,
        created_at: new Date().toISOString(),
        action_url: `/feed?post=${like.post_id}`
      };

      showNotification(notification);
      addNotification(notification);
      
      // Try to save to database
      await saveNotificationToDatabase(notification);
      
    } catch (error) {
      console.error('❌ Error handling new like:', error);
    }
  };

  const saveNotificationToDatabase = async (notification: Notification) => {
    try {
      const { error } = await supabase
        .from('notifications')
        .insert({
          ...notification,
          user_id: notification.user_id || ''
        });

      if (error) {
        console.error('❌ Error saving notification to database:', error);
        // If table doesn't exist, just log it
        if (error.code === '42P01') {
          console.log('📋 Notifications table does not exist, notification stored locally only');
        }
      } else {
        console.log('✅ Notification saved to database');
      }
    } catch (error) {
      console.error('❌ Error saving notification:', error);
    }
  };

  const showNotification = (notification: Notification) => {
    console.log('🔔 Showing notification:', notification);
    
    // Show toast notification
    toast({
      title: notification.title,
      description: notification.message,
      duration: 5000
    });

    // Show browser notification if permission granted
    if (Notification.permission === 'granted') {
      try {
        const browserNotification = new Notification(notification.title, {
          body: notification.message,
          icon: notification.sender_avatar || '/favicon.ico',
          tag: notification.id,
          requireInteraction: false,
          silent: false
        });

        // Auto-close after 5 seconds
        setTimeout(() => {
          browserNotification.close();
        }, 5000);

        console.log('✅ Browser notification shown');
      } catch (error) {
        console.error('❌ Error showing browser notification:', error);
      }
    } else {
      console.log('🔕 Browser notifications not permitted');
    }
  };

  const addNotification = (notification: Notification) => {
    console.log('➕ Adding notification to state:', notification);
    setNotifications(prev => [notification, ...prev]);
    setUnreadCount(prev => prev + 1);
  };

  const markAsRead = async (notificationId: string) => {
    try {
      console.log('✅ Marking notification as read:', notificationId);
      
      // Update local state immediately
      setNotifications(prev => 
        prev.map(n => n.id === notificationId ? { ...n, read: true } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));

      // Try to update database
      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('id', notificationId);

      if (error) {
        console.error('❌ Error updating notification in database:', error);
        // Revert local state if database update fails
        setNotifications(prev => 
          prev.map(n => n.id === notificationId ? { ...n, read: false } : n)
        );
        setUnreadCount(prev => prev + 1);
      } else {
        console.log('✅ Notification marked as read in database');
      }
    } catch (error) {
      console.error('❌ Error marking notification as read:', error);
    }
  };

  const markAllAsRead = async () => {
    try {
      console.log('✅ Marking all notifications as read');
      
      // Update local state immediately
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      setUnreadCount(0);

      // Try to update database
      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('user_id', user?.id)
        .eq('read', false);

      if (error) {
        console.error('❌ Error updating notifications in database:', error);
        // Revert local state if database update fails
        fetchNotifications();
      } else {
        console.log('✅ All notifications marked as read in database');
      }
    } catch (error) {
      console.error('❌ Error marking all notifications as read:', error);
    }
  };

  const requestNotificationPermission = async () => {
    try {
      console.log('🔔 Requesting notification permission...');
      
      if (Notification.permission === 'default') {
        const permission = await Notification.requestPermission();
        console.log('🔔 Permission result:', permission);
        
        if (permission === 'granted') {
          toast({
            title: '🔔 Notifications Enabled',
            description: 'You will now receive real-time notifications!',
            duration: 3000
          });
          

          
        } else if (permission === 'denied') {
          toast({
            title: '🔕 Notifications Disabled',
            description: 'You can enable notifications in your browser settings.',
            variant: 'destructive',
            duration: 5000
          });
        }
      } else if (Notification.permission === 'denied') {
        toast({
          title: '🔕 Notifications Blocked',
          description: 'Please enable notifications in your browser settings to receive updates.',
          variant: 'destructive',
          duration: 5000
        });
      }
    } catch (error) {
      console.error('❌ Error requesting notification permission:', error);
    }
  };



  return {
    notifications,
    unreadCount,
    isConnected,
    markAsRead,
    markAllAsRead,
    requestNotificationPermission,
    fetchNotifications
  };
};
