import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { 
  isNotificationSupported, 
  createNotificationFallback,
  getNotificationPermission,
  requestNotificationPermission as safeRequestPermission,
  createSafeNotification
} from '@/utils/iosCompatibility';

export interface Notification {
  id: string;
  user_id: string;
  type: 'message' | 'connection_request' | 'follow' | 'post' | 'like' | 'comment' | 'connection_accepted';
  title: string;
  message: string;
  related_user_id?: string;
  related_post_id?: string;
  related_message_id?: string;
  read: boolean;
  created_at: string;
  metadata?: any;
}

interface NotificationContextType {
  notifications: Notification[];
  unreadCount: number;
  markAsRead: (notificationId: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  clearNotification: (notificationId: string) => Promise<void>;
  clearAllNotifications: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  requestNotificationPermission: () => Promise<NotificationPermission>;
  sendTestNotification: () => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};

interface NotificationProviderProps {
  children: React.ReactNode;
}

export const NotificationProvider: React.FC<NotificationProviderProps> = ({ children }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [posts, setPosts] = useState<any[]>([]);

  // Fetch notifications from database
  const fetchNotifications = useCallback(async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) {
        console.error('Error fetching notifications:', error);
        return;
      }

      setNotifications((data || []).map(n => ({
        ...n,
        type: ['message', 'connection_request', 'follow', 'post', 'like', 'comment', 'connection_accepted'].includes(n.type) 
          ? n.type as Notification['type'] 
          : 'message'
      })));
      setUnreadCount((data || []).filter(n => !n.read).length);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    }
  }, [user]);

  // Mark notification as read
  const markAsRead = useCallback(async (notificationId: string) => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('id', notificationId)
        .eq('user_id', user.id);

      if (error) {
        console.error('Error marking notification as read:', error);
        return;
      }

      setNotifications(prev => 
        prev.map(n => n.id === notificationId ? { ...n, read: true } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  }, [user]);

  // Mark all notifications as read
  const markAllAsRead = useCallback(async () => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('user_id', user.id)
        .eq('read', false);

      if (error) {
        console.error('Error marking all notifications as read:', error);
        return;
      }

      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
    }
  }, [user]);

  // Clear specific notification
  const clearNotification = useCallback(async (notificationId: string) => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('id', notificationId)
        .eq('user_id', user.id);

      if (error) {
        console.error('Error clearing notification:', error);
        return;
      }

      setNotifications(prev => prev.filter(n => n.id !== notificationId));
      setUnreadCount(prev => {
        const notification = notifications.find(n => n.id === notificationId);
        return notification && !notification.read ? Math.max(0, prev - 1) : prev;
      });
    } catch (error) {
      console.error('Error clearing notification:', error);
    }
  }, [user, notifications]);

  // Clear all notifications
  const clearAllNotifications = useCallback(async () => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('user_id', user.id);

      if (error) {
        console.error('Error clearing all notifications:', error);
        return;
      }

      setNotifications([]);
      setUnreadCount(0);
    } catch (error) {
      console.error('Error clearing all notifications:', error);
    }
  }, [user]);

  // Fetch user's posts for notification subscriptions
  const fetchUserPosts = useCallback(async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('posts')
        .select('id')
        .eq('user_id', user.id);

      if (error) {
        console.error('Error fetching user posts:', error);
        return;
      }

      setPosts(data || []);
    } catch (error) {
      console.error('Error fetching user posts:', error);
    }
  }, [user]);

  // Refresh notifications
  const refreshNotifications = useCallback(async () => {
    await fetchNotifications();
  }, [fetchNotifications]);

  // Set up real-time subscriptions
  useEffect(() => {
    if (!user) return;

    // Initial fetch
    fetchNotifications();
    fetchUserPosts();

    // Real-time subscription for new notifications
    const notificationsChannel = supabase
      .channel('notifications_changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`
        },
        (payload) => {
          const newNotification = payload.new as Notification;
          
          // Add to local state
          setNotifications(prev => [newNotification, ...prev]);
          setUnreadCount(prev => prev + 1);

          // Show toast notification
          toast({
            title: newNotification.title,
            description: newNotification.message,
            duration: 5000,
          });

          // Play notification sound (optional)
          playNotificationSound();
        }
      )
      .subscribe();

    // Real-time subscription for messages
    const messagesChannel = supabase
      .channel('messages_changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `receiver_id=eq.${user.id}`
        },
        async (payload) => {
          const newMessage = payload.new as any;
          
          // Fetch sender profile
          const { data: senderProfile } = await supabase
            .from('profiles')
            .select('full_name, username')
            .eq('id', newMessage.sender_id)
            .single();

          const senderName = senderProfile?.full_name || senderProfile?.username || 'Someone';
          
          // Create notification in database
          try {
            await supabase
              .from('notifications')
              .insert({
                user_id: user.id,
                type: 'message',
                title: `New message from ${senderName}`,
                message: newMessage.content ? 
                  (newMessage.content.length > 100 ? 
                    newMessage.content.substring(0, 100) + '...' : 
                    newMessage.content) : 
                  'Sent you a message',
                related_user_id: newMessage.sender_id,
                related_message_id: newMessage.id,
                read: false
              });
          } catch (error) {
            console.error('Error creating notification:', error);
          }
          
          // Show toast for new message
          toast({
            title: `New message from ${senderName}`,
            description: newMessage.content ? 
              (newMessage.content.length > 100 ? 
                newMessage.content.substring(0, 100) + '...' : 
                newMessage.content) : 
              'Sent you a message',
            duration: 4000,
          });

          // Send browser notification if permission granted
          if (isNotificationSupported) {
            createSafeNotification(`New message from ${senderName}`, {
              body: newMessage.content ? 
                (newMessage.content.length > 100 ? 
                  newMessage.content.substring(0, 100) + '...' : 
                  newMessage.content) : 
                'Sent you a message',
              icon: '/favicon.ico',
              badge: '/favicon.ico',
              tag: `message-${newMessage.id}`,
              requireInteraction: false
            });
          }

          // Play notification sound
          playNotificationSound();
        }
      )
      .subscribe();

    // Real-time subscription for connection requests
    const connectionRequestsChannel = supabase
      .channel('connection_requests_changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'connection_requests',
          filter: `receiver_id=eq.${user.id}`
        },
        async (payload) => {
          const newRequest = payload.new as any;
          
          // Fetch sender profile
          const { data: senderProfile } = await supabase
            .from('profiles')
            .select('full_name, username')
            .eq('id', newRequest.sender_id)
            .single();

          const senderName = senderProfile?.full_name || senderProfile?.username || 'Someone';
          
          // Create notification in database
          try {
            await supabase
              .from('notifications')
              .insert({
                user_id: user.id,
                type: 'follow',
                title: `New connection request`,
                message: `${senderName} wants to connect with you`,
                related_user_id: newRequest.sender_id,
                read: false
              });
          } catch (error) {
            console.error('Error creating notification:', error);
          }
          
          // Show toast for new connection request
          toast({
            title: `New connection request`,
            description: `${senderName} wants to connect with you`,
            duration: 5000,
          });

          // Send browser notification if permission granted
          if (isNotificationSupported) {
            createSafeNotification('New connection request', {
              body: `${senderName} wants to connect with you`,
              icon: '/favicon.ico',
              badge: '/favicon.ico',
              tag: `connection-request-${newRequest.id}`,
              requireInteraction: false
            });
          }

          // Play notification sound
          playNotificationSound();
        }
      )
      .subscribe();

    // Real-time subscription for posts from connections
    const postsChannel = supabase
      .channel('posts_changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'posts'
        },
        async (payload) => {
          const newPost = payload.new as any;
          
          // Skip if it's our own post
          if (newPost.user_id === user.id) return;

          // Check if the poster is a connection
          const { data: connection } = await supabase
            .from('followers')
            .select('id')
            .eq('follower_id', user.id)
            .eq('following_id', newPost.user_id)
            .single();

          if (connection) {
            // Fetch poster profile
            const { data: posterProfile } = await supabase
              .from('profiles')
              .select('full_name, username')
              .eq('id', newPost.user_id)
              .single();

            const posterName = posterProfile?.full_name || posterProfile?.username || 'A connection';
            
            // Create notification in database
            try {
              await supabase
                .from('notifications')
                .insert({
                  user_id: user.id,
                  type: 'post',
                  title: `New post from ${posterName}`,
                  message: newPost.content ? 
                    (newPost.content.length > 100 ? 
                      newPost.content.substring(0, 100) + '...' : 
                      newPost.content) : 
                    'Shared something new',
                  related_user_id: newPost.user_id,
                  related_post_id: newPost.id,
                  read: false
                });
            } catch (error) {
              console.error('Error creating notification:', error);
            }
            
            // Show toast for new post from connection
            toast({
              title: `New post from ${posterName}`,
              description: newPost.content ? 
                (newPost.content.length > 100 ? 
                  newPost.content.substring(0, 100) + '...' : 
                  newPost.content) : 
                'Shared something new',
              duration: 4000,
            });

            // Send browser notification if permission granted
            if (isNotificationSupported) {
              createSafeNotification(`New post from ${posterName}`, {
                body: newPost.content ? 
                  (newPost.content.length > 100 ? 
                    newPost.content.substring(0, 100) + '...' : 
                    newPost.content) : 
                  'Shared something new',
                icon: '/favicon.ico',
                badge: '/favicon.ico',
                tag: `post-${newPost.id}`,
                requireInteraction: false
              });
            }

            // Play notification sound
            playNotificationSound();
          }
        }
      )
      .subscribe();

    // Real-time subscription for likes on user's posts
    const likesChannel = supabase
      .channel('likes_changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'post_likes',
          filter: `post_id=in.(${posts.map(p => p.id).join(',')})`
        },
        async (payload) => {
          const newLike = payload.new as any;
          
          // Skip if it's our own like
          if (newLike.user_id === user.id) return;
          
          // Fetch liker profile and post content
          const { data: likerProfile } = await supabase
            .from('profiles')
            .select('full_name, username')
            .eq('id', newLike.user_id)
            .single();
            
          const { data: post } = await supabase
            .from('posts')
            .select('content, user_id')
            .eq('id', newLike.post_id)
            .single();
            
          // Only notify if it's our post
          if (post && post.user_id === user.id) {
            const likerName = likerProfile?.full_name || likerProfile?.username || 'Someone';
            
            // Create notification in database
            try {
              await supabase
                .from('notifications')
                .insert({
                  user_id: user.id,
                  type: 'like',
                  title: `${likerName} liked your post`,
                  message: post.content ? 
                    (post.content.length > 100 ? 
                      post.content.substring(0, 100) + '...' : 
                      post.content) : 
                    'Your post',
                  related_user_id: newLike.user_id,
                  related_post_id: newLike.post_id,
                  read: false
                });
            } catch (error) {
              console.error('Error creating notification:', error);
            }
            
            // Show toast
            toast({
              title: `${likerName} liked your post`,
              description: 'Someone liked your post!',
              duration: 4000,
            });
            
            // Send browser notification if permission granted
            if (isNotificationSupported) {
              createSafeNotification(`${likerName} liked your post`, {
                body: 'Someone liked your post!',
                icon: '/favicon.ico',
                badge: '/favicon.ico',
                tag: `like-${newLike.id}`,
                requireInteraction: false
              });
            }
            
            // Play notification sound
            playNotificationSound();
          }
        }
      )
      .subscribe();

    // Real-time subscription for comments on user's posts
    const commentsChannel = supabase
      .channel('comments_changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'comments',
          filter: `post_id=in.(${posts.map(p => p.id).join(',')})`
        },
        async (payload) => {
          const newComment = payload.new as any;
          
          // Skip if it's our own comment
          if (newComment.user_id === user.id) return;
          
          // Fetch commenter profile and post content
          const { data: commenterProfile } = await supabase
            .from('profiles')
            .select('full_name, username')
            .eq('id', newComment.user_id)
            .single();
            
          const { data: post } = await supabase
            .from('posts')
            .select('content, user_id')
            .eq('id', newComment.post_id)
            .single();
            
          // Only notify if it's our post
          if (post && post.user_id === user.id) {
            const commenterName = commenterProfile?.full_name || commenterProfile?.username || 'Someone';
            
            // Create notification in database
            try {
              await supabase
                .from('notifications')
                .insert({
                  user_id: user.id,
                  type: 'comment',
                  title: `${commenterName} commented on your post`,
                  message: newComment.content ? 
                    (newComment.content.length > 100 ? 
                      newComment.content.substring(0, 100) + '...' : 
                      newComment.content) : 
                    'Commented on your post',
                  related_user_id: newComment.user_id,
                  related_post_id: newComment.post_id,
                  read: false
                });
            } catch (error) {
              console.error('Error creating notification:', error);
            }
            
            // Show toast
            toast({
              title: `${commenterName} commented on your post`,
              description: newComment.content ? 
                (newComment.content.length > 100 ? 
                  newComment.content.substring(0, 100) + '...' : 
                  newComment.content) : 
                'Commented on your post',
              duration: 4000,
            });
            
            // Send browser notification if permission granted
            if (isNotificationSupported) {
              createSafeNotification(`${commenterName} commented on your post`, {
                body: newComment.content ? 
                  (newComment.content.length > 100 ? 
                    newComment.content.substring(0, 100) + '...' : 
                    newComment.content) : 
                  'Commented on your post',
                icon: '/favicon.ico',
                badge: '/favicon.ico',
                tag: `comment-${newComment.id}`,
                requireInteraction: false
              });
            }
            
            // Play notification sound
            playNotificationSound();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(notificationsChannel);
      supabase.removeChannel(messagesChannel);
      supabase.removeChannel(connectionRequestsChannel);
      supabase.removeChannel(postsChannel);
      supabase.removeChannel(likesChannel);
      supabase.removeChannel(commentsChannel);
    };
      }, [user, fetchNotifications, fetchUserPosts, toast]);

  // Request notification permission
  const requestNotificationPermission = useCallback(async (): Promise<NotificationPermission> => {
    if (!isNotificationSupported) {
      console.log('This browser does not support notifications');
      return 'denied';
    }

    try {
      return await safeRequestPermission();
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      return 'denied';
    }
  }, []);

  // Send test notification
  const sendTestNotification = useCallback(() => {
    if (isNotificationSupported) {
      createSafeNotification('Test Notification', {
        body: 'This is a test notification from Campus Pulse',
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        tag: 'test-notification'
      });
    }
  }, []);

  // Play notification sound
  const playNotificationSound = () => {
    try {
      // Try to play a notification sound file first
      const audio = new Audio('/notification-sound.mp3');
      audio.volume = 0.5;
      audio.play().catch(() => {
        // Fallback to generated sound if file doesn't exist
        playGeneratedSound();
      });
    } catch (error) {
      console.log('Could not play notification sound file, using generated sound:', error);
      playGeneratedSound();
    }
  };

  // Fallback generated notification sound
  const playGeneratedSound = () => {
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      // Create a pleasant notification sound
      oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
      oscillator.frequency.setValueAtTime(600, audioContext.currentTime + 0.1);
      oscillator.frequency.setValueAtTime(1000, audioContext.currentTime + 0.2);

      gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);

      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.3);
    } catch (error) {
      console.log('Could not play generated notification sound:', error);
    }
  };

  const value: NotificationContextType = {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    clearNotification,
    clearAllNotifications,
    refreshNotifications,
    requestNotificationPermission,
    sendTestNotification,
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};
