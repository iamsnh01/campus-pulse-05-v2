import { supabase } from '@/integrations/supabase/client';

// Utility function to extract mentions from text
export const extractMentions = (text: string): string[] => {
  const mentionRegex = /@(\w+)/g;
  const mentions: string[] = [];
  let match;
  
  while ((match = mentionRegex.exec(text)) !== null) {
    mentions.push(match[1]);
  }
  
  return [...new Set(mentions)]; // Remove duplicates
};

// Utility function to create mention notifications
export const createMentionNotifications = async (text: string, postId: string, commentId?: string) => {
  const mentions = extractMentions(text);
  
  if (mentions.length === 0) return;

  try {
    // Get user IDs for mentioned usernames
    const { data: users, error } = await supabase
      .from('profiles')
      .select('id, username')
      .in('username', mentions);

    if (error) {
      console.error('Error fetching mentioned users:', error);
      return;
    }

    if (!users || users.length === 0) return;

    // Create notifications for each mentioned user
    const notifications = users.map(user => ({
      user_id: user.id,
      type: 'mention',
      title: 'You were mentioned',
      message: commentId 
        ? 'You were mentioned in a comment'
        : 'You were mentioned in a post',
      data: {
        post_id: postId,
        comment_id: commentId || null,
        mentioned_by: user.id
      },
      read: false,
      created_at: new Date().toISOString()
    }));

    const { error: notificationError } = await supabase
      .from('notifications')
      .insert(notifications);

    if (notificationError) {
      console.error('Error creating mention notifications:', notificationError);
    }
  } catch (error) {
    console.error('Error in createMentionNotifications:', error);
  }
};
