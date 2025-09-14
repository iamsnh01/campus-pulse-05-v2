import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { 
  Bell, 
  UserPlus, 
  UserMinus, 
  MessageSquare, 
  Heart, 
  Eye, 
  Shield, 
  Clock,
  X,
  CheckCircle,
  AlertTriangle,
  Info
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface Notification {
  id: string;
  type: 'user_signup' | 'user_login' | 'new_post' | 'new_comment' | 'new_like' | 'user_verified' | 'user_banned' | 'trial_expired';
  title: string;
  message: string;
  user_id?: string;
  user_name?: string;
  user_avatar?: string;
  timestamp: string;
  read: boolean;
  priority: 'low' | 'medium' | 'high';
}

export default function AdminRealTimeNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    // Set up real-time subscriptions for all activity
    const profilesSubscription = supabase
      .channel('notifications_profiles')
      .on('postgres_changes', 
        { event: 'INSERT', schema: 'public', table: 'profiles' },
        (payload) => {
          console.log('New user signup:', payload);
          addNotification({
            type: 'user_signup',
            title: 'New User Signup',
            message: `${payload.new.full_name || 'Unknown User'} just signed up`,
            user_id: payload.new.id,
            user_name: payload.new.full_name,
            user_avatar: payload.new.avatar_url,
            priority: 'medium'
          });
        }
      )
      .on('postgres_changes', 
        { event: 'UPDATE', schema: 'public', table: 'profiles' },
        (payload) => {
          // Check if user was verified
          if (payload.new.verified && !payload.old.verified) {
            addNotification({
              type: 'user_verified',
              title: 'User Verified',
              message: `${payload.new.full_name || 'Unknown User'} has been verified`,
              user_id: payload.new.id,
              user_name: payload.new.full_name,
              user_avatar: payload.new.avatar_url,
              priority: 'high'
            });
          }
          // Check if user was banned
          if (payload.new.is_banned && !payload.old.is_banned) {
            addNotification({
              type: 'user_banned',
              title: 'User Banned',
              message: `${payload.new.full_name || 'Unknown User'} has been banned`,
              user_id: payload.new.id,
              user_name: payload.new.full_name,
              user_avatar: payload.new.avatar_url,
              priority: 'high'
            });
          }
          // Check for trial expiration
          if (payload.new.trial_expires_at && new Date(payload.new.trial_expires_at) <= new Date()) {
            addNotification({
              type: 'trial_expired',
              title: 'Trial Expired',
              message: `${payload.new.full_name || 'Unknown User'}'s trial has expired`,
              user_id: payload.new.id,
              user_name: payload.new.full_name,
              user_avatar: payload.new.avatar_url,
              priority: 'medium'
            });
          }
        }
      )
      .subscribe();

    const postsSubscription = supabase
      .channel('notifications_posts')
      .on('postgres_changes', 
        { event: 'INSERT', schema: 'public', table: 'posts' },
        (payload) => {
          console.log('New post:', payload);
          addNotification({
            type: 'new_post',
            title: 'New Post Created',
            message: `A new post has been created`,
            user_id: payload.new.user_id,
            priority: 'low'
          });
        }
      )
      .subscribe();

    const commentsSubscription = supabase
      .channel('notifications_comments')
      .on('postgres_changes', 
        { event: 'INSERT', schema: 'public', table: 'comments' },
        (payload) => {
          console.log('New comment:', payload);
          addNotification({
            type: 'new_comment',
            title: 'New Comment',
            message: `A new comment has been posted`,
            user_id: payload.new.user_id,
            priority: 'low'
          });
        }
      )
      .subscribe();

    const likesSubscription = supabase
      .channel('notifications_likes')
      .on('postgres_changes', 
        { event: 'INSERT', schema: 'public', table: 'post_likes' },
        (payload) => {
          console.log('New like:', payload);
          addNotification({
            type: 'new_like',
            title: 'New Like',
            message: `A post has been liked`,
            user_id: payload.new.user_id,
            priority: 'low'
          });
        }
      )
      .subscribe();

    // Cleanup subscriptions on unmount
    return () => {
      profilesSubscription.unsubscribe();
      postsSubscription.unsubscribe();
      commentsSubscription.unsubscribe();
      likesSubscription.unsubscribe();
    };
  }, []);

  const addNotification = (notification: Omit<Notification, 'id' | 'timestamp' | 'read'>) => {
    const newNotification: Notification = {
      ...notification,
      id: Date.now().toString(),
      timestamp: new Date().toISOString(),
      read: false
    };

    setNotifications(prev => [newNotification, ...prev.slice(0, 49)]); // Keep last 50 notifications
    setUnreadCount(prev => prev + 1);
  };

  const markAsRead = (notificationId: string) => {
    setNotifications(prev => 
      prev.map(notif => 
        notif.id === notificationId ? { ...notif, read: true } : notif
      )
    );
    setUnreadCount(prev => Math.max(0, prev - 1));
  };

  const markAllAsRead = () => {
    setNotifications(prev => 
      prev.map(notif => ({ ...notif, read: true }))
    );
    setUnreadCount(0);
  };

  const removeNotification = (notificationId: string) => {
    setNotifications(prev => prev.filter(notif => notif.id !== notificationId));
  };

  const getNotificationIcon = (type: Notification['type']) => {
    switch (type) {
      case 'user_signup':
        return <UserPlus className="h-4 w-4" />;
      case 'user_login':
        return <Eye className="h-4 w-4" />;
      case 'new_post':
        return <MessageSquare className="h-4 w-4" />;
      case 'new_comment':
        return <MessageSquare className="h-4 w-4" />;
      case 'new_like':
        return <Heart className="h-4 w-4" />;
      case 'user_verified':
        return <CheckCircle className="h-4 w-4" />;
      case 'user_banned':
        return <Shield className="h-4 w-4" />;
      case 'trial_expired':
        return <Clock className="h-4 w-4" />;
      default:
        return <Bell className="h-4 w-4" />;
    }
  };

  const getNotificationColor = (priority: Notification['priority']) => {
    switch (priority) {
      case 'high':
        return 'text-red-600 bg-red-50 border-red-200';
      case 'medium':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'low':
        return 'text-blue-600 bg-blue-50 border-blue-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const formatTimeAgo = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    return `${Math.floor(diffInSeconds / 86400)}d ago`;
  };

  return (
    <div className="relative">
      {/* Notification Bell */}
      <Button
        variant="outline"
        size="sm"
        onClick={() => setIsOpen(!isOpen)}
        className="relative"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <Badge 
            variant="destructive" 
            className="absolute -top-2 -right-2 h-5 w-5 flex items-center justify-center p-0 text-xs"
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </Badge>
        )}
      </Button>

      {/* Notifications Dropdown */}
      {isOpen && (
        <div className="absolute right-0 top-12 w-96 bg-background border rounded-lg shadow-lg z-50 max-h-96 overflow-hidden">
          <div className="p-4 border-b">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">Real-Time Notifications</h3>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={markAllAsRead}
                    className="text-xs"
                  >
                    Mark all read
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsOpen(false)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
          
          <div className="max-h-80 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-4 text-center text-muted-foreground">
                No notifications yet
              </div>
            ) : (
              notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`p-4 border-b hover:bg-muted/50 transition-colors ${
                    !notification.read ? 'bg-blue-50/50' : ''
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-full ${getNotificationColor(notification.priority)}`}>
                      {getNotificationIcon(notification.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-medium">{notification.title}</h4>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground">
                            {formatTimeAgo(notification.timestamp)}
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeNotification(notification.id)}
                            className="h-6 w-6 p-0"
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">
                        {notification.message}
                      </p>
                      {notification.user_name && (
                        <div className="flex items-center gap-2 mt-2">
                          <Avatar className="h-6 w-6">
                            <AvatarImage src={notification.user_avatar} />
                            <AvatarFallback className="text-xs">
                              {notification.user_name.charAt(0)}
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-xs text-muted-foreground">
                            {notification.user_name}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
