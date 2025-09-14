import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { 
  Heart, 
  MessageCircle, 
  Share2, 
  Download, 
  Eye, 
  Filter,
  Grid3X3,
  List,
  Camera,
  Trophy,
  Crown,
  Star,
  RefreshCw
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface PhotoPost {
  id: string;
  user_id: string;
  username: string;
  user_avatar: string;
  image_url: string;
  caption: string;
  likes_count: number;
  comments_count: number;
  badges: string[];
  score: number;
  created_at: string;
  is_liked?: boolean;
}

export default function PhotoGallery() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [photos, setPhotos] = useState<PhotoPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [sortBy, setSortBy] = useState<'recent' | 'popular' | 'trending'>('recent');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPhoto, setSelectedPhoto] = useState<PhotoPost | null>(null);
  const [showPhotoModal, setShowPhotoModal] = useState(false);

  // Load photos
  const loadPhotos = useCallback(async () => {
    try {
      setLoading(true);
      
      // Load photos from lens_of_truth_posts table
      let query = (supabase as any)
        .from('lens_of_truth_posts')
        .select('*')
        .order('created_at', { ascending: false });

      // Apply sorting
      if (sortBy === 'popular') {
        query = query.order('likes_count', { ascending: false });
      } else if (sortBy === 'trending') {
        query = query.order('score', { ascending: false });
      }

      const { data, error } = await query;
      if (error) {
        throw error;
      }

      if (data) {
        // Transform lens_of_truth_posts to photo format
        let photosWithLikes = data.map((post: any) => ({
          id: post.id,
          user_id: post.user_id,
          username: post.username || `user_${post.user_id.slice(0, 8)}`,
          user_avatar: post.user_avatar || '',
          image_url: post.image_url || '/placeholder.svg',
          caption: post.caption,
          likes_count: post.likes_count || 0,
          comments_count: post.comments_count || 0,
          badges: post.badges || [],
          score: post.score || 0,
          created_at: post.created_at,
          is_liked: false
        }));

        // If user is authenticated, check like status for each photo
        if (user?.id && user.id !== '00000000-0000-0000-0000-000000000000') {
          try {
            const { data: likesData } = await (supabase as any)
              .from('lens_of_truth_likes')
              .select('post_id')
              .eq('user_id', user.id);
            
            if (likesData) {
              const likedPostIds = new Set(likesData.map((like: any) => like.post_id));
              photosWithLikes = photosWithLikes.map(photo => ({
                ...photo,
                is_liked: likedPostIds.has(photo.id)
              }));
            }
          } catch (likesError) {
            console.error('Error loading likes:', likesError);
            // Continue without like status if there's an error
          }
        }

        setPhotos(photosWithLikes);
      }

      if (photos.length === 0) {
        toast({
          title: "No photos yet",
          description: "Be the first to share a photo in the Lens of Truth gallery!",
        });
      }
    } catch (error) {
      console.error('Error loading photos:', error);
      toast({
        title: "Error loading photos",
        description: "Failed to load photos. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  }, [user, sortBy, toast]);

  useEffect(() => {
    loadPhotos();
  }, [loadPhotos]);

  // Refresh photos
  const refreshPhotos = useCallback(() => {
    loadPhotos();
  }, [loadPhotos]);

  // Handle like/unlike
  const handleLike = async (photoId: string) => {
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to like photos",
        variant: "destructive"
      });
      return;
    }

    if (!user.id || user.id === '00000000-0000-0000-0000-000000000000') {
      toast({
        title: "Authentication Error",
        description: "Invalid user session. Please sign in again.",
        variant: "destructive"
      });
      return;
    }

    try {
      const photo = photos.find(p => p.id === photoId);
      if (!photo) {
        toast({
          title: "Error",
          description: "Photo not found",
          variant: "destructive"
        });
        return;
      }

      // Optimistically update UI first
      const updatedPhotos = photos.map(p => 
        p.id === photoId 
          ? { 
              ...p, 
              is_liked: !p.is_liked, 
              likes_count: p.is_liked ? Math.max(0, p.likes_count - 1) : p.likes_count + 1 
            }
          : p
      );
      setPhotos(updatedPhotos);

      if (photo.is_liked) {
        // Unlike - remove from lens_of_truth_likes table
        const { error } = await (supabase as any)
          .from('lens_of_truth_likes')
          .delete()
          .eq('post_id', photoId)
          .eq('user_id', user.id);

        if (error) {
          // Revert optimistic update on error
          setPhotos(photos);
          throw error;
        }

        toast({
          title: "Photo unliked",
          description: "Photo removed from your likes",
        });
      } else {
        // Like - add to lens_of_truth_likes table
        const { error } = await (supabase as any)
          .from('lens_of_truth_likes')
          .insert({
            post_id: photoId,
            user_id: user.id
          });

        if (error) {
          // Revert optimistic update on error
          setPhotos(photos);
          throw error;
        }

        toast({
          title: "Photo liked!",
          description: "Photo added to your likes",
        });
      }

      // Refresh photos after successful like/unlike to ensure counts are accurate
      setTimeout(() => {
        refreshPhotos();
      }, 1000);
    } catch (error: any) {
      console.error('Error handling like:', error);
      
      // Provide specific error messages
      let errorMessage = "Failed to update like. Please try again.";
      if (error?.code === '23505') {
        errorMessage = "You have already liked this photo.";
      } else if (error?.code === '23503') {
        errorMessage = "Photo not found or has been deleted.";
      } else if (error?.message) {
        errorMessage = error.message;
      }
      
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive"
      });
    }
  };

  // Filter and search photos
  const filteredPhotos = photos.filter(photo => {
    const matchesSearch = photo.caption.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         photo.username.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = filterCategory === 'all' || photo.badges.includes(filterCategory);
    return matchesSearch && matchesCategory;
  });

  const getRankingBadge = (likes: number) => {
    if (likes >= 50) return { icon: Trophy, color: 'bg-yellow-100 text-yellow-800', text: 'Legend' };
    if (likes >= 30) return { icon: Crown, color: 'bg-purple-100 text-purple-800', text: 'Master' };
    if (likes >= 20) return { icon: Star, color: 'bg-blue-100 text-blue-800', text: 'Expert' };
    if (likes >= 10) return { icon: Camera, color: 'bg-green-100 text-green-800', text: 'Skilled' };
    return null;
  };

  const renderRankingBadge = (likes: number) => {
    const badge = getRankingBadge(likes);
    if (!badge) return null;
    
    const IconComponent = badge.icon;
    return (
      <div className="absolute top-2 left-2">
        <Badge className={badge.color}>
          <IconComponent className="w-3 h-3 mr-1" />
          {badge.text}
        </Badge>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen p-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
            <p className="mt-4">Loading photo gallery...</p>
          </div>
        </div>
      </div>
    );
  }

  // Show authentication status for debugging
  if (!user) {
    return (
      <div className="min-h-screen p-6">
        <div className="max-w-7xl mx-auto">
          <Card>
            <CardContent className="text-center py-12">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">🔒</span>
              </div>
              <h3 className="text-lg font-semibold mb-2">Authentication Required</h3>
              <p className="text-muted-foreground mb-4">
                You need to sign in to view and interact with the Lens of Truth gallery.
              </p>
              <Button onClick={() => window.location.href = '/auth'}>
                Sign In
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-2 sm:p-4 lg:p-6">
      <div className="max-w-7xl mx-auto space-y-4 sm:space-y-6">
        {/* Header */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Camera className="h-6 w-6" />
              Lens of Truth Photo Gallery
            </CardTitle>
            <p className="text-muted-foreground">
              Discover amazing photos shared by photographers in our community
            </p>
          </CardHeader>
        </Card>

        {/* Controls */}
        <div className="flex flex-col gap-3 sm:gap-4">
          {/* Search and Filters */}
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
            <div className="relative flex-1">
              <Input
                placeholder="Search photos..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full text-sm"
              />
            </div>
            
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="px-2 sm:px-3 py-2 border border-border rounded-md text-xs sm:text-sm bg-background text-foreground"
            >
              <option value="all">All Categories</option>
              <option value="landscape">Landscape</option>
              <option value="portrait">Portrait</option>
              <option value="street">Street</option>
              <option value="nature">Nature</option>
              <option value="abstract">Abstract</option>
            </select>
          </div>

          {/* View Mode and Sort */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex border border-border rounded-md">
              <Button
                variant={viewMode === 'grid' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('grid')}
                className="rounded-r-none px-2 sm:px-3"
              >
                <Grid3X3 className="w-3 h-3 sm:w-4 sm:h-4" />
              </Button>
              <Button
                variant={viewMode === 'list' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('list')}
                className="rounded-l-none px-2 sm:px-3"
              >
                <List className="w-3 h-3 sm:w-4 sm:h-4" />
              </Button>
            </div>
            
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={refreshPhotos}
                disabled={loading}
                className="px-2 sm:px-3"
              >
                <RefreshCw className={`w-3 h-3 sm:w-4 sm:h-4 ${loading ? 'animate-spin' : ''}`} />
              </Button>
              
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'recent' | 'popular' | 'trending')}
                className="px-2 sm:px-3 py-2 border border-border rounded-md text-xs sm:text-sm bg-background text-foreground"
              >
                <option value="recent">Recent</option>
                <option value="popular">Popular</option>
                <option value="trending">Trending</option>
              </select>
            </div>
          </div>
        </div>

        {/* Photo Grid/List */}
        {filteredPhotos.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <Camera className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No photos found matching your criteria</p>
            </CardContent>
          </Card>
        ) : (
          <div className={viewMode === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 lg:gap-6' : 'space-y-3 sm:space-y-4'}>
            {filteredPhotos.map((photo) => (
              <Card key={photo.id} className="group hover:shadow-lg transition-shadow">
                <CardContent className="p-0">
                  {/* Photo */}
                  <div className="relative aspect-square overflow-hidden">
                    <img
                      src={photo.image_url}
                      alt={photo.caption}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 cursor-pointer"
                      onClick={() => {
                        setSelectedPhoto(photo);
                        setShowPhotoModal(true);
                      }}
                    />
                    
                    {/* Ranking badge */}
                    {renderRankingBadge(photo.likes_count)}
                    
                    {/* Like count overlay */}
                    <div className="absolute bottom-2 right-2 bg-black bg-opacity-70 text-white text-xs px-1.5 sm:px-2 py-1 rounded">
                      ❤️ {photo.likes_count}
                    </div>
                  </div>

                  {/* Photo info */}
                  <div className="p-2 sm:p-3 lg:p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Avatar className="w-5 h-5 sm:w-6 sm:h-6">
                        <AvatarImage src={photo.user_avatar} />
                        <AvatarFallback className="text-xs">{photo.username[0]}</AvatarFallback>
                      </Avatar>
                      <span className="text-xs sm:text-sm font-medium truncate">{photo.username}</span>
                      <span className="text-xs text-muted-foreground flex-shrink-0">
                        {formatDistanceToNow(new Date(photo.created_at), { addSuffix: true })}
                      </span>
                    </div>
                    
                    <p className="text-xs sm:text-sm text-muted-foreground mb-2 sm:mb-3 line-clamp-2">
                      {photo.caption}
                    </p>

                    {/* Actions */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 sm:gap-4">
                        <button
                          onClick={() => handleLike(photo.id)}
                          className={`group flex items-center gap-1 text-xs sm:text-sm transition-all duration-300 hover:scale-105 ${
                            photo.is_liked ? 'text-red-500' : 'text-muted-foreground hover:text-red-500'
                          }`}
                        >
                          <Heart className={`w-3 h-3 sm:w-4 sm:h-4 transition-all duration-300 group-hover:scale-110 ${
                            photo.is_liked ? 'fill-current animate-pulse' : 'group-hover:fill-red-100'
                          }`} />
                          <span className="transition-all duration-300 group-hover:font-medium">{photo.likes_count}</span>
                        </button>
                        
                        <button className="flex items-center gap-1 text-xs sm:text-sm text-muted-foreground hover:text-foreground">
                          <MessageCircle className="w-3 h-3 sm:w-4 sm:h-4" />
                          {photo.comments_count}
                        </button>
                      </div>
                      
                      <div className="flex items-center gap-1 sm:gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button variant="ghost" size="sm" className="p-1 sm:p-2">
                          <Share2 className="w-3 h-3 sm:w-4 sm:h-4" />
                        </Button>
                        <Button variant="ghost" size="sm" className="p-1 sm:p-2">
                          <Download className="w-3 h-3 sm:w-4 sm:h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Photo Modal */}
      {showPhotoModal && selectedPhoto && (
        <div className="fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center p-2 sm:p-4">
          <div className="w-full max-w-4xl max-h-[95vh] sm:max-h-[90vh] overflow-auto bg-background rounded-lg">
            <div className="p-3 sm:p-4 border-b flex items-center justify-between">
              <h3 className="text-sm sm:text-lg font-semibold truncate">Photo by {selectedPhoto.username}</h3>
              <Button variant="ghost" size="sm" onClick={() => setShowPhotoModal(false)} className="flex-shrink-0">
                ✕
              </Button>
            </div>
            
            <div className="p-3 sm:p-4">
              <img
                src={selectedPhoto.image_url}
                alt={selectedPhoto.caption}
                className="w-full max-h-[50vh] sm:max-h-96 object-contain rounded-lg"
              />
              
              <div className="mt-3 sm:mt-4 space-y-2 sm:space-y-3">
                <p className="text-xs sm:text-sm text-muted-foreground break-words">{selectedPhoto.caption}</p>
                
                <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                  <button
                    onClick={() => handleLike(selectedPhoto.id)}
                    className={`group flex items-center gap-1 transition-all duration-300 hover:scale-105 ${
                      selectedPhoto.is_liked ? 'text-red-500' : 'text-muted-foreground hover:text-red-500'
                    }`}
                  >
                    <Heart className={`w-4 h-4 sm:w-5 sm:h-5 transition-all duration-300 group-hover:scale-110 ${
                      selectedPhoto.is_liked ? 'fill-current animate-pulse' : 'group-hover:fill-red-100'
                    }`} />
                    <span className="text-xs sm:text-sm transition-all duration-300 group-hover:font-medium">{selectedPhoto.likes_count} likes</span>
                  </button>
                  
                  <span className="text-xs sm:text-sm text-muted-foreground">
                    {formatDistanceToNow(new Date(selectedPhoto.created_at), { addSuffix: true })}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
