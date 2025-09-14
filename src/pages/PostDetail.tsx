import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Layout } from '@/components/ui/layout';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/components/ui/use-toast';
import { Heart, MessageCircle, Share2, Bookmark, ArrowLeft, MoreVertical } from 'lucide-react';
import { AdvancedCommentSystem } from '@/components/AdvancedCommentSystem';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface Post {
  id: string;
  content: string;
  created_at: string;
  image_url?: string;
  video_url?: string;
  user_id: string;
  user: {
    name: string;
    email: string;
    avatar_url?: string;
  };
  likes_count: number;
  comments_count: number;
  is_liked?: boolean;
  is_bookmarked?: boolean;
}

export default function PostDetail() {
  const { postId } = useParams<{ postId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [showComments, setShowComments] = useState(true);

  useEffect(() => {
    if (postId) {
      fetchPost();
    }
  }, [postId, user]);

  const fetchPost = async () => {
    try {
      setLoading(true);
      
      // Fetch post details
      const { data: postData, error: postError } = await supabase
        .from('posts')
        .select('*')
        .eq('id', postId)
        .single();

      if (postError) throw postError;

      if (!postData) {
        toast({
          title: "Post not found",
          description: "The post you're looking for doesn't exist",
          variant: "destructive"
        });
        navigate('/feed');
        return;
      }

      // Fetch user profile
      const { data: userData } = await supabase
        .from('profiles')
        .select('id, email, avatar_url, full_name')
        .eq('id', postData.user_id)
        .single();

      // Fetch like status if user is logged in
      let isLiked = false;
      let isBookmarked = false;
      
      if (user) {
        const { data: likeData } = await supabase
          .from('likes')
          .select('id')
          .eq('post_id', postId)
          .eq('user_id', user.id)
          .single();
        
        isLiked = !!likeData;

        const { data: bookmarkData } = await supabase
          .from('bookmarks')
          .select('id')
          .eq('post_id', postId)
          .eq('user_id', user.id)
          .single();
        
        isBookmarked = !!bookmarkData;
      }

      setPost({
        ...postData,
        user: userData ? {
          name: userData.full_name || 'Anonymous',
          email: userData.email || '',
          avatar_url: userData.avatar_url || undefined
        } : { name: 'Anonymous', email: '', avatar_url: undefined },
        likes_count: postData.likes_count || 0,
        comments_count: postData.comments_count || 0,
        is_liked: isLiked,
        is_bookmarked: isBookmarked
      });
    } catch (error) {
      console.error('Error fetching post:', error);
      toast({
        title: "Error",
        description: "Failed to load post",
        variant: "destructive"
      });
      navigate('/feed');
    } finally {
      setLoading(false);
    }
  };

  const handleLikePost = async () => {
    if (!user || !post) {
      toast({
        title: "Authentication required",
        description: "Please sign in to like posts",
        variant: "destructive"
      });
      return;
    }

    try {
      if (post.is_liked) {
        await supabase
          .from('likes')
          .delete()
          .eq('post_id', post.id)
          .eq('user_id', user.id);
        
        setPost(prev => prev ? {
          ...prev,
          is_liked: false,
          likes_count: prev.likes_count - 1
        } : null);
      } else {
        await supabase
          .from('likes')
          .insert({ post_id: post.id, user_id: user.id });
        
        setPost(prev => prev ? {
          ...prev,
          is_liked: true,
          likes_count: prev.likes_count + 1
        } : null);
      }
    } catch (error) {
      console.error('Error handling like:', error);
      toast({
        title: "Error",
        description: "Failed to update like",
        variant: "destructive"
      });
    }
  };

  const handleBookmarkPost = async () => {
    if (!user || !post) {
      toast({
        title: "Authentication required",
        description: "Please sign in to bookmark posts",
        variant: "destructive"
      });
      return;
    }

    try {
      if (post.is_bookmarked) {
        await supabase
          .from('bookmarks')
          .delete()
          .eq('post_id', post.id)
          .eq('user_id', user.id);
        
        setPost(prev => prev ? {
          ...prev,
          is_bookmarked: false
        } : null);
        
        toast({
          title: "Removed from bookmarks",
          description: "Post removed from your bookmarks"
        });
      } else {
        await supabase
          .from('bookmarks')
          .insert({ post_id: post.id, user_id: user.id });
        
        setPost(prev => prev ? {
          ...prev,
          is_bookmarked: true
        } : null);
        
        toast({
          title: "Bookmarked!",
          description: "Post added to your bookmarks"
        });
      }
    } catch (error) {
      console.error('Error handling bookmark:', error);
      toast({
        title: "Error",
        description: "Failed to update bookmark",
        variant: "destructive"
      });
    }
  };

  const handleSharePost = async () => {
    if (!post) return;
    
    const postUrl = `${window.location.origin}/post/${post.id}`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Check out this post on Connect X',
          url: postUrl
        });
      } catch (error) {
        // User cancelled sharing
      }
    } else {
      // Fallback to clipboard
      navigator.clipboard.writeText(postUrl);
      toast({
        title: "Link copied!",
        description: "Post link has been copied to your clipboard"
      });
    }
  };

  const handleDeletePost = async () => {
    if (!user || !post || post.user_id !== user.id) return;

    try {
      const { error } = await supabase
        .from('posts')
        .delete()
        .eq('id', post.id);

      if (error) throw error;

      toast({
        title: "Post deleted",
        description: "Your post has been deleted successfully"
      });
      
      navigate('/feed');
    } catch (error) {
      console.error('Error deleting post:', error);
      toast({
        title: "Error",
        description: "Failed to delete post",
        variant: "destructive"
      });
    }
  };

  const formatTimeAgo = (date: string) => {
    const now = new Date();
    const then = new Date(date);
    const seconds = Math.floor((now.getTime() - then.getTime()) / 1000);
    
    if (seconds < 60) return 'just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
    return then.toLocaleDateString();
  };

  if (loading) {
    return (
      <Layout>
        <div className="max-w-3xl mx-auto px-4 py-8">
          <Card className="animate-pulse">
            <CardContent className="p-6">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-12 h-12 bg-muted rounded-full" />
                <div>
                  <div className="h-4 w-32 bg-muted rounded mb-2" />
                  <div className="h-3 w-24 bg-muted rounded" />
                </div>
              </div>
              <div className="h-20 bg-muted rounded mb-4" />
              <div className="h-10 bg-muted rounded" />
            </CardContent>
          </Card>
        </div>
      </Layout>
    );
  }

  if (!post) {
    return (
      <Layout>
        <div className="max-w-3xl mx-auto px-4 py-8">
          <Card>
            <CardContent className="p-8 text-center">
              <h2 className="text-2xl font-bold mb-2">Post not found</h2>
              <p className="text-muted-foreground mb-4">The post you're looking for doesn't exist or has been removed.</p>
              <Button onClick={() => navigate('/feed')}>
                Back to Feed
              </Button>
            </CardContent>
          </Card>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-3xl mx-auto px-4 py-8">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate(-1)}
          className="mb-4 flex items-center gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>

        <Card className="mb-6">
          <CardContent className="p-6">
            {/* Post Header */}
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center space-x-3">
                <Avatar
                  className="cursor-pointer"
                  onClick={() => navigate(`/profile/${post.user_id}`)}
                >
                  <AvatarImage src={post.user.avatar_url} />
                  <AvatarFallback>
                    {post.user.name?.charAt(0).toUpperCase() || 'U'}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h3 
                    className="font-semibold cursor-pointer hover:underline"
                    onClick={() => navigate(`/profile/${post.user_id}`)}
                  >
                    {post.user.name || 'Anonymous'}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {formatTimeAgo(post.created_at)}
                  </p>
                </div>
              </div>

              {user && user.id === post.user_id && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm">
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem 
                      onClick={handleDeletePost}
                      className="text-destructive"
                    >
                      Delete Post
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>

            {/* Post Content */}
            <div className="mb-4">
              <p className="whitespace-pre-wrap">{post.content}</p>
              
              {post.image_url && (
                <img
                  src={post.image_url}
                  alt="Post content"
                  className="mt-4 rounded-lg w-full object-contain max-h-[800px] bg-background"
                />
              )}
              
              {post.video_url && (
                <video
                  src={post.video_url}
                  controls
                  className="mt-4 rounded-lg w-full max-h-[600px]"
                />
              )}
            </div>

            {/* Post Actions */}
            <div className="flex items-center justify-between border-t pt-4">
              <div className="flex items-center space-x-4">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleLikePost}
                  className={`flex items-center space-x-2 ${
                    post.is_liked ? 'text-red-500' : ''
                  }`}
                >
                  <Heart
                    className={`h-5 w-5 ${
                      post.is_liked ? 'fill-current' : ''
                    }`}
                  />
                  <span>{post.likes_count}</span>
                </Button>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowComments(!showComments)}
                  className="flex items-center space-x-2"
                >
                  <MessageCircle className="h-5 w-5" />
                  <span>{post.comments_count}</span>
                </Button>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleSharePost}
                  className="flex items-center space-x-2"
                >
                  <Share2 className="h-5 w-5" />
                  <span>Share</span>
                </Button>
              </div>

              <Button
                variant="ghost"
                size="sm"
                onClick={handleBookmarkPost}
                className={post.is_bookmarked ? 'text-primary' : ''}
              >
                <Bookmark
                  className={`h-5 w-5 ${
                    post.is_bookmarked ? 'fill-current' : ''
                  }`}
                />
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Comments Section */}
        {showComments && (
          <Card>
            <CardContent className="p-6">
              <h3 className="font-semibold mb-4">Comments</h3>
              <AdvancedCommentSystem
                postId={post.id}
                comments={[]}
                onCommentsUpdate={(comments) => {
                  setPost(prev => prev ? { ...prev, comments_count: comments.length } : null);
                }}
                maxDepth={3}
              />
            </CardContent>
          </Card>
        )}
      </div>
    </Layout>
  );
}