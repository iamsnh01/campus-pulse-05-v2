import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Comment as CommentType } from '@/types/comment';
import { useNavigate } from 'react-router-dom';
import { Layout } from '@/components/ui/layout';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ClickableAvatar } from '@/components/ui/clickable-avatar';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AdvancedFilters } from '@/components/AdvancedFilters';
import { AdvancedCommentSystem } from '@/components/AdvancedCommentSystem';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { MentionInput } from '@/components/MentionInput';
import { createMentionNotifications } from '@/utils/mentionUtils';
import { MentionDisplay } from '@/components/MentionDisplay';
import { FreshersCountdown } from '@/components/FreshersCountdown';
import { TrialBanner } from '@/components/TrialBanner';
import { OptimizedVideoPlayer } from '@/components/OptimizedVideoPlayer';

import { 
  Heart, 
  MessageCircle, 
  Share2, 
  Bookmark,
  MoreHorizontal,
  Camera,
  Video,
  RefreshCw,
  Smile,
  TrendingUp,
  Code,
  Trophy,
  Users,
  Play,
  Image as ImageIcon,
  X,
  Plus,
  MessageSquare,
  Filter,
  Trash2
} from 'lucide-react';


interface Post {
  id: string;
  user_id: string;
  content: string;
  image_url?: string;
  video_url?: string;
  media_type?: 'image' | 'video';
  created_at: string;
  likes_count: number;
  comments_count: number;
  profiles?: {
    full_name?: string;
    username?: string;
    avatar_url?: string;
    university?: string;
  };
  user_liked?: boolean;
  user_bookmarked?: boolean;
}

// Import Comment type from shared file

export const Feed = () => {
  const navigate = useNavigate();
  const [newPost, setNewPost] = useState('');
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [stories, setStories] = useState<any[]>([]);
  const [showComments, setShowComments] = useState<Record<string, boolean>>({});
  const [newComment, setNewComment] = useState<Record<string, string>>({});
  const [comments, setComments] = useState<Record<string, CommentType[]>>({});
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [uploadedVideo, setUploadedVideo] = useState<string | null>(null);
  const [isVideoUploading, setIsVideoUploading] = useState(false);
  const [videoUploadProgress, setVideoUploadProgress] = useState(0);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showCommentEmojiPicker, setShowCommentEmojiPicker] = useState<Record<string, boolean>>({});
  const [commentSubmitting, setCommentSubmitting] = useState<Record<string, boolean>>({});
  const [trendingPosts, setTrendingPosts] = useState<any[]>([]);
  const [trendingLoading, setTrendingLoading] = useState(false);
  const [suggestedUsers, setSuggestedUsers] = useState<any[]>([]);
  const [allSuggestedUsers, setAllSuggestedUsers] = useState<any[]>([]);
  const [connectingUsers, setConnectingUsers] = useState<Set<string>>(new Set());
  const [matchFilter, setMatchFilter] = useState<string>('all');
  const [postsPage, setPostsPage] = useState(0);
  const [hasMorePosts, setHasMorePosts] = useState(true);
  const [loadingMorePosts, setLoadingMorePosts] = useState(false);
  
  // Advanced filters state
  const [advancedFilters, setAdvancedFilters] = useState({
    query: '',
    university: 'any_university',
    major: 'any_major',
    batch: 'any_batch',
    skills: [] as string[],
    interests: [] as string[],
    matchType: 'all',
    minMatchScore: 0,
    status: 'all',
    hasGithub: false,
    hasLinkedin: false,
    verified: false,
    fuzzyThreshold: 0.7,
    semanticSearch: true,
    useCollaborativeFiltering: true,
    personalizedRanking: true
  });
  
  // Filter data
  const [universities, setUniversities] = useState<string[]>([]);
  const [majors, setMajors] = useState<string[]>([]);
  const [batches, setBatches] = useState<string[]>([]);
  const [availableSkills, setAvailableSkills] = useState<string[]>([]);
  const [availableInterests, setAvailableInterests] = useState<string[]>([]);
  
  const { user } = useAuth();
  const { toast } = useToast();

  // Best emoji collection for comments
  const emojiCategories = {
    reactions: {
      name: "Reactions",
      emojis: ["😀", "😃", "😄", "😁", "😆", "😅", "🤣", "😂", "🙂", "🙃", "😉", "😊", "😇", "🥰", "😍", "🤩", "😘", "😗", "😚", "😙", "😋", "😛", "😜", "🤪", "😝", "🤑", "🤗", "🤭", "🤫", "🤔", "🤐", "🤨", "😐", "😑", "😶", "😏", "😒", "🙄", "😬", "🤥", "😔", "😪", "🤤", "😴", "😷", "🤒", "🤕", "🤢", "🤮", "🤧", "🥵", "🥶", "🥴", "😵", "🤯", "🤠", "🥳", "😎", "🤓", "🧐"]
    },
    gestures: {
      name: "Gestures",
      emojis: ["👍", "👎", "👌", "🤌", "🤏", "✌️", "🤞", "🤟", "🤘", "🤙", "👈", "👉", "👆", "🖕", "👇", "☝️", "👋", "🤚", "🖐️", "✋", "🖖", "👏", "🙌", "🤲", "🤝", "🙏", "✊", "👊", "🤛", "🤜", "💪", "🦾", "🖤", "🤍", "🤎", "💜", "💙", "💚", "💛", "🧡", "❤️", "💕", "💞", "💓", "💗", "💖", "💘", "💝"]
    },
    activities: {
      name: "Activities",
      emojis: ["⚽", "🏀", "🏈", "⚾", "🥎", "🎾", "🏐", "🏉", "🥏", "🎱", "🪀", "🏓", "🏸", "🏒", "🏑", "🥍", "🏹", "🎣", "🤿", "🥊", "🥋", "🎽", "🛹", "🛷", "⛸️", "🥌", "🎿", "⛷️", "🏂", "🏋️", "🤼", "🤸", "⛹️", "🤺", "🤾", "🏌️", "🏇", "🧘", "🏃", "🚶", "🧎", "🧍", "🤳", "💃", "🕺"]
    },
    food: {
      name: "Food & Drink",
      emojis: ["🍎", "🍊", "🍋", "🍌", "🍉", "🍇", "🍓", "🫐", "🍈", "🍒", "🍑", "🥭", "🍍", "🥥", "🥝", "🍅", "🍆", "🥑", "🥦", "🥬", "🥒", "🌶️", "🫑", "🌽", "🥕", "🫒", "🧄", "🧅", "🥔", "🍠", "🥐", "🥖", "🍞", "🥨", "🥯", "🧀", "🥚", "🍳", "🧈", "🥞", "🧇", "🥓", "🥩", "🍗", "🍖", "🦴", "🌭", "🍔", "🍟", "🍕"]
    },
    nature: {
      name: "Nature",
      emojis: ["🌱", "🌿", "☘️", "🍀", "🎋", "🎍", "🌾", "🌵", "🌲", "🌳", "🌴", "🌸", "🌺", "🌻", "🌞", "🌝", "🌛", "🌜", "🌚", "🌕", "🌖", "🌗", "🌘", "🌑", "🌒", "🌓", "🌔", "🌙", "🌎", "🌍", "🌏", "🪐", "💫", "⭐", "🌟", "✨", "⚡", "☄️", "💥", "🔥", "🌪️", "🌈", "☀️", "🌤️", "⛅", "🌦️", "🌧️", "⛈️", "🌩️", "🌨️", "❄️", "☃️", "⛄", "🌬️", "💨"]
    },
    symbols: {
      name: "Symbols",
      emojis: ["❤️", "🧡", "💛", "💚", "💙", "💜", "🖤", "🤍", "🤎", "💔", "❣️", "💕", "💞", "💓", "💗", "💖", "💘", "💝", "💟", "☮️", "✝️", "☪️", "🕉️", "☸️", "✡️", "🔯", "🕎", "☯️", "☦️", "🛐", "⛎", "♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓", "🆔", "⚛️", "🉑", "☢️", "☣️", "📴", "📳", "🈶", "🈚", "🈸", "🈺", "🈷️", "✴️", "🆚", "💮", "🉐"]
    }
  };

  const addEmojiToComment = (postId: string, emoji: string) => {
    setNewComment(prev => ({
      ...prev,
      [postId]: (prev[postId] || '') + emoji
    }));
    setShowCommentEmojiPicker(prev => ({
      ...prev,
      [postId]: false
    }));
  };

  // Story handlers
  const handleCreateStory = () => {
    // TODO: Implement story creation
    console.log('Create story clicked');
  };

  const handleViewStory = (story: any) => {
    // TODO: Implement story viewing
    console.log('View story clicked:', story);
  };

  useEffect(() => {
    if (user) {
      // console.log('🔄 Feed component mounted, fetching data...');
      fetchUserProfile();
      fetchPosts();
      fetchStories();
      // Defer trending and suggested users to improve initial load
      setTimeout(() => {
        fetchTrendingPosts();
        fetchSuggestedUsers();
      }, 1000);
      fetchFilterData();
      
      // Set up real-time subscription for comments - optimized with throttling
      let commentTimeoutId: NodeJS.Timeout;
      const throttledCommentUpdate = (postId: string) => {
        clearTimeout(commentTimeoutId);
        commentTimeoutId = setTimeout(async () => {
          if (comments[postId]) {
            const { data: threadedData, error: threadedError } = await supabase
              .rpc('get_threaded_comments', { post_uuid: postId });

            if (!threadedError && threadedData) {
              let userReactions: any[] = [];
              if (user) {
                const { data: reactionsData } = await supabase
                  .rpc('get_user_comment_reactions', { p_user_id: user.id });
                userReactions = reactionsData || [];
              }

              const buildCommentTree = (comments: any[], parentId: string | null = null): CommentType[] => {
                return comments
                  .filter(comment => comment.parent_id === parentId)
                  .map(comment => ({
                    ...comment,
                    user: {
                      id: comment.user_id,
                      username: comment.user_username || 'Anonymous',
                      full_name: comment.user_full_name || 'Anonymous User',
                      avatar_url: comment.user_avatar_url || '',
                      verified: comment.user_verified || false
                    },
                    user_reactions: userReactions.find(r => r.comment_id === comment.id)?.reaction_types || [],
                    replies: buildCommentTree(comments, comment.id)
                  }));
              };

              const nestedComments = Array.isArray(threadedData) ? buildCommentTree(threadedData) : [];
              setComments(prev => ({
                ...prev,
                [postId]: nestedComments
              }));
            }
          }
        }, 2000); // Throttle comment updates to 2 seconds
      };

      const commentsSubscription = supabase
        .channel('comments_realtime')
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'comments'
          },
          (payload) => {
            const newComment = payload.new as any;
            if (newComment.post_id && comments[newComment.post_id]) {
              throttledCommentUpdate(newComment.post_id);
            }
          }
        )
        .on(
          'postgres_changes',
          {
            event: 'DELETE',
            schema: 'public',
            table: 'comments'
          },
          (payload) => {
            const deletedComment = payload.old as any;
            
            if (deletedComment.post_id && comments[deletedComment.post_id]) {
              // Remove comment from UI
              setComments(prev => ({
                ...prev,
                [deletedComment.post_id]: (prev[deletedComment.post_id] || []).filter(
                  comment => comment.id !== deletedComment.id
                )
              }));

              // Update post comment count
              setPosts(prev => prev.map(post => 
                post.id === deletedComment.post_id 
                  ? { ...post, comments_count: Math.max(0, (post.comments_count || 0) - 1) }
                  : post
              ));
            }
          }
        )
        .subscribe();
      
      // Set up real-time subscription for posts - optimized
      const postsSubscription = supabase
        .channel('posts_realtime')
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'posts'
          },
          async (payload) => {
            const newPost = payload.new as any;
            
            // Fetch the new post with user data
            const { data: postWithUser } = await supabase
              .from('posts')
              .select(`
                *,
                user:profiles!posts_user_id_fkey(
                  id,
                  username,
                  full_name,
                  avatar_url
                )
              `)
              .eq('id', newPost.id)
              .single();

            if (postWithUser && postWithUser.user && !('message' in postWithUser.user)) {
              // Add to posts list without refetching
              setPosts(prev => [postWithUser as Post, ...prev]);
            }
          }
        )
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'posts'
          },
          (payload) => {
            const updatedPost = payload.new as any;
            
            // Update post in list without refetching
            setPosts(prev => prev.map(post => 
              post.id === updatedPost.id ? { ...post, ...updatedPost } : post
            ));
          }
        )
        .subscribe();
      
      return () => {
        clearTimeout(commentTimeoutId);
        commentsSubscription.unsubscribe();
        postsSubscription.unsubscribe();
      };
    }
  }, [user]);

  // Close emoji picker when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      if (!target.closest('.emoji-picker-container')) {
        setShowCommentEmojiPicker({});
        setShowEmojiPicker(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Close emoji picker when pressing Escape key
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowEmojiPicker(false);
        setShowCommentEmojiPicker({});
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const fetchUserProfile = async () => {
    if (!user) return;
    
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();
      
    if (data) {
      setUserProfile(data);
    } else if (error && error.code === 'PGRST116') {
      // Profile not found, create one
      console.log('👤 Profile not found, creating one...');
      await createUserProfile();
    } else if (error) {
      console.error('❌ Error fetching profile:', error);
    }
  };

  const createUserProfile = async () => {
    if (!user) return;
    
    try {
      console.log('🔧 Creating profile with user metadata:', user.user_metadata);
      
      const profileData = {
        id: user.id,
        email: user.email || '',
        full_name: user.user_metadata?.full_name || 'New User',
        username: user.user_metadata?.username || `user_${user.id.substring(0, 8)}`,
        profile_pic_url: '/placeholder.svg',
        gender: 'prefer_not_to_say' as const,
        college_name: user.user_metadata?.college || user.user_metadata?.college_name || 'Unknown College',
        department: user.user_metadata?.major || user.user_metadata?.department || 'Unknown Department',
        year_of_study: parseInt(user.user_metadata?.batch || user.user_metadata?.year_of_study || '1') || 1,
        verified: false,
        status: 'available' as const,
        theme_skin: 'minimal' as const,
        badges: [],
        profile_views: 0,
        // Legacy fields for compatibility
        university: user.user_metadata?.college || user.user_metadata?.college_name || 'Unknown College',
        major: user.user_metadata?.major || user.user_metadata?.department || 'Unknown Department',
        batch: user.user_metadata?.batch || '1'
      };
      
      console.log('📋 Profile data to insert:', profileData);
      
      const { data, error } = await supabase
        .from('profiles')
        .insert(profileData)
        .select()
        .single();
      
      if (error) {
        console.error('❌ Error creating profile:', error);
        toast({
          title: "Profile Creation Failed",
          description: `Unable to create user profile: ${error.message}`,
          variant: "destructive"
        });
      } else {
        console.log('✅ Profile created successfully:', data);
        setUserProfile(data);
        toast({
          title: "Profile Created",
          description: "Your profile has been created successfully!",
        });
      }
    } catch (err) {
      console.error('❌ Unexpected error creating profile:', err);
      toast({
        title: "Profile Creation Failed",
        description: "An unexpected error occurred while creating your profile.",
        variant: "destructive"
      });
    }
  };

  const fetchStories = async () => {
    const { data } = await supabase
      .from('stories')
      .select(`
        *,
        profiles(full_name, username, avatar_url)
      `)
      .gte('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false });

    if (data) {
      // Add user's story option at the beginning
      const userStory = {
        id: 'add-story',
        user: 'Your Story',
        avatar: userProfile?.avatar_url || undefined,
        hasStory: false,
        isYours: true
      };
      setStories([userStory, ...data]);
    }
  };

  const fetchTrendingPosts = async () => {
    setTrendingLoading(true);
    try {
      console.log('🔍 Fetching trending posts...');
      
      // Use direct database method for trending posts
      await fetchTrendingPostsFallback();
      
    } catch (error) {
      console.log('❌ Error fetching trending posts:', error);
      setTrendingPosts([]);
    } finally {
      setTrendingLoading(false);
    }
  };

  const fetchTrendingPostsFallback = async () => {
    try {
      console.log('🔄 Fetching trending posts from database...');
      const sinceDate = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

      const { data: posts, error: postsError } = await supabase
        .from('posts')
        .select(`
          id,
          content,
          created_at,
          image_url,
          user_id,
          likes_count,
          comments_count
        `)
        .gte('created_at', sinceDate)
        .order('created_at', { ascending: false })
        .limit(50);

      if (postsError) {
        console.error('❌ Error fetching posts:', postsError);
        setTrendingPosts([]);
        return;
      }

      if (!posts || posts.length === 0) {
        console.log('📭 No posts found for trending calculation');
        setTrendingPosts([]);
        return;
      }

      // Fetch user profiles for all posts
      const userIds = [...new Set(posts.map(post => post.user_id))];
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, username, full_name, avatar_url')
        .in('id', userIds);

      if (profilesError) {
        console.error('❌ Error fetching profiles:', profilesError);
        setTrendingPosts([]);
        return;
      }

      const profileMap = new Map();
      (profiles as Array<{id: string, username: string, full_name: string, avatar_url: string}>).forEach(profile => {
        profileMap.set(profile.id, profile);
      });

      // Calculate trending scores
      const scoredPosts = posts.map(post => {
        const profile = profileMap.get(post.user_id);
        const likes = post.likes_count || 0;
        const comments = post.comments_count || 0;
        const postAge = (Date.now() - new Date(post.created_at).getTime()) / (1000 * 60 * 60); // hours

        const engagementScore = likes * 3 + comments * 2;
        const recencyBonus = Math.max(0, 24 - postAge) * 0.5; // Reduced time window to 24 hours
        const contentBonus = post.content.length > 100 ? 1 : 0; // Reduced content bonus
        const mediaBonus = post.image_url ? 0.5 : 0; // Reduced media bonus
        const totalScore = engagementScore + recencyBonus + contentBonus + mediaBonus;

        return {
          id: post.id,
          content: post.content,
          created_at: post.created_at,
          image_url: post.image_url,
          user_id: post.user_id,
          likes_count: likes,
          comments_count: comments,
          score: Math.round(totalScore * 100) / 100,
          profiles: profile || {
            full_name: 'Anonymous User',
            username: `user_${post.user_id.slice(0, 8)}`,
            avatar_url: ''
          }
        };
      });

      // Sort by score and take top 5
      const topPosts = scoredPosts
        .sort((a, b) => b.score - a.score)
        .slice(0, 5);

      console.log('📊 Top 5 trending posts calculated:', topPosts.length);
      setTrendingPosts(topPosts);
    } catch (error) {
      console.error('❌ Error in trending posts:', error);
      setTrendingPosts([]);
    }
  };

  const fetchSuggestedUsers = async () => {
    if (!user) return;
    
    try {
      // Fetch suggestions from RPC
      const { data: suggestionsData } = await supabase.rpc('get_profile_suggestions', {
        user_id: user.id,
        limit_count: 50 // Fetch more users since we'll filter out many
      });

      if (suggestionsData) {
        // Filter out users based on connection status
        const filteredSuggestions = await filterByConnectionStatus(suggestionsData);
        setAllSuggestedUsers(filteredSuggestions);
        filterSuggestedUsers(filteredSuggestions, matchFilter);
      }
    } catch (error) {
        // Silent error - don't spam console
      }
  };

  const fetchFilterData = async () => {
    if (!user) return;

    try {
      const { data } = await supabase
        .from('profiles')
        .select('university, major, batch, skills, interests')
        .neq('id', user.id);

      if (data) {
        const uniqueUniversities = [...new Set(data.map(p => p.university).filter(Boolean).filter(u => u && u.trim().length > 0))];
        const uniqueMajors = [...new Set(data.map(p => p.major).filter(Boolean).filter(m => m && m.trim().length > 0))];
        const uniqueBatches = [...new Set(data.map(p => p.batch).filter(Boolean).filter(b => b && b.trim().length > 0))];
        const allSkills = [...new Set(data.flatMap(p => p.skills || []).filter(s => s && s.trim().length > 0))];
        const allInterests = [...new Set(data.flatMap(p => p.interests || []).filter(i => i && i.trim().length > 0))];

        setUniversities(uniqueUniversities);
        setMajors(uniqueMajors);
        setBatches(uniqueBatches);
        setAvailableSkills(allSkills);
        setAvailableInterests(allInterests);
      }
    } catch (error) {
      console.error('Error fetching filter data:', error);
    }
  };

  const filterByConnectionStatus = async (users: any[]) => {
    if (!user || users.length === 0) return users;

    const userIds = users.map(u => u.id);

    try {
      // Get all connection requests involving current user and suggested users
      const { data: connectionRequests } = await supabase
        .from('connection_requests')
        .select('sender_id, receiver_id, status')
        .or(`and(sender_id.eq.${user.id},receiver_id.in.(${userIds.join(',')})),and(receiver_id.eq.${user.id},sender_id.in.(${userIds.join(',')}))`);

      // Get existing connections (followers table)
      const { data: existingConnections } = await supabase
        .from('followers')
        .select('follower_id, following_id')
        .or(`and(follower_id.eq.${user.id},following_id.in.(${userIds.join(',')})),and(following_id.eq.${user.id},follower_id.in.(${userIds.join(',')}))`);

      // Create sets for quick lookup
      const connectedUserIds = new Set();
      const pendingRequestUserIds = new Set();
      const acceptedRequestUserIds = new Set();
      const rejectedRequestUserIds = new Set();

      // Process existing connections
      (existingConnections || []).forEach((conn: any) => {
        if (conn.follower_id === user.id) {
          connectedUserIds.add(conn.following_id);
        } else if (conn.following_id === user.id) {
          connectedUserIds.add(conn.follower_id);
        }
      });

      // Process connection requests
      (connectionRequests || []).forEach((req: any) => {
        const otherUserId = req.sender_id === user.id ? req.receiver_id : req.sender_id;
        
        switch (req.status) {
          case 'pending':
            pendingRequestUserIds.add(otherUserId);
            break;
          case 'accepted':
            acceptedRequestUserIds.add(otherUserId);
            break;
          case 'rejected':
            rejectedRequestUserIds.add(otherUserId);
            break;
        }
      });

      // Filter users based on connection status AND college
      const filteredUsers = users.filter(suggestedUser => {
        // Don't suggest if already connected
        if (connectedUserIds.has(suggestedUser.id)) return false;
        
        // Don't suggest if there's a pending request
        if (pendingRequestUserIds.has(suggestedUser.id)) return false;
        
        // Don't suggest if request was accepted (same as connected)
        if (acceptedRequestUserIds.has(suggestedUser.id)) return false;
        
        // Only suggest users from the same college
        if (userProfile?.college_name && suggestedUser.college_name) {
          if (userProfile.college_name !== suggestedUser.college_name) return false;
        }
        
        // Include users with no prior interaction OR users who were rejected (for second chances)
        return true; // If none of the above conditions matched, include the user
      });

      return filteredUsers;
    } catch (error) {
      // Silent error - return original users if filtering fails
      return users;
    }
  };

  const filterSuggestedUsers = (users: any[], filter: string) => {
    let filteredUsers = users;

    // Apply match score filter
    switch (filter) {
      case '0-20':
        filteredUsers = users.filter(user => user.match_score >= 0 && user.match_score <= 20);
        break;
      case '21-40':
        filteredUsers = users.filter(user => user.match_score >= 21 && user.match_score <= 40);
        break;
      case '41-60':
        filteredUsers = users.filter(user => user.match_score >= 41 && user.match_score <= 60);
        break;
      case '61-80':
        filteredUsers = users.filter(user => user.match_score >= 61 && user.match_score <= 80);
        break;
      case '81-100':
        filteredUsers = users.filter(user => user.match_score >= 81 && user.match_score <= 100);
        break;
      case 'high-match':
        filteredUsers = users.filter(user => user.match_score >= 70);
        break;
      case 'perfect-match':
        filteredUsers = users.filter(user => user.match_score >= 90);
        break;
      case 'all':
      default:
        filteredUsers = users;
        break;
    }

    // Apply advanced filters
    if (advancedFilters.university && advancedFilters.university !== 'any_university') {
      filteredUsers = filteredUsers.filter(user => user.university === advancedFilters.university);
    }

    if (advancedFilters.major && advancedFilters.major !== 'any_major') {
      filteredUsers = filteredUsers.filter(user => user.major === advancedFilters.major);
    }

    if (advancedFilters.batch && advancedFilters.batch !== 'any_batch') {
      filteredUsers = filteredUsers.filter(user => user.batch === advancedFilters.batch);
    }

    if (advancedFilters.skills.length > 0) {
      filteredUsers = filteredUsers.filter(user => {
        const userSkills = user.skills || [];
        return advancedFilters.skills.some(requiredSkill =>
          userSkills.some((userSkill: string) =>
            userSkill.toLowerCase().includes(requiredSkill.toLowerCase())
          )
        );
      });
    }

    if (advancedFilters.interests.length > 0) {
      filteredUsers = filteredUsers.filter(user => {
        const userInterests = user.interests || [];
        return advancedFilters.interests.some(requiredInterest =>
          userInterests.some((userInterest: string) =>
            userInterest.toLowerCase().includes(requiredInterest.toLowerCase())
          )
        );
      });
    }

    if (advancedFilters.query) {
      const searchQuery = advancedFilters.query.toLowerCase();
      filteredUsers = filteredUsers.filter(user =>
        user.full_name?.toLowerCase().includes(searchQuery) ||
        user.username?.toLowerCase().includes(searchQuery) ||
        user.bio?.toLowerCase().includes(searchQuery) ||
        (user.skills || []).some((skill: string) => skill.toLowerCase().includes(searchQuery)) ||
        (user.interests || []).some((interest: string) => interest.toLowerCase().includes(searchQuery))
      );
    }

    // Sort by match score descending
    filteredUsers.sort((a, b) => (b.match_score || 0) - (a.match_score || 0));
    
    // Limit to display maximum 6 users in sidebar
    setSuggestedUsers(filteredUsers.slice(0, 6));
  };

  const handleMatchFilterChange = (value: string) => {
    setMatchFilter(value);
    filterSuggestedUsers(allSuggestedUsers, value);
  };

  const getFilterDisplayName = (filter: string) => {
    switch (filter) {
      case '0-20': return 'Low Match (0-20%)';
      case '21-40': return 'Fair Match (21-40%)';
      case '41-60': return 'Good Match (41-60%)';
      case '61-80': return 'Great Match (61-80%)';
      case '81-100': return 'Excellent Match (81-100%)';
      case 'high-match': return 'High Match (70-100%)';
      case 'perfect-match': return 'Perfect Match (90-100%)';
      default: return 'All Matches';
    }
  };

  const getMatchCount = (filter: string) => {
    switch (filter) {
      case '0-20':
        return allSuggestedUsers.filter(user => user.match_score >= 0 && user.match_score <= 20).length;
      case '21-40':
        return allSuggestedUsers.filter(user => user.match_score >= 21 && user.match_score <= 40).length;
      case '41-60':
        return allSuggestedUsers.filter(user => user.match_score >= 41 && user.match_score <= 60).length;
      case '61-80':
        return allSuggestedUsers.filter(user => user.match_score >= 61 && user.match_score <= 80).length;
      case '81-100':
        return allSuggestedUsers.filter(user => user.match_score >= 81 && user.match_score <= 100).length;
      case 'high-match':
        return allSuggestedUsers.filter(user => user.match_score >= 70).length;
      case 'perfect-match':
        return allSuggestedUsers.filter(user => user.match_score >= 90).length;
      case 'all':
      default:
        return allSuggestedUsers.length;
    }
  };

  // Add useEffect to refilter when filter changes
  useEffect(() => {
    if (allSuggestedUsers.length > 0) {
      filterSuggestedUsers(allSuggestedUsers, matchFilter);
    }
  }, [matchFilter, allSuggestedUsers, advancedFilters]);

  // Refresh suggestions when connection status might have changed
  const refreshSuggestions = () => {
    fetchSuggestedUsers();
  };

  const sendConnectionRequest = async (receiverId: string) => {
    if (!user) return;

    // Add to connecting users set
    setConnectingUsers(prev => new Set(prev).add(receiverId));

    try {
      // Check if request already exists
      const { data: existingRequest } = await supabase
        .from('connection_requests')
        .select('id, status')
        .eq('sender_id', user.id)
        .eq('receiver_id', receiverId)
        .single();

      if (existingRequest) {
        if (existingRequest.status === 'pending') {
          toast({
            title: "Request Already Sent",
            description: "Your connection request is pending approval"
          });
          return;
        } else if (existingRequest.status === 'accepted') {
          toast({
            title: "Already Connected",
            description: "You're already connected with this user"
          });
          return;
        }
      }

      // Check if already connected
      const { data: connection } = await supabase
        .from('followers')
        .select('id')
        .eq('follower_id', user.id)
        .eq('following_id', receiverId)
        .single();

      if (connection) {
        toast({
          title: "Already Connected",
          description: "You're already connected with this user"
        });
        return;
      }

      // Create connection request
      const { error: requestError } = await supabase
        .from('connection_requests')
        .insert({ 
          sender_id: user.id, 
          receiver_id: receiverId,
          status: 'pending'
        });

      if (requestError) throw requestError;

      // Get current user's profile for notification
      const { data: currentUserProfile } = await supabase
        .from('profiles')
        .select('full_name, username')
        .eq('id', user.id)
        .single();

      const senderName = currentUserProfile?.full_name || currentUserProfile?.username || 'Someone';

      // Create notification for the receiving user
      try {
        const { data: notificationData, error: notificationError } = await supabase
          .rpc('create_notification', {
            p_user_id: receiverId,
            p_type: 'follow',
            p_title: 'New Connection Request',
            p_message: `${senderName} wants to connect with you`,
            p_related_user_id: user.id
          });

        if (notificationError) {
          console.error('Failed to create notification:', notificationError);
          // Try alternative method - direct insert
          const { error: directError } = await supabase
            .from('notifications')
            .insert({
              user_id: receiverId,
              type: 'follow',
              title: 'New Connection Request',
              message: `${senderName} wants to connect with you`,
              related_user_id: user.id
            });
          
          if (directError) {
            console.error('Direct notification insert also failed:', directError);
          } else {
            console.log('Notification created via direct insert');
          }
        } else {
          console.log('Notification created successfully:', notificationData);
        }
      } catch (notificationErr) {
        console.error('Notification creation error:', notificationErr);
      }

      toast({
        title: "Request Sent",
        description: "Connection request sent successfully!"
      });

      // Remove the user from suggestions immediately
      setSuggestedUsers(prev => prev.filter(u => u.id !== receiverId));
      setAllSuggestedUsers(prev => prev.filter(u => u.id !== receiverId));

      // Optionally refresh suggestions to get new users
      // Uncomment if you want to fetch new suggestions immediately
      // setTimeout(() => fetchSuggestedUsers(), 1000);
      
    } catch (error) {
      // Silent error - show user-friendly message only
      toast({
        title: "Error",
        description: "Failed to send connection request. Please try again.",
        variant: "destructive"
      });
    } finally {
      // Remove from connecting users set
      setConnectingUsers(prev => {
        const newSet = new Set(prev);
        newSet.delete(receiverId);
        return newSet;
      });
    }
  };

  const fetchPosts = async (page = 0, append = false) => {
    try {
      if (!append) {
        setLoading(true);
      } else {
        setLoadingMorePosts(true);
      }
      
      if (!user) return;
      
      const postsPerPage = 5; // Load only 5 posts at a time
      const from = page * postsPerPage;
      const to = from + postsPerPage - 1;
      
      // Fetch posts with pagination
      const { data: postsData, error: postsError } = await supabase
        .from('posts')
        .select('*')
        .order('created_at', { ascending: false })
        .range(from, to);

      if (postsData && postsData.length > 0) {
        // Get unique user IDs from posts
        const userIds = [...new Set(postsData.map(post => post.user_id))];
        
        // Batch all queries
        const [profilesResponse, likesResponse, bookmarksResponse] = await Promise.all([
          supabase
            .from('profiles')
            .select('id, full_name, username, avatar_url, university')
            .in('id', userIds),
          supabase
            .from('likes')
            .select('post_id')
            .eq('user_id', user.id)
            .in('post_id', postsData.map(p => p.id)),
          supabase
            .from('bookmarks')
            .select('post_id')
            .eq('user_id', user.id)
            .in('post_id', postsData.map(p => p.id))
        ]);

        // Create sets for quick lookup
        const likedPostIds = new Set(likesResponse.data?.map(like => like.post_id) || []);
        const bookmarkedPostIds = new Set(bookmarksResponse.data?.map(bookmark => bookmark.post_id) || []);

        // Create a map of user profiles
        const profileMap = new Map();
        (profilesResponse.data || []).forEach(profile => {
          profileMap.set(profile.id, profile);
        });

        // Combine posts with profile data
        const postsWithProfiles = postsData.map(post => ({
          ...post,
          media_type: (post.media_type as 'image' | 'video' | null) || null,
          profiles: profileMap.get(post.user_id) || null,
          user_liked: likedPostIds.has(post.id),
          user_bookmarked: bookmarkedPostIds.has(post.id)
        }));

        if (append) {
          setPosts(prev => [...prev, ...postsWithProfiles]);
        } else {
          setPosts(postsWithProfiles);
        }
        
        setHasMorePosts(postsData.length === postsPerPage);
        setPostsPage(page);
      } else {
        setHasMorePosts(false);
      }
    } catch (error) {
      console.error('Error fetching posts:', error);
    } finally {
      setLoading(false);
      setLoadingMorePosts(false);
    }
  };
  
  const loadMorePosts = () => {
    if (!loadingMorePosts && hasMorePosts) {
      fetchPosts(postsPage + 1, true);
    }
  };

  const fetchComments = async (postId: string) => {
    try {
      // Clear any existing comments for this post to force fresh data
      setComments(prev => ({ ...prev, [postId]: [] }));
      
      // First, get the threaded comments using the database function
      const { data: threadedData, error: threadedError } = await supabase
        .rpc('get_threaded_comments', { post_uuid: postId });

      if (threadedError) throw threadedError;

      // Get user reactions for the current user
      let userReactions: any[] = [];
      if (user) {
        const { data: reactionsData, error: reactionsError } = await supabase
          .rpc('get_user_comment_reactions', { 
            p_user_id: user.id
          });
        
        if (!reactionsError && reactionsData) {
          userReactions = reactionsData;
        }
      }

      if (!threadedData || !Array.isArray(threadedData) || threadedData.length === 0) {
        setComments(prev => ({ ...prev, [postId]: [] }));
        return;
      }

      // Transform the flat data into a nested structure
      const buildCommentTree = (comments: any[], parentId: string | null = null): CommentType[] => {
        return (comments as any[])
          .filter(comment => comment.parent_id === parentId)
          .map(comment => ({
            id: comment.id,
            post_id: comment.post_id,
            user_id: comment.user_id,
            content: comment.content,
            created_at: comment.created_at,
            parent_id: comment.parent_id,
            depth: comment.depth || 0,
            likes_count: comment.likes_count || 0,
            dislikes_count: comment.dislikes_count || 0,
            reactions_count: comment.reactions_count || 0,
            replies_count: comment.replies_count || 0,
            is_edited: comment.edited || comment.is_edited || false,
            user: comment.user || {
              id: comment.user_id,
              username: (comment as any).user_username || 'Anonymous',
              full_name: (comment as any).user_full_name || 'Anonymous User',
              avatar_url: (comment as any).user_avatar_url || '',
              verified: (comment as any).user_verified || false
            },
            user_reactions: userReactions.find(r => r.comment_id === comment.id)?.reaction_types || [],
            replies: buildCommentTree(comments, comment.id)
          }));
      };

      const nestedComments = Array.isArray(threadedData) ? buildCommentTree(threadedData) : [];

      // Debug: Log the transformed comments
      console.log('🔍 Transformed comments:', nestedComments);
      console.log('🔍 Sample comment user data:', nestedComments[0]?.user);
      console.log('🔍 Raw threaded data sample:', threadedData[0]);
      console.log('🔍 User data fields check:', threadedData[0] ? {
        user_username: (threadedData[0] as any)?.user_username,
        user_full_name: (threadedData[0] as any)?.user_full_name,
        user_avatar_url: (threadedData[0] as any)?.user_avatar_url,
        user_verified: (threadedData[0] as any)?.user_verified
      } : 'No data');

      setComments(prev => ({
        ...prev,
        [postId]: nestedComments
      }));
          } catch (error) {
        console.error('Error fetching comments:', error);
        // Set empty comments on error
        setComments(prev => ({ ...prev, [postId]: [] }));
      }
  };

  const handleCreatePost = async () => {
    
    if (!user) {
      toast({
        title: "Error",
        description: "You must be logged in to post.",
        variant: "destructive"
      });
      return;
    }
    
    if (!userProfile) {
      toast({
        title: "Error",
        description: "Your profile is not set up. Please wait a moment and try again.",
        variant: "destructive"
      });
      // Try to create profile
      await createUserProfile();
      return;
    }
    
    if (!newPost.trim() && !uploadedImage && !uploadedVideo) {
      toast({
        title: "Error",
        description: "Please add some content to your post.",
        variant: "destructive"
      });
      return;
    }

    try {
      // Check if user is authenticated
      if (!user || !user.id) {
        toast({
          title: "Authentication Error",
          description: "Please log in to create a post.",
          variant: "destructive"
        });
        return;
      }
      
      // Ensure content is not empty (required field)
      let content = newPost.trim();
      if (!content && !uploadedImage && !uploadedVideo) {
        toast({
          title: "Content Required",
          description: "Please add some content to your post.",
          variant: "destructive"
        });
        return;
      }
      
      // Since the database doesn't have video_url column yet, we'll store video URLs in image_url
      // and use a prefix to distinguish them
      const postData = {
        user_id: user.id,
        content: content,
        image_url: uploadedImage || (uploadedVideo ? `VIDEO:${uploadedVideo}` : null)
      };
      
      console.log('Creating post with data:', postData);
      
      const { data, error } = await supabase
        .from('posts')
        .insert(postData)
        .select();

      if (error) {
        console.error('Post creation error:', error);
        console.error('Error details:', {
          code: error.code,
          message: error.message,
          details: error.details,
          hint: error.hint
        });
        
        let errorMessage = "Failed to create post. Please try again.";
        if (error.code === '42501') {
          errorMessage = "Permission denied. Please make sure you're logged in.";
        } else if (error.code === '23505') {
          errorMessage = "Duplicate content detected. Please modify your post.";
        } else if (error.message?.includes('auth')) {
          errorMessage = "Authentication required. Please log in and try again.";
        } else if (error.message?.includes('column')) {
          errorMessage = "Database schema issue. Please contact support.";
        }
        
        toast({
          title: "Failed to Create Post",
          description: `${errorMessage} (${error.code || 'Unknown error'})`,
          variant: "destructive"
        });
      } else {
        // Create mention notifications if there are mentions in the post
        if (data) {
          await createMentionNotifications(newPost, data[0].id);
        }
        
        setNewPost('');
        setUploadedImage(null);
        setUploadedVideo(null);
        fetchPosts();
        
        // Create notifications for followers about the new post
        try {
          // Get current user's followers
          const { data: followersData } = await supabase
            .from('followers')
            .select('follower_id')
            .eq('following_id', user.id);

          if (followersData && followersData.length > 0) {
            const followerIds = followersData.map(f => f.follower_id);
            
            // Get current user's profile for notification
            const { data: currentUserProfile } = await supabase
              .from('profiles')
              .select('full_name, username')
              .eq('id', user.id)
              .single();

            const posterName = currentUserProfile?.full_name || currentUserProfile?.username || 'Someone';

            // Create notifications for each follower
            const notificationPromises = followerIds.map(async (followerId) => {
              try {
                const { error: notificationError } = await supabase
                  .rpc('create_notification', {
                    p_user_id: followerId,
                    p_type: 'post',
                    p_title: 'New Post from ' + posterName,
                    p_message: `${posterName} just posted something new`,
                    p_related_user_id: user.id,
                    p_related_post_id: data[0].id
                  });

                if (notificationError) {
                  // Try direct insert
                  await supabase
                    .from('notifications')
                    .insert({
                      user_id: followerId,
                      type: 'post',
                      title: 'New Post from ' + posterName,
                      message: `${posterName} just posted something new`,
                      related_user_id: user.id,
                      related_post_id: data[0].id
                    });
                }
              } catch (notificationErr) {
                console.error('Post notification creation error for follower:', followerId, notificationErr);
              }
            });

            // Wait for all notifications to be created
            await Promise.all(notificationPromises);
            console.log(`Created notifications for ${followerIds.length} followers`);
          }
        } catch (notificationErr) {
          console.error('Post notification creation error:', notificationErr);
        }

        toast({
          title: "Success",
          description: "Post created successfully!"
        });
      }
    } catch (err) {
      console.error('❌ Unexpected error:', err);
      toast({
        title: "Error",
        description: "An unexpected error occurred. Please try again.",
        variant: "destructive"
      });
    }
  };

  const handleImageUpload = async (file: File) => {
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please log in to upload images.",
        variant: "destructive"
      });
      return;
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid File Type",
        description: "Please select an image file (JPEG, PNG, GIF, etc.).",
        variant: "destructive"
      });
      return;
    }

    // Check file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: "File Too Large",
        description: "Image must be smaller than 10MB.",
        variant: "destructive"
      });
      return;
    }

    // Show upload progress
    toast({
      title: "Uploading Image",
      description: `${file.name} - Please wait...`,
    });

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/${Date.now()}.${fileExt}`;

      console.log('📤 Uploading image:', fileName);

      const { error: uploadError } = await supabase.storage
        .from('post-media')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (uploadError) {
        console.error('❌ Upload error:', uploadError);
        
        if (uploadError.message.includes('policy') || uploadError.message.includes('RLS')) {
          toast({
            title: "Storage Not Configured",
            description: "Image storage is not properly configured. Please contact support.",
            variant: "destructive"
          });
        } else if (uploadError.message.includes('bucket')) {
          toast({
            title: "Storage Bucket Missing",
            description: "The post-media storage bucket does not exist. Please run the storage setup.",
            variant: "destructive"
          });
        } else {
          toast({
            title: "Upload Failed",
            description: `Failed to upload image: ${uploadError.message}`,
            variant: "destructive"
          });
        }
        return;
      }

      // Get public URL
      const { data } = supabase.storage
        .from('post-media')
        .getPublicUrl(fileName);
      
      console.log('✅ Image uploaded successfully:', data.publicUrl);
      setUploadedImage(data.publicUrl);
      
      toast({
        title: "Success",
        description: `${file.name} uploaded successfully!`,
      });

    } catch (error) {
      console.error('❌ Unexpected upload error:', error);
      toast({
        title: "Upload Error",
        description: "An unexpected error occurred during upload. Please try again.",
        variant: "destructive"
      });
    }
  };

  const handleVideoUpload = async (file: File) => {
    if (!user) {
      return;
    }

    // Check file size (max 100MB)
    if (file.size > 100 * 1024 * 1024) {
      toast({
        title: "File Too Large",
        description: "Video must be smaller than 100MB.",
        variant: "destructive"
      });
      return;
    }

    // Check file type
    if (!file.type.startsWith('video/')) {
      toast({
        title: "Invalid File",
        description: "Please select a valid video file.",
        variant: "destructive"
      });
      return;
    }

    // Show file info
    const fileSizeMB = (file.size / (1024 * 1024)).toFixed(1);
    toast({
      title: "Uploading Video",
      description: `${file.name} (${fileSizeMB}MB) - Please wait...`,
    });

    setIsVideoUploading(true);
    const fileExt = file.name.split('.').pop();
    const fileName = `${user.id}/${Date.now()}.${fileExt}`;

    try {
      const { error: uploadError } = await supabase.storage
        .from('post-media')
        .upload(fileName, file);

      if (uploadError) {
        throw uploadError;
      }

      const { data } = supabase.storage
        .from('post-media')
        .getPublicUrl(fileName);
      
      setUploadedVideo(data.publicUrl);
      toast({
        title: "Success",
        description: `${file.name} uploaded successfully!`,
      });
    } catch (error) {
      console.error('Video upload error:', error);
      toast({
        title: "Error",
        description: "Failed to upload video. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsVideoUploading(false);
    }
  };

  const handleEmojiSelect = (emoji: string) => {
    console.log('Emoji selected:', emoji);
    setNewPost(prev => {
      const newValue = prev + emoji;
      console.log('New post value:', newValue);
      return newValue;
    });
    setShowEmojiPicker(false);
  };

  const handleLikePost = async (postId: string, isLiked: boolean) => {
    if (!user) return;

    console.log('Handling like for post:', postId, 'isLiked:', isLiked);

    try {
      if (isLiked) {
        // Unlike the post
        const { error } = await supabase
          .from('likes')
          .delete()
          .eq('post_id', postId)
          .eq('user_id', user.id);

        if (error) throw error;

        console.log('Successfully unliked post:', postId);

        // Update local state
        setPosts(prevPosts => 
          prevPosts.map(post => 
            post.id === postId 
              ? { 
                  ...post, 
                  user_liked: false, 
                  likes_count: Math.max(0, post.likes_count - 1) 
                }
              : post
          )
        );
      } else {
        // Like the post
        const { error } = await supabase
          .from('likes')
          .insert({
            post_id: postId,
            user_id: user.id
          });

        if (error) throw error;

        console.log('Successfully liked post:', postId);

        // Update local state
        setPosts(prevPosts => 
          prevPosts.map(post => 
            post.id === postId 
              ? { 
                  ...post, 
                  user_liked: true, 
                  likes_count: post.likes_count + 1 
                }
              : post
          )
        );

        // Create notification for the post owner
        const post = posts.find(p => p.id === postId);
        if (post && post.user_id !== user.id) {
          try {
            const { data: currentUserProfile } = await supabase
              .from('profiles')
              .select('full_name, username')
              .eq('id', user.id)
              .single();

            const likerName = currentUserProfile?.full_name || currentUserProfile?.username || 'Someone';

            // Try RPC first, then direct insert
            const { error: notificationError } = await supabase
              .rpc('create_notification', {
                p_user_id: post.user_id,
                p_type: 'like',
                p_title: 'New Like',
                p_message: `${likerName} liked your post`,
                p_related_user_id: user.id,
                p_related_post_id: postId
              });

            if (notificationError) {
              console.error('Failed to create like notification:', notificationError);
              // Try direct insert
              await supabase
                .from('notifications')
                .insert({
                  user_id: post.user_id,
                  type: 'like',
                  title: 'New Like',
                  message: `${likerName} liked your post`,
                  related_user_id: user.id,
                  related_post_id: postId
                });
            }
          } catch (notificationErr) {
            console.error('Like notification creation error:', notificationErr);
          }
        }
      }

      // No need to refresh all posts - optimistic update already handled this
    } catch (error) {
      console.error('Error handling like:', error);
      toast({
        title: "Error",
        description: "Failed to update like. Please try again.",
        variant: "destructive"
      });
    }
  };

  const handleBookmarkPost = async (postId: string, isBookmarked: boolean) => {
    if (!user) return;

    console.log('Handling bookmark for post:', postId, 'isBookmarked:', isBookmarked);

    try {
      if (isBookmarked) {
        // Remove bookmark
        const { error } = await supabase
          .from('bookmarks')
          .delete()
          .eq('post_id', postId)
          .eq('user_id', user.id);

        if (error) throw error;

        console.log('Successfully removed bookmark from post:', postId);

        // Update local state
        setPosts(prevPosts => 
          prevPosts.map(post => 
            post.id === postId 
              ? { ...post, user_bookmarked: false }
              : post
          )
        );

        toast({
          title: "Bookmark Removed",
          description: "Post removed from your bookmarks.",
          variant: "default"
        });
      } else {
        // Add bookmark
        const { error } = await supabase
          .from('bookmarks')
          .insert({
            post_id: postId,
            user_id: user.id
          });

        if (error) throw error;

        console.log('Successfully bookmarked post:', postId);

        // Update local state
        setPosts(prevPosts => 
          prevPosts.map(post => 
            post.id === postId 
              ? { ...post, user_bookmarked: true }
              : post
          )
        );

        toast({
          title: "Post Bookmarked",
          description: "Post added to your bookmarks!",
          variant: "default"
        });
      }
    } catch (error) {
      console.error('Error handling bookmark:', error);
      toast({
        title: "Error",
        description: "Failed to update bookmark. Please try again.",
        variant: "destructive"
      });
    }
  };

  const handleAddComment = async (postId: string) => {
    if (!user || !newComment[postId]?.trim()) {
      console.log('Comment validation failed:', { user: !!user, comment: newComment[postId] });
      return;
    }

    const commentContent = newComment[postId].trim();
    const tempId = `temp-${Date.now()}`;
    
    console.log('Attempting to add comment:', { postId, commentContent, userId: user.id });
    
    // Set loading state
    setCommentSubmitting(prev => ({ ...prev, [postId]: true }));
    
      // Create optimistic comment
      const optimisticComment: CommentType = {
        id: tempId,
        post_id: postId,
        user_id: user.id,
        content: commentContent,
        created_at: new Date().toISOString(),
        parent_id: undefined,
        depth: 0,
        likes_count: 0,
        dislikes_count: 0,
        reactions_count: 0,
        replies_count: 0,
        is_edited: false,
        user: {
          id: user.id,
          username: userProfile?.username || user.user_metadata?.username || 'You',
          full_name: userProfile?.full_name || user.user_metadata?.full_name || 'You',
          avatar_url: userProfile?.avatar_url || user.user_metadata?.avatar_url || '',
          verified: userProfile?.verified || false
        },
        user_reactions: undefined,
        replies: []
      };

    // Add comment immediately to UI (optimistic update)
    setComments(prev => ({
      ...prev,
      [postId]: [...(prev[postId] || []), optimisticComment]
    }));

    // Clear input immediately
    setNewComment(prev => ({ ...prev, [postId]: '' }));

    try {
      console.log('Sending comment to database...');
      
      // Test: First check if we can access the comments table
      const { data: testData, error: testError } = await supabase
        .from('comments')
        .select('*')
        .limit(1);
      
      if (testError) {
        console.error('Cannot access comments table:', testError);
        throw new Error(`Cannot access comments table: ${testError.message}`);
      }
      
      console.log('Comments table accessible, test data:', testData);
      
      // Send to server
      const { data: commentData, error } = await supabase
        .from('comments')
        .insert({
          post_id: postId,
          user_id: user.id,
          content: commentContent
        })
        .select('*')
        .single();

      if (error) {
        console.error('Database error:', error);
        throw error;
      }

      console.log('Comment successfully added:', commentData);

      // Replace optimistic comment with real one
      setComments(prev => ({
        ...prev,
        [postId]: (prev[postId] || []).map(comment => 
          comment.id === tempId ? {
            ...commentData,
            user: {
              id: user.id,
              username: userProfile?.username || user.user_metadata?.username || 'You',
              full_name: userProfile?.full_name || user.user_metadata?.full_name || 'You',
              avatar_url: userProfile?.avatar_url || user.user_metadata?.avatar_url || ''
            }
          } : comment
        )
      }));

      // Update post comment count
      setPosts(prev => prev.map(post => 
        post.id === postId 
          ? { ...post, comments_count: (post.comments_count || 0) + 1 }
          : post
      ));

      // Create notification for the post owner
      const post = posts.find(p => p.id === postId);
      if (post && post.user_id !== user.id) {
        try {
          const { data: currentUserProfile } = await supabase
            .from('profiles')
            .select('full_name, username')
            .eq('id', user.id)
            .single();

          const commenterName = currentUserProfile?.full_name || currentUserProfile?.username || 'Someone';

          // Try RPC first, then direct insert
          const { error: notificationError } = await supabase
            .rpc('create_notification', {
              p_user_id: post.user_id,
              p_type: 'comment',
              p_title: 'New Comment',
              p_message: `${commenterName} commented on your post`,
              p_related_user_id: user.id,
              p_related_post_id: postId
            });

          if (notificationError) {
            console.error('Failed to create comment notification:', notificationError);
            // Try direct insert
            await supabase
              .from('notifications')
              .insert({
                user_id: post.user_id,
                type: 'comment',
                title: 'New Comment',
                message: `${commenterName} commented on your post`,
                related_user_id: user.id,
                related_post_id: postId
              });
          }
        } catch (notificationErr) {
          console.error('Comment notification creation error:', notificationErr);
        }
      }

    } catch (error) {
      console.error('Error adding comment:', error);
      
      // Remove optimistic comment on error
      setComments(prev => ({
        ...prev,
        [postId]: (prev[postId] || []).filter(comment => comment.id !== tempId)
      }));

      toast({
        title: "Error",
        description: `Failed to add comment: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive"
      });
    } finally {
      // Clear loading state
      setCommentSubmitting(prev => ({ ...prev, [postId]: false }));
    }
  };

  const handleSharePost = async (postId: string) => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Check out this post on Connect X',
          url: `${window.location.origin}/post/${postId}`
        });
      } catch (error) {
        // User cancelled sharing
      }
    } else {
      // Fallback for browsers that don't support Web Share API
      navigator.clipboard.writeText(`${window.location.origin}/post/${postId}`);
      toast({
        title: "Link Copied",
        description: "Post link copied to clipboard!"
      });
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "You must be logged in to delete posts.",
        variant: "destructive"
      });
      return;
    }

    // Confirm deletion
    if (!confirm('Are you sure you want to delete this post? This action cannot be undone.')) {
      return;
    }

    try {
      // Delete the post from the database
      const { error } = await supabase
        .from('posts')
        .delete()
        .eq('id', postId)
        .eq('user_id', user.id); // Ensure user can only delete their own posts

      if (error) {
        console.error('Error deleting post:', error);
        toast({
          title: "Delete Failed",
          description: `Failed to delete post: ${error.message}`,
          variant: "destructive"
        });
        return;
      }

      // Remove the post from the local state
      setPosts(prev => prev.filter(post => post.id !== postId));
      
      // Remove from trending posts if it exists there
      setTrendingPosts(prev => prev.filter(post => post.id !== postId));

      toast({
        title: "Post Deleted",
        description: "Your post has been deleted successfully.",
        variant: "default"
      });

    } catch (error) {
      console.error('Error deleting post:', error);
      toast({
        title: "Delete Failed",
        description: "An unexpected error occurred while deleting the post.",
        variant: "destructive"
      });
    }
  };

  const handleDeleteComment = async (postId: string, commentId: string) => {
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "You must be logged in to delete comments.",
        variant: "destructive"
      });
      return;
    }

    // Confirm deletion
    if (!confirm('Are you sure you want to delete this comment? This action cannot be undone.')) {
      return;
    }

    try {
      // Delete the comment from the database
      const { error } = await supabase
        .from('comments')
        .delete()
        .eq('id', commentId)
        .eq('user_id', user.id); // Ensure user can only delete their own comments

      if (error) {
        console.error('Error deleting comment:', error);
        toast({
          title: "Delete Failed",
          description: `Failed to delete comment: ${error.message}`,
          variant: "destructive"
        });
        return;
      }

      // Remove the comment from the local state
      setComments(prev => ({
        ...prev,
        [postId]: (prev[postId] || []).filter(comment => comment.id !== commentId)
      }));

      // Update the post's comment count
      setPosts(prev => prev.map(post => 
        post.id === postId 
          ? { ...post, comments_count: Math.max(0, (post.comments_count || 0) - 1) }
          : post
      ));

      // Update trending posts comment count if needed
      setTrendingPosts(prev => prev.map(post => 
        post.id === postId 
          ? { ...post, comments_count: Math.max(0, (post.comments_count || 0) - 1) }
          : post
      ));

      toast({
        title: "Comment Deleted",
        description: "Your comment has been deleted successfully.",
        variant: "default"
      });

    } catch (error) {
      console.error('Error deleting comment:', error);
      toast({
        title: "Delete Failed",
        description: "An unexpected error occurred while deleting the comment.",
        variant: "destructive"
      });
    }
  };

  const toggleComments = (postId: string) => {
    const newShowState = !showComments[postId];
    setShowComments(prev => ({ ...prev, [postId]: newShowState }));
    
    // Load comments immediately when opening
    if (newShowState && (!comments[postId] || comments[postId].length === 0)) {
      fetchComments(postId);
    }
  };

  // Preload comments when hovering over comment button
  const preloadComments = (postId: string) => {
    if (!comments[postId] && !showComments[postId]) {
      // Small delay to avoid unnecessary loading
      setTimeout(() => {
        if (!comments[postId] && !showComments[postId]) {
          fetchComments(postId);
        }
      }, 300);
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    return `${Math.floor(diffInMinutes / 1440)}d ago`;
  };

  const handleTrendingPostClick = (post: any) => {
    // Find the post in the main feed and scroll to it
    const postElement = document.getElementById(`post-${post.id}`);
    if (postElement) {
      postElement.scrollIntoView({ 
        behavior: 'smooth', 
        block: 'center' 
      });
      
      // Add a highlight effect
      postElement.classList.add('ring-2', 'ring-blue-500', 'ring-opacity-50');
      setTimeout(() => {
        postElement.classList.remove('ring-2', 'ring-blue-500', 'ring-opacity-50');
      }, 2000);
    } else {
      // If post not found in current feed, show a toast
      toast({
        title: "Post not found",
        description: "This post might not be in your current feed. Try refreshing or changing filters.",
        variant: "default",
      });
    }
  };



  return (
    <Layout>
      <div className="container mx-auto px-3 sm:px-4 lg:px-6 xl:px-8 py-4 sm:py-6 lg:py-8 feed-container">
        <div className="max-w-7xl mx-auto">


          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
            {/* Main Feed Content */}
            <div className="lg:col-span-2 space-y-4 sm:space-y-6">
              {/* Trial Status Banner */}
              <TrialBanner />
              
              {/* Freshers Countdown */}
              <FreshersCountdown />
              
              {/* Create Post */}
              <Card className="transition-all duration-300 hover:shadow-lg hover:shadow-blue-200/50 animate-in fade-in slide-in-from-top-4 duration-700">
                <CardContent className="p-3 sm:p-4 lg:p-6">
                  <div className="flex space-x-2 sm:space-x-3 lg:space-x-4">
                    <Avatar className="w-8 h-8 sm:w-10 sm:h-10 lg:w-12 lg:h-12 flex-shrink-0">
                      <AvatarImage src={userProfile?.avatar_url || undefined} />
                      <AvatarFallback className="text-xs sm:text-sm">
                        {userProfile?.full_name || 'User'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 space-y-2 sm:space-y-3 min-w-0">
                      <MentionInput
                        placeholder={`What's happening${userProfile?.university ? ` at ${userProfile.university}` : ' on campus'}?`}
                        value={newPost}
                        onChange={setNewPost}
                        className="min-h-16 sm:min-h-20 lg:min-h-24 resize-none text-sm sm:text-base mobile-input"
                        rows={3}
                      />
                      

                      
                      {uploadedImage && (
                        <div className="media-preview relative">
                          <img 
                            src={uploadedImage} 
                            alt="Upload preview" 
                            onError={(e) => {
                              const target = e.target as HTMLImageElement;
                              target.classList.add('media-error');
                            }}
                          />
                          <Button
                            variant="ghost"
                            size="sm"
                            className="absolute top-1 right-1 bg-black/50 text-white w-6 h-6 p-0 rounded-full touch-target hover:bg-black/70"
                            onClick={() => setUploadedImage(null)}
                          >
                            ✕
                          </Button>
                        </div>
                      )}

                      {uploadedVideo && (
                        <div className="media-preview relative">
                          <video 
                            src={uploadedVideo} 
                            controls
                            preload="metadata"
                            onError={(e) => {
                              const target = e.target as HTMLVideoElement;
                              target.classList.add('media-error');
                            }}
                          >
                            Your browser does not support the video tag.
                          </video>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="absolute top-1 right-1 bg-black/50 text-white w-6 h-6 p-0 rounded-full touch-target hover:bg-black/70"
                            onClick={() => setUploadedVideo(null)}
                          >
                            ✕
                          </Button>
                        </div>
                      )}

                      {isVideoUploading && (
                        <div className="relative mb-3 p-3 sm:p-4 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                          <div className="flex items-center space-x-3">
                            <div className="w-6 h-6 sm:w-8 sm:h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                            <div className="flex-1">
                              <p className="text-sm font-medium text-gray-700">Uploading video...</p>
                              <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                                <div 
                                  className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                                  style={{ width: `${videoUploadProgress}%` }}
                                ></div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                      
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between relative">
                        <div className="flex flex-wrap gap-1 sm:gap-2">
                          <Button variant="ghost" size="sm" asChild className="group flex-shrink-0 touch-target transition-all duration-300 hover:scale-105 hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-900/20 dark:hover:text-blue-400">
                            <label className="cursor-pointer">
                              <ImageIcon className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2 transition-all duration-300 group-hover:scale-110 group-hover:rotate-12 text-foreground" />
                              <span className="text-xs sm:text-sm transition-all duration-300 group-hover:font-medium text-foreground">Photo</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) handleImageUpload(file);
                                }}
                              />
                            </label>
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            disabled={false}
                            className="group flex-shrink-0 cursor-pointer touch-target transition-all duration-300 hover:scale-105 hover:bg-purple-50 hover:text-purple-600 dark:hover:bg-purple-900/20 dark:hover:text-purple-400"
                            onClick={() => {
                              console.log('Video button clicked');
                              // Try multiple methods to trigger file selection
                              const fileInput = document.getElementById('video-upload') as HTMLInputElement;
                              if (fileInput) {
                                fileInput.click();
                              } else {
                                // Create a temporary file input if it doesn't exist
                                const tempInput = document.createElement('input');
                                tempInput.type = 'file';
                                tempInput.accept = 'video/*';
                                tempInput.onchange = (e) => {
                                  const target = e.target as HTMLInputElement;
                                  const file = target.files?.[0];
                                  if (file) handleVideoUpload(file);
                                };
                                tempInput.click();
                              }
                            }}
                          >
                            <Video className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2 transition-all duration-300 group-hover:scale-110 group-hover:-rotate-12 text-foreground" />
                            <span className="text-xs sm:text-sm transition-all duration-300 group-hover:font-medium text-foreground">Video</span>
                          </Button>
                          <Button 
                            variant={showEmojiPicker ? "default" : "ghost"}
                            size="sm" 
                            className={`group flex-shrink-0 touch-target transition-all duration-300 hover:scale-105 ${
                              showEmojiPicker 
                                ? "bg-yellow-500 text-white hover:bg-yellow-600" 
                                : "hover:bg-yellow-50 hover:text-yellow-600 dark:hover:bg-yellow-900/20 dark:hover:text-yellow-400"
                            }`}
                            onClick={() => {
                              console.log('Emoji button clicked, current state:', showEmojiPicker);
                              setShowEmojiPicker(!showEmojiPicker);
                            }}
                          >
                            <Smile className={`h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2 transition-all duration-300 ${
                              showEmojiPicker ? "animate-bounce" : "group-hover:scale-110 group-hover:rotate-12"
                            } text-foreground`} />
                            <span className="text-xs sm:text-sm transition-all duration-300 group-hover:font-medium text-foreground">
                              {showEmojiPicker ? "Close" : "Emoji"}
                            </span>
                          </Button>
                        </div>
                        
                        <Button 
                          onClick={handleCreatePost}
                          disabled={!newPost.trim() && !uploadedImage && !uploadedVideo}
                          className="group w-full sm:w-auto touch-target mobile-button transition-all duration-300 hover:scale-105 hover:shadow-lg disabled:hover:scale-100 disabled:hover:shadow-none"
                        >
                          <span className="transition-all duration-300 group-hover:scale-110">Post</span>
                        </Button>
                      </div>

                      {/* Hidden video upload input */}
                      <input
                        id="video-upload"
                        type="file"
                        accept="video/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleVideoUpload(file);
                        }}
                      />

                      {/* Emoji Picker */}
                      {showEmojiPicker && (
                        <div className="emoji-picker-container fixed inset-0 z-[9999] flex items-center justify-center bg-black bg-opacity-50">
                          <div className="bg-white border-2 border-gray-200 rounded-lg shadow-2xl p-6 w-96 max-h-96 overflow-y-auto">
                            <div className="flex items-center justify-between mb-4">
                              <h3 className="text-lg font-semibold text-gray-800">Choose an Emoji</h3>
                              <button
                                onClick={() => setShowEmojiPicker(false)}
                                className="text-gray-500 hover:text-gray-700 text-xl font-bold"
                              >
                                ×
                              </button>
                            </div>
                            <div className="space-y-4">
                              {Object.entries(emojiCategories).map(([key, category]) => (
                                <div key={key}>
                                  <h4 className="text-sm font-semibold text-gray-700 mb-3 border-b pb-2">
                                    {category.name}
                                  </h4>
                                  <div className="grid grid-cols-8 gap-2">
                                    {category.emojis.slice(0, 16).map((emoji, index) => (
                                      <button
                                        key={index}
                                        className="w-10 h-10 flex items-center justify-center text-xl hover:bg-blue-100 hover:scale-110 rounded-lg transition-all duration-200 touch-target"
                                        onClick={() => handleEmojiSelect(emoji)}
                                        title={emoji}
                                      >
                                        {emoji}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              ))}
                            </div>
                            <div className="mt-4 pt-3 border-t">
                              <div className="text-center">
                                <p className="text-sm text-gray-600">Click any emoji to add it to your post</p>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Posts Feed */}
              <div className="space-y-4 sm:space-y-6">
                {loading ? (
                  // Loading skeleton
                  <div className="space-y-4 sm:space-y-6">
                    {[...Array(3)].map((_, index) => (
                      <Card key={index}>
                        <CardContent className="p-4 sm:p-6">
                          <div className="flex space-x-3 sm:space-x-4">
                            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gray-200 rounded-full animate-pulse"></div>
                            <div className="flex-1 space-y-3">
                              <div className="h-4 bg-gray-200 rounded animate-pulse w-1/3"></div>
                              <div className="space-y-2">
                                <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
                                <div className="h-4 bg-gray-200 rounded animate-pulse w-2/3"></div>
                              </div>
                              <div className="flex space-x-4">
                                <div className="h-8 bg-gray-200 rounded animate-pulse w-16"></div>
                                <div className="h-8 bg-gray-200 rounded animate-pulse w-16"></div>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : posts.length === 0 ? (
                  // Empty state
                  <Card>
                    <CardContent className="p-8 sm:p-12 text-center">
                      <div className="max-w-md mx-auto">
                        <MessageSquare className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
                        <h3 className="text-lg sm:text-xl font-semibold mb-2">No posts yet</h3>
                        <p className="text-sm sm:text-base text-muted-foreground mb-4">
                          Be the first to share what's happening on campus!
                        </p>
                        <Button onClick={() => document.getElementById('create-post')?.scrollIntoView({ behavior: 'smooth' })}>
                          Create First Post
                        </Button>
                        
                        {/* Storage Configuration Notice */}
                        <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg text-left">
                          <div className="flex items-start gap-2">
                            <div className="text-blue-600 mt-0.5">🔧</div>
                            <div>
                              <p className="font-medium text-blue-800 mb-1">Image Uploads Need Setup</p>
                              <p className="text-blue-700 text-sm mb-2">
                                To enable image sharing in posts, storage buckets need to be configured in Supabase.
                              </p>
                              <div className="flex gap-2">
                                <a 
                                  href="/MANUAL_STORAGE_FIX.md" 
                                  target="_blank"
                                  className="text-blue-600 hover:text-blue-800 underline text-xs"
                                >
                                  View Setup Guide
                                </a>
                                <button
                                  onClick={() => {
                                    const sql = `-- Copy this SQL to your Supabase SQL Editor
-- Fix storage buckets and policies for image uploads

-- 1. Create post-media bucket for post images and videos
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('post-media', 'post-media', true, 52428800, ARRAY['image/*', 'video/*'])
ON CONFLICT (id) DO NOTHING;

-- 2. Create storage policies for post-media bucket
CREATE POLICY IF NOT EXISTS "Public Access post-media" ON storage.objects 
FOR SELECT USING (bucket_id = 'post-media');

CREATE POLICY IF NOT EXISTS "Authenticated users can upload post-media" ON storage.objects 
FOR INSERT WITH CHECK (bucket_id = 'post-media' AND auth.role() = 'authenticated');

CREATE POLICY IF NOT EXISTS "Users can update own post-media files" ON storage.objects 
FOR UPDATE USING (bucket_id = 'post-media' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY IF NOT EXISTS "Users can delete own post-media files" ON storage.objects 
FOR DELETE USING (bucket_id = 'post-media' AND auth.uid()::text = (storage.foldername(name))[1]);`;
                                    
                                    navigator.clipboard.writeText(sql).then(() => {
                                      toast({
                                        title: "SQL Copied",
                                        description: "Storage setup SQL copied to clipboard. Paste it in your Supabase SQL Editor.",
                                      });
                                    });
                                  }}
                                  className="text-blue-600 hover:text-blue-800 underline text-xs"
                                >
                                  Copy Setup SQL
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ) : (
                  // Posts list
                  posts.map((post) => (
                    <Card key={post.id} id={`post-${post.id}`} className="overflow-hidden transition-all duration-300 hover:shadow-lg hover:shadow-gray-200/50 hover:-translate-y-1 animate-in fade-in slide-in-from-bottom-4 duration-500">
                      <CardContent className="p-0">
                        {/* Post Header */}
                        <div className="p-4 sm:p-6 pb-3 sm:pb-4">
                          <div className="flex items-start space-x-3 sm:space-x-4">
                            <ClickableAvatar
                              src={post.profiles?.avatar_url}
                              name={post.profiles?.full_name || post.profiles?.username}
                              className="w-10 h-10 sm:w-12 sm:h-12 flex-shrink-0"
                              enableViewer={true}
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center space-x-2">
                                <p 
                                  className="font-medium text-sm sm:text-base cursor-pointer hover:underline"
                                  onClick={() => navigate(`/profile/${post.user_id}`)}
                                >
                                  {post.profiles?.full_name || 'Anonymous'}
                                </p>
                                {post.profiles?.university && (
                                  <Badge variant="secondary" className="text-xs">
                                    {post.profiles.university}
                                  </Badge>
                                )}
                              </div>
                              <p className="text-xs text-muted-foreground">
                                {formatTimeAgo(post.created_at)}
                              </p>
                            </div>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm" className="h-8 w-8 p-0 touch-target">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem className="touch-target">
                                  <Bookmark className="mr-2 h-4 w-4" />
                                  {post.user_bookmarked ? 'Remove from bookmarks' : 'Add to bookmarks'}
                                </DropdownMenuItem>
                                <DropdownMenuItem className="touch-target">
                                  <Share2 className="mr-2 h-4 w-4" />
                                  Share
                                </DropdownMenuItem>
                                {post.user_id === user?.id && (
                                  <DropdownMenuItem 
                                    className="touch-target text-red-600 hover:text-red-700 hover:bg-red-50"
                                    onClick={() => handleDeletePost(post.id)}
                                  >
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    Delete Post
                                  </DropdownMenuItem>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </div>

                        {/* Post Content - Mobile optimized */}
                        <div className="px-3 sm:px-6 pb-3 sm:pb-4">
                          <p className="text-sm sm:text-base whitespace-pre-wrap break-words mb-3 sm:mb-4 leading-relaxed">
                            <MentionDisplay text={post.content} />
                          </p>
                          
                          {/* Post Media - Mobile optimized */}
                          {post.image_url && (
                            <div className="media-container mb-3 sm:mb-4 rounded-lg overflow-hidden">
                              {post.image_url.startsWith('VIDEO:') ? (
                                // Optimized video with lazy loading
                                <OptimizedVideoPlayer
                                  src={post.image_url.replace('VIDEO:', '')}
                                  muted
                                  controls
                                  className="w-full"
                                />
                              ) : (
                                // This is a regular image
                                <img 
                                  src={post.image_url} 
                                  alt="Post image" 
                                  className="w-full h-auto max-h-96 object-cover cursor-pointer hover:opacity-95 transition-opacity"
                                  onClick={() => window.open(post.image_url, '_blank')}
                                  onError={(e) => {
                                    const target = e.target as HTMLImageElement;
                                    target.classList.add('media-error');
                                  }}
                                  loading="lazy"
                                />
                              )}
                            </div>
                          )}
                        </div>

                        {/* Post Actions - Mobile optimized */}
                        <div className="px-3 sm:px-6 pb-3 sm:pb-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-2 sm:space-x-4 lg:space-x-6">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={(e) => {
                                  e.preventDefault();
                                  handleLikePost(post.id, post.user_liked || false);
                                }}
                                className={`group flex items-center space-x-1 sm:space-x-2 touch-target mobile-button transition-all duration-300 hover:scale-105 hover:bg-red-50 min-h-[40px] px-2 sm:px-3 ${
                                  post.user_liked ? 'text-red-500' : 'text-muted-foreground hover:text-red-500'
                                }`}
                              >
                                <Heart className={`h-4 w-4 sm:h-5 sm:w-5 transition-all duration-300 group-hover:scale-110 ${post.user_liked ? 'fill-current animate-pulse' : 'group-hover:fill-red-100'}`} />
                                <span className="text-xs sm:text-sm transition-all duration-300 group-hover:font-medium">{post.likes_count}</span>
                              </Button>
                              
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={async (e) => {
                                  e.preventDefault();
                                  const newShowState = !showComments[post.id];
                                  setShowComments(prev => ({ ...prev, [post.id]: newShowState }));
                                  
                                  // If opening comments, fetch them immediately
                                  if (newShowState && (!comments[post.id] || comments[post.id].length === 0)) {
                                    await fetchComments(post.id);
                                  }
                                }}
                                onMouseEnter={() => preloadComments(post.id)}
                                onTouchStart={() => preloadComments(post.id)}
                                className="group flex items-center space-x-1 sm:space-x-2 touch-target mobile-button transition-all duration-300 hover:scale-105 hover:bg-blue-50 hover:text-blue-600 min-h-[40px] px-2 sm:px-3"
                              >
                                <MessageCircle className="h-4 w-4 sm:h-5 sm:w-5 transition-all duration-300 group-hover:scale-110 group-hover:rotate-12" />
                                <span className="text-xs sm:text-sm transition-all duration-300 group-hover:font-medium">{post.comments_count}</span>
                              </Button>
                              
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={(e) => {
                                  e.preventDefault();
                                  handleSharePost(post.id);
                                }}
                                className="group flex items-center space-x-1 sm:space-x-2 touch-target mobile-button transition-all duration-300 hover:scale-105 hover:bg-green-50 hover:text-green-600 min-h-[40px] px-2 sm:px-3"
                              >
                                <Share2 className="h-4 w-4 sm:h-5 sm:w-5 transition-all duration-300 group-hover:scale-110 group-hover:-rotate-12" />
                                <span className="text-xs sm:text-sm transition-all duration-300 group-hover:font-medium hidden sm:inline">Share</span>
                              </Button>
                            </div>
                            
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.preventDefault();
                                handleBookmarkPost(post.id, post.user_bookmarked || false);
                              }}
                              className={`group touch-target mobile-button transition-all duration-300 hover:scale-105 hover:bg-yellow-50 min-h-[40px] px-2 sm:px-3 ${
                                post.user_bookmarked ? 'text-yellow-500' : 'text-muted-foreground hover:text-yellow-500'
                              }`}
                            >
                              <Bookmark className={`h-4 w-4 sm:h-5 sm:w-5 transition-all duration-300 group-hover:scale-110 group-hover:-rotate-12 ${post.user_bookmarked ? 'fill-current animate-bounce' : 'group-hover:fill-yellow-100'}`} />
                            </Button>
                          </div>
                        </div>

                                                  {/* Advanced Comments Section */}
                          {showComments[post.id] && (
                            <div className="border-t px-4 sm:px-6 py-3 sm:py-4">
                              <AdvancedCommentSystem
                              postId={post.id}
                              comments={comments[post.id] || []}
                              onCommentsUpdate={(updatedComments) => {
                                console.log('🔄 Comments updated for post:', post.id, updatedComments);
                                setComments(prev => ({
                                  ...prev,
                                  [post.id]: updatedComments
                                }));
                              }}
                              maxDepth={3}
                            />
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))
                )}
                
                {/* Load More Posts Button */}
                {!loading && posts.length > 0 && hasMorePosts && (
                  <div className="flex justify-center py-4">
                    <Button
                      onClick={loadMorePosts}
                      disabled={loadingMorePosts}
                      variant="outline"
                      className="w-full sm:w-auto"
                    >
                      {loadingMorePosts ? (
                        <>
                          <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                          Loading...
                        </>
                      ) : (
                        <>
                          <Plus className="mr-2 h-4 w-4" />
                          Load More Posts
                        </>
                      )}
                    </Button>
                  </div>
                )}
              </div>
            </div>

            {/* Sidebar - Hidden on mobile, shown on large screens */}
            <div className="hidden lg:block space-y-6">
              {/* Trending Topics */}
              <Card>
                <CardHeader className="p-4 sm:p-6">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold flex items-center text-sm sm:text-base">
                      <TrendingUp className="h-4 w-4 mr-2" />
                      Trending Now (Top 5)
                    </h3>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={fetchTrendingPosts}
                        disabled={trendingLoading}
                        className="h-7 px-2 text-xs hover:bg-accent"
                        title="Refresh trending posts"
                      >
                        <RefreshCw className={`h-3 w-3 mr-1 ${trendingLoading ? 'animate-spin' : ''}`} />
                        Refresh
                      </Button>

                      <Badge variant="secondary" className="text-xs">
                        {trendingPosts.length} posts
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0 p-4 sm:p-6">
                  {trendingLoading ? (
                    <div className="text-center py-6">
                      <RefreshCw className="h-8 w-8 mx-auto mb-3 text-foreground animate-spin" />
                      <p className="text-sm text-foreground">Loading trending posts...</p>
                      <p className="text-xs text-muted-foreground mt-1">Analyzing engagement...</p>
                    </div>
                  ) : trendingPosts.length > 0 ? (
                    <div className="space-y-3">
                      {trendingPosts.map((post) => (
                        <div 
                          key={post.id} 
                          className="flex items-start space-x-3 p-2 hover:bg-accent rounded-lg cursor-pointer transition-colors"
                          onClick={() => handleTrendingPostClick(post)}
                        >
                          <ClickableAvatar
                            src={post.profiles?.avatar_url}
                            name={post.profiles?.full_name || post.profiles?.username}
                            className="h-8 w-8 flex-shrink-0"
                            enableViewer={true}
                          />
                          <div className="flex-1 min-w-0">
                            <p 
                              className="text-sm font-medium truncate cursor-pointer hover:underline"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/profile/${post.user_id}`);
                              }}
                            >
                              {post.profiles?.full_name || post.profiles?.username || 'Anonymous'}
                            </p>
                            <p className="text-xs text-muted-foreground truncate">
                              {post.content && post.content.length > 80 
                                ? `${post.content.substring(0, 80)}...` 
                                : post.content || 'No content'}
                            </p>
                            <div className="flex items-center space-x-2 mt-1">
                              <span className="text-xs text-muted-foreground flex items-center">
                                <Heart className="h-3 w-3 mr-1" />
                                {post.likes_count || 0}
                              </span>
                              <span className="text-xs text-muted-foreground flex items-center">
                                <MessageCircle className="h-3 w-3 mr-1" />
                                {post.comments_count || 0}
                              </span>
                              {typeof post.score === 'number' && (
                                <span className="text-xs text-muted-foreground ml-auto flex items-center">
                                  <TrendingUp className="h-3 w-3 mr-1" />
                                  {post.score.toFixed(1)}
                                </span>
                              )}
                              {post.image_url && (
                                <span className="text-xs text-muted-foreground flex items-center">
                                  <ImageIcon className="h-3 w-3 mr-1" />
                                  📷
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-6">
                      <TrendingUp className="h-12 w-12 mx-auto mb-3 text-foreground" />
                      <p className="text-sm text-foreground">
                        No trending topics yet
                      </p>
                      <p className="text-xs text-foreground mt-1">
                        Posts with high engagement will appear here
                      </p>
                      <p className="text-xs text-muted-foreground mt-2">
                        💡 <strong>Tip:</strong> Create engaging posts to get on the top 5 trending list!
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Advanced Filters */}
              <Card className="mb-6">
                <CardHeader className="p-4 sm:p-6">
                  <h3 className="font-semibold flex items-center text-sm sm:text-base">
                    <Filter className="h-4 w-4 mr-2" />
                    Advanced Filters
                  </h3>
                </CardHeader>
                <CardContent className="p-4 sm:p-6">
                  <AdvancedFilters
                    filters={advancedFilters}
                    onFiltersChange={setAdvancedFilters}
                    universities={universities}
                    majors={majors}
                    batches={batches}
                    availableSkills={availableSkills}
                    availableInterests={availableInterests}
                  />
                </CardContent>
              </Card>

              {/* Suggested Connections */}
              <Card>
                <CardHeader className="p-4 sm:p-6">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold flex items-center text-sm sm:text-base">
                      <Users className="h-4 w-4 mr-2" />
                      Suggested Connections
                    </h3>
                    <Select value={matchFilter} onValueChange={handleMatchFilterChange}>
                      <SelectTrigger className="w-full h-8 text-xs">
                        <SelectValue placeholder="Filter by match %" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Matches ({getMatchCount('all')})</SelectItem>
                        <SelectItem value="perfect-match">🎯 Perfect Match (90-100%) ({getMatchCount('perfect-match')})</SelectItem>
                        <SelectItem value="high-match">⭐ High Match (70-100%) ({getMatchCount('high-match')})</SelectItem>
                        <SelectItem value="81-100">🔥 Excellent (81-100%) ({getMatchCount('81-100')})</SelectItem>
                        <SelectItem value="61-80">✨ Great (61-80%) ({getMatchCount('61-80')})</SelectItem>
                        <SelectItem value="41-60">👍 Good (41-60%) ({getMatchCount('41-60')})</SelectItem>
                        <SelectItem value="21-40">📈 Fair (21-40%) ({getMatchCount('21-40')})</SelectItem>
                        <SelectItem value="0-20">🌱 Low (0-20%) ({getMatchCount('0-20')})</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </CardHeader>
                <CardContent className="pt-0 p-4 sm:p-6">
                  {suggestedUsers.length > 0 ? (
                    <div className="space-y-4">
                      {suggestedUsers.map((user) => (
                        <div key={user.id} className="flex items-start space-x-3 p-3 hover:bg-accent/50 rounded-lg transition-colors">
                          <Avatar 
                            className="h-8 w-8 flex-shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
                            onClick={() => navigate(`/profile/${user.id}`)}
                          >
                              <AvatarImage src={user.profile_pic_url || undefined} />
                            <AvatarFallback className="text-xs">
                                {user.full_name || user.username || 'User'}
                              </AvatarFallback>
                            </Avatar>
                          <div className="flex-1 min-w-0 space-y-1">
                            <div className="flex items-center justify-between">
                              <p 
                                className="text-sm font-medium truncate pr-2 cursor-pointer hover:underline"
                                onClick={() => navigate(`/profile/${user.id}`)}
                              >
                                {user.full_name || user.username || 'Anonymous'}
                              </p>
                              <Button
                                size="sm"
                                variant="outline"
                                className="text-xs px-3 py-1 h-7 flex-shrink-0 touch-target"
                                onClick={() => sendConnectionRequest(user.id)}
                                disabled={connectingUsers.has(user.id)}
                                aria-label={`Connect with ${user.full_name || user.username}`}
                              >
                                {connectingUsers.has(user.id) ? 'Sending...' : 'Connect'}
                              </Button>
                            </div>
                              {user.department && (
                                <p className="text-xs text-muted-foreground truncate">
                                  {user.department}
                                </p>
                              )}
                            <div className="flex items-center space-x-1">
                              <Trophy className="h-3 w-3 text-yellow-500" />
                              <span className="text-xs font-medium text-yellow-600 dark:text-yellow-400">
                                {user.match_score}% match
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <Users className="h-12 w-12 mx-auto mb-3 text-foreground opacity-50" />
                      <p className="text-sm text-foreground">
                        {matchFilter === 'all' 
                          ? userProfile?.college_name 
                            ? `No users found from ${userProfile.college_name}`
                            : 'No suggestions available'
                          : `No matches found for ${getFilterDisplayName(matchFilter)}`
                        }
                      </p>
                      <p className="text-xs text-foreground mt-1">
                        {matchFilter === 'all' 
                          ? userProfile?.college_name
                            ? 'Complete your profile or wait for more students to join from your college'
                            : 'Complete your profile to get personalized suggestions'
                          : 'Try selecting a different match range'
                        }
                      </p>
                      {matchFilter !== 'all' && (
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="mt-3 text-xs touch-target"
                          onClick={() => handleMatchFilterChange('all')}
                        >
                          Show All Matches
                        </Button>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};

