import { useState, useEffect } from 'react';
import { Layout } from '@/components/ui/layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { useTrialStatus } from '@/hooks/useTrialStatus';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { 
  MessageSquare,
  Heart,
  Users,
  Plus,
  Shield,
  Crown,
  TrendingUp,
  Clock,
  Send,
  Eye,
  EyeOff,
  Star,
  Angry
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface ForumThread {
  id: string;
  content: string;
  category: string;
  replies_count: number;
  is_featured: boolean;
  created_at: string;
}

interface AnonymousReply {
  id: string;
  post_id: string;
  content: string;
  is_revealed: boolean;
  created_at: string;
  profiles?: {
    full_name: string;
    username: string;
    avatar_url: string;
  };
}

const CATEGORIES = [
  { value: 'general', label: 'General Discussion', icon: MessageSquare },
  { value: 'confession', label: 'Anonymous Confessions', icon: Shield },
  { value: 'question', label: 'Questions & Help', icon: MessageSquare },
  { value: 'rant', label: 'Rants & Venting', icon: Angry },
  { value: 'academic', label: 'Academic Discussion', icon: Users },
  { value: 'social', label: 'Social & Events', icon: Heart },
];

export const CampusWall = () => {
  const { user } = useAuth();
  const trialStatus = useTrialStatus();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [threads, setThreads] = useState<ForumThread[]>([]);
  const [replies, setReplies] = useState<{ [key: string]: AnonymousReply[] }>({});
  const [loading, setLoading] = useState(true);
  const [sortLoading, setSortLoading] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('recent');
  const [activeTab, setActiveTab] = useState<string>('recent');
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [selectedThread, setSelectedThread] = useState<string | null>(null);
  const [loadingReplies, setLoadingReplies] = useState<{ [key: string]: boolean }>({});
  
  // New thread form
  const [newThread, setNewThread] = useState({
    content: '',
    category: 'general'
  });

  // Reply form
  const [replyContent, setReplyContent] = useState('');
  const [isReplyRevealed, setIsReplyRevealed] = useState(false);
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);

  useEffect(() => {
    fetchThreads();
  }, [selectedCategory, sortBy]);

  // Fix reply counts on first load
  useEffect(() => {
    if (user) {
      fixAllReplyCounts();
    }
  }, [user]);

  // Auto-fetch replies for visible threads with throttling
  useEffect(() => {
    if (threads.length > 0) {
      const timeoutId = setTimeout(() => {
        const threadsToFetch = threads.slice(0, 3);
        threadsToFetch.forEach(thread => {
          if (!replies[thread.id]) {
            fetchReplies(thread.id);
          }
        });
      }, 1000); // Throttle reply fetching to 1 second
      
      return () => clearTimeout(timeoutId);
    }
  }, [threads]);



  const fetchThreads = async () => {
    if (!loading) {
      setSortLoading(true);
    }
    
    try {
      console.log(`🔍 Fetching threads - Category: ${selectedCategory}, Sort: ${sortBy}`);
      
      let query = supabase
        .from('anonymous_posts')
        .select('*');

      if (selectedCategory !== 'all') {
        query = query.eq('category', selectedCategory);
      }

      if (sortBy === 'recent') {
        query = query.order('created_at', { ascending: false });
      } else if (sortBy === 'popular') {
        // Enhanced popular sorting - order by replies count, then by creation date for ties
        query = query.order('replies_count', { ascending: false }).order('created_at', { ascending: false });
      } else if (sortBy === 'featured') {
        query = query.eq('is_featured', true).order('created_at', { ascending: false });
      }

      const { data, error } = await query.limit(100);

      if (error) throw error;
      
      console.log(`📊 Fetched ${data?.length || 0} threads for sort "${sortBy}":`, data);
      
      // If featured sorting returns no results, provide user feedback
      if (sortBy === 'featured' && (!data || data.length === 0)) {
        console.log('⭐ No featured threads found');
        toast({
          title: "No Featured Discussions",
          description: "There are currently no featured discussions. Check back later!",
          variant: "default"
        });
      }
      
      // If popular sorting returns no results or all have 0 replies, provide user feedback
      if (sortBy === 'popular' && data && data.length > 0) {
        const hasPopularPosts = data.some(thread => thread.replies_count > 0);
        if (!hasPopularPosts) {
          console.log('🔥 No posts with replies found for popular sorting');
          toast({
            title: "No Popular Discussions Yet",
            description: "Start engaging with discussions to see popular topics here!",
            variant: "default"
          });
        }
      }
      
      setThreads(data || []);
    } catch (error) {
      console.error('❌ Error fetching threads:', error);
      toast({
        title: "Error",
        description: "Failed to load discussions. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
      setSortLoading(false);
    }
  };

  const fetchReplies = async (threadId: string) => {
    setLoadingReplies(prev => ({ ...prev, [threadId]: true }));
    
    try {
      // First, fetch the replies without the join
      const { data: repliesData, error: repliesError } = await supabase
        .from('anonymous_replies')
        .select('*')
        .eq('post_id', threadId)
        .order('created_at', { ascending: true });

      if (repliesError) throw repliesError;
      
      if (repliesData && repliesData.length > 0) {
        // Get unique user IDs from replies that are revealed
        const revealedUserIds = [...new Set(
          repliesData
            .filter(reply => reply.is_revealed)
            .map(reply => reply.user_id)
        )];

        // Fetch profiles for revealed users only
        let profilesData = {};
        if (revealedUserIds.length > 0) {
          const { data: profiles, error: profilesError } = await supabase
            .from('profiles')
            .select('id, full_name, username, avatar_url')
            .in('id', revealedUserIds);

          if (!profilesError && profiles) {
            profilesData = profiles.reduce((acc, profile) => {
              acc[profile.id] = profile;
              return acc;
            }, {});
          }
        }

        // Combine replies with profile data
        const repliesWithProfiles = repliesData.map(reply => ({
          ...reply,
          profiles: reply.is_revealed ? profilesData[reply.user_id] : null
        }));

        setReplies(prev => ({ ...prev, [threadId]: repliesWithProfiles as unknown as AnonymousReply[] }));
        console.log(`Fetched ${repliesData.length} replies for thread ${threadId}:`, repliesWithProfiles);
      } else {
        setReplies(prev => ({ ...prev, [threadId]: [] }));
      }
    } catch (error) {
      console.error('Error fetching replies:', error);
      toast({
        title: "Error",
        description: "Failed to load replies. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoadingReplies(prev => ({ ...prev, [threadId]: false }));
    }
  };

  const createThread = async () => {
    if (!user || !newThread.content.trim()) return;
    
    if (trialStatus.needsVerification) {
      toast({
        title: "Trial Period Ended",
        description: "Your 30-day trial has ended. Please verify your student status to continue posting.",
        variant: "destructive"
      });
      return;
    }

    try {
      const { error } = await supabase
        .from('anonymous_posts')
        .insert({
          user_id: user.id,
          content: newThread.content.trim(),
          category: newThread.category
        });

      if (error) throw error;

      toast({
        title: "Thread created!",
        description: "Your anonymous discussion thread has been posted."
      });

      setNewThread({ content: '', category: 'general' });
      setShowCreateDialog(false);
      fetchThreads();
    } catch (error) {
      console.error('Error creating thread:', error);
      toast({
        title: "Error",
        description: "Failed to create thread. Please try again.",
        variant: "destructive"
      });
    }
  };

  const addReply = async (threadId: string) => {
    if (!user || !replyContent.trim() || isSubmittingReply) return;
    
    if (trialStatus.needsVerification) {
      toast({
        title: "Trial Period Ended",
        description: "Your 30-day trial has ended. Please verify your student status to continue replying.",
        variant: "destructive"
      });
      return;
    }

    setIsSubmittingReply(true);
    
    try {
      const { error } = await supabase
        .from('anonymous_replies')
        .insert({
          post_id: threadId,
          user_id: user.id,
          content: replyContent.trim(),
          is_revealed: isReplyRevealed
        });

      if (error) throw error;

      setReplyContent('');
      setIsReplyRevealed(false);
      
      // Update replies count for the thread
      await updateThreadRepliesCount(threadId);
      
      fetchReplies(threadId);
      fetchThreads();
    } catch (error) {
      console.error('Error adding reply:', error);
      toast({
        title: "Error",
        description: "Failed to add reply. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSubmittingReply(false);
    }
  };

  const updateThreadRepliesCount = async (threadId: string) => {
    try {
      // Get actual count of replies for this thread
      const { count, error } = await supabase
        .from('anonymous_replies')
        .select('*', { count: 'exact', head: true })
        .eq('post_id', threadId);

      if (error) throw error;

      // Update the thread with actual count
      const { error: updateError } = await supabase
        .from('anonymous_posts')
        .update({ replies_count: count || 0 })
        .eq('id', threadId);

      if (updateError) throw updateError;
      
      console.log(`✅ Updated replies count for thread ${threadId}: ${count || 0}`);
    } catch (error) {
      console.error('❌ Error updating replies count:', error);
    }
  };

  const fixAllReplyCounts = async () => {
    try {
      console.log('🔧 Fixing all reply counts...');
      
      // Get all threads
      const { data: threads, error } = await supabase
        .from('anonymous_posts')
        .select('id');

      if (error) throw error;

      if (threads && threads.length > 0) {
        // Update each thread's reply count
        const updatePromises = threads.map(thread => updateThreadRepliesCount(thread.id));
        await Promise.all(updatePromises);
        console.log(`✅ Fixed reply counts for ${threads.length} threads`);
      }
    } catch (error) {
      console.error('❌ Error fixing reply counts:', error);
    }
  };

  const createSampleFeaturedPost = async () => {
    if (!user) return;
    
    try {
      console.log('🌟 Creating sample featured post...');
      
      const { error } = await supabase
        .from('anonymous_posts')
        .insert({
          user_id: user.id,
          content: "🔥 Welcome to Campus Wall! This is a featured discussion where students can share thoughts anonymously. What's on your mind today?",
          category: 'general',
          is_featured: true,
          replies_count: 0
        });

      if (error) throw error;
      
      console.log('✅ Sample featured post created');
      toast({
        title: "Featured Post Created",
        description: "A sample featured post has been created.",
        variant: "default"
      });
      
      fetchThreads();
    } catch (error) {
      console.error('❌ Error creating sample featured post:', error);
    }
  };

  const getCategoryIcon = (category: string) => {
    const cat = CATEGORIES.find(c => c.value === category);
    return cat ? cat.icon : MessageSquare;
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

  const renderThread = (thread: ForumThread) => {
    const CategoryIcon = getCategoryIcon(thread.category);
    const threadReplies = replies[thread.id] || [];
    const isExpanded = selectedThread === thread.id;

    return (
      <Card key={thread.id} className="thread-card mb-6 transition-all duration-300 hover:shadow-lg border-l-4 border-l-primary/20 hover:border-l-primary/50">
        <CardHeader className="pb-3 sm:pb-4">
          <div className="flex items-start justify-between">
            <div className="flex items-start space-x-2 sm:space-x-4 flex-1">
              <div className="relative">
                <div className="h-8 w-8 sm:h-12 sm:w-12 rounded-full bg-gradient-to-br from-primary/60 via-primary to-primary/80 flex items-center justify-center shadow-md">
                  <Shield className="h-4 w-4 sm:h-6 sm:w-6 text-primary-foreground" />
                </div>
                <div className="absolute -top-1 -right-1 h-3 w-3 sm:h-4 sm:w-4 rounded-full bg-primary border-2 border-background animate-pulse"></div>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center flex-wrap gap-1 sm:gap-2 mb-2 sm:mb-3">
                  <Badge variant="secondary" className="text-xs font-medium px-2 sm:px-3 py-1 rounded-full">
                    <CategoryIcon className="h-3 w-3 mr-1 sm:mr-1.5" />
                    {CATEGORIES.find(c => c.value === thread.category)?.label}
                  </Badge>
                  {thread.is_featured && (
                    <Badge className="text-xs bg-gradient-to-r from-primary to-primary/70 text-primary-foreground font-medium px-2 sm:px-3 py-1 rounded-full">
                      <Crown className="h-3 w-3 mr-1 sm:mr-1.5" />
                      Featured
                    </Badge>
                  )}
                  <Badge variant="outline" className="text-xs text-muted-foreground">
                    {getTimeAgo(thread.created_at)}
                  </Badge>
                </div>
                <div className="space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                    <p className="text-xs sm:text-sm font-medium text-muted-foreground">Anonymous Student</p>
                    {thread.replies_count > 0 && (
                      <div className="flex items-center space-x-1 text-xs text-primary">
                        <MessageSquare className="h-3 w-3" />
                        <span>{thread.replies_count} replies</span>
                      </div>
                    )}
                  </div>
                  <p className="text-sm sm:text-base leading-relaxed text-foreground break-words">{thread.content}</p>
                </div>
              </div>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="pt-0">
          <div className="flex flex-col gap-3 sm:gap-4 mb-3 sm:mb-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6">
              <div className="flex items-center space-x-2 text-xs sm:text-sm text-muted-foreground">
                <MessageSquare className="h-3 w-3 sm:h-4 sm:w-4" />
                <span className="font-medium">{thread.replies_count}</span>
                <span>replies</span>
              </div>
              {thread.is_featured && (
                <div className="flex items-center space-x-2 text-xs sm:text-sm text-primary">
                  <Star className="h-3 w-3 sm:h-4 sm:w-4 fill-current" />
                  <span className="font-medium">Hot Topic</span>
                </div>
              )}
            </div>
            
            <div className="flex flex-col gap-2 sm:flex-row sm:gap-0 sm:items-center sm:justify-between">
              {thread.replies_count > 0 && (
                <div className="reply-badge flex items-center justify-center space-x-1 px-2 sm:px-3 py-1.5 sm:py-2 bg-primary/20 text-primary rounded-full text-xs sm:text-sm font-medium w-full sm:w-auto">
                  <MessageSquare className="h-3 w-3 sm:h-4 sm:w-4" />
                  <span>{thread.replies_count} replies</span>
                </div>
              )}
              
              <Button
                variant={isExpanded ? "default" : "outline"}
                size="sm"
                onClick={() => {
                  if (isExpanded) {
                    setSelectedThread(null);
                  } else {
                    setSelectedThread(thread.id);
                    if (!replies[thread.id]) {
                      fetchReplies(thread.id);
                    }
                  }
                }}
                className="transition-all duration-200 hover:scale-105 w-full sm:w-auto text-xs sm:text-sm min-h-[40px] sm:min-h-[44px]"
              >
                <MessageSquare className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                {isExpanded ? 'Hide' : 'Join'}
              </Button>
            </div>
          </div>

          {/* Quick reply preview when collapsed */}
          {!isExpanded && (
            <>
              {loadingReplies[thread.id] && (
                <div className="reply-preview mt-4 p-4 bg-muted/30 rounded-lg border border-border/30">
                  <div className="flex items-center space-x-2 mb-3">
                    <MessageSquare className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium text-muted-foreground">Loading replies...</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-muted-foreground"></div>
                    <span className="text-sm text-muted-foreground">Fetching recent replies...</span>
                  </div>
                </div>
              )}
              
              {!loadingReplies[thread.id] && threadReplies.length > 0 && (
                <div className="reply-preview mt-4 p-4 bg-muted/30 rounded-lg border border-border/30">
                  <div className="flex items-center space-x-2 mb-3">
                    <MessageSquare className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium text-muted-foreground">Recent Replies</span>
                  </div>
                  <div className="space-y-3">
                    {threadReplies.slice(0, 2).map((reply, index) => (
                      <div key={reply.id} className="reply-item flex items-start space-x-3 text-sm">
                        <div className="w-2 h-2 bg-muted-foreground/40 rounded-full mt-2 flex-shrink-0"></div>
                        <div className="flex-1 min-w-0">
                          <p className="text-muted-foreground break-words leading-relaxed">
                            {reply.content.substring(0, 80)}{reply.content.length > 80 ? '...' : ''}
                          </p>
                          <p className="text-xs text-muted-foreground mt-2">
                            {getTimeAgo(reply.created_at)} • {reply.is_revealed ? 'Revealed' : 'Anonymous'}
                          </p>
                        </div>
                      </div>
                    ))}
                    {threadReplies.length > 2 && (
                      <p className="text-xs text-muted-foreground text-center pt-2">
                        +{threadReplies.length - 2} more replies
                      </p>
                    )}
                  </div>
                </div>
              )}
              
              {!loadingReplies[thread.id] && threadReplies.length === 0 && thread.replies_count > 0 && (
                <div className="mt-4 p-4 bg-muted/20 rounded-lg border border-border/20">
                  <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                    <MessageSquare className="h-4 w-4" />
                    <span>Click "Join Discussion" to see replies</span>
                  </div>
                </div>
              )}
            </>
          )}

          {/* Discussion section with smooth animation */}
          {isExpanded && (
            <div className="mt-6 border-t border-border/50 pt-6 animate-fade-in">
              {/* Reply form */}
              <div className="mb-6 p-4 sm:p-6 bg-gradient-to-r from-muted/50 to-muted/30 rounded-xl border border-border/50">
                <div className="space-y-4">
                  <Textarea
                    placeholder="Share your thoughts on this discussion..."
                    value={replyContent}
                    onChange={(e) => setReplyContent(e.target.value)}
                    className="min-h-24 resize-none border-border/50 focus:border-primary/50 bg-background/80 text-sm"
                    rows={3}
                  />
                  <div className="flex flex-col sm:flex-row gap-3 sm:gap-0 sm:items-center sm:justify-between">
                    <Button
                      variant={isReplyRevealed ? "default" : "outline"}
                      size="sm"
                      onClick={() => setIsReplyRevealed(!isReplyRevealed)}
                      className="transition-all duration-200 w-full sm:w-auto text-sm min-h-[44px]"
                    >
                      {isReplyRevealed ? (
                        <>
                          <Eye className="h-4 w-4 mr-2" />
                          Reveal Identity
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-4 w-4 mr-2" />
                          Stay Anonymous
                        </>
                      )}
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => addReply(thread.id)}
                      disabled={!replyContent.trim()}
                      className="transition-all duration-200 hover:scale-105 disabled:hover:scale-100 w-full sm:w-auto text-sm min-h-[44px]"
                    >
                      <Send className="h-4 w-4 mr-2" />
                      Post Reply
                    </Button>
                  </div>
                </div>
              </div>

              {/* Replies list */}
              {threadReplies.length > 0 && (
                <div className="space-y-4">
                  <div className="flex items-center space-x-2 mb-4">
                    <div className="h-px bg-gradient-to-r from-transparent via-border to-transparent flex-1"></div>
                    <h4 className="text-sm font-semibold text-muted-foreground px-3 py-1 bg-muted rounded-full">
                      {threadReplies.length} {threadReplies.length === 1 ? 'Reply' : 'Replies'}
                    </h4>
                    <div className="h-px bg-gradient-to-r from-transparent via-border to-transparent flex-1"></div>
                  </div>
                  
                  <div className="space-y-4">
                    {threadReplies.map((reply, index) => (
                      <div 
                        key={reply.id} 
                        className="group p-4 bg-gradient-to-r from-muted/20 to-muted/10 rounded-xl border border-border/30 hover:border-border/60 transition-all duration-200 animate-fade-in"
                        style={{ animationDelay: `${index * 0.1}s` }}
                      >
                        <div className="flex space-x-3">
                          {reply.is_revealed && reply.profiles ? (
                            <div className="relative">
                              <Avatar className="h-10 w-10 ring-2 ring-background shadow-md">
                                <AvatarImage src={reply.profiles.avatar_url || undefined} />
                                <AvatarFallback className="bg-gradient-to-br from-primary/60 to-primary/80 text-primary-foreground font-medium">
                                  {reply.profiles.full_name?.[0] || reply.profiles.username?.[0] || 'U'}
                                </AvatarFallback>
                              </Avatar>
                              <div className="absolute -bottom-1 -right-1 h-4 w-4 rounded-full bg-primary border-2 border-background flex items-center justify-center">
                                <Eye className="h-2 w-2 text-primary-foreground" />
                              </div>
                            </div>
                          ) : (
                            <div className="relative">
                              <div className="h-10 w-10 rounded-full bg-gradient-to-br from-primary/40 via-primary/60 to-primary/80 flex items-center justify-center shadow-md">
                                <Shield className="h-5 w-5 text-primary-foreground" />
                              </div>
                              <div className="absolute -bottom-1 -right-1 h-4 w-4 rounded-full bg-muted border-2 border-background flex items-center justify-center">
                                <EyeOff className="h-2 w-2 text-primary-foreground" />
                              </div>
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center space-x-3 mb-2">
                              <p className="text-sm font-semibold">
                                {reply.is_revealed && reply.profiles 
                                  ? (reply.profiles.full_name || reply.profiles.username)
                                  : 'Anonymous Student'
                                }
                              </p>
                              <div className="flex items-center space-x-2">
                                {reply.is_revealed && (
                                  <Badge variant="outline" className="text-xs px-2 py-0.5">
                                    Revealed
                                  </Badge>
                                )}
                                <span className="text-xs text-muted-foreground">
                                  {getTimeAgo(reply.created_at)}
                                </span>
                              </div>
                            </div>
                            <p className="text-sm leading-relaxed text-foreground break-words">{reply.content}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    );
  };

  if (loading) {
    return (
      <Layout>
        <div className="container max-w-4xl mx-auto px-4 py-6">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-muted rounded w-1/4"></div>
            <div className="grid gap-6">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-32 bg-muted rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
        <div className="container max-w-5xl mx-auto px-3 sm:px-4 py-3 sm:py-8">
          {/* Header with enhanced design - Mobile optimized */}
          <div className="mb-4 sm:mb-10">
            <div className="text-center mb-4 sm:mb-8">
              <div className="inline-flex items-center justify-center p-2 sm:p-3 bg-gradient-to-br from-primary to-primary/70 rounded-xl sm:rounded-2xl shadow-lg mb-2 sm:mb-4">
                <MessageSquare className="h-5 w-5 sm:h-10 sm:w-10 text-primary-foreground" />
              </div>
              <h1 className="text-xl sm:text-3xl md:text-4xl lg:text-5xl font-bold bg-gradient-to-r from-primary via-primary/80 to-primary/60 bg-clip-text text-transparent mb-1 sm:mb-3 leading-tight">
                Connect X Forum
              </h1>
              <p className="text-xs sm:text-base lg:text-lg text-muted-foreground max-w-2xl mx-auto px-2 leading-relaxed">
                Share thoughts, seek advice, and connect with your campus community - all while staying anonymous
              </p>
            </div>
            
            <div className="flex flex-col sm:flex-row justify-center items-center gap-2 sm:gap-4">
              <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
                <DialogTrigger asChild>
                  <Button size="lg" className="w-full sm:w-auto bg-gradient-to-r from-primary to-primary/70 hover:from-primary/80 hover:to-primary/60 text-primary-foreground shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-105 text-sm sm:text-base px-4 sm:px-6 py-2 sm:py-3 min-h-[44px]">
                    <Plus className="h-4 w-4 sm:h-5 sm:w-5 mr-2" />
                    Start New Discussion
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md mx-4 w-[calc(100vw-2rem)]">
                  <DialogHeader>
                    <DialogTitle className="text-lg sm:text-xl font-semibold text-center">Start Anonymous Discussion</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 sm:space-y-6 pt-2">
                    <div>
                      <Label htmlFor="category" className="text-sm font-medium">Discussion Category</Label>
                      <Select value={newThread.category} onValueChange={(value) => setNewThread(prev => ({ ...prev, category: value }))}>
                        <SelectTrigger className="mt-1.5 min-h-[44px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {CATEGORIES.map((category) => {
                            const Icon = category.icon;
                            return (
                              <SelectItem key={category.value} value={category.value}>
                                <div className="flex items-center">
                                  <Icon className="h-4 w-4 mr-3" />
                                  <span className="text-sm">{category.label}</span>
                                </div>
                              </SelectItem>
                            );
                          })}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div>
                      <Label htmlFor="content" className="text-sm font-medium">What's on your mind?</Label>
                      <Textarea
                        id="content"
                        placeholder="Share your thoughts, ask questions, or start a meaningful discussion..."
                        value={newThread.content}
                        onChange={(e) => setNewThread(prev => ({ ...prev, content: e.target.value }))}
                        rows={4}
                        className="mt-1.5 resize-none text-sm min-h-[120px]"
                      />
                      <p className="text-xs text-muted-foreground mt-1">Your identity will remain completely anonymous</p>
                    </div>
                    
                    <div className="flex flex-col sm:flex-row justify-end gap-2 sm:gap-3 pt-2">
                      <Button variant="outline" onClick={() => setShowCreateDialog(false)} className="w-full sm:w-auto min-h-[44px]">
                        Cancel
                      </Button>
                      <Button 
                        onClick={createThread} 
                        disabled={!newThread.content.trim()}
                        className="w-full sm:w-auto bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 min-h-[44px]"
                      >
                        Start Discussion
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>

          {/* Enhanced Filters and Tabs - Mobile optimized */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-4 sm:mb-8">
            <div className="bg-card/50 backdrop-blur-sm border border-border/50 rounded-xl sm:rounded-2xl p-3 sm:p-6 shadow-sm">
              <div className="flex flex-col gap-3 sm:gap-6">
                <div className="flex-1">
                  <h3 className="text-xs sm:text-sm font-semibold text-muted-foreground mb-2 sm:mb-3">Sort Discussions</h3>
                  <TabsList className="grid w-full grid-cols-4 bg-muted/50 gap-1 p-1">
                    <TabsTrigger 
                      value="recent" 
                      onClick={() => { setSelectedCategory('all'); setSortBy('recent'); setActiveTab('recent'); }}
                      className="data-[state=active]:bg-background data-[state=active]:shadow-sm text-xs px-1 sm:px-3 py-2 sm:py-3 min-h-[40px] sm:min-h-[44px]"
                      disabled={sortLoading}
                    >
                      {sortLoading && sortBy === 'recent' ? (
                        <div className="flex items-center">
                          <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-current mr-1 sm:mr-2"></div>
                          <span className="hidden sm:inline">Recent</span>
                          <span className="sm:hidden">Now</span>
                        </div>
                      ) : (
                        <>
                          <span className="hidden sm:inline">Recent</span>
                          <span className="sm:hidden">Now</span>
                        </>
                      )}
                    </TabsTrigger>
                    <TabsTrigger 
                      value="popular" 
                      onClick={() => { setSortBy('popular'); setActiveTab('popular'); }}
                      className="data-[state=active]:bg-background data-[state=active]:shadow-sm text-xs px-1 sm:px-3 py-2 sm:py-3 min-h-[40px] sm:min-h-[44px]"
                      disabled={sortLoading}
                    >
                      {sortLoading && sortBy === 'popular' ? (
                        <div className="flex items-center">
                          <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-current mr-1 sm:mr-2"></div>
                          <span className="hidden sm:inline">Popular</span>
                          <span className="sm:hidden">Hot</span>
                        </div>
                      ) : (
                        <>
                          <TrendingUp className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-1" />
                          <span className="hidden sm:inline">Popular</span>
                          <span className="sm:hidden">Hot</span>
                        </>
                      )}
                    </TabsTrigger>
                    <TabsTrigger 
                      value="featured" 
                      onClick={() => { setSortBy('featured'); setActiveTab('featured'); }}
                      className="data-[state=active]:bg-background data-[state=active]:shadow-sm text-xs px-1 sm:px-3 py-2 sm:py-3 min-h-[40px] sm:min-h-[44px]"
                      disabled={sortLoading}
                    >
                      {sortLoading && sortBy === 'featured' ? (
                        <div className="flex items-center">
                          <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-current mr-1 sm:mr-2"></div>
                          <span className="hidden sm:inline">Featured</span>
                          <span className="sm:hidden">Top</span>
                        </div>
                      ) : (
                        <>
                          <Star className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-1" />
                          <span className="hidden sm:inline">Featured</span>
                          <span className="sm:hidden">Top</span>
                        </>
                      )}
                    </TabsTrigger>
                    <TabsTrigger 
                      value="all" 
                      onClick={() => { 
                        console.log('🔍 All button clicked - setting category to all, current sort:', sortBy);
                        setSelectedCategory('all'); 
                        setActiveTab('all');
                      }}
                      className="data-[state=active]:bg-background data-[state=active]:shadow-sm text-xs px-1 sm:px-3 py-2 sm:py-3 min-h-[40px] sm:min-h-[44px]"
                      disabled={sortLoading}
                    >
                      {sortLoading && selectedCategory === 'all' ? (
                        <div className="flex items-center">
                          <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-current mr-1 sm:mr-2"></div>
                          All
                        </div>
                      ) : (
                        'All'
                      )}
                    </TabsTrigger>
                  </TabsList>
                </div>

                <div className="w-full sm:w-64">
                  <h3 className="text-xs sm:text-sm font-semibold text-muted-foreground mb-2 sm:mb-3">Filter by Category</h3>
                  <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                    <SelectTrigger className="bg-background border-border/50 text-sm min-h-[40px] sm:min-h-[44px]">
                      <SelectValue placeholder="All Categories" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">
                        <div className="flex items-center">
                          <Users className="h-4 w-4 mr-3" />
                          <span className="text-sm">All Categories</span>
                        </div>
                      </SelectItem>
                      {CATEGORIES.map((category) => {
                        const Icon = category.icon;
                        return (
                          <SelectItem key={category.value} value={category.value}>
                            <div className="flex items-center">
                              <Icon className="h-4 w-4 mr-3" />
                              <span className="text-sm">{category.label}</span>
                            </div>
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          </Tabs>

          {/* Show trial status and verification requirements */}
          {trialStatus.needsVerification && (
            <Card className="mb-6 border-destructive/20 bg-destructive/10">
              <CardContent className="p-6">
                <div className="flex items-start space-x-4">
                  <div className="flex-shrink-0">
                    <Shield className="h-8 w-8 text-destructive" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-destructive mb-2">
                      Trial Period Ended
                    </h3>
                    <p className="text-destructive/80 mb-4">
                      Your 30-day trial has ended. Please verify your student status to continue using all features.
                    </p>
                    <Button 
                      size="sm"
                      onClick={() => navigate('/student-verification')}
                      className="bg-destructive hover:bg-destructive/90"
                    >
                      <Shield className="h-4 w-4 mr-2" />
                      Verify Student Status
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
          
          {/* Show trial status for active trial users */}
          {trialStatus.isTrialActive && !trialStatus.isVerified && trialStatus.daysRemaining <= 3 && (
            <Card className="mb-6 border-warning/20 bg-warning/10">
              <CardContent className="p-6">
                <div className="flex items-start space-x-4">
                  <div className="flex-shrink-0">
                    <Clock className="h-8 w-8 text-warning" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-warning mb-2">
                      Trial Ending Soon!
                    </h3>
                    <p className="text-warning/80 mb-4">
                      You have {trialStatus.daysRemaining} day{trialStatus.daysRemaining !== 1 ? 's' : ''} left in your trial. 
                      Verify your student status to continue using all features.
                    </p>
                    <Button 
                      size="sm"
                      variant="outline"
                      onClick={() => navigate('/student-verification')}
                      className="border-warning/20 text-warning hover:bg-warning/10"
                    >
                      <Shield className="h-4 w-4 mr-2" />
                      Verify Now
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Discussion Threads */}
          <div className="space-y-6">
            {threads.length > 0 ? (
              threads.map(renderThread)
            ) : (
              <Card className="border-dashed border-2">
                <CardContent className="text-center py-16">
                  <div className="inline-flex items-center justify-center p-4 bg-muted/50 rounded-full mb-6">
                    <MessageSquare className="h-12 w-12 text-muted-foreground" />
                  </div>
                  <h3 className="text-xl font-semibold mb-3">No discussions yet</h3>
                  <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                    Be the first to start an anonymous discussion and help build your campus community!
                  </p>
                  <Button 
                    onClick={() => setShowCreateDialog(true)}
                    size="lg"
                    className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                  >
                    <Plus className="h-5 w-5 mr-2" />
                    Start First Discussion
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
};