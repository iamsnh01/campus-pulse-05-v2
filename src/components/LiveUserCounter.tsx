import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Users, UserPlus, TrendingUp } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface UserStats {
  totalUsers: number;
  usersRegistering: number;
  onlineUsers: number;
}

export const LiveUserCounter = () => {
  const [stats, setStats] = useState<UserStats>({
    totalUsers: 0,
    usersRegistering: 0,
    onlineUsers: 0
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadUserStats();
    
    // Set up real-time subscription for user updates
    const userChannel = supabase
      .channel('live_user_stats')
      .on('postgres_changes', 
        { 
          event: '*', 
          schema: 'public', 
          table: 'profiles' 
        }, 
        () => {
          loadUserStats();
        }
      )
      .subscribe();

    // Update stats less frequently on mobile for better performance
    const isMobile = window.innerWidth < 768;
    const interval = setInterval(loadUserStats, isMobile ? 60000 : 30000);

    return () => {
      supabase.removeChannel(userChannel);
      clearInterval(interval);
    };
  }, []);

  const loadUserStats = async () => {
    try {
      setIsLoading(true);
      
      // Get total registered users
      const { count: totalUsers, error: totalError } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true });

      if (totalError) {
        console.error('Error fetching total users:', totalError);
      }

      // Get online users (active in last 5 minutes)
      const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
      const { count: onlineUsers, error: onlineError } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .gte('last_seen', fiveMinutesAgo);

      if (onlineError) {
        console.error('Error fetching online users:', onlineError);
      }

      // Get users currently in registration process (created in last 10 minutes)
      const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString();
      const { count: usersRegistering, error: registeringError } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', tenMinutesAgo);

      if (registeringError) {
        console.error('Error fetching registering users:', registeringError);
      }

      setStats({
        totalUsers: totalUsers || 0,
        usersRegistering: usersRegistering || 0,
        onlineUsers: onlineUsers || 0
      });
    } catch (error) {
      console.error('Error loading user stats:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const formatNumber = (num: number): string => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="text-center animate-pulse">
            <div className="h-12 w-12 bg-gray-200 rounded-lg mx-auto mb-4"></div>
            <div className="h-4 bg-gray-200 rounded w-24 mx-auto mb-2"></div>
            <div className="h-3 bg-gray-200 rounded w-16 mx-auto"></div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
      {/* Total Registered Users */}
      <div className="text-center animate-fade-in group">
        <div className="relative inline-block mb-4">
          <div className="h-12 w-12 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform duration-300">
            <Users className="h-6 w-6" />
          </div>
          <div className="absolute -top-2 -right-2">
            <Badge variant="secondary" className="text-xs px-2 py-1 bg-green-100 text-green-700 border-green-200">
              LIVE
            </Badge>
          </div>
        </div>
        <div className="text-3xl lg:text-4xl font-bold text-primary mb-2 group-hover:scale-105 transition-transform duration-300">
          {formatNumber(stats.totalUsers)}
        </div>
        <div className="text-muted-foreground text-sm">
          Verified Students
        </div>
      </div>

      {/* Users Currently Registering */}
      <div className="text-center animate-fade-in group" style={{ animationDelay: '0.1s' }}>
        <div className="relative inline-block mb-4">
          <div className="h-12 w-12 rounded-lg bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform duration-300">
            <UserPlus className="h-6 w-6" />
          </div>
          <div className="absolute -top-2 -right-2">
            <Badge variant="secondary" className="text-xs px-2 py-1 bg-orange-100 text-orange-700 border-orange-200 animate-pulse">
              NOW
            </Badge>
          </div>
        </div>
        <div className="text-3xl lg:text-4xl font-bold text-orange-600 mb-2 group-hover:scale-105 transition-transform duration-300">
          {formatNumber(stats.usersRegistering)}
        </div>
        <div className="text-muted-foreground text-sm">
          Joining Now
        </div>
      </div>

      {/* Online Users */}
      <div className="text-center animate-fade-in group" style={{ animationDelay: '0.2s' }}>
        <div className="relative inline-block mb-4">
          <div className="h-12 w-12 rounded-lg bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform duration-300">
            <div className="h-3 w-3 bg-white rounded-full animate-pulse"></div>
          </div>
          <div className="absolute -top-2 -right-2">
            <Badge variant="secondary" className="text-xs px-2 py-1 bg-green-100 text-green-700 border-green-200">
              ONLINE
            </Badge>
          </div>
        </div>
        <div className="text-3xl lg:text-4xl font-bold text-green-600 mb-2 group-hover:scale-105 transition-transform duration-300">
          {formatNumber(stats.onlineUsers)}
        </div>
        <div className="text-muted-foreground text-sm">
          Active Now
        </div>
      </div>

      {/* Growth Rate */}
      <div className="text-center animate-fade-in group" style={{ animationDelay: '0.3s' }}>
        <div className="relative inline-block mb-4">
          <div className="h-12 w-12 rounded-lg bg-gradient-to-br from-purple-500 to-pink-600 flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform duration-300">
            <TrendingUp className="h-6 w-6" />
          </div>
          <div className="absolute -top-2 -right-2">
            <Badge variant="secondary" className="text-xs px-2 py-1 bg-purple-100 text-purple-700 border-purple-200">
              +{Math.round((stats.usersRegistering / Math.max(stats.totalUsers, 1)) * 100)}%
            </Badge>
          </div>
        </div>
        <div className="text-3xl lg:text-4xl font-bold text-purple-600 mb-2 group-hover:scale-105 transition-transform duration-300">
          {stats.usersRegistering > 0 ? '🔥' : '📈'}
        </div>
        <div className="text-muted-foreground text-sm">
          Growth Rate
        </div>
      </div>
    </div>
  );
};
