import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { StatusIndicator } from '@/components/StatusIndicator';
import { usePresence } from '@/hooks/usePresence';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { 
  Activity, 
  Users, 
  MessageCircle, 
  Phone,
  Video,
  UserPlus,
  Heart,
  Sparkles
} from 'lucide-react';

interface Friend {
  id: string;
  full_name: string;
  username: string;
  avatar_url: string;
  status?: string;
  last_active_at?: string;
}

interface ActivityFeedProps {
  className?: string;
}

export const ActivityFeed = ({ className = "" }: ActivityFeedProps) => {
  const { user } = useAuth();
  const { presenceState, isUserOnline, getUserPresence } = usePresence();
  const [friends, setFriends] = useState<Friend[]>([]);
  const [recentActivities, setRecentActivities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchFriends();
      fetchRecentActivities();
    }
  }, [user]);

  const fetchFriends = async () => {
    if (!user) return;

    try {
      // Get connected users (mutual followers)
      const { data: connections } = await supabase
        .from('followers')
        .select('following_id')
        .eq('follower_id', user.id);

      if (connections && connections.length > 0) {
        const followingIds = connections.map(conn => conn.following_id);
        
        // Get profiles for connected users
        const { data: profiles } = await supabase
          .from('profiles')
          .select(`
            id,
            full_name,
            username,
            avatar_url,
            status,
            last_active_at
          `)
          .in('id', followingIds);

        if (profiles) {
          setFriends(profiles as Friend[]);
        }
      }
    } catch (error) {
      console.error('Error fetching friends:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchRecentActivities = async () => {
    if (!user) return;

    try {
      // Get recent status changes from friends
      // This would ideally be a separate table for activity logs
      // For now, we'll simulate with recent profile updates
      const { data: activities } = await supabase
        .from('profiles')
        .select('id, full_name, username, avatar_url, status, updated_at')
        .neq('id', user.id)
        .order('updated_at', { ascending: false })
        .limit(10);

      setRecentActivities(activities || []);
    } catch (error) {
      console.error('Error fetching activities:', error);
    }
  };

  const getOnlineFriends = () => {
    return friends.filter(friend => isUserOnline(friend.id));
  };

  const getStudyingFriends = () => {
    return friends.filter(friend => {
      const presence = getUserPresence(friend.id);
      return presence?.status === 'studying' || presence?.status === 'vibing';
    });
  };

  const getOfflineFriends = () => {
    return friends.filter(friend => !isUserOnline(friend.id));
  };

  const renderFriendItem = (friend: Friend) => {
    const presence = getUserPresence(friend.id);
    const moodEmoji = presence?.status ? getMoodEmoji(presence.status) : '';
    
    return (
      <div key={friend.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors">
        <div className="relative">
          <Avatar className="h-10 w-10">
            <AvatarImage src={friend.avatar_url || undefined} />
            <AvatarFallback>
              {friend.full_name?.[0] || friend.username?.[0] || 'U'}
            </AvatarFallback>
          </Avatar>
          <div className="absolute -bottom-1 -right-1">
            <StatusIndicator userId={friend.id} size="sm" />
          </div>
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="font-medium truncate">
              {friend.full_name || friend.username}
            </p>
            {moodEmoji && <span className="text-sm">{moodEmoji}</span>}
          </div>
          
          {presence?.status && presence.status !== 'offline' && (
            <p className="text-xs text-muted-foreground truncate italic">
              {presence.status}
            </p>
          )}
          
          {friend.username && (
            <p className="text-xs text-muted-foreground">@{friend.username}</p>
          )}
        </div>
        
        <div className="flex gap-1">
          <Button size="sm" variant="ghost" className="h-8 w-8 p-0">
            <MessageCircle className="h-4 w-4" />
          </Button>
          <Button size="sm" variant="ghost" className="h-8 w-8 p-0">
            <Phone className="h-4 w-4" />
          </Button>
        </div>
      </div>
    );
  };

  const getMoodEmoji = (mood: string) => {
    const moodEmojis: Record<string, string> = {
      happy: '😊',
      focused: '🎯',
      creative: '🎨',
      studying: '📚',
      coding: '💻',
      gaming: '🎮',
      listening: '🎵',
      tired: '😴',
      excited: '🚀',
      relaxed: '😌',
    };
    return moodEmojis[mood] || '';
  };

  const onlineFriends = getOnlineFriends();
  const awayFriends = getStudyingFriends();
  const offlineFriends = getOfflineFriends();

  if (loading) {
    return (
      <Card className={className}>
        <CardContent className="p-6">
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center gap-3 animate-pulse">
                <div className="h-10 w-10 bg-muted rounded-full" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-muted rounded w-24" />
                  <div className="h-3 bg-muted rounded w-16" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          <Activity className="h-5 w-5" />
          Activity & Friends
        </CardTitle>
        <CardDescription>
          See what your friends are up to
        </CardDescription>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Online Friends */}
        {onlineFriends.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-2 h-2 bg-success rounded-full" />
              <h4 className="font-medium text-sm">Online ({onlineFriends.length})</h4>
            </div>
            <ScrollArea className="h-48">
              <div className="space-y-1">
                {onlineFriends.map(renderFriendItem)}
              </div>
            </ScrollArea>
          </div>
        )}

        {/* Away/Busy Friends */}
        {awayFriends.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-2 h-2 bg-warning rounded-full" />
              <h4 className="font-medium text-sm">Away ({awayFriends.length})</h4>
            </div>
            <div className="space-y-1">
              {awayFriends.slice(0, 3).map(renderFriendItem)}
              {awayFriends.length > 3 && (
                <p className="text-xs text-muted-foreground text-center py-2">
                  +{awayFriends.length - 3} more away
                </p>
              )}
            </div>
          </div>
        )}

        {/* Offline Friends - Collapsed */}
        {offlineFriends.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="w-2 h-2 bg-muted rounded-full" />
              <h4 className="font-medium text-sm text-muted-foreground">
                Offline ({offlineFriends.length})
              </h4>
            </div>
            <p className="text-xs text-muted-foreground">
              {offlineFriends.slice(0, 3).map(f => f.full_name || f.username).join(', ')}
              {offlineFriends.length > 3 && ` and ${offlineFriends.length - 3} more`}
            </p>
          </div>
        )}

        {/* No Friends State */}
        {friends.length === 0 && (
          <div className="text-center py-8">
            <Users className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h4 className="font-medium mb-2">No Friends Yet</h4>
            <p className="text-sm text-muted-foreground mb-4">
              Connect with people to see their activity here
            </p>
            <Button size="sm" className="gap-2">
              <UserPlus className="h-4 w-4" />
              Find People
            </Button>
          </div>
        )}

        {/* Recent Activity */}
        {recentActivities.length > 0 && (
          <div className="border-t pt-4">
            <h4 className="font-medium text-sm mb-3 flex items-center gap-2">
              <Sparkles className="h-4 w-4" />
              Recent Activity
            </h4>
            <div className="space-y-2">
              {recentActivities.slice(0, 3).map((activity, index) => (
                <div key={index} className="text-xs text-muted-foreground">
                  <strong>{activity.full_name || activity.username}</strong> updated their status
                  <span className="ml-2 text-[10px]">
                    {new Date(activity.updated_at).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};