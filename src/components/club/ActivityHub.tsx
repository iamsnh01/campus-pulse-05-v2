import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ClickableAvatar } from '@/components/ui/clickable-avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { 
  MessageSquare, 
  Send, 
  Plus, 
  Pin, 
  Heart, 
  Reply, 
  MoreHorizontal,
  Users,
  Calendar,
  FileText,
  Image,
  Video,
  Mic,
  Phone,
  Bell,
  Settings
} from 'lucide-react';

interface ActivityHubProps {
  clubId: string;
  type: 'announcement' | 'discussion' | 'event' | 'project';
  membership?: any;
}

interface Post {
  id: string;
  title?: string;
  content: string;
  image_url?: string;
  is_announcement: boolean;
  is_public: boolean;
  pinned: boolean;
  created_by: string;
  likes_count: number;
  comments_count: number;
  created_at: string;
  profiles?: {
    full_name: string;
    username: string;
    avatar_url: string;
  };
}

export const ActivityHub = ({ clubId, type, membership }: ActivityHubProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [newPost, setNewPost] = useState('');
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [activeTab, setActiveTab] = useState('all');

  useEffect(() => {
    fetchPosts();
  }, [clubId, type]);

  const fetchPosts = async () => {
    try {
      const { data, error } = await supabase
        .from('club_posts')
        .select('*')
        .eq('club_id', clubId)
        .eq('is_announcement', type === 'announcement')
        .order('pinned', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) throw error;

      if (data && data.length > 0) {
        // Fetch profile data for post creators
        const creatorIds = [...new Set(data.map(post => post.created_by))];
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, full_name, username, avatar_url')
          .in('id', creatorIds);

        const profilesMap = profiles?.reduce((acc, profile) => {
          acc[profile.id] = profile;
          return acc;
        }, {} as Record<string, any>) || {};

        const postsWithProfiles = data.map(post => ({
          ...post,
          profiles: profilesMap[post.created_by] || null
        }));

        setPosts(postsWithProfiles);
      } else {
        setPosts([]);
      }
    } catch (error) {
      console.error('Error fetching posts:', error);
      toast({
        title: "Error",
        description: "Failed to load posts.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const createPost = async () => {
    if (!user || !newPost.trim()) return;

    try {
      const { error } = await supabase
        .from('club_posts')
        .insert({
          club_id: clubId,
          content: newPost.trim(),
          is_announcement: type === 'announcement',
          is_public: false,
          created_by: user.id
        });

      if (error) throw error;

      toast({
        title: "Success",
        description: "Post created successfully!",
      });

      setNewPost('');
      setShowCreateDialog(false);
      fetchPosts();
    } catch (error) {
      console.error('Error creating post:', error);
      toast({
        title: "Error",
        description: "Failed to create post. Please try again.",
        variant: "destructive"
      });
    }
  };

  const likePost = async (postId: string) => {
    if (!user) return;

    try {
      // For now, just increment the likes count
      // In a real implementation, you'd have a separate likes table
      const { error } = await supabase
        .from('club_posts')
        .update({ likes_count: posts.find(p => p.id === postId)?.likes_count + 1 })
        .eq('id', postId);

      if (error) throw error;
      fetchPosts();
    } catch (error) {
      console.error('Error liking post:', error);
    }
  };

  const canPost = () => {
    if (!membership) return false;
    
    if (type === 'announcement') {
      return ['owner', 'admin', 'team_lead'].includes(membership.role);
    }
    
    return ['owner', 'admin', 'team_lead', 'team_member', 'general_member'].includes(membership.role);
  };

  const getTimeAgo = (timestamp: string) => {
    const now = new Date();
    const time = new Date(timestamp);
    const diffInSeconds = Math.floor((now.getTime() - time.getTime()) / 1000);

    if (diffInSeconds < 60) return 'just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    return `${Math.floor(diffInSeconds / 86400)}d ago`;
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map(i => (
          <Card key={i}>
            <CardContent className="p-4">
              <div className="animate-pulse space-y-3">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-muted rounded-full"></div>
                  <div className="space-y-1">
                    <div className="h-4 bg-muted rounded w-24"></div>
                    <div className="h-3 bg-muted rounded w-16"></div>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="h-4 bg-muted rounded"></div>
                  <div className="h-4 bg-muted rounded w-3/4"></div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center space-x-2">
            {type === 'announcement' && <Bell className="h-6 w-6 text-orange-500" />}
            {type === 'discussion' && <MessageSquare className="h-6 w-6 text-blue-500" />}
            {type === 'event' && <Calendar className="h-6 w-6 text-green-500" />}
            {type === 'project' && <FileText className="h-6 w-6 text-purple-500" />}
            <span>
              {type === 'announcement' && 'Announcements'}
              {type === 'discussion' && 'Discussions'}
              {type === 'event' && 'Events'}
              {type === 'project' && 'Projects'}
            </span>
          </h2>
          <p className="text-muted-foreground">
            {type === 'announcement' && 'Official club announcements and updates'}
            {type === 'discussion' && 'Open discussions and conversations'}
            {type === 'event' && 'Event planning and coordination'}
            {type === 'project' && 'Project collaboration and updates'}
          </p>
        </div>

        {canPost() && (
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                New {type === 'announcement' ? 'Announcement' : 'Post'}
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>
                  Create New {type === 'announcement' ? 'Announcement' : 'Post'}
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <Textarea
                  placeholder={`Write your ${type === 'announcement' ? 'announcement' : 'post'}...`}
                  value={newPost}
                  onChange={(e) => setNewPost(e.target.value)}
                  rows={6}
                  className="resize-none"
                />
                <div className="flex justify-end space-x-2">
                  <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                    Cancel
                  </Button>
                  <Button onClick={createPost} disabled={!newPost.trim()}>
                    <Send className="h-4 w-4 mr-2" />
                    Post
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Posts */}
      <div className="space-y-4">
        {posts.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <MessageSquare className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-semibold mb-2">No posts yet</h3>
              <p className="text-muted-foreground mb-4">
                {type === 'announcement' && 'No announcements have been posted yet.'}
                {type === 'discussion' && 'Start the first discussion in this club!'}
                {type === 'event' && 'No events have been created yet.'}
                {type === 'project' && 'No projects have been started yet.'}
              </p>
              {canPost() && (
                <Button onClick={() => setShowCreateDialog(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Create First Post
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          posts.map((post) => (
            <Card key={post.id} className={`${post.pinned ? 'border-orange-200 bg-orange-50/50' : ''}`}>
              <CardContent className="p-6">
                {/* Post Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <ClickableAvatar
                      src={post.profiles?.avatar_url}
                      name={post.profiles?.full_name || post.profiles?.username}
                      className="h-10 w-10"
                      enableViewer={true}
                    />
                    <div>
                      <div className="flex items-center space-x-2">
                        <p className="font-semibold">
                          {post.profiles?.full_name || post.profiles?.username || 'Unknown User'}
                        </p>
                        {post.is_announcement && (
                          <Badge variant="secondary" className="text-xs">
                            <Bell className="h-3 w-3 mr-1" />
                            Announcement
                          </Badge>
                        )}
                        {post.pinned && (
                          <Badge className="bg-orange-500 text-white text-xs">
                            <Pin className="h-3 w-3 mr-1" />
                            Pinned
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {getTimeAgo(post.created_at)}
                      </p>
                    </div>
                  </div>
                  
                  <Button variant="ghost" size="sm">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </div>

                {/* Post Content */}
                <div className="mb-4">
                  {post.title && (
                    <h3 className="font-semibold mb-2">{post.title}</h3>
                  )}
                  <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">
                    {post.content}
                  </p>
                  {post.image_url && (
                    <img 
                      src={post.image_url} 
                      alt="Post attachment"
                      className="mt-3 rounded-lg max-w-full h-auto"
                    />
                  )}
                </div>

                {/* Post Actions */}
                <div className="flex items-center justify-between pt-4 border-t">
                  <div className="flex items-center space-x-4">
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => likePost(post.id)}
                      className="text-muted-foreground hover:text-primary"
                    >
                      <Heart className="h-4 w-4 mr-2" />
                      {post.likes_count} {post.likes_count === 1 ? 'like' : 'likes'}
                    </Button>
                    <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary">
                      <Reply className="h-4 w-4 mr-2" />
                      Reply
                    </Button>
                  </div>
                  
                  <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                    <MessageSquare className="h-4 w-4" />
                    <span>{post.comments_count} {post.comments_count === 1 ? 'comment' : 'comments'}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};
