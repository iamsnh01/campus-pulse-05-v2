import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { Trophy, Crown, Star, Camera, Heart, Calendar, Award, ExternalLink } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface UserProfileModalProps {
  userId: string;
  username: string;
  avatar?: string;
  isOpen: boolean;
  onClose: () => void;
}

interface UserStats {
  total_photos: number;
  total_likes: number;
  best_ranking: string;
  join_date: string;
  recent_photos: Array<{
    id: string;
    image_url: string;
    caption: string;
    likes_count: number;
    created_at: string;
  }>;
}

export default function UserProfileModal({ 
  userId, 
  username, 
  avatar, 
  isOpen, 
  onClose 
}: UserProfileModalProps) {
  const navigate = useNavigate();
  const [userStats, setUserStats] = useState<UserStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isOpen && userId) {
      loadUserStats();
    }
  }, [isOpen, userId]);

  const loadUserStats = async () => {
    try {
      setLoading(true);
      
      // Get user's posts using lens_of_truth_posts table
      const { data: photos } = await supabase
        .from('lens_of_truth_posts')
        .select('id, caption, image_url, likes_count, created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(6);

      // Transform data to match expected format
      const transformedPhotos = photos?.map(post => ({
        id: post.id,
        image_url: post.image_url || '/placeholder.svg',
        caption: post.caption,
        likes_count: post.likes_count || 0,
        created_at: post.created_at
      })) || [];

      // Calculate stats from available data
      const totalLikes = transformedPhotos.reduce((sum, photo) => sum + photo.likes_count, 0);
      const bestRanking = Math.max(...transformedPhotos.map(p => p.likes_count), 0);
      const joinDate = transformedPhotos.length > 0 
        ? transformedPhotos[transformedPhotos.length - 1].created_at 
        : new Date().toISOString();

      setUserStats({
        total_photos: transformedPhotos.length,
        total_likes: totalLikes,
        best_ranking: bestRanking.toString(),
        join_date: joinDate,
        recent_photos: transformedPhotos
      });
    } catch (error) {
      console.error('Error loading user stats:', error);
      // Set default stats on error
      setUserStats({
        total_photos: 0,
        total_likes: 0,
        best_ranking: '0',
        join_date: new Date().toISOString(),
        recent_photos: []
      });
    } finally {
      setLoading(false);
    }
  };

  const getRankingBadge = (likes: number) => {
    if (likes >= 50) return { icon: Trophy, color: 'bg-yellow-100 text-yellow-800', text: 'Legend' };
    if (likes >= 30) return { icon: Crown, color: 'bg-purple-100 text-purple-800', text: 'Master' };
    if (likes >= 20) return { icon: Star, color: 'bg-blue-100 text-blue-800', text: 'Expert' };
    if (likes >= 10) return { icon: Award, color: 'bg-green-100 text-green-800', text: 'Skilled' };
    return { icon: Camera, color: 'bg-gray-100 text-gray-800', text: 'Beginner' };
  };

  if (loading) {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-md">
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  const rankingBadge = getRankingBadge(parseInt(userStats?.best_ranking || '0'));

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-center">Photographer Profile</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Profile Header */}
          <div className="text-center space-y-4">
            <Avatar className="w-20 h-20 mx-auto">
              <AvatarImage src={avatar} />
              <AvatarFallback className="text-2xl">{username[0]}</AvatarFallback>
            </Avatar>
            
            <div>
              <h3 className="text-xl font-semibold">{username}</h3>
              <Badge className={`${rankingBadge.color} mt-2`}>
                <rankingBadge.icon className="w-3 h-3 mr-1" />
                {rankingBadge.text}
              </Badge>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-3 gap-4">
            <Card>
              <CardContent className="pt-4 text-center">
                <div className="text-2xl font-bold text-blue-600">{userStats?.total_photos || 0}</div>
                <p className="text-xs text-muted-foreground">Photos</p>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="pt-4 text-center">
                <div className="text-2xl font-bold text-red-600">{userStats?.total_likes || 0}</div>
                <p className="text-xs text-muted-foreground">Likes</p>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="pt-4 text-center">
                <div className="text-2xl font-bold text-green-600">{userStats?.best_ranking || 0}</div>
                <p className="text-xs text-muted-foreground">Best</p>
              </CardContent>
            </Card>
          </div>

          {/* Join Date */}
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Calendar className="w-4 h-4" />
                <span>Joined {formatDistanceToNow(new Date(userStats?.join_date || ''), { addSuffix: true })}</span>
              </div>
            </CardContent>
          </Card>

          {/* Recent Photos */}
          {userStats?.recent_photos && userStats.recent_photos.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Recent Photos</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-3">
                  {userStats.recent_photos.map((photo) => (
                    <div key={photo.id} className="relative group">
                      <img
                        src={photo.image_url}
                        alt={photo.caption}
                        className="w-full h-24 object-cover rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
                        onClick={() => window.open(photo.image_url, '_blank')}
                      />
                      <div className="absolute bottom-1 right-1 bg-black bg-opacity-70 text-white text-xs px-2 py-1 rounded">
                        ❤️ {photo.likes_count}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Action Buttons */}
          <div className="flex gap-2">
            <Button onClick={onClose} variant="outline" className="flex-1">
              Close
            </Button>
            <Button 
              onClick={() => {
                navigate(`/profile/${userId}`);
                onClose();
              }}
              className="flex-1"
            >
              <ExternalLink className="w-4 h-4 mr-2" />
              View Full Profile
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
