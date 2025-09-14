import React, { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ClickableAvatar } from '@/components/ui/clickable-avatar';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { MentionDisplay } from '@/components/MentionDisplay';
import { OptimizedVideoPlayer } from '@/components/OptimizedVideoPlayer';
import { Heart, MessageCircle, Share2, Bookmark, MoreHorizontal, Trash2 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

interface LazyPostProps {
  post: any;
  user: any;
  onLike: (postId: string, isLiked: boolean) => void;
  onComment: (postId: string) => void;
  onShare: (postId: string) => void;
  onBookmark: (postId: string, isBookmarked: boolean) => void;
  onDelete: (postId: string) => void;
  showComments: boolean;
  onToggleComments: () => void;
  onPreloadComments: () => void;
  formatTimeAgo: (date: string) => string;
}

export const LazyPost: React.FC<LazyPostProps> = ({
  post,
  user,
  onLike,
  onComment,
  onShare,
  onBookmark,
  onDelete,
  showComments,
  onToggleComments,
  onPreloadComments,
  formatTimeAgo
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const postRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { 
        rootMargin: '100px',
        threshold: 0.01 
      }
    );

    if (postRef.current) {
      observer.observe(postRef.current);
    }

    return () => observer.disconnect();
  }, []);

  if (!isVisible) {
    return (
      <div ref={postRef} className="mb-4 sm:mb-6">
        <Card className="overflow-hidden">
          <CardHeader className="pb-3">
            <Skeleton className="h-12 w-full" />
          </CardHeader>
          <CardContent className="pb-4">
            <Skeleton className="h-20 w-full mb-3" />
            <Skeleton className="h-8 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div ref={postRef} className="mb-4 sm:mb-6">
      <Card className="overflow-hidden hover:shadow-lg transition-all duration-300 post-card">
        <CardHeader className="pb-3 sm:pb-4 px-3 sm:px-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Avatar className="h-10 w-10 sm:h-12 sm:w-12 cursor-pointer">
                <AvatarImage src={post.profiles?.avatar_url} />
                <AvatarFallback>
                  {post.profiles?.full_name?.charAt(0) || 'U'}
                </AvatarFallback>
              </Avatar>
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-sm sm:text-base">
                    {post.profiles?.full_name || post.profiles?.username || 'Anonymous'}
                  </p>
                  {post.profiles?.verified && (
                    <Badge variant="secondary" className="text-xs">Verified</Badge>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  {formatTimeAgo(post.created_at)}
                  {post.profiles?.university && ` • ${post.profiles.university}`}
                </p>
              </div>
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {user?.id === post.user_id && (
                  <DropdownMenuItem onClick={() => onDelete(post.id)} className="text-destructive">
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete Post
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </CardHeader>

        <div className="px-3 sm:px-6 pb-3 sm:pb-4">
          <p className="text-sm sm:text-base whitespace-pre-wrap break-words mb-3 sm:mb-4">
            <MentionDisplay text={post.content} />
          </p>
          
          {post.image_url && (
            <div className="media-container mb-3 sm:mb-4 rounded-lg overflow-hidden">
              {post.image_url.startsWith('VIDEO:') ? (
                <OptimizedVideoPlayer
                  src={post.image_url.replace('VIDEO:', '')}
                  muted
                  controls
                  className="w-full"
                />
              ) : (
                <>
                  {!imageLoaded && (
                    <Skeleton className="w-full h-64" />
                  )}
                  <img 
                    src={post.image_url} 
                    alt="Post image" 
                    className={`w-full h-auto max-h-96 object-cover cursor-pointer hover:opacity-95 transition-opacity ${!imageLoaded ? 'hidden' : ''}`}
                    onClick={() => window.open(post.image_url, '_blank')}
                    onLoad={() => setImageLoaded(true)}
                    loading="lazy"
                  />
                </>
              )}
            </div>
          )}
        </div>

        <div className="px-3 sm:px-6 pb-3 sm:pb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 sm:space-x-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onLike(post.id, post.user_liked || false)}
                className={`group flex items-center space-x-1 sm:space-x-2 ${
                  post.user_liked ? 'text-red-500' : 'text-muted-foreground hover:text-red-500'
                }`}
              >
                <Heart className={`h-4 w-4 sm:h-5 sm:w-5 ${post.user_liked ? 'fill-current' : ''}`} />
                <span className="text-xs sm:text-sm">{post.likes_count}</span>
              </Button>

              <Button
                variant="ghost"
                size="sm"
                onClick={onToggleComments}
                onMouseEnter={onPreloadComments}
                className="group flex items-center space-x-1 sm:space-x-2"
              >
                <MessageCircle className="h-4 w-4 sm:h-5 sm:w-5" />
                <span className="text-xs sm:text-sm">{post.comments_count}</span>
              </Button>

              <Button
                variant="ghost"
                size="sm"
                onClick={() => onShare(post.id)}
                className="group flex items-center space-x-1 sm:space-x-2"
              >
                <Share2 className="h-4 w-4 sm:h-5 sm:w-5" />
              </Button>
            </div>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => onBookmark(post.id, post.user_bookmarked || false)}
              className={`group ${
                post.user_bookmarked ? 'text-primary' : 'text-muted-foreground hover:text-primary'
              }`}
            >
              <Bookmark className={`h-4 w-4 sm:h-5 sm:w-5 ${post.user_bookmarked ? 'fill-current' : ''}`} />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};