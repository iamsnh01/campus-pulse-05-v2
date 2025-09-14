import React, { useState, useEffect } from 'react';
import { Comment as CommentType } from '@/types/comment';
import { useNavigate } from 'react-router-dom';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ClickableAvatar } from '@/components/ui/clickable-avatar';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { MentionInput } from '@/components/MentionInput';
import { createMentionNotifications } from '@/utils/mentionUtils';
import { MentionDisplay } from '@/components/MentionDisplay';
import { 
  Heart, 
  MessageCircle, 
  Reply, 
  MoreHorizontal, 
  Trash2, 
  Edit, 
  Flag,
  Smile,
  RefreshCw,
  ThumbsUp,
  ThumbsDown,
  Star,
  Zap,
  Sparkles,
  Award
} from 'lucide-react';

// Comment interface is imported from @/types/comment

interface Reaction {
  id: string;
  comment_id: string;
  user_id: string;
  reaction_type: 'like' | 'dislike' | 'heart' | 'star' | 'fire' | 'rocket' | 'party' | 'thumbs_up' | 'thumbs_down';
  created_at: string;
}

interface AdvancedCommentSystemProps {
  postId: string;
  comments: CommentType[];
  onCommentsUpdate: (comments: CommentType[]) => void;
  maxDepth?: number;
}

const REACTION_TYPES = {
  like: { icon: ThumbsUp, label: 'Like', color: 'text-blue-500' },
  dislike: { icon: ThumbsDown, label: 'Dislike', color: 'text-red-500' },
  heart: { icon: Heart, label: 'Heart', color: 'text-red-500' },
  star: { icon: Star, label: 'Star', color: 'text-yellow-500' },
  zap: { icon: Zap, label: 'Zap', color: 'text-orange-500' },
  sparkles: { icon: Sparkles, label: 'Sparkles', color: 'text-purple-500' },
  award: { icon: Award, label: 'Award', color: 'text-pink-500' },
  thumbs_up: { icon: ThumbsUp, label: 'Thumbs Up', color: 'text-green-500' },
  thumbs_down: { icon: ThumbsDown, label: 'Thumbs Down', color: 'text-red-500' }
};

export const AdvancedCommentSystem: React.FC<AdvancedCommentSystemProps> = ({
  postId,
  comments,
  onCommentsUpdate,
  maxDepth = 3
}) => {
  const navigate = useNavigate();
  const [newComment, setNewComment] = useState('');
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [editingComment, setEditingComment] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  const [showReactions, setShowReactions] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const [replySubmitting, setReplySubmitting] = useState<Record<string, boolean>>({});
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [loadingComments, setLoadingComments] = useState(false);

  const { user } = useAuth();
  const { toast } = useToast();

  // Debug logging (only in development)
  if (process.env.NODE_ENV === 'development') {
    console.log('🔍 AdvancedCommentSystem render:', { 
      postId, 
      commentsCount: comments.length, 
      comments,
      commentsStructure: comments.map(c => ({ id: c.id, content: c.content, parent_id: c.parent_id, replies: c.replies?.length || 0 }))
    });
  }

  // Load comments when component mounts
  useEffect(() => {
    const loadComments = async () => {
      if (!postId || loadingComments) return;
      
      // Only load if we don't have comments yet
      if (comments.length > 0) {
        console.log('📝 Comments already loaded, skipping reload');
        return;
      }
      
      console.log('🔄 Loading comments for post:', postId);
      setLoadingComments(true);
      
      try {
        
        // Get threaded comments using the database function
        const { data: threadedData, error: threadedError } = await supabase
          .rpc('get_threaded_comments', { post_uuid: postId });

        if (threadedError) {
          console.error('Error fetching threaded comments:', threadedError);
          return;
        }

        if (!threadedData || !Array.isArray(threadedData) || threadedData.length === 0) {
          console.log('No comments found for post:', postId);
          return;
        }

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

        // Transform the flat data into a nested structure
        const buildCommentTree = (comments: any[], parentId: string | null = null): CommentType[] => {
          return comments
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

        const nestedComments = buildCommentTree(threadedData);
        console.log('✅ Loaded comments:', nestedComments);
        console.log('✅ Comments structure:', nestedComments.map(c => ({ 
          id: c.id, 
          content: c.content, 
          parent_id: c.parent_id, 
          replies: c.replies?.length || 0,
          replies_content: c.replies?.map(r => r.content) || []
        })));
        
        onCommentsUpdate(nestedComments);
      } catch (error) {
        console.error('Error loading comments:', error);
      } finally {
        setLoadingComments(false);
      }
    };

    loadComments();
  }, [postId, user]); // Removed onCommentsUpdate from dependencies to prevent infinite loops

  // Quick reaction emojis
  const quickReactions = ['👍', '👎', '❤️', '⭐', '⚡', '✨', '🏆', '👏'];

  const addQuickReaction = (commentId: string, emoji: string) => {
    const reactionType = getReactionTypeFromEmoji(emoji);
    if (reactionType) {
      handleReaction(commentId, reactionType);
    }
  };

  const getReactionTypeFromEmoji = (emoji: string): string | null => {
    const emojiMap: Record<string, string> = {
      '👍': 'thumbs_up',
      '👎': 'thumbs_down',
      '❤️': 'heart',
      '⭐': 'star',
      '⚡': 'zap',
      '✨': 'sparkles',
      '🏆': 'award',
      '👏': 'like'
    };
    return emojiMap[emoji] || null;
  };

  const handleAddComment = async () => {
    if (!newComment.trim() || !user) return;

    setSubmitting(true);
    try {
      const { data, error } = await supabase
        .from('comments')
        .insert({
          content: newComment.trim(),
          post_id: postId,
          user_id: user.id,
          parent_id: null,
          depth: 0,
          likes_count: 0,
          dislikes_count: 0,
          reactions_count: 0,
          replies_count: 0,
          is_edited: false
        })
        .select('*')
        .single();

      if (error) throw error;

      // Create mention notifications if there are mentions in the comment
      await createMentionNotifications(newComment, postId, data.id);

      // Update comments list
      const updatedComments = [...comments, data];
      onCommentsUpdate(updatedComments);
      setNewComment('');
      
      toast({
        title: "Comment posted!",
        description: "Your comment has been added successfully.",
      });
    } catch (error) {
      console.error('Error adding comment:', error);
      toast({
        title: "Error",
        description: "Failed to post comment. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddReply = async (parentId: string, content: string) => {
    if (!content.trim() || !user) {
      console.log('Reply validation failed:', { content: content.trim(), user: !!user });
      return;
    }

    console.log('Starting reply submission:', { parentId, content: content.trim(), user: user.id });
    setReplySubmitting(prev => ({ ...prev, [parentId]: true }));
    
    try {
      const parentComment = findCommentById(comments, parentId);
      if (!parentComment) {
        console.error('Parent comment not found:', parentId);
        throw new Error('Parent comment not found');
      }

      console.log('Found parent comment:', parentComment);

      // Fix depth calculation
      const newDepth = Math.min((parentComment.depth || 0) + 1, maxDepth);
      console.log('Calculated depth:', { parentDepth: parentComment.depth, newDepth, maxDepth });

      const { data, error } = await supabase
        .from('comments')
        .insert({
          content: content.trim(),
          post_id: postId,
          user_id: user.id,
          parent_id: parentId,
          depth: newDepth,
          likes_count: 0,
          dislikes_count: 0,
          reactions_count: 0,
          replies_count: 0,
          is_edited: false
        })
        .select('*')
        .single();

      if (error) {
        console.error('Supabase insert error:', error);
        throw error;
      }

      console.log('Reply inserted successfully:', data);

      // Add user data to the reply before updating state
      const replyWithUserData = {
        ...data,
        user: {
          id: user.id,
          username: user.user_metadata?.username || user.email?.split('@')[0],
          full_name: user.user_metadata?.full_name || user.email?.split('@')[0],
          avatar_url: user.user_metadata?.avatar_url,
          verified: false
        },
        depth: newDepth,
        likes_count: 0,
        dislikes_count: 0,
        reactions_count: 0,
        replies_count: 0,
        is_edited: false,
        replies: []
      };

      console.log('Reply with user data:', replyWithUserData);

      // Update comments list with new reply
      const updatedComments = addReplyToComments(comments, parentId, replyWithUserData);
      console.log('Updated comments:', updatedComments);
      
      onCommentsUpdate(updatedComments);
      setReplyingTo(null);
      
      toast({
        title: "Reply posted!",
        description: "Your reply has been added successfully.",
      });
    } catch (error) {
      console.error('Error adding reply:', error);
      toast({
        title: "Error",
        description: "Failed to post reply. Please try again.",
        variant: "destructive",
      });
    } finally {
      setReplySubmitting(prev => ({ ...prev, [parentId]: false }));
    }
  };

  const handleReaction = async (commentId: string, reactionType: string) => {
    if (!user) return;

    try {
      // Find the current comment
      const currentComment = comments.find(c => c.id === commentId);
      if (!currentComment) return;

      const currentReactions = currentComment.user_reactions?.reactions || [];
      const hasReaction = currentReactions.includes(reactionType);
      
      // Update local state immediately for better UX
      const updatedComments = comments.map(comment => {
        if (comment.id === commentId) {
          if (hasReaction) {
            // Remove reaction - user can only have one reaction per comment
            return {
              ...comment,
              reactions_count: Math.max(0, (comment.reactions_count || 0) - 1),
              user_reactions: {
                ...comment.user_reactions,
                reactions: [] // Remove all reactions since user can only have one
              }
            };
          } else {
            // Add reaction - replace any existing reaction with new one
            return {
              ...comment,
              reactions_count: (comment.reactions_count || 0) + 1,
              user_reactions: {
                ...comment.user_reactions,
                reactions: [reactionType] // Only one reaction per user
              }
            };
          }
        }
        return comment;
      });
      
      onCommentsUpdate(updatedComments);

      // Show feedback to user
      toast({
        title: hasReaction ? "Reaction removed!" : "Reaction added!",
        description: hasReaction ? `Removed ${reactionType} reaction` : `Added ${reactionType} reaction`,
      });

      // TODO: Once comment_reactions table is properly set up, implement proper database persistence
      console.log('Reaction handling - using local state for now. Will implement database persistence once comment_reactions table is available.');
      
    } catch (error) {
      console.error('Error handling reaction:', error);
      toast({
        title: "Error",
        description: "Failed to add reaction. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleEditComment = async (commentId: string) => {
    if (!editContent.trim()) return;

    try {
      const { error } = await supabase
        .from('comments')
        .update({
          content: editContent.trim(),
          updated_at: new Date().toISOString(),
          is_edited: true
        })
        .eq('id', commentId)
        .eq('user_id', user?.id);

      if (error) throw error;

      // Update local state
      const updatedComments = updateCommentContent(comments, commentId, editContent.trim());
      onCommentsUpdate(updatedComments);
      setEditingComment(null);
      setEditContent('');
      
      toast({
        title: "Comment updated!",
        description: "Your comment has been edited successfully.",
      });
    } catch (error) {
      console.error('Error editing comment:', error);
      toast({
        title: "Error",
        description: "Failed to edit comment. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('comments')
        .delete()
        .eq('id', commentId)
        .eq('user_id', user.id);

      if (error) throw error;

      // Update local state
      const updatedComments = removeCommentById(comments, commentId);
      onCommentsUpdate(updatedComments);
      
      toast({
        title: "Comment deleted!",
        description: "Your comment has been removed successfully.",
      });
    } catch (error) {
      console.error('Error deleting comment:', error);
      toast({
        title: "Error",
        description: "Failed to delete comment. Please try again.",
        variant: "destructive",
      });
    }
  };

  const findCommentById = (comments: CommentType[], id: string): CommentType | null => {
    for (const comment of comments) {
      if (comment.id === id) return comment;
      if (comment.replies) {
        const found = findCommentById(comment.replies, id);
        if (found) return found;
      }
    }
    return null;
  };

  const addReplyToComments = (comments: CommentType[], parentId: string, newReply: any): CommentType[] => {
    return comments.map(comment => {
      if (comment.id === parentId) {
        const replyWithDefaults: CommentType = {
          ...newReply,
          depth: (comment.depth || 0) + 1,
          likes_count: newReply.likes_count || 0,
          dislikes_count: newReply.dislikes_count || 0,
          reactions_count: newReply.reactions_count || 0,
          replies_count: newReply.replies_count || 0,
          is_edited: newReply.is_edited || false,
          replies: comment.replies || []
        };
        
        return {
          ...comment,
          replies: [...(comment.replies || []), replyWithDefaults],
          replies_count: (comment.replies_count || 0) + 1
        };
      }
      if (comment.replies) {
        return {
          ...comment,
          replies: addReplyToComments(comment.replies, parentId, newReply)
        };
      }
      return comment;
    });
  };

  const updateCommentReactions = (comments: CommentType[], commentId: string, reactionType: string, isAdding: boolean): CommentType[] => {
    return comments.map(comment => {
      if (comment.id === commentId) {
        const currentReactions = comment.reactions_count || 0;
        return {
          ...comment,
          reactions_count: isAdding ? currentReactions + 1 : Math.max(0, currentReactions - 1)
        };
      }
      if (comment.replies) {
        return {
          ...comment,
          replies: updateCommentReactions(comment.replies, commentId, reactionType, isAdding)
        };
      }
      return comment;
    });
  };

  const updateCommentContent = (comments: CommentType[], commentId: string, newContent: string): CommentType[] => {
    return comments.map(comment => {
      if (comment.id === commentId) {
        return {
          ...comment,
          content: newContent,
          updated_at: new Date().toISOString(),
          is_edited: true
        };
      }
      if (comment.replies) {
        return {
          ...comment,
          replies: updateCommentContent(comment.replies, commentId, newContent)
        };
      }
      return comment;
    });
  };

  const removeCommentById = (comments: CommentType[], commentId: string): CommentType[] => {
    return comments.filter(comment => {
      if (comment.id === commentId) return false;
      if (comment.replies) {
        comment.replies = removeCommentById(comment.replies, commentId);
      }
      return true;
    });
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) return 'just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 86400)}d ago`;
    return date.toLocaleDateString();
  };

  const renderComment = (comment: CommentType, depth: number = 0) => {
    const canReply = depth < maxDepth;
    const isOwner = comment.user_id === user?.id;
    const hasReactions = comment.reactions_count > 0 || comment.likes_count > 0 || comment.dislikes_count > 0;

    // Mobile-optimized indentation and spacing
    const mobileIndent = depth > 0 ? 'ml-2 sm:ml-4 md:ml-6 lg:ml-8' : '';
    const mobilePadding = depth > 0 ? 'pl-2 sm:pl-3 md:pl-4' : '';
    const mobileBorder = depth > 0 ? 'border-l-2 sm:border-l-3 border-blue-200 dark:border-blue-800' : '';

    return (
      <div key={comment.id} className={`comment-thread ${mobileIndent}`}>
        <Card className={`mb-3 ${mobileBorder}`}>
          <CardContent className={`p-2 sm:p-3 md:p-4 ${mobilePadding}`}>
            <div className="flex space-x-2 sm:space-x-3">
              <ClickableAvatar
                src={comment.user?.avatar_url}
                name={comment.user?.full_name || comment.user?.username}
                className="h-6 w-6 sm:h-8 sm:w-8 flex-shrink-0"
                enableViewer={true}
              />
              
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center space-x-1 sm:space-x-2 flex-wrap">
                    <span 
                      className="text-xs sm:text-sm font-medium break-words cursor-pointer hover:underline"
                      onClick={() => comment.user_id && navigate(`/profile/${comment.user_id}`)}
                    >
                      {comment.user?.full_name || comment.user?.username || 'Anonymous'}
                    </span>
                    {comment.user?.verified && (
                      <Badge variant="secondary" className="text-xs px-1 py-0">
                        ✓ Verified
                      </Badge>
                    )}
                    {comment.is_edited && (
                      <span className="text-xs text-muted-foreground">(edited)</span>
                    )}
                  </div>
                  
                  {isOwner && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                          <MoreHorizontal className="h-3 w-3" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => {
                          setEditingComment(comment.id);
                          setEditContent(comment.content);
                        }}>
                          <Edit className="h-3 w-3 mr-2" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                          onClick={() => handleDeleteComment(comment.id)}
                          className="text-red-600"
                        >
                          <Trash2 className="h-3 w-3 mr-2" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </div>

                {editingComment === comment.id ? (
                  <div className="space-y-2">
                    <Textarea
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      className="min-h-20 text-sm"
                      placeholder="Edit your comment..."
                    />
                    <div className="flex space-x-2">
                      <Button
                        size="sm"
                        onClick={() => handleEditComment(comment.id)}
                        disabled={!editContent.trim()}
                      >
                        Save
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditingComment(null);
                          setEditContent('');
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2 sm:space-y-3">
                    <p className="text-xs sm:text-sm whitespace-pre-wrap break-words leading-relaxed">
                      <MentionDisplay text={comment.content} />
                    </p>
                    
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-0">
                      <div className="flex items-center space-x-1 sm:space-x-2 flex-wrap">
                        {/* Quick Reactions - Mobile optimized with active state */}
                        <div className="flex items-center space-x-1 overflow-x-auto pb-1">
                          {quickReactions.map((emoji) => {
                            const reactionType = getReactionTypeFromEmoji(emoji);
                            const isActive = comment.user_reactions?.reactions?.includes(reactionType || '');
                            
                            return (
                              <button
                                key={emoji}
                                onClick={() => addQuickReaction(comment.id, emoji)}
                                className={`w-6 h-6 sm:w-7 sm:h-7 text-sm sm:text-base hover:scale-110 transition-transform touch-target flex-shrink-0 rounded-full flex items-center justify-center ${
                                  isActive 
                                    ? 'bg-primary/20 text-primary ring-2 ring-primary/30' 
                                    : 'bg-muted/50 hover:bg-muted'
                                }`}
                                title={getReactionTypeFromEmoji(emoji) || ''}
                              >
                                {emoji}
                              </button>
                            );
                          })}
                        </div>

                        {/* Reaction Counts - Show actual emojis */}
                        {hasReactions && (
                          <div className="flex items-center space-x-1 sm:space-x-2 text-xs text-muted-foreground">
                            {comment.likes_count > 0 && (
                              <span className="flex items-center">
                                <ThumbsUp className="h-3 w-3 mr-1" />
                                {comment.likes_count}
                              </span>
                            )}
                            {comment.dislikes_count > 0 && (
                              <span className="flex items-center">
                                <ThumbsDown className="h-3 w-3 mr-1" />
                                {comment.dislikes_count}
                              </span>
                            )}
                            {comment.reactions_count > 0 && (
                              <div className="flex items-center space-x-1">
                                <span className="text-sm">💫</span>
                                <span>{comment.reactions_count}</span>
                              </div>
                            )}
                          </div>
                        )}
                        
                        {/* Show user's current reaction if any */}
                        {comment.user_reactions?.reactions && comment.user_reactions.reactions.length > 0 && (
                          <div className="flex items-center space-x-1 text-xs text-primary">
                            <span className="text-sm">
                              {comment.user_reactions.reactions[0] === 'thumbs_up' && '👍'}
                              {comment.user_reactions.reactions[0] === 'thumbs_down' && '👎'}
                              {comment.user_reactions.reactions[0] === 'heart' && '❤️'}
                              {comment.user_reactions.reactions[0] === 'star' && '⭐'}
                              {comment.user_reactions.reactions[0] === 'zap' && '⚡'}
                              {comment.user_reactions.reactions[0] === 'sparkles' && '✨'}
                              {comment.user_reactions.reactions[0] === 'award' && '🏆'}
                              {comment.user_reactions.reactions[0] === 'like' && '👏'}
                            </span>
                            <span className="text-xs">You reacted</span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between sm:justify-end space-x-2 sm:space-x-3 text-xs text-muted-foreground">
                        <span className="text-xs">{formatTimeAgo(comment.created_at)}</span>
                        
                        {canReply && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setReplyingTo(replyingTo === comment.id ? null : comment.id)}
                            className="h-8 px-2 sm:px-3 text-xs hover:bg-accent min-h-[32px]"
                          >
                            <Reply className="h-3 w-3 mr-1" />
                            <span className="hidden sm:inline">Reply</span>
                          </Button>
                        )}
                      </div>
                    </div>

                    {/* Reply Form */}
                    {replyingTo === comment.id && (
                      <div className="mt-3 p-2 sm:p-3 bg-muted rounded-lg">
                        <Textarea
                          id={`reply-${comment.id}`}
                          placeholder={`Reply to ${comment.user?.full_name || comment.user?.username || 'this comment'}...`}
                          className="min-h-16 mb-2 text-sm"
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault();
                              const target = e.target as HTMLTextAreaElement;
                              if (target.value.trim()) {
                                handleAddReply(comment.id, target.value);
                              }
                            }
                          }}
                        />
                        <div className="flex items-center justify-between">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                            className="p-2"
                          >
                            <Smile className="h-4 w-4" />
                          </Button>
                          
                          <div className="flex space-x-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setReplyingTo(null)}
                            >
                              Cancel
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => {
                                const textarea = document.getElementById(`reply-${comment.id}`) as HTMLTextAreaElement;
                                if (textarea?.value.trim()) {
                                  handleAddReply(comment.id, textarea.value);
                                }
                              }}
                              disabled={replySubmitting[comment.id]}
                            >
                              {replySubmitting[comment.id] ? (
                                <>
                                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                                  <span className="hidden sm:inline">Posting...</span>
                                </>
                              ) : (
                                <>
                                  <span className="hidden sm:inline">Reply</span>
                                  <span className="sm:hidden">Post</span>
                                </>
                              )}
                            </Button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Nested Replies with better mobile spacing */}
                    {comment.replies && comment.replies.length > 0 && (
                      <div className="mt-3 space-y-2 sm:space-y-3">
                        {/* Reply indicator for mobile */}
                        {depth === 0 && (
                          <div className="text-xs text-muted-foreground mb-2 px-2 py-1 bg-muted/50 rounded flex items-center space-x-1">
                            <MessageCircle className="h-3 w-3" />
                            <span>{comment.replies.length} repl{comment.replies.length === 1 ? 'y' : 'ies'}</span>
                          </div>
                        )}
                        
                        {/* Visual separator for replies */}
                        <div className="border-l-2 border-blue-200 dark:border-blue-800 ml-2 sm:ml-4 pl-2 sm:pl-4">
                          {comment.replies.map((reply) => renderComment(reply, depth + 1))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  };

  return (
    <div className="advanced-comment-system space-y-4">

      
      {/* New Comment Form */}
      <Card>
        <CardContent className="p-3 sm:p-4">
          <div className="flex space-x-2 sm:space-x-3">
            <ClickableAvatar
              src={user?.user_metadata?.avatar_url}
              name={user?.user_metadata?.full_name || user?.email}
              className="h-8 w-8 sm:h-10 sm:w-10 flex-shrink-0"
              enableViewer={true}
            />
            
            <div className="flex-1 space-y-2 sm:space-y-3">
              <MentionInput
                placeholder="Add a comment..."
                value={newComment}
                onChange={setNewComment}
                className="min-h-16 sm:min-h-20 resize-none text-sm"
                rows={2}
              />
              
              <div className="flex items-center justify-between">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                  className="p-2"
                >
                  <Smile className="h-4 w-4" />
                </Button>
                
                <Button
                  onClick={handleAddComment}
                  disabled={!newComment.trim() || submitting}
                  className="ml-auto text-sm"
                  size="sm"
                >
                  {submitting ? (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                      <span className="hidden sm:inline">Posting...</span>
                      <span className="sm:hidden">Post</span>
                    </>
                  ) : (
                    <>
                      <span className="hidden sm:inline">Post Comment</span>
                      <span className="sm:hidden">Post</span>
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Comments List */}
      <div className="comments-list space-y-4">
        {loadingComments ? (
          <div className="text-center py-8 text-muted-foreground">
            <RefreshCw className="h-12 w-12 mx-auto mb-3 opacity-50 animate-spin" />
            <p>Loading comments...</p>
          </div>
        ) : comments.length > 0 ? (
          comments.map((comment) => renderComment(comment))
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            <MessageCircle className="h-12 w-12 mx-auto mb-3 opacity-50" />
            <p>No comments yet. Be the first to comment!</p>
          </div>
        )}
      </div>
    </div>
  );
};
