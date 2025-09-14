import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { 
  Trophy, 
  Crown, 
  Star, 
  Camera, 
  Heart, 
  Calendar, 
  Award,
  TrendingUp,
  Users,
  Camera as CameraIcon,
  Eye,
  MessageCircle,
  RefreshCw
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface RankingPhoto {
  id: string;
  user_id: string;
  username: string;
  user_avatar?: string;
  image_url: string;
  caption: string;
  likes_count: number;
  comments_count: number;
  score: number;
  created_at: string;
  badges: string[];
}

interface RankingPeriod {
  daily: RankingPhoto[];
  weekly: RankingPhoto[];
  monthly: RankingPhoto[];
}

interface CommunityStats {
  totalPhotos: number;
  totalLikes: number;
  activeUsers: number;
  totalComments: number;
  topPhotographers: Array<{
    user_id: string;
    username: string;
    user_avatar?: string;
    total_likes: number;
    total_photos: number;
  }>;
}

export default function PhotoRankings() {
  const { toast } = useToast();
  const [rankings, setRankings] = useState<RankingPeriod>({ daily: [], weekly: [], monthly: [] });
  const [stats, setStats] = useState<CommunityStats>({ 
    totalPhotos: 0, 
    totalLikes: 0, 
    activeUsers: 0, 
    totalComments: 0,
    topPhotographers: []
  });
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  const loadRankings = useCallback(async () => {
    try {
      setLoading(true);

      // First, test if we can access the table at all
      console.log('Testing table access...');
      const { data: testData, error: testError } = await supabase
        .from('lens_of_truth_posts' as any)
        .select('count')
        .limit(1);

      if (testError) {
        console.error('Table access error:', testError);
        toast({
          title: "Database Error",
          description: "Cannot access Lens of Truth posts table. Please check database setup.",
          variant: "destructive"
        });
        return;
      }

      console.log('Table accessible, test data:', testData);

      // Get current date and calculate time periods
      const now = new Date();
      const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

      console.log('Date ranges:', {
        now: now.toISOString(),
        dayAgo: dayAgo.toISOString(),
        weekAgo: weekAgo.toISOString(),
        monthAgo: monthAgo.toISOString()
      });

      // Fetch daily rankings (last 24 hours)
      const { data: dailyData, error: dailyError } = await supabase
        .from('lens_of_truth_posts' as any)
        .select('*')
        .gte('created_at', dayAgo.toISOString())
        .order('likes_count', { ascending: false })
        .order('score', { ascending: false })
        .limit(5);

      if (dailyError) console.error('Daily rankings error:', dailyError);
      console.log('Daily data count:', dailyData?.length || 0);

      // Fetch weekly rankings (last 7 days)
      const { data: weeklyData, error: weeklyError } = await supabase
        .from('lens_of_truth_posts' as any)
        .select('*')
        .gte('created_at', weekAgo.toISOString())
        .order('likes_count', { ascending: false })
        .order('score', { ascending: false })
        .limit(5);

      if (weeklyError) console.error('Weekly rankings error:', weeklyError);
      console.log('Weekly data count:', weeklyData?.length || 0);

      // Fetch monthly rankings (last 30 days)
      const { data: monthlyData, error: monthlyError } = await supabase
        .from('lens_of_truth_posts' as any)
        .select('*')
        .gte('created_at', monthAgo.toISOString())
        .order('likes_count', { ascending: false })
        .order('score', { ascending: false })
        .limit(5);

      if (monthlyError) console.error('Monthly rankings error:', monthlyError);
      console.log('Monthly data count:', monthlyData?.length || 0);

      // Transform data
      const transformData = (data: any[]): RankingPhoto[] => {
        return data.map(post => ({
          id: post.id,
          user_id: post.user_id,
          username: post.username || `user_${post.user_id.slice(0, 8)}`,
          user_avatar: post.user_avatar || '',
          image_url: post.image_url,
          caption: post.caption,
          likes_count: post.likes_count || 0,
          comments_count: post.comments_count || 0,
          score: post.score || 0,
          created_at: post.created_at,
          badges: post.badges || []
        }));
      };

      const transformedDaily = transformData(dailyData || []);
      const transformedWeekly = transformData(weeklyData || []);
      const transformedMonthly = transformData(monthlyData || []);

      // Set rankings with available data
      setRankings({
        daily: transformedDaily,
        weekly: transformedWeekly,
        monthly: transformedMonthly
      });

      // Log data availability
      console.log('Rankings data loaded:', {
        daily: transformedDaily.length,
        weekly: transformedWeekly.length,
        monthly: transformedMonthly.length
      });

      // Load community statistics
      await loadCommunityStats();

    } catch (error) {
      console.error('Error loading rankings:', error);
      toast({
        title: "Error",
        description: "Failed to load rankings. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  const loadCommunityStats = async () => {
    try {
      // Fetch active users (posted in last 30 days)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      const { data: activeUsersData, error: activeUsersError } = await supabase
        .from('lens_of_truth_posts' as any)
        .select('user_id')
        .gte('created_at', thirtyDaysAgo.toISOString())
        .limit(100);

      if (activeUsersError) {
        console.error('Error fetching active users:', activeUsersError);
        return;
      }

      // Count photos per user
      const photographerMap = new Map<string, number>();
      (activeUsersData as unknown as Array<{user_id: string}>).forEach(post => {
        const count = photographerMap.get(post.user_id) || 0;
        photographerMap.set(post.user_id, count + 1);
      });

      // Fetch likes per user
      const { data: likesData, error: likesError } = await supabase
        .from('lens_of_truth_likes' as any)
        .select('post_id, user_id')
        .limit(1000);

      if (likesError) {
        console.error('Error fetching likes:', likesError);
        return;
      }

      // Count likes per user
      const userLikesMap = new Map<string, number>();
      (likesData as unknown as Array<{post_id: string, user_id: string}>).forEach(like => {
        const count = userLikesMap.get(like.user_id) || 0;
        userLikesMap.set(like.user_id, count + 1);
      });

      // Calculate top photographers
      const topPhotographers = Array.from(photographerMap.entries())
        .map(([userId, photoCount]) => ({
          user_id: userId,
          total_photos: photoCount,
          total_likes: userLikesMap.get(userId) || 0
        }))
        .sort((a, b) => b.total_likes - a.total_likes)
        .slice(0, 5);

      // Fetch profile data for top photographers
      const userIds = topPhotographers.map(p => p.user_id);
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('id, username, full_name, avatar_url')
        .in('id', userIds);

      if (profilesError) {
        console.error('Error fetching profiles:', profilesError);
        return;
      }

      const profileMap = new Map();
      (profilesData as Array<{id: string, username: string, full_name: string, avatar_url: string}>).forEach(profile => {
        profileMap.set(profile.id, profile);
      });

      const enrichedTopPhotographers = topPhotographers.map(photographer => {
        const profile = profileMap.get(photographer.user_id);
        return {
          ...photographer,
          username: profile?.username || 'Unknown',
          user_avatar: profile?.avatar_url || ''
        };
      });

      setStats(prev => ({
        ...prev,
        totalUsers: photographerMap.size,
        totalPhotos: Array.from(photographerMap.values()).reduce((sum, count) => sum + count, 0),
        totalLikes: Array.from(userLikesMap.values()).reduce((sum, count) => sum + count, 0),
        topPhotographers: enrichedTopPhotographers
      }));

    } catch (error) {
      console.error('Error loading community stats:', error);
    }
  };

  useEffect(() => {
    loadRankings();
  }, [loadRankings]);

  // Debug: Log when rankings or selectedPeriod changes
  useEffect(() => {
    console.log('Rankings state updated:', {
      selectedPeriod,
      dailyCount: rankings.daily.length,
      weeklyCount: rankings.weekly.length,
      monthlyCount: rankings.monthly.length,
      currentRankings: rankings[selectedPeriod]
    });
  }, [rankings, selectedPeriod]);

  const getRankingBadge = (rank: number) => {
    if (rank === 1) return { icon: Crown, color: 'bg-yellow-100 text-yellow-800', text: '🥇 1st' };
    if (rank === 2) return { icon: Trophy, color: 'bg-gray-100 text-gray-800', text: '🥈 2nd' };
    if (rank === 3) return { icon: Star, color: 'bg-orange-100 text-orange-800', text: '🥉 3rd' };
    return { icon: Award, color: 'bg-blue-100 text-blue-800', text: `${rank}th` };
  };

  const renderRankingCard = (photo: RankingPhoto, rank: number) => {
    const badge = getRankingBadge(rank);
    const BadgeIcon = badge.icon;

    return (
      <Card key={photo.id} className="group hover:shadow-lg transition-all duration-300 border-0 bg-white">
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row items-start gap-4">
            {/* Enhanced Rank Badge */}
            <div className={`flex-shrink-0 w-16 h-16 rounded-2xl flex items-center justify-center shadow-md ${
              rank === 1 ? 'bg-gradient-to-br from-yellow-400 to-yellow-600 text-white' :
              rank === 2 ? 'bg-gradient-to-br from-gray-400 to-gray-600 text-white' :
              rank === 3 ? 'bg-gradient-to-br from-orange-400 to-orange-600 text-white' :
              badge.color
            }`}>
              {rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : 
                <BadgeIcon className="w-7 h-7" />
              }
            </div>

            {/* Enhanced Photo Thumbnail */}
            <div className="flex-shrink-0 w-20 h-20 rounded-2xl overflow-hidden bg-gray-100 border-2 border-gray-200 shadow-sm">
              <img
                src={photo.image_url}
                alt={photo.caption}
                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
              />
            </div>

            {/* Enhanced Photo Info */}
            <div className="flex-1 min-w-0 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                <div className="flex items-center gap-2">
                  <Avatar className="w-8 h-8 border-2 border-gray-200">
                    <AvatarImage src={photo.user_avatar} />
                    <AvatarFallback className="text-sm font-bold">
                      {photo.username.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <span className="text-base font-bold text-gray-800 truncate">
                    {photo.username}
                  </span>
                </div>
                <Badge variant="secondary" className={`text-xs font-medium ${
                  rank === 1 ? 'bg-yellow-100 text-yellow-800 border-yellow-200' :
                  rank === 2 ? 'bg-gray-100 text-gray-800 border-gray-200' :
                  rank === 3 ? 'bg-orange-100 text-orange-800 border-orange-200' :
                  'bg-blue-100 text-blue-700 border-blue-200'
                }`}>
                  {badge.text}
                </Badge>
              </div>
              
              <p className="text-sm text-gray-600 line-clamp-2 leading-relaxed">
                {photo.caption}
              </p>

              {/* Enhanced Engagement Stats */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-center gap-6 text-sm text-gray-600">
                  <div className="flex items-center gap-2 bg-red-50 px-3 py-1.5 rounded-lg border border-red-200">
                    <Heart className="w-4 h-4 text-red-500" />
                    <span className="font-semibold text-red-700">{photo.likes_count}</span>
                  </div>
                  <div className="flex items-center gap-2 bg-blue-50 px-3 py-1.5 rounded-lg border border-blue-200">
                    <MessageCircle className="w-4 h-4 text-blue-500" />
                    <span className="font-semibold text-blue-700">{photo.comments_count}</span>
                  </div>
                  <div className="flex items-center gap-2 bg-yellow-50 px-3 py-1.5 rounded-lg border border-yellow-200">
                    <Star className="w-4 h-4 text-yellow-500" />
                    <span className="font-semibold text-yellow-700">{photo.score}</span>
                  </div>
                </div>
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    // Open photo in full view or navigate to gallery
                    window.open(photo.image_url, '_blank');
                  }}
                  className="text-sm font-medium border-blue-300 text-blue-700 hover:bg-blue-50 hover:border-blue-400 transition-all duration-200"
                >
                  <Eye className="w-4 h-4 mr-2" />
                  View Photo
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  const currentRankings = rankings[selectedPeriod];
  const periodLabels = {
    daily: 'Daily Best',
    weekly: 'Weekly Champions', 
    monthly: 'Monthly Winners'
  };

  const handlePeriodChange = (period: 'daily' | 'weekly' | 'monthly') => {
    console.log('Period change requested:', period);
    console.log('Current rankings for this period:', rankings[period]);
    setSelectedPeriod(period);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 p-4">
        <div className="max-w-6xl mx-auto space-y-6">
          
          {/* Enhanced Loading Header */}
          <Card className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white border-0 shadow-lg">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                  <Trophy className="h-7 w-7 text-white" />
                </div>
                <div>
                  <CardTitle className="text-2xl font-bold text-white">
                    Photographer Rankings
                  </CardTitle>
                  <p className="text-blue-100 text-sm">
                    Loading rankings...
                  </p>
                </div>
              </div>
            </CardHeader>
          </Card>
          
          {/* Enhanced Loading Skeleton */}
          <Card className="bg-white border-0 shadow-sm">
            <CardContent className="p-6">
              <div className="space-y-6">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex flex-col sm:flex-row items-start gap-4 animate-pulse">
                    {/* Rank Badge Skeleton */}
                    <div className="w-16 h-16 bg-gray-200 rounded-2xl"></div>
                    
                    {/* Photo Thumbnail Skeleton */}
                    <div className="w-20 h-20 bg-gray-200 rounded-2xl"></div>
                    
                    {/* Content Skeleton */}
                    <div className="flex-1 space-y-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-gray-200 rounded-full"></div>
                        <div className="h-4 bg-gray-200 rounded w-24"></div>
                        <div className="h-5 bg-gray-200 rounded w-16"></div>
                      </div>
                      <div className="space-y-2">
                        <div className="h-4 bg-gray-200 rounded w-full"></div>
                        <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="h-8 bg-gray-200 rounded-lg w-20"></div>
                        <div className="h-8 bg-gray-200 rounded-lg w-20"></div>
                        <div className="h-8 bg-gray-200 rounded-lg w-20"></div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 p-4">
      <div className="max-w-6xl mx-auto space-y-6">
        
        {/* Enhanced Header Card */}
        <Card className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white border-0 shadow-lg">
          <CardHeader className="pb-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                  <Trophy className="h-7 w-7 text-white" />
                </div>
                <div>
                  <CardTitle className="text-2xl font-bold text-white flex items-center gap-2">
                    Photographer Rankings
                  </CardTitle>
                  <p className="text-blue-100 text-sm">
                    See who's leading the community with the most liked photos
                  </p>
                </div>
              </div>
              
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={loadRankings}
                  disabled={loading}
                  className="bg-white/20 hover:bg-white/30 text-white border-white/30 flex items-center gap-2"
                >
                  <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                  Refresh
                </Button>
                <Badge variant="secondary" className="bg-white/20 text-white border-white/30 text-xs">
                  Last updated: {new Date().toLocaleTimeString()}
                </Badge>
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Enhanced Period Selector */}
        <Card className="bg-white border-0 shadow-sm">
          <CardContent className="p-6">
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-blue-600" />
                Select Time Period
              </h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Button
                  variant={selectedPeriod === 'daily' ? 'default' : 'outline'}
                  size="lg"
                  onClick={() => handlePeriodChange('daily')}
                  className={`flex items-center justify-center gap-3 transition-all duration-200 h-16 ${
                    selectedPeriod === 'daily' 
                      ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-md' 
                      : 'hover:bg-blue-50 hover:border-blue-300'
                  }`}
                >
                  <TrendingUp className="w-5 h-5" />
                  <div className="text-left">
                    <div className="font-semibold">Daily</div>
                    <div className="text-xs opacity-80">Last 24 hours</div>
                  </div>
                  <Badge variant={selectedPeriod === 'daily' ? 'secondary' : 'outline'} className="ml-auto">
                    {rankings.daily.length}
                  </Badge>
                </Button>
                
                <Button
                  variant={selectedPeriod === 'weekly' ? 'default' : 'outline'}
                  size="lg"
                  onClick={() => handlePeriodChange('weekly')}
                  className={`flex items-center justify-center gap-3 transition-all duration-200 h-16 ${
                    selectedPeriod === 'weekly' 
                      ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-md' 
                      : 'hover:bg-blue-50 hover:border-blue-300'
                  }`}
                >
                  <Users className="w-5 h-5" />
                  <div className="text-left">
                    <div className="font-semibold">Weekly</div>
                    <div className="text-xs opacity-80">This week</div>
                  </div>
                  <Badge variant={selectedPeriod === 'weekly' ? 'secondary' : 'outline'} className="ml-auto">
                    {rankings.weekly.length}
                  </Badge>
                </Button>
                
                <Button
                  variant={selectedPeriod === 'monthly' ? 'default' : 'outline'}
                  size="lg"
                  onClick={() => handlePeriodChange('monthly')}
                  className={`flex items-center justify-center gap-3 transition-all duration-200 h-16 ${
                    selectedPeriod === 'monthly' 
                      ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-md' 
                      : 'hover:bg-blue-50 hover:border-blue-300'
                  }`}
                >
                  <Calendar className="w-5 h-5" />
                  <div className="text-left">
                    <div className="font-semibold">Monthly</div>
                    <div className="text-xs opacity-80">This month</div>
                  </div>
                  <Badge variant={selectedPeriod === 'monthly' ? 'secondary' : 'outline'} className="ml-auto">
                    {rankings.monthly.length}
                  </Badge>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Enhanced Rankings Display */}
        <Card className="bg-white border-0 shadow-sm">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3 mb-2">
              {selectedPeriod === 'daily' && <TrendingUp className="h-6 w-6 text-blue-600" />}
              {selectedPeriod === 'weekly' && <Users className="h-6 w-6 text-blue-600" />}
              {selectedPeriod === 'monthly' && <Calendar className="h-6 w-6 text-blue-600" />}
              <CardTitle className="text-xl font-bold text-gray-800">
                {periodLabels[selectedPeriod]}
              </CardTitle>
            </div>
            <p className="text-sm text-gray-600 mb-1">
              {selectedPeriod === 'daily' && 'Top photos in the last 24 hours'}
              {selectedPeriod === 'weekly' && 'Top performers this week'}
              {selectedPeriod === 'monthly' && 'Best of the month'}
            </p>
            <p className="text-xs text-gray-500">
              Showing {currentRankings.length} photos for {selectedPeriod} period
            </p>
          </CardHeader>
          
          <CardContent className="p-6">
            {currentRankings.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
                  <CameraIcon className="w-10 h-10 text-blue-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-800 mb-2">
                  {selectedPeriod === 'daily' && 'No photos posted in the last 24 hours'}
                  {selectedPeriod === 'weekly' && 'No photos posted this week'}
                  {selectedPeriod === 'monthly' && 'No photos posted this month'}
                </h3>
                <p className="text-gray-600 mb-6">
                  Be the first to share a photo and get on the leaderboard!
                </p>
                <div className="max-w-md mx-auto p-4 bg-blue-50 rounded-xl border border-blue-200">
                  <p className="text-sm font-medium text-blue-800 mb-3">
                    💡 Tips to get started:
                  </p>
                  <ul className="text-sm text-blue-700 space-y-2 text-left">
                    <li className="flex items-center gap-2">
                      <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                      Upload photos to Lens of Truth to appear in rankings
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                      Get likes and comments to improve your score
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                      Check back daily for updated rankings
                    </li>
                  </ul>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {currentRankings.map((photo, index) => renderRankingCard(photo, index + 1))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Enhanced Top Photographers */}
        <Card className="bg-white border-0 shadow-sm">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-yellow-100 rounded-xl flex items-center justify-center">
                <Crown className="h-5 w-5 text-yellow-600" />
              </div>
              <div>
                <CardTitle className="text-xl font-bold text-gray-800">
                  Top Photographers
                </CardTitle>
                <p className="text-sm text-gray-600">
                  Most active photographers in the last 30 days
                </p>
              </div>
            </div>
          </CardHeader>
          
          <CardContent className="p-6">
            {stats.topPhotographers.length === 0 ? (
              <div className="text-center py-8">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Camera className="w-8 h-8 text-gray-400" />
                </div>
                <p className="text-gray-500">No photographers data available yet</p>
              </div>
            ) : (
              <div className="space-y-4">
                {stats.topPhotographers.map((photographer, index) => (
                  <div key={photographer.user_id} className="flex items-center gap-4 p-4 rounded-xl border border-gray-200 hover:bg-gray-50 hover:border-gray-300 transition-all duration-200">
                    <div className={`flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold ${
                      index === 0 ? 'bg-gradient-to-r from-yellow-400 to-yellow-600 text-white shadow-lg' :
                      index === 1 ? 'bg-gradient-to-r from-gray-400 to-gray-600 text-white shadow-md' :
                      index === 2 ? 'bg-gradient-to-r from-orange-400 to-orange-600 text-white shadow-md' :
                      'bg-gradient-to-r from-blue-400 to-blue-600 text-white'
                    }`}>
                      {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `${index + 1}`}
                    </div>
                    
                    <Avatar className="w-12 h-12 border-2 border-gray-200">
                      <AvatarImage src={photographer.user_avatar} />
                      <AvatarFallback className="text-sm font-bold">
                        {photographer.username.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="font-bold text-gray-800">{photographer.username}</span>
                        <Badge variant="secondary" className="bg-blue-100 text-blue-700 border-blue-200">
                          #{index + 1}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-6 text-sm text-gray-600">
                        <span className="flex items-center gap-1">
                          <Camera className="w-4 h-4" />
                          {photographer.total_photos} photos
                        </span>
                        <span className="flex items-center gap-1">
                          <Heart className="w-4 h-4" />
                          {photographer.total_likes} likes
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Enhanced Community Stats */}
        <Card className="bg-white border-0 shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-xl font-bold text-gray-800 flex items-center gap-2">
              <div className="w-8 h-8 bg-blue-100 rounded-xl flex items-center justify-center">
                <Award className="h-5 w-5 text-blue-600" />
              </div>
              Community Statistics
            </CardTitle>
          </CardHeader>
          
          <CardContent className="p-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="text-center p-4 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl border border-blue-200">
                <div className="text-3xl font-bold text-blue-600 mb-2">{stats.totalPhotos}</div>
                <p className="text-sm font-medium text-blue-700">Total Photos</p>
              </div>
              <div className="text-center p-4 bg-gradient-to-br from-red-50 to-pink-50 rounded-xl border border-red-200">
                <div className="text-3xl font-bold text-red-600 mb-2">{stats.totalLikes}</div>
                <p className="text-sm font-medium text-red-700">Total Likes</p>
              </div>
              <div className="text-center p-4 bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl border border-green-200">
                <div className="text-3xl font-bold text-green-600 mb-2">{stats.activeUsers}</div>
                <p className="text-sm font-medium text-green-700">Active Users</p>
              </div>
              <div className="text-center p-4 bg-gradient-to-br from-purple-50 to-violet-50 rounded-xl border border-purple-200">
                <div className="text-3xl font-bold text-purple-600 mb-2">{stats.totalComments}</div>
                <p className="text-sm font-medium text-purple-700">Comments</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
