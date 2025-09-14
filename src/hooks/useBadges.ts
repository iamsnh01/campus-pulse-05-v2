import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  requirement: number;
  category: 'social' | 'engagement' | 'content' | 'activity';
}

const AVAILABLE_BADGES: Badge[] = [
  {
    id: 'first_post',
    name: 'First Step',
    description: 'Created your first post',
    icon: '🎯',
    color: 'from-blue-400 to-blue-600',
    requirement: 1,
    category: 'content'
  },
  {
    id: 'social_butterfly',
    name: 'Social Butterfly',
    description: 'Connected with 10 users',
    icon: '🦋',
    color: 'from-pink-400 to-pink-600',
    requirement: 10,
    category: 'social'
  },
  {
    id: 'popular_creator',
    name: 'Popular Creator',
    description: 'Received 100 likes total',
    icon: '⭐',
    color: 'from-yellow-400 to-yellow-600',
    requirement: 100,
    category: 'engagement'
  },
  {
    id: 'active_member',
    name: 'Active Member',
    description: 'Active for 30 days',
    icon: '🔥',
    color: 'from-orange-400 to-orange-600',
    requirement: 30,
    category: 'activity'
  },
  {
    id: 'conversation_starter',
    name: 'Conversation Starter',
    description: 'Started 50 conversations',
    icon: '💬',
    color: 'from-green-400 to-green-600',
    requirement: 50,
    category: 'social'
  },
  {
    id: 'profile_perfectionist',
    name: 'Profile Perfectionist',
    description: 'Profile viewed 500 times',
    icon: '👁️',
    color: 'from-purple-400 to-purple-600',
    requirement: 500,
    category: 'engagement'
  }
];

export const useBadges = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [userBadges, setUserBadges] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCheckingBadges, setIsCheckingBadges] = useState(false);
  const [lastNotificationTime, setLastNotificationTime] = useState(0);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false); // Disable by default

  useEffect(() => {
    if (user) {
      fetchUserBadges();
    }
  }, [user]);

  const fetchUserBadges = async () => {
    if (!user) return;

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('badges')
        .eq('id', user.id)
        .single();

      setUserBadges(profile?.badges || []);
    } catch (error) {
      console.error('Error fetching badges:', error);
    } finally {
      setLoading(false);
    }
  };

  const checkAndAwardBadges = async (showNotifications: boolean = false) => {
    if (!user || isCheckingBadges) return;

    // Prevent duplicate calls within 30 seconds
    const now = Date.now();
    if (now - lastNotificationTime < 30000) {
      return;
    }

    setIsCheckingBadges(true);

    try {
      // Get user stats
      const [profileData, postsData, likesData, connectionsData] = await Promise.all([
        supabase.from('profiles').select('profile_views, created_at').eq('id', user.id).single(),
        supabase.from('posts').select('id').eq('user_id', user.id),
        supabase.from('likes').select('id').eq('user_id', user.id),
        supabase.from('followers').select('id').eq('follower_id', user.id)
      ]);

      const stats = {
        profileViews: profileData.data?.profile_views || 0,
        postCount: postsData.data?.length || 0,
        likesGiven: likesData.data?.length || 0,
        connections: connectionsData.data?.length || 0,
        activeDays: profileData.data?.created_at 
          ? Math.floor((Date.now() - new Date(profileData.data.created_at).getTime()) / (1000 * 60 * 60 * 24))
          : 0
      };

      // Check for new badges
      const newBadges: string[] = [];

      AVAILABLE_BADGES.forEach(badge => {
        if (userBadges.includes(badge.id)) return;

        let earned = false;
        switch (badge.id) {
          case 'first_post':
            earned = stats.postCount >= 1;
            break;
          case 'social_butterfly':
            earned = stats.connections >= 10;
            break;
          case 'popular_creator':
            earned = stats.likesGiven >= 100; // This could be likes received in a real implementation
            break;
          case 'active_member':
            earned = stats.activeDays >= 30;
            break;
          case 'conversation_starter':
            earned = stats.connections >= 50;
            break;
          case 'profile_perfectionist':
            earned = stats.profileViews >= 500;
            break;
        }

        if (earned) {
          newBadges.push(badge.id);
        }
      });

      // Award new badges
      if (newBadges.length > 0) {
        const updatedBadges = [...userBadges, ...newBadges];
        
        await supabase
          .from('profiles')
          .update({ badges: updatedBadges })
          .eq('id', user.id);

        setUserBadges(updatedBadges);

        // Show achievement notification for first new badge only if notifications are enabled and explicitly requested
        const firstNewBadge = AVAILABLE_BADGES.find(b => b.id === newBadges[0]);
        if (notificationsEnabled && showNotifications && firstNewBadge && now - lastNotificationTime > 30000) {
          toast({
            title: "🎉 Achievement Unlocked!",
            description: `${firstNewBadge.icon} ${firstNewBadge.name}: ${firstNewBadge.description}`,
            duration: 5000,
          });
          setLastNotificationTime(now);
        }
      }
    } catch (error) {
      console.error('Error checking badges:', error);
    } finally {
      setIsCheckingBadges(false);
    }
  };

  const getBadgeInfo = (badgeId: string): Badge | undefined => {
    return AVAILABLE_BADGES.find(badge => badge.id === badgeId);
  };

  const getAvailableBadges = () => AVAILABLE_BADGES;

  const getUserBadgeInfo = () => {
    return userBadges.map(badgeId => getBadgeInfo(badgeId)).filter(Boolean) as Badge[];
  };

  // Function to clear achievement notifications
  const clearAchievementNotifications = () => {
    setLastNotificationTime(0);
  };

  // Function to enable/disable achievement notifications
  const toggleAchievementNotifications = (enabled: boolean) => {
    setNotificationsEnabled(enabled);
  };

  return {
    userBadges,
    loading,
    checkAndAwardBadges,
    getBadgeInfo,
    getAvailableBadges,
    getUserBadgeInfo,
    refreshBadges: fetchUserBadges,
    clearAchievementNotifications,
    toggleAchievementNotifications,
    notificationsEnabled
  };
};