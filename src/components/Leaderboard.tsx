import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { Trophy, Medal, Award, TrendingUp, Users, Heart } from 'lucide-react';

interface LeaderboardUser {
  id: string;
  full_name: string;
  username: string;
  avatar_url?: string;
  score: number;
  badges: string[];
  rank: number;
}

interface LeaderboardProps {
  className?: string;
}

export const Leaderboard = ({ className = "" }: LeaderboardProps) => {
  const [activeUsers, setActiveUsers] = useState<LeaderboardUser[]>([]);
  const [popularUsers, setPopularUsers] = useState<LeaderboardUser[]>([]);
  const [socialUsers, setSocialUsers] = useState<LeaderboardUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeaderboards();
  }, []);

  const fetchLeaderboards = async () => {
    try {
      // Most active users (by recent activity)
      const { data: activeData } = await supabase
        .from('profiles')
        .select('id, full_name, username, avatar_url, badges, last_active_at')
        .order('last_active_at', { ascending: false })
        .limit(10);

      // Most popular users (by profile views)
      const { data: popularData } = await supabase
        .from('profiles')
        .select('id, full_name, username, avatar_url, badges, profile_views')
        .order('profile_views', { ascending: false })
        .limit(10);

      // Most social users (by connections count)
      const { data: socialData } = await supabase
        .from('profiles')
        .select(`
          id, full_name, username, avatar_url, badges,
          followers!followers_following_id_fkey(count)
        `)
        .limit(10);

      // Process active users
      const processedActive = activeData?.map((user, index) => ({
        ...user,
        score: user.last_active_at ? 
          Math.max(0, 100 - Math.floor((Date.now() - new Date(user.last_active_at).getTime()) / (1000 * 60 * 60))) : 0,
        rank: index + 1,
        badges: user.badges || []
      })) || [];

      // Process popular users
      const processedPopular = popularData?.map((user, index) => ({
        ...user,
        score: user.profile_views || 0,
        rank: index + 1,
        badges: user.badges || []
      })) || [];

      // Process social users (this would need a proper count in real implementation)
      const processedSocial = socialData?.map((user, index) => ({
        ...user,
        score: Array.isArray(user.followers) ? user.followers.length : 0,
        rank: index + 1,
        badges: user.badges || []
      })) || [];

      setActiveUsers(processedActive);
      setPopularUsers(processedPopular);
      setSocialUsers(processedSocial);
    } catch (error) {
      console.error('Error fetching leaderboards:', error);
    } finally {
      setLoading(false);
    }
  };

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Trophy className="w-5 h-5 text-yellow-500" />;
    if (rank === 2) return <Medal className="w-5 h-5 text-gray-400" />;
    if (rank === 3) return <Award className="w-5 h-5 text-amber-600" />;
    return <span className="w-5 h-5 flex items-center justify-center text-sm font-bold text-muted-foreground">#{rank}</span>;
  };

  const renderLeaderboard = (users: LeaderboardUser[], scoreLabel: string) => (
    <div className="space-y-3">
      {users.map((user) => (
        <Card key={user.id} className={`p-4 ${user.rank <= 3 ? 'border-primary/20 bg-primary/5' : ''}`}>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              {getRankIcon(user.rank)}
              <Avatar className="h-10 w-10">
                <AvatarImage src={user.avatar_url} />
                <AvatarFallback>
                  {user.full_name?.[0] || user.username?.[0] || '?'}
                </AvatarFallback>
              </Avatar>
            </div>
            
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h4 className="font-medium">{user.full_name || user.username}</h4>
                {user.badges.length > 0 && (
                  <Badge variant="secondary" className="text-xs">
                    {user.badges.length} 🏆
                  </Badge>
                )}
              </div>
              <p className="text-sm text-muted-foreground">@{user.username}</p>
            </div>
            
            <div className="text-right">
              <p className="font-bold text-lg">{user.score.toLocaleString()}</p>
              <p className="text-xs text-muted-foreground">{scoreLabel}</p>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );

  if (loading) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="w-5 h-5" />
            Leaderboard
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-16 bg-muted rounded-lg animate-pulse" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Trophy className="w-5 h-5" />
          Leaderboard
        </CardTitle>
        <CardDescription>
          Top performers in the community
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="active" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="active" className="flex items-center gap-1">
              <TrendingUp className="w-4 h-4" />
              <span className="hidden sm:inline">Active</span>
            </TabsTrigger>
            <TabsTrigger value="popular" className="flex items-center gap-1">
              <Heart className="w-4 h-4" />
              <span className="hidden sm:inline">Popular</span>
            </TabsTrigger>
            <TabsTrigger value="social" className="flex items-center gap-1">
              <Users className="w-4 h-4" />
              <span className="hidden sm:inline">Social</span>
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="active" className="mt-4">
            {renderLeaderboard(activeUsers, "Activity Score")}
          </TabsContent>
          
          <TabsContent value="popular" className="mt-4">
            {renderLeaderboard(popularUsers, "Profile Views")}
          </TabsContent>
          
          <TabsContent value="social" className="mt-4">
            {renderLeaderboard(socialUsers, "Connections")}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};