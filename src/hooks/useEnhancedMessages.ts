import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface EnhancedMessage {
  id: string;
  sender_id: string;
  receiver_id?: string;
  group_id?: string;
  content?: string;
  media_url?: string;
  media_type?: string;
  file_name?: string;
  file_size?: number;
  reply_to?: string;
  delivery_status: 'sent' | 'delivered' | 'read';
  delivered_at?: string;
  read_at?: string;
  created_at: string;
  edited_at?: string;
  deleted_at?: string;
}

export interface GroupChat {
  id: string;
  name: string;
  description?: string;
  avatar_url?: string;
  created_by: string;
  member_count: number;
  created_at: string;
}

export interface TypingUser {
  userId: string;
  username: string;
}

export const useEnhancedMessages = (userId: string | undefined) => {
  const [messages, setMessages] = useState<EnhancedMessage[]>([]);
  const [groups, setGroups] = useState<GroupChat[]>([]);
  const [typingUsers, setTypingUsers] = useState<Map<string, TypingUser[]>>(new Map());
  const [lastSeenStatus, setLastSeenStatus] = useState<Map<string, { lastSeen: string; isOnline: boolean }>>(new Map());
  const [loading, setLoading] = useState(false);

  // Fetch messages for a conversation
  const fetchMessages = useCallback(async (conversationId: string, isGroup: boolean = false) => {
    if (!userId) return;

    setLoading(true);
    try {
      // Try both tables - messages and enhanced_messages
      let allMessages: any[] = [];
      
      // Fetch from existing messages table
      const messagesQuery = supabase
        .from('messages')
        .select('*')
        .order('created_at', { ascending: true });
      
      if (!isGroup) {
        messagesQuery.or(`and(sender_id.eq.${userId},receiver_id.eq.${conversationId}),and(sender_id.eq.${conversationId},receiver_id.eq.${userId})`);
        const { data: regularMessages } = await messagesQuery;
        if (regularMessages) {
          allMessages = regularMessages.map(msg => ({
            ...msg,
            delivery_status: msg.read ? 'read' : 'delivered'
          }));
        }
      }
      
      // Also try enhanced_messages table
      const enhancedQuery = supabase
        .from('enhanced_messages')
        .select('*')
        .order('created_at', { ascending: true });

      if (isGroup) {
        enhancedQuery.eq('group_id', conversationId);
      } else {
        enhancedQuery.or(`and(sender_id.eq.${userId},receiver_id.eq.${conversationId}),and(sender_id.eq.${conversationId},receiver_id.eq.${userId})`);
      }

      const { data: enhancedMessages } = await enhancedQuery;
      if (enhancedMessages) {
        allMessages = [...allMessages, ...enhancedMessages];
      }
      
      // Sort combined messages by date
      allMessages.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
      
      setMessages(allMessages as EnhancedMessage[]);
    } catch (error) {
      console.error('Error fetching messages:', error);
      toast.error('Failed to load messages');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  // Send a message
  const sendMessage = useCallback(async (
    content: string,
    receiverId?: string,
    groupId?: string,
    replyTo?: string,
    mediaUrl?: string,
    mediaType?: string
  ) => {
    if (!userId) return;

    try {
      const messageData: any = {
        sender_id: userId,
        content: content || null,
        reply_to: replyTo || null,
        media_url: mediaUrl || null,
        media_type: mediaType || null,
        delivery_status: 'sent'
      };

      if (groupId) {
        messageData.group_id = groupId;
      } else if (receiverId) {
        messageData.receiver_id = receiverId;
      } else {
        throw new Error('Either receiverId or groupId must be provided');
      }

      const { data, error } = await supabase
        .from('enhanced_messages')
        .insert(messageData)
        .select()
        .single();

      if (error) throw error;

      setMessages(prev => [...prev, data as EnhancedMessage]);
      
      // Update delivery status to delivered if recipient is online
      if (receiverId) {
        const recipientStatus = lastSeenStatus.get(receiverId);
        if (recipientStatus?.isOnline) {
          updateMessageStatus(data.id, 'delivered');
        }
      }

      return data;
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Failed to send message');
      throw error;
    }
  }, [userId, lastSeenStatus]);

  // Update message delivery status
  const updateMessageStatus = useCallback(async (messageId: string, status: 'delivered' | 'read') => {
    try {
      const updateData: any = {
        delivery_status: status
      };

      if (status === 'delivered') {
        updateData.delivered_at = new Date().toISOString();
      } else if (status === 'read') {
        updateData.read_at = new Date().toISOString();
      }

      const { error } = await supabase
        .from('enhanced_messages')
        .update(updateData)
        .eq('id', messageId);

      if (error) throw error;

      setMessages(prev => prev.map(msg =>
        msg.id === messageId
          ? { ...msg, ...updateData }
          : msg
      ));
    } catch (error) {
      console.error('Error updating message status:', error);
    }
  }, []);

  // Mark messages as read
  const markMessagesAsRead = useCallback(async (conversationId: string, isGroup: boolean = false) => {
    if (!userId) return;

    try {
      const query = supabase
        .from('enhanced_messages')
        .update({ 
          delivery_status: 'read', 
          read_at: new Date().toISOString() 
        })
        .eq('delivery_status', 'delivered');

      if (isGroup) {
        query.eq('group_id', conversationId);
      } else {
        query.eq('sender_id', conversationId).eq('receiver_id', userId);
      }

      const { error } = await query;
      if (error) throw error;

      setMessages(prev => prev.map(msg => {
        if (isGroup && msg.group_id === conversationId && msg.sender_id !== userId) {
          return { ...msg, delivery_status: 'read', read_at: new Date().toISOString() };
        } else if (!isGroup && msg.sender_id === conversationId && msg.receiver_id === userId) {
          return { ...msg, delivery_status: 'read', read_at: new Date().toISOString() };
        }
        return msg;
      }));
    } catch (error) {
      console.error('Error marking messages as read:', error);
    }
  }, [userId]);

  // Update typing status
  const updateTypingStatus = useCallback(async (conversationId: string, isTyping: boolean, isGroup: boolean = false) => {
    if (!userId) return;

    try {
      const data: any = {
        user_id: userId,
        is_typing: isTyping,
        updated_at: new Date().toISOString()
      };

      if (isGroup) {
        data.group_id = conversationId;
      } else {
        data.conversation_id = conversationId;
      }

      const { error } = await supabase
        .from('typing_indicators')
        .upsert(data, {
          onConflict: isGroup ? 'user_id,group_id' : 'user_id,conversation_id'
        });

      if (error) throw error;
    } catch (error) {
      console.error('Error updating typing status:', error);
    }
  }, [userId]);

  // Update last seen status
  const updateLastSeen = useCallback(async () => {
    if (!userId) return;

    try {
      const { error } = await supabase
        .from('user_last_seen')
        .upsert({
          user_id: userId,
          last_seen_at: new Date().toISOString(),
          is_online: true
        });

      if (error) throw error;
    } catch (error) {
      console.error('Error updating last seen:', error);
    }
  }, [userId]);

  // Fetch user groups
  // Fetch groups function
  const fetchGroups = useCallback(async () => {
    if (!userId) return;

    // console.log('🔍 Fetching groups for user:', userId);
    try {
      // First get the groups the user is a member of
      const { data: memberData, error: memberError } = await supabase
        .from('group_chat_members')
        .select(`
          group_id,
          role,
          group_chats!inner(
            id,
            name,
            description,
            avatar_url,
            created_by,
            member_count,
            created_at
          )
        `)
        .eq('user_id', userId);

      if (memberError) {
        console.error('❌ Error fetching user groups:', memberError);
        setGroups([]);
        return;
      }

      // console.log('📋 User groups found:', memberData);

      if (!memberData || memberData.length === 0) {
        // console.log('ℹ️ No groups found for user');
        setGroups([]);
        return;
      }

      // Now fetch all members for each group
      const groupsWithMembers = await Promise.all(
        memberData.map(async (item) => {
          const group = item.group_chats;
          
          // Fetch all members for this group
          const { data: allMembers, error: membersError } = await supabase
            .from('group_chat_members')
            .select(`
              id,
              user_id,
              role,
              joined_at,
              user:profiles(
                full_name,
                username,
                avatar_url
              )
            `)
            .eq('group_id', group.id);

          if (membersError) {
            console.error('❌ Error fetching members for group:', group.id, membersError);
            return { ...group, members: [], userRole: item.role };
          }

          // console.log(`👥 Members for group ${group.name}:`, allMembers);

          return {
            ...group,
            members: allMembers || [],
            userRole: item.role
          };
        })
      );

      // console.log('✅ Groups with members loaded:', groupsWithMembers);
      setGroups(groupsWithMembers);
      
    } catch (error) {
      console.error('❌ Error in fetchGroups:', error);
      setGroups([]);
    }
  }, [userId]);

  // Set up real-time subscriptions
  useEffect(() => {
    if (!userId) return;

    // Update last seen on mount
    updateLastSeen();
    
    // Set up interval to update last seen every 60 seconds (reduced frequency)
    const lastSeenInterval = setInterval(updateLastSeen, 60000);

    // Subscribe to messages with throttling
    let messageTimeoutId: NodeJS.Timeout;
    const throttledMessageUpdate = (newMessage: EnhancedMessage, eventType: string) => {
      clearTimeout(messageTimeoutId);
      messageTimeoutId = setTimeout(() => {
        if (eventType === 'INSERT') {
          if (newMessage.sender_id === userId || 
              newMessage.receiver_id === userId ||
              groups.some(g => g.id === newMessage.group_id)) {
            setMessages(prev => [...prev, newMessage]);
          }
        } else if (eventType === 'UPDATE') {
          setMessages(prev => prev.map(msg =>
            msg.id === newMessage.id ? newMessage : msg
          ));
        }
      }, 1000); // Throttle message updates to 1 second
    };

    const messagesChannel = supabase
      .channel('enhanced_messages_realtime')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'enhanced_messages'
      }, (payload) => {
        const message = payload.new as EnhancedMessage;
        throttledMessageUpdate(message, payload.eventType);
      })
      .subscribe();

    // Subscribe to typing indicators
    const typingChannel = supabase
      .channel('typing_indicators_realtime')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'typing_indicators'
      }, async (payload) => {
        const indicator = payload.new as any;
        if (indicator && indicator.user_id !== userId) {
          // Fetch user info
          const { data: profile } = await supabase
            .from('profiles')
            .select('username')
            .eq('id', indicator.user_id)
            .single();

          if (profile) {
            const conversationKey = indicator.group_id || indicator.conversation_id;
            setTypingUsers(prev => {
              const newMap = new Map(prev);
              const users = newMap.get(conversationKey) || [];
              
              if (indicator.is_typing) {
                if (!users.find(u => u.userId === indicator.user_id)) {
                  users.push({ userId: indicator.user_id, username: profile.username });
                }
              } else {
                const filtered = users.filter(u => u.userId !== indicator.user_id);
                if (filtered.length === 0) {
                  newMap.delete(conversationKey);
                  return newMap;
                }
                newMap.set(conversationKey, filtered);
                return newMap;
              }
              
              newMap.set(conversationKey, users);
              return newMap;
            });
          }
        }
      })
      .subscribe();

    // Subscribe to last seen updates
    const lastSeenChannel = supabase
      .channel('user_last_seen_realtime')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'user_last_seen'
      }, (payload) => {
        const lastSeen = payload.new as any;
        if (lastSeen && lastSeen.user_id !== userId) {
          setLastSeenStatus(prev => {
            const newMap = new Map(prev);
            newMap.set(lastSeen.user_id, {
              lastSeen: lastSeen.last_seen_at,
              isOnline: lastSeen.is_online
            });
            return newMap;
          });
        }
      })
      .subscribe();

    // Cleanup on unmount
    return () => {
      clearInterval(lastSeenInterval);
      clearTimeout(messageTimeoutId);
      
      // Mark user as offline
      supabase
        .from('user_last_seen')
        .update({
          is_online: false,
          last_seen_at: new Date().toISOString()
        })
        .eq('user_id', userId)
        .then(() => {});

      supabase.removeChannel(messagesChannel);
      supabase.removeChannel(typingChannel);
      supabase.removeChannel(lastSeenChannel);
    };
  }, [userId, groups, updateLastSeen]);

  return {
    messages,
    groups,
    typingUsers,
    lastSeenStatus,
    loading,
    fetchMessages,
    sendMessage,
    updateMessageStatus,
    markMessagesAsRead,
    updateTypingStatus,
    fetchGroups
  };
};