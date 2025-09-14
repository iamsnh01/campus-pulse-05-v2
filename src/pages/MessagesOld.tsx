import { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Layout } from '@/components/ui/layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ClickableAvatar } from '@/components/ui/clickable-avatar';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';

import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useAuth } from '@/hooks/useAuth';
import { useResponsive, useTouchDevice } from '@/hooks/use-mobile';
import { supabase, supabaseAdmin } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useEnhancedMessages } from '@/hooks/useEnhancedMessages';
import { EnhancedMessageList } from '@/components/messages/EnhancedMessageList';
import { MessageSearch } from '@/components/messages/MessageSearch';
import { GroupChatDialog } from '@/components/messages/GroupChatDialog';
import { TypingIndicator } from '@/components/messages/TypingIndicator';
import { LastSeenStatus } from '@/components/messages/LastSeenStatus';
import { MessageDeliveryStatus } from '@/components/messages/MessageDeliveryStatus';
import { MessageEffects } from '@/components/messages/MessageEffects';
import { ChatThemeDialog } from '@/components/messages/ChatThemeDialog';


import EmojiPicker from 'emoji-picker-react';
import { 
  Search, 
  Send, 
  Paperclip, 
  Phone, 
  Video, 
  MoreVertical,
  Smile,
  Image as ImageIcon,
  Calendar,
  Clock,
  Check,
  CheckCheck,
  Users,
  MessageSquare,
  MessageCircle,
  ArrowLeft,
  ArrowDown,
  Mic,
  Paperclip as Attachment,
  Image,
  File,
  X,
  Copy,
  Trash2,
  Star,
  MoreHorizontal,
  Eye,
  EyeOff,
  Heart,
  ThumbsUp,
  ThumbsDown,
  Laugh,
  AlertTriangle,
  CheckCircle,
  Volume2,
  VolumeX,
  Zap,
  Settings,
  Info,
  Camera,
  MapPin,
  Link as LinkIcon,
  Download,
  ExternalLink,
  Reply,
  Forward,
  Save,
  Pin,
  Sparkles
} from 'lucide-react';

import { MediaMessageUpload } from '@/components/MediaMessageUpload';
import { CallInterface } from '@/components/calling/CallInterface';

interface Profile {
  id: string;
  username: string;
  full_name: string;
  avatar_url?: string;
  college?: string;
  batch?: string;
  bio?: string;
  phone?: string;
  is_online?: boolean;
  last_seen?: string;
}

interface Message {
  id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  created_at: string;
  read?: boolean;
  media_url?: string;
  media_type?: string;
  file_name?: string;
  file_size?: number;
  reply_to?: string | null;
}

interface Conversation {
  user_id: string;
  username: string;
  full_name: string;
  avatar_url?: string;
  college?: string;
  batch?: string;
  bio?: string;
  phone?: string;
  is_online?: boolean;
  last_seen?: string;
  latest_message: string;
  latest_message_time: string;
  unread_count: number;
  message_id?: string;
  last_read_at?: string;
}

export const Messages = () => {
  const { user } = useAuth();
  const { isMobile, isTablet, isDesktop } = useResponsive();
  const isTouchDevice = useTouchDevice();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const lastMarkedConversationRef = useRef<string | null>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageInput, setMessageInput] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [typingUsers, setTypingUsers] = useState<Set<string>>(new Set());
  const [isOnline, setIsOnline] = useState<{ [key: string]: boolean }>({});
  const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());
  const [showCamera, setShowCamera] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [showMessageSearch, setShowMessageSearch] = useState(false);
  const [messageSearchQuery, setMessageSearchQuery] = useState('');
  const [showMessageMenu, setShowMessageMenu] = useState<string | null>(null);
  const [showReactionPicker, setShowReactionPicker] = useState<string | null>(null);
  const [showForwardDialog, setShowForwardDialog] = useState<Message | null>(null);
  const [showMediaUpload, setShowMediaUpload] = useState(false);
  const [showCallDialog, setShowCallDialog] = useState(false);
  const [callType, setCallType] = useState<'audio' | 'video'>('video');
  const [currentCallId, setCurrentCallId] = useState<string | null>(null);
  const [isCallInitiating, setIsCallInitiating] = useState(false);
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);

  // Enhanced features state
  const [showChatThemeDialog, setShowChatThemeDialog] = useState(false);
  const [showGroupDialog, setShowGroupDialog] = useState(false);
  const [chatTheme, setChatTheme] = useState({
    primary_color: '#3b82f6',
    secondary_color: '#8b5cf6',
    background_type: 'gradient' as 'solid' | 'gradient' | 'image',
    background_value: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    bubble_style: 'rounded' as 'rounded' | 'square' | 'bubble',
    font_size: 'medium' as 'small' | 'medium' | 'large'
  });

  // Mobile navigation state
  const [showConversationList, setShowConversationList] = useState(true);
  const [showChat, setShowChat] = useState(false);

  // Initialize mobile navigation based on screen size
  useEffect(() => {
    if (isMobile || isTablet) {
      setShowConversationList(true);
      setShowChat(false);
    } else {
      setShowConversationList(true);
      setShowChat(true);
    }
  }, [isMobile, isTablet]);

  // Emoji reactions
  const reactions = ['👍', '❤️', '😂', '😮', '😢', '😡'];

  const scrollToBottom = () => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const scrollToBottomImmediate = () => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'auto' });
    }
  };

  // Scroll to bottom when messages change
  useEffect(() => {
    if (messages.length > 0) {
      // Use immediate scroll for initial load, smooth for new messages
      const isInitialLoad = messages.length === 1;
      if (isInitialLoad) {
        // Small delay to ensure DOM is rendered
        setTimeout(() => scrollToBottomImmediate(), 100);
      } else {
        scrollToBottom();
      }
    }
  }, [messages]);

  // Scroll to bottom when conversation changes
  useEffect(() => {
    if (selectedConversation?.user_id) {
      // Scroll to bottom when switching conversations
      setTimeout(() => scrollToBottomImmediate(), 150);
    }
  }, [selectedConversation?.user_id]);

  // Track scroll position to show/hide scroll-to-bottom button
  useEffect(() => {
    const messagesContainer = document.getElementById('messages-container');
    if (!messagesContainer) return;

    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = messagesContainer;
      const isNearBottom = scrollHeight - scrollTop - clientHeight < 100;
      setShowScrollToBottom(!isNearBottom);
    };

    messagesContainer.addEventListener('scroll', handleScroll);
    return () => messagesContainer.removeEventListener('scroll', handleScroll);
  }, [selectedConversation?.user_id]);

  // Close emoji picker when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (showEmojiPicker) {
        const target = event.target as HTMLElement;
        if (!target.closest('.emoji-picker-container') && !target.closest('.emoji-button')) {
          setShowEmojiPicker(false);
        }
      }
    };

    const handleEscapeKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && showEmojiPicker) {
        setShowEmojiPicker(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscapeKey);
    
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscapeKey);
    };
  }, [showEmojiPicker]);

  const fetchConversations = useCallback(async () => {
    if (!user) return;

    try {
      // Get all messages for the user
      const { data: messagesData, error: messagesError } = await supabase
        .from('messages')
        .select('*')
        .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
        .order('created_at', { ascending: false });

      if (messagesError) {
        console.error('Error fetching messages:', messagesError);
        return;
      }

      if (!messagesData || messagesData.length === 0) {
        setConversations([]);
        return;
      }

      // Get unique user IDs from messages
      const userIds = new Set<string>();
      messagesData.forEach((message: any) => {
        if (message.sender_id !== user.id) {
          userIds.add(message.sender_id);
        }
        if (message.receiver_id !== user.id) {
          userIds.add(message.receiver_id);
        }
      });

      // Fetch profiles for all unique users
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('id, username, full_name, avatar_url')
        .in('id', Array.from(userIds));

      if (profilesError) {
        console.error('Error fetching profiles:', profilesError);
        return;
      }

      // Create a map of profiles for quick lookup
      const profilesMap = new Map();
      profilesData?.forEach((profile: any) => {
        profilesMap.set(profile.id, profile);
      });

      // Process messages to create conversations
      const conversationsMap = new Map<string, Conversation>();
      
      messagesData.forEach((message: any) => {
        const isUserSender = message.sender_id === user.id;
        const otherUserId = isUserSender ? message.receiver_id : message.sender_id;
        const otherUser = profilesMap.get(otherUserId);
        
        if (otherUser && !conversationsMap.has(otherUserId)) {
          conversationsMap.set(otherUserId, {
            user_id: otherUser.id,
            username: otherUser.username,
            full_name: otherUser.full_name,
            avatar_url: otherUser.avatar_url,
            latest_message: message.content || 'Media message',
            latest_message_time: message.created_at,
            unread_count: 0,
            message_id: message.id
          });
        }
      });
      
      setConversations(Array.from(conversationsMap.values()));
    } catch (error) {
      console.error('Unexpected error fetching conversations:', error);
    }
  }, [user]);

  const fetchMessages = useCallback(async (conversationUserId: string) => {
    if (!user || !conversationUserId) return;

    setMessagesLoading(true);
    try {
      const { data: messagesData, error } = await supabase
        .from('messages')
        .select('*')
        .or(`and(sender_id.eq.${user.id},receiver_id.eq.${conversationUserId}),and(sender_id.eq.${conversationUserId},receiver_id.eq.${user.id})`)
        .order('created_at', { ascending: true });

      if (error) {
        console.error('Error fetching messages:', error);
        return;
      }

      setMessages(messagesData || []);
      
      // Scroll to bottom after messages are loaded
      if (messagesData && messagesData.length > 0) {
        setTimeout(() => scrollToBottomImmediate(), 200);
      }
    } catch (error) {
      console.error('Unexpected error fetching messages:', error);
    } finally {
      setMessagesLoading(false);
    }
  }, [user]);

  const markMessagesAsRead = useCallback(async (conversationUserId: string) => {
    if (!user || !conversationUserId) return;

    try {
      const { error } = await supabase
        .from('messages')
        .update({ read: true })
        .eq('sender_id', conversationUserId)
        .eq('receiver_id', user.id)
        .eq('read', false);

      if (error) {
        console.error('Error marking messages as read:', error);
        return;
      }

      console.log(`Marked messages as read for conversation with ${conversationUserId}`);
      await fetchConversations();
    } catch (error) {
      console.error('Unexpected error marking messages as read:', error);
    }
  }, [user, fetchConversations]);

  useEffect(() => {
    if (selectedConversation?.user_id && 
        lastMarkedConversationRef.current !== selectedConversation.user_id) {
      const unreadMessages = messages.filter(m => 
        m.sender_id === selectedConversation.user_id && 
        m.receiver_id === user?.id && 
        !m.read
      );
      
      if (unreadMessages.length > 0) {
        markMessagesAsRead(selectedConversation.user_id);
        lastMarkedConversationRef.current = selectedConversation.user_id;
      }
    }
  }, [selectedConversation?.user_id, user?.id, markMessagesAsRead, messages]);

  useEffect(() => {
    if (!user) return;

    fetchConversations();

    // Real-time messages subscription - optimized
    const messagesChannel = supabase
      .channel('messages_realtime')
      .on('postgres_changes', 
        { 
          event: 'INSERT', 
          schema: 'public', 
          table: 'messages' 
        }, 
        (payload) => {
          const newMessage = payload.new as Message;
          
          if ((newMessage.sender_id === user.id || newMessage.receiver_id === user.id)) {
            // Only add if not already present (avoid duplicates)
            setMessages(prev => {
              const exists = prev.some(msg => msg.id === newMessage.id);
              if (!exists) {
                return [...prev, newMessage];
              }
              return prev;
            });
            
            // Only update conversations if this is a new conversation
            const isNewConversation = !conversations.some(c => 
              c.user_id === (newMessage.sender_id === user.id ? newMessage.receiver_id : newMessage.sender_id)
            );
            
            if (isNewConversation) {
              fetchConversations();
            }
          }
        }
      )
      .on('postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'messages'
        },
        (payload) => {
          const updatedMessage = payload.new as Message;
          
          if ((updatedMessage.sender_id === user.id || updatedMessage.receiver_id === user.id)) {
            setMessages(prev => prev.map(msg => 
              msg.id === updatedMessage.id ? updatedMessage : msg
            ));
          }
        }
      )
      .subscribe();

    // Presence tracking
    const presenceChannel = supabase
      .channel('presence')
      .on('presence', { event: 'sync' }, () => {
        const presenceState = presenceChannel.presenceState();
        const online = new Set<string>();
        
        Object.values(presenceState).forEach((presences: any) => {
          presences.forEach((presence: any) => {
            if (presence.user_id !== user.id) {
              online.add(presence.user_id);
            }
          });
        });
        
        setOnlineUsers(online);
        console.log('Online users:', Array.from(online));
      })
      .on('presence', { event: 'join' }, ({ newPresences }) => {
        console.log('User joined:', newPresences);
      })
      .on('presence', { event: 'leave' }, ({ leftPresences }) => {
        console.log('User left:', leftPresences);
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await presenceChannel.track({
            user_id: user.id,
            online_at: new Date().toISOString(),
          });
        }
      });

    // Typing indicators
    const typingChannel = supabase
      .channel('typing')
      .on('broadcast', { event: 'typing' }, (payload) => {
        const { user_id, is_typing, conversation_id } = payload.payload;
        
        if (user_id !== user.id && conversation_id === selectedConversation?.user_id) {
          setTypingUsers(prev => {
            const newSet = new Set(prev);
            if (is_typing) {
              newSet.add(user_id);
            } else {
              newSet.delete(user_id);
            }
            return newSet;
          });
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(messagesChannel);
      supabase.removeChannel(presenceChannel);
      supabase.removeChannel(typingChannel);
      
      // Clear typing timeout
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, [user, fetchConversations, selectedConversation?.user_id]);

  useEffect(() => {
    const userId = searchParams.get('user');
    if (userId && user) {
      // Don't try to message yourself
      if (userId === user.id) {
        console.log('Cannot message yourself');
        return;
      }

      // First check if conversation already exists
      const existingConversation = conversations.find(c => c.user_id === userId);
      if (existingConversation) {
        setSelectedConversation(existingConversation);
        fetchMessages(userId);
        
        // Update mobile navigation
        if (isMobile || isTablet) {
          setShowConversationList(false);
          setShowChat(true);
        }
        return;
      }

      // If conversations have loaded but no conversation exists, create one
      if (conversations.length >= 0) { // Changed from > 0 to >= 0 to handle empty conversations
        createNewConversation(userId);
      }
    }
  }, [searchParams, conversations, fetchMessages, user, isMobile, isTablet]);

  const createNewConversation = async (userId: string) => {
    try {
      // Fetch the user's profile to create the conversation
      const { data: userProfile, error } = await supabase
        .from('profiles')
        .select('id, username, full_name, avatar_url')
        .eq('id', userId)
        .single();

      if (error || !userProfile) {
        console.error('Error fetching user profile:', error);
        toast({
          title: "Error",
          description: "Could not find user profile",
          variant: "destructive"
        });
        return;
      }

      // Create a new conversation object
      const newConversation: Conversation = {
        user_id: userProfile.id,
        username: userProfile.username,
        full_name: userProfile.full_name,
        avatar_url: userProfile.avatar_url,
        latest_message: '',
        latest_message_time: new Date().toISOString(),
        unread_count: 0
      };

      // Add it to conversations if it doesn't exist
      setConversations(prev => {
        const exists = prev.find(c => c.user_id === userId);
        if (!exists) {
          return [newConversation, ...prev];
        }
        return prev;
      });

      // Set as selected conversation
      setSelectedConversation(newConversation);
      
      // Initialize empty messages
      setMessages([]);
      
      // Update mobile navigation
      if (isMobile || isTablet) {
        setShowConversationList(false);
        setShowChat(true);
      }

      console.log('Created new conversation with:', userProfile.full_name || userProfile.username);
      
    } catch (error) {
      console.error('Error creating new conversation:', error);
      toast({
        title: "Error",
        description: "Failed to create conversation",
        variant: "destructive"
      });
    }
  };

  const handleSendMessage = async () => {
    if (!user || !selectedConversation || !messageInput.trim()) return;

    const finalContent = messageInput.trim();
    const tempId = `temp-${Date.now()}`;
    
    // Create optimistic message
    const optimisticMessage: Message = {
      id: tempId,
      sender_id: user.id,
      receiver_id: selectedConversation.user_id,
      content: finalContent,
      created_at: new Date().toISOString(),
      read: false
    };

    // Add message immediately to UI (optimistic update)
    setMessages(prev => [...prev, optimisticMessage]);
    setMessageInput('');
    setReplyingTo(null);
    
    // Scroll to bottom immediately
    setTimeout(() => scrollToBottomImmediate(), 100);

    try {
      // Send to server
      const { data: messageData, error } = await supabase
        .from('messages')
        .insert({
          sender_id: user.id,
          receiver_id: selectedConversation.user_id,
          content: finalContent,
          created_at: new Date().toISOString()
        })
        .select()
        .single();

      if (error) throw error;

      // Replace optimistic message with real one
      setMessages(prev => prev.map(msg => 
        msg.id === tempId ? messageData : msg
      ));

      // Create notification for the receiver
      try {
        const { data: currentUserProfile } = await supabase
          .from('profiles')
          .select('full_name, username')
          .eq('id', user.id)
          .single();

        const senderName = currentUserProfile?.full_name || currentUserProfile?.username || 'Someone';

        // Try RPC first, then direct insert
        const { error: notificationError } = await supabase
          .rpc('create_notification', {
            p_user_id: selectedConversation.user_id,
            p_type: 'message',
            p_title: 'New Message',
            p_message: `${senderName} sent you a message`,
            p_related_user_id: user.id
          });

        if (notificationError) {
          console.error('Failed to create message notification:', notificationError);
          // Try direct insert
          await supabase
            .from('notifications')
            .insert({
              user_id: selectedConversation.user_id,
              type: 'message',
              title: 'New Message',
              message: `${senderName} sent you a message`,
              related_user_id: user.id,
              related_message_id: messageData.id
            });
        }
      } catch (notificationErr) {
        console.error('Message notification creation error:', notificationErr);
      }

      // Update conversations list
      await fetchConversations();
      
    } catch (error) {
      console.error('Error sending message:', error);
      
      // Remove optimistic message on error
      setMessages(prev => prev.filter(msg => msg.id !== tempId));
      
      toast({
        title: "Error",
        description: "Failed to send message",
        variant: "destructive"
      });
    }
  };

  const handleReplyToMessage = (message: Message) => {
    setReplyingTo(message);
    setShowMessageMenu(null);
  };

  const handleForwardMessage = (message: Message) => {
    setShowForwardDialog(message);
    setShowMessageMenu(null);
  };

  const handleAddReaction = async (messageId: string, reaction: string) => {
    try {
      // Implementation for reactions would go here
      setShowReactionPicker(null);
      
      toast({
        title: "Reaction Added",
        description: `Added ${reaction} reaction`,
        variant: "default"
      });
    } catch (error) {
      console.error('Error adding reaction:', error);
    }
  };

  // Enhanced features handler for message effects
  const handleMessageEffect = async (messageId: string, effectType: string) => {
    console.log('Applying effect:', effectType, 'to message:', messageId);
    // Effect will be shown in the MessageEffects component
  };


  // Call handling functions
  const handleCall = async (type: 'audio' | 'video') => {
    console.log('handleCall called with:', { type, user: user?.id, selectedConversation: selectedConversation?.user_id });
    
    if (!user || !selectedConversation) {
      console.log('Missing user or conversation:', { user: !!user, selectedConversation: !!selectedConversation });
      toast({
        title: "Error",
        description: "Please select a conversation to call.",
        variant: "destructive"
      });
      return;
    }

    if (isCallInitiating) {
      console.log('Call already initiating, ignoring...');
      return;
    }

    setIsCallInitiating(true);

    try {
      // Try to create call record in database first
      let callId = null;
      try {
        console.log('Attempting to create call record in database...');
        const { data: callData, error: callError } = await supabase
          .from('user_calls')
          .insert({
            caller_id: user.id,
            receiver_id: selectedConversation.user_id,
            call_type: type,
            status: 'initiated'
          })
          .select()
          .single();

        if (callError) {
          console.warn('Database call creation failed, continuing with local call:', callError);
        } else {
          callId = callData.id;
          console.log('Call record created successfully:', callId);
        }
      } catch (dbError) {
        console.warn('Database error, continuing with local call:', dbError);
      }

      // Ensure we have a call ID for WebRTC to work (use local ID if database failed)
      if (!callId) {
        callId = `local_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        console.log('Using local call ID:', callId);
      }

      // Proceed with call regardless of database success
      console.log('Setting call state:', { type, callId });
      setCallType(type);
      setCurrentCallId(callId);
      setShowCallDialog(true);

      toast({
        title: "Call Initiated",
        description: `Initiating ${type} call with ${selectedConversation.full_name || selectedConversation.username}...`,
      });

    } catch (error) {
      console.error('Error initiating call:', error);
      toast({
        title: "Error",
        description: "Failed to initiate call. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsCallInitiating(false);
    }
  };

  const handleCallEnd = async () => {
    // Try to update call status in database if we have a database call ID
    if (currentCallId && !currentCallId.startsWith('local_')) {
      try {
        await supabase
          .from('user_calls')
          .update({ 
            status: 'ended',
            ended_at: new Date().toISOString()
          })
          .eq('id', currentCallId);
      } catch (error) {
        console.warn('Failed to update call status in database:', error);
      }
    }

    setShowCallDialog(false);
    setCurrentCallId(null);
  };

  const handleCameraCapture = async () => {
    try {
      if (showCamera) {
        // Stop camera if already active
        if (cameraStream) {
          cameraStream.getTracks().forEach(track => track.stop());
          setCameraStream(null);
        }
        setShowCamera(false);
        return;
      }

      // Start camera
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          facingMode: 'environment', // Use back camera on mobile
          width: { ideal: 1280 },
          height: { ideal: 720 }
        } 
      });
      
      setCameraStream(stream);
      setShowCamera(true);
    } catch (error) {
      console.error('Error accessing camera:', error);
      toast({
        title: "Camera Error",
        description: "Unable to access camera. Please check permissions.",
        variant: "destructive"
      });
    }
  };

  const capturePhoto = () => {
    if (!cameraStream) return;
    
    const video = document.createElement('video');
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    
    video.srcObject = cameraStream;
    video.onloadedmetadata = () => {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      if (context) {
        context.drawImage(video, 0, 0);
        canvas.toBlob((blob) => {
          if (blob) {
            // Convert blob to file and send
            const file = { name: `photo_${Date.now()}.jpg`, type: 'image/jpeg', blob };
            handlePhotoCapture(file as any);
          }
        }, 'image/jpeg', 0.8);
      }
    };
  };

  const handlePhotoCapture = async (file: File) => {
    try {
      // Stop camera
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
        setCameraStream(null);
      }
      setShowCamera(false);

      // Send photo using existing media upload logic
      if (selectedConversation) {
        // You can integrate this with your existing media upload system
        toast({
          title: "Photo Captured",
          description: "Photo captured successfully!",
        });
        
        // Here you would typically upload the file and send the message
        // For now, we'll just show a success message
      }
    } catch (error) {
      console.error('Error handling photo capture:', error);
      toast({
        title: "Error",
        description: "Failed to process photo",
        variant: "destructive"
      });
    }
  };

  const handleCopyMessage = (content: string) => {
    navigator.clipboard.writeText(content);
    toast({
      title: "Message copied",
      description: "Message content copied to clipboard",
    });
    setShowMessageMenu(null);
  };

  const handleDeleteMessage = async (messageId: string) => {
    try {
      const { error } = await supabase
        .from('messages')
        .delete()
        .eq('id', messageId);

      if (error) {
        throw error;
      }

      // Remove message from local state
      setMessages(prev => prev.filter(msg => msg.id !== messageId));
      
      toast({
        title: "Message deleted",
        description: "Message has been deleted",
      });
    } catch (error) {
      console.error('Error deleting message:', error);
      toast({
        title: "Error",
        description: "Failed to delete message",
        variant: "destructive"
      });
    }
    setShowMessageMenu(null);
  };


  const selectConversation = (conversation: Conversation) => {
    setMessages([]);
    setMessagesLoading(true);
    setIsTyping(false);
    setMessageInput('');
    setSelectedConversation(conversation);
    navigate(`/messages?user=${conversation.user_id}`);
    
    if (isMobile) {
      setShowConversationList(false);
      setShowChat(true);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleTyping = useCallback(async () => {
    if (!user || !selectedConversation) return;

    // Use the existing typing channel instead of creating a new one
    const typingChannel = supabase.channel('typing');
    
    // Send typing indicator immediately
    await typingChannel.send({
      type: 'broadcast',
      event: 'typing',
      payload: {
        user_id: user.id,
        is_typing: true,
        conversation_id: selectedConversation.user_id
      }
    });

    // Clear any existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Stop typing after 2 seconds (faster response)
    typingTimeoutRef.current = setTimeout(async () => {
      await typingChannel.send({
        type: 'broadcast',
        event: 'typing',
        payload: {
          user_id: user.id,
          is_typing: false,
          conversation_id: selectedConversation.user_id
        }
      });
    }, 2000);
  }, [user, selectedConversation]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (showMessageMenu && !(event.target as Element).closest('.message-menu')) {
        setShowMessageMenu(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showMessageMenu]);

  if (!user) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-screen">
          <p>Please log in to access messages.</p>
        </div>
      </Layout>
    );
  }

  const filteredMessages = messages.filter(message =>
    message.content?.toLowerCase().includes(messageSearchQuery.toLowerCase()) || false
  );

  const displayMessages = messageSearchQuery ? filteredMessages : messages;

  return (
    <Layout className="min-h-screen p-0">
      <div className="messages-container bg-background flex flex-col lg:flex-row overflow-hidden">
        
        {/* Conversations List - Mobile: Full width, Desktop: Sidebar */}
        <div className={`${
          isMobile || isTablet
            ? (showConversationList ? 'block' : 'hidden') 
            : 'block'
        } h-full w-full lg:w-80 lg:border-r lg:border-border flex flex-col bg-card overflow-hidden`}>
          
          {/* Header */}
          <div className="px-3 sm:px-4 py-3 sm:py-4 border-b border-border bg-card flex-shrink-0">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center space-x-3">
                {(isMobile || isTablet) && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setShowConversationList(false);
                      setShowChat(true);
                    }}
                    className="h-8 w-8 p-0 touch-target lg:hidden"
                    title="Go to chat"
                  >
                    <MessageSquare className="h-4 w-4" />
                  </Button>
                )}
                <h1 className="text-lg sm:text-xl font-bold text-foreground">Messages</h1>
              </div>
               <div className="flex items-center space-x-2">
                 <Button
                   variant="outline"
                   size="sm"
                   onClick={() => navigate('/enhanced-messages')}
                   className="text-xs px-3"
                 >
                   View Groups
                 </Button>
                 <Button
                   variant="ghost"
                   size="sm"
                   className="h-8 w-8 sm:h-10 sm:w-10 p-0 touch-target"
                   onClick={() => setShowGroupDialog(true)}
                   title="Create group chat"
                 >
                   <Users className="h-4 w-4 sm:h-5 sm:w-5" />
                 </Button>
                 <Button
                   variant="ghost"
                   size="sm"
                   className="h-8 w-8 sm:h-10 sm:w-10 p-0 touch-target"
                   onClick={() => navigate('/discover')}
                   title="Find new people"
                 >
                   <Search className="h-4 w-4 sm:h-5 sm:w-5" />
                 </Button>
               </div>
            </div>
            
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search conversations..."
                className="pl-10 bg-muted border-0 rounded-full h-9 sm:h-10 text-sm mobile-input"
              />
            </div>
          </div>

          {/* Conversations */}
          <div className="flex-1 overflow-y-auto messages-scroll-area">
            <div className="px-2 py-2 space-y-1">
              {conversations.length === 0 ? (
                <div className="text-center py-8 px-4">
                  <MessageCircle className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground mb-2">No conversations yet</p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate('/discover')}
                    className="touch-target"
                  >
                    Find people to chat with
                  </Button>
                </div>
              ) : (
                conversations.map((conversation) => (
                  <div
                    key={conversation.user_id}
                    onClick={() => selectConversation(conversation)}
                    className={`p-3 rounded-lg cursor-pointer transition-colors hover:bg-accent touch-target ${
                      selectedConversation?.user_id === conversation.user_id
                        ? 'bg-primary/10 border border-primary/20'
                        : 'hover:bg-accent'
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                       <div className="relative flex-shrink-0">
                         <ClickableAvatar
                           src={conversation.avatar_url}
                           name={conversation.full_name || conversation.username}
                           className="h-10 w-10 sm:h-12 sm:w-12"
                           enableViewer={true}
                         />
                         {onlineUsers.has(conversation.user_id) && (
                           <div className="absolute bottom-0 right-0 h-2.5 w-2.5 sm:h-3 sm:w-3 bg-green-500 border-2 border-white rounded-full"></div>
                         )}
                       </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <p 
                            className="text-sm font-medium text-gray-900 truncate cursor-pointer hover:underline"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/profile/${conversation.user_id}`);
                            }}
                          >
                            {conversation.full_name || conversation.username}
                          </p>
                          <span className="text-xs text-gray-500 flex-shrink-0 ml-2">
                            {new Date(conversation.latest_message_time).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <p className="text-sm text-gray-600 truncate flex-1 mr-2">
                            {conversation.latest_message}
                          </p>
                          {conversation.unread_count > 0 && (
                            <Badge variant="destructive" className="text-xs px-2 py-0.5 min-w-[20px] h-5 flex-shrink-0">
                              {conversation.unread_count > 99 ? '99+' : conversation.unread_count}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Chat Area - Mobile: Full width, Desktop: Flexible */}
        <div className={`${
          isMobile || isTablet
            ? (showChat ? 'block' : 'hidden') 
            : 'block'
        } h-full flex-1 flex flex-col overflow-hidden`}>
          
          {selectedConversation ? (
            <>
              {/* Chat Header */}
              <div className="px-3 sm:px-4 py-3 sm:py-4 border-b border-border bg-card flex items-center justify-between flex-shrink-0">
                <div className="flex items-center space-x-3 min-w-0">
                  {(isMobile || isTablet) && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setShowChat(false);
                        setShowConversationList(true);
                      }}
                      className="mr-2 p-2 touch-target"
                    >
                      <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5" />
                    </Button>
                  )}
                  
                  <Avatar 
                    className="h-8 w-8 sm:h-10 sm:w-10 flex-shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
                    onClick={() => navigate(`/profile/${selectedConversation.user_id}`)}
                  >
                    <AvatarImage src={selectedConversation.avatar_url} />
                    <AvatarFallback className="bg-gradient-to-br from-purple-400 to-pink-400 text-white text-xs sm:text-sm">
                      {selectedConversation.full_name?.slice(0, 2).toUpperCase() || 
                       selectedConversation.username?.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  
                   <div className="min-w-0 flex-1">
                     <h3 
                       className="font-semibold text-foreground text-sm sm:text-base truncate cursor-pointer hover:underline"
                       onClick={() => navigate(`/profile/${selectedConversation.user_id}`)}
                     >
                       {selectedConversation.full_name || selectedConversation.username}
                     </h3>
                     <p className="text-xs sm:text-sm text-muted-foreground truncate">
                       {onlineUsers.has(selectedConversation.user_id) ? (
                         typingUsers.has(selectedConversation.user_id) 
                           ? 'Typing...' 
                           : 'Online'
                       ) : 'Last seen recently'}
                     </p>
                   </div>
                </div>

                <div className="flex items-center space-x-1 sm:space-x-2 flex-shrink-0">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 sm:h-10 sm:w-10 p-0 touch-target"
                    onClick={() => setShowMessageSearch(!showMessageSearch)}
                    title="Search messages"
                  >
                    <Search className="h-4 w-4 sm:h-5 sm:w-5" />
                  </Button>
                  
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 sm:h-10 sm:w-10 p-0 touch-target"
                    onClick={() => setShowChatThemeDialog(true)}
                    title="Chat Theme"
                  >
                    <Settings className="h-4 w-4 sm:h-5 sm:w-5" />
                  </Button>
                  
                  <Button
                    variant="ghost"
                    size="sm"
                    className={`h-8 w-8 sm:h-10 sm:w-10 p-0 transition-all duration-200 touch-target ${
                      !selectedConversation 
                        ? 'text-muted-foreground cursor-not-allowed' 
                        : isCallInitiating
                        ? 'text-primary cursor-wait'
                        : 'text-foreground hover:text-primary hover:bg-primary/10'
                    }`}
                    onClick={() => handleCall('video')}
                    title={selectedConversation ? "Video call" : "Select a conversation to call"}
                    disabled={!selectedConversation || isCallInitiating}
                  >
                    {isCallInitiating ? (
                      <div className="w-3 h-3 sm:w-4 sm:h-4 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      <Video className="h-4 w-4 sm:h-5 sm:w-5" />
                    )}
                  </Button>
                  
                  <Button
                    variant="ghost"
                    size="sm"
                    className={`h-8 w-8 sm:h-10 sm:w-10 p-0 transition-all duration-200 touch-target ${
                      !selectedConversation 
                        ? 'text-muted-foreground cursor-not-allowed' 
                        : isCallInitiating
                        ? 'text-primary cursor-wait'
                        : 'text-foreground hover:text-primary hover:bg-primary/10'
                    }`}
                    onClick={() => handleCall('audio')}
                    title={selectedConversation ? "Voice call" : "Select a conversation to call"}
                    disabled={!selectedConversation || isCallInitiating}
                  >
                    {isCallInitiating ? (
                      <div className="w-3 h-3 sm:w-4 sm:h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      <Phone className="h-4 w-4 sm:h-5 sm:w-5" />
                    )}
                  </Button>
                </div>
              </div>

              {/* Message Search Bar */}
              {showMessageSearch && (
                <div className="border-b border-gray-200 p-3 bg-white flex-shrink-0">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="Search in conversation..."
                      value={messageSearchQuery}
                      onChange={(e) => setMessageSearchQuery(e.target.value)}
                      className="pl-10 bg-gray-50 border-gray-200 rounded-lg"
                    />
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      onClick={() => setShowMessageSearch(false)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* Messages Area with Theme Support */}
              <div 
                className="flex-1 overflow-y-auto p-2 sm:p-4 relative messages-scroll-area" 
                style={{ 
                  background: chatTheme.background_type === 'gradient' 
                    ? chatTheme.background_value 
                    : chatTheme.background_type === 'solid' 
                    ? chatTheme.background_value
                    : `url(${chatTheme.background_value}) center/cover`,
                  backgroundColor: chatTheme.background_type === 'solid' ? chatTheme.background_value : 'transparent'
                }} 
                id="messages-container"
              >
                {messagesLoading ? (
                  <div className="flex items-center justify-center h-full">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                  </div>
                ) : displayMessages.length > 0 ? (
                  <div className="space-y-2 sm:space-y-3 pb-4">
                    {displayMessages.map((message, index) => {
                      const isOwnMessage = message.sender_id === user.id;
                      const showAvatar = !isOwnMessage && (
                        index === 0 || 
                        displayMessages[index - 1]?.sender_id !== message.sender_id
                      );

                      return (
                        <div
                          key={message.id}
                          className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'} group`}
                        >
                          <div className={`flex ${isOwnMessage ? 'flex-row-reverse' : 'flex-row'} items-end space-x-2 max-w-[90%] sm:max-w-[75%]`}>
                            {showAvatar && (
                              <Avatar className="h-6 w-6 sm:h-8 sm:w-8 flex-shrink-0">
                                <AvatarImage src={selectedConversation.avatar_url} />
                                <AvatarFallback className="text-xs">
                                  {selectedConversation.full_name?.slice(0, 2).toUpperCase() || 
                                   selectedConversation.username?.slice(0, 2).toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                            )}
                            
                            <div className={`relative ${showAvatar ? '' : isOwnMessage ? 'mr-8 sm:mr-10' : 'ml-8 sm:ml-10'}`}>
                              <div
                                className={`p-3 sm:p-4 break-words ${
                                  chatTheme.font_size === 'small' ? 'text-xs' : 
                                  chatTheme.font_size === 'large' ? 'text-lg' : 'text-sm sm:text-base'
                                } ${
                                  chatTheme.bubble_style === 'square' ? 'rounded-lg' :
                                  chatTheme.bubble_style === 'bubble' ? 'rounded-3xl' :
                                  isOwnMessage
                                    ? 'rounded-2xl rounded-br-md'
                                    : 'rounded-2xl rounded-bl-md'
                                }`}
                                style={{
                                  backgroundColor: isOwnMessage ? chatTheme.primary_color : chatTheme.secondary_color,
                                  color: isOwnMessage ? '#ffffff' : '#000000',
                                  border: !isOwnMessage ? '1px solid rgba(0,0,0,0.1)' : 'none'
                                }}
                              >
                                {message.media_url && (
                                  <div className="mb-2">
                                    {message.media_type?.startsWith('image/') ? (
                                      <img
                                        src={message.media_url}
                                        alt="Shared image"
                                        className="max-w-full max-h-48 sm:max-h-64 rounded-lg object-cover"
                                      />
                                    ) : (
                                      <div className="flex items-center space-x-2 p-2 bg-card/20 rounded-lg">
                                        <File className="h-5 w-5 sm:h-6 sm:w-6" />
                                        <div className="flex-1 min-w-0">
                                          <p className="text-sm font-medium truncate">
                                            {message.file_name || 'Attachment'}
                                          </p>
                                          {message.file_size && (
                                            <p className="text-xs opacity-70">
                                              {(message.file_size / 1024 / 1024).toFixed(2)} MB
                                            </p>
                                          )}
                                        </div>
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          className="h-7 w-7 sm:h-8 sm:w-8 p-0 text-current hover:bg-white hover:bg-opacity-20 touch-target"
                                          onClick={() => window.open(message.media_url, '_blank')}
                                        >
                                          <Download className="h-3 w-3 sm:h-4 sm:w-4" />
                                        </Button>
                                      </div>
                                    )}
                                  </div>
                                )}
                                
                                <p className="whitespace-pre-wrap break-words">{message.content}</p>
                                
                                <div className={`flex items-center justify-between mt-2 ${isOwnMessage ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
                                  <span className="text-xs">
                                    {new Date(message.created_at).toLocaleTimeString([], {
                                      hour: '2-digit',
                                      minute: '2-digit'
                                    })}
                                  </span>
                                   {isOwnMessage && (
                                     <div className="flex items-center ml-2">
                                       {message.read ? (
                                         <CheckCheck className="h-3 w-3" />
                                       ) : (
                                         <Check className="h-3 w-3" />
                                       )}
                                     </div>
                                   )}
                                </div>
                              </div>
                              
                              {/* Message Actions */}
                              <div className="flex items-center space-x-1 ml-2 opacity-0 group-hover:opacity-100 transition-opacity absolute top-0 right-0">
                                {/* Effects Button */}
                                <MessageEffects
                                  messageId={message.id}
                                  onEffectSelect={(effect) => handleMessageEffect(message.id, effect)}
                                />
                                
                                {/* Menu Button */}
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-6 w-6 p-0 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded opacity-60 hover:opacity-100 transition-opacity touch-target"
                                  onClick={() => setShowMessageMenu(showMessageMenu === message.id ? null : message.id)}
                                >
                                  <MoreVertical className="h-3 w-3" />
                                </Button>

                                {/* Message Menu */}
                                {showMessageMenu === message.id && (
                                  <div className="absolute top-full left-0 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-50 min-w-[120px] message-menu">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="w-full justify-start text-sm hover:bg-gray-50 dark:hover:bg-gray-700 touch-target"
                                      onClick={() => handleReplyToMessage(message)}
                                    >
                                      <Reply className="h-4 w-4 mr-2" />
                                      Reply
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="w-full justify-start text-sm hover:bg-gray-50 touch-target"
                                      onClick={() => setShowForwardDialog(message)}
                                    >
                                      <Forward className="h-4 w-4 mr-2" />
                                      Forward
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="w-full justify-start text-sm hover:bg-gray-50 touch-target"
                                      onClick={() => handleCopyMessage(message.content)}
                                    >
                                      <Copy className="h-4 w-4 mr-2" />
                                      Copy
                                    </Button>
                                    {isOwnMessage && (
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="w-full justify-start text-sm hover:bg-gray-50 text-red-600 hover:text-red-700 touch-target"
                                        onClick={() => handleDeleteMessage(message.id)}
                                      >
                                        <Trash2 className="h-4 w-4 mr-2" />
                                        Delete
                                      </Button>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    
                    {/* Invisible div for scrolling to bottom */}
                    <div ref={messagesEndRef} />
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <div className="text-center">
                      <MessageSquare className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">No messages yet</h3>
                      <p className="text-gray-500">Start the conversation by sending a message!</p>
                    </div>
                  </div>
                )}

                {/* Scroll to Bottom Button */}
                {showScrollToBottom && (
                  <Button
                    onClick={scrollToBottom}
                    className="absolute bottom-4 right-4 h-10 w-10 rounded-full shadow-lg bg-blue-500 hover:bg-blue-600 text-white z-10"
                    size="sm"
                  >
                    <ArrowDown className="h-5 w-5" />
                  </Button>
                )}
              </div>

              {/* Message Input */}
              <div className="p-3 sm:p-4 bg-card border-t border-border flex-shrink-0">
                {/* Reply Preview */}
                {replyingTo && (
                  <div className="mb-3 p-2 sm:p-3 bg-muted rounded-lg border-l-4 border-primary">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium text-primary">Replying to message</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0 text-muted-foreground hover:text-foreground touch-target"
                        onClick={() => setReplyingTo(null)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                    <p className="text-sm text-foreground truncate">{replyingTo.content}</p>
                  </div>
                )}
                
                <div className="flex items-center space-x-2 bg-muted rounded-full p-2 sm:p-3 min-h-[44px] sm:min-h-[48px]">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 sm:h-10 sm:w-10 p-0 text-muted-foreground hover:text-primary touch-target"
                    onClick={() => setShowMediaUpload(true)}
                  >
                    <Paperclip className="h-4 w-4 sm:h-5 sm:w-5" />
                  </Button>
                  
                   <Input
                     value={messageInput}
                     onChange={(e) => {
                       setMessageInput(e.target.value);
                       handleTyping();
                     }}
                     onKeyPress={handleKeyPress}
                     placeholder="Message..."
                     className="flex-1 border-0 bg-transparent focus:ring-0 focus:border-0 text-sm mobile-input min-h-[32px] sm:min-h-[36px]"
                   />
                  
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 sm:h-10 sm:w-10 p-0 text-muted-foreground hover:text-primary emoji-button touch-target"
                    onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                  >
                    <Smile className="h-4 w-4 sm:h-5 sm:w-5" />
                  </Button>
                  
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 sm:h-10 sm:w-10 p-0 text-muted-foreground hover:text-primary touch-target"
                    onClick={() => setShowMediaUpload(true)}
                  >
                    <Sparkles className="h-4 w-4 sm:h-5 sm:w-5" />
                  </Button>
                  
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 sm:h-10 sm:w-10 p-0 text-muted-foreground hover:text-primary touch-target"
                    onClick={() => handleCameraCapture()}
                  >
                    <Camera className="h-4 w-4 sm:h-5 sm:w-5" />
                  </Button>
                  
                  <Button
                    onClick={handleSendMessage}
                    disabled={!messageInput.trim()}
                    className="h-8 w-8 sm:h-10 sm:w-10 p-0 rounded-full bg-primary hover:bg-primary/90 disabled:bg-muted touch-target mobile-button"
                  >
                    <Send className="h-4 w-4 sm:h-5 sm:w-5" />
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center bg-muted/30">
              <div className="text-center px-4">
                <MessageSquare className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium text-foreground mb-2">Select a conversation</h3>
                <p className="text-muted-foreground">Choose a conversation from the list to start messaging</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Emoji Picker */}
      {showEmojiPicker && (
        <div className={`fixed z-50 emoji-picker-container ${
          isMobile || isTablet
            ? 'bottom-20 left-2 right-2' 
            : 'bottom-24 right-2 sm:right-4'
        }`}>
                  <div className="bg-card rounded-xl shadow-2xl border border-border relative">
          <Button
            variant="ghost"
            size="sm"
            className="absolute top-2 right-2 h-6 w-6 p-0 text-muted-foreground hover:text-foreground z-10 touch-target"
            onClick={() => setShowEmojiPicker(false)}
          >
            <X className="h-3 w-3" />
          </Button>
            <EmojiPicker
              onEmojiClick={(emojiObject) => {
                setMessageInput(prev => prev + emojiObject.emoji);
                setShowEmojiPicker(false);
              }}
              width={isMobile ? 280 : isTablet ? 320 : 350}
              height={isMobile ? 300 : isTablet ? 350 : 400}
              searchPlaceholder="Search emojis..."
              previewConfig={{
                showPreview: false
              }}
            />
          </div>
        </div>
      )}

      {/* Reaction Picker */}
      {showReactionPicker && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl p-4 sm:p-6 max-w-sm w-full">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Add Reaction</h3>
            <div className="grid grid-cols-3 gap-3 mb-4">
              {reactions.map((reaction) => (
                <Button
                  key={reaction}
                  variant="outline"
                  size="lg"
                  className="text-2xl p-3 sm:p-4 hover:bg-blue-50 hover:border-blue-200 touch-target"
                  onClick={() => handleAddReaction(showReactionPicker!, reaction)}
                >
                  {reaction}
                </Button>
              ))}
            </div>
            <Button
              variant="outline"
              className="w-full touch-target"
              onClick={() => setShowReactionPicker(null)}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Forward Dialog */}
      {showForwardDialog && (
        <Dialog open={!!showForwardDialog} onOpenChange={() => setShowForwardDialog(null)}>
          <DialogContent className="max-w-md w-[90vw] sm:w-auto">
            <DialogHeader>
              <DialogTitle>Forward Message</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="p-3 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-700">{showForwardDialog.content}</p>
              </div>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {conversations.map((conversation) => (
                  <Button
                    key={conversation.user_id}
                    variant="ghost"
                    className="w-full justify-start p-3 h-auto touch-target"
                    onClick={async () => {
                      try {
                        const messageData = {
                          sender_id: user.id,
                          receiver_id: conversation.user_id,
                          content: `Forwarded: ${showForwardDialog.content}`,
                          created_at: new Date().toISOString()
                        };

                        const { error } = await supabase
                          .from('messages')
                          .insert(messageData);

                        if (!error) {
                          toast({
                            title: "Message Forwarded",
                            description: `Message sent to ${conversation.full_name}`,
                          });
                          setShowForwardDialog(null);
                        }
                      } catch (error) {
                        toast({
                          title: "Error",
                          description: "Failed to forward message",
                          variant: "destructive"
                        });
                      }
                    }}
                  >
                    <Avatar className="h-8 w-8 mr-3 flex-shrink-0">
                      <AvatarImage src={conversation.avatar_url} />
                      <AvatarFallback className="text-xs">
                        {conversation.full_name?.slice(0, 2).toUpperCase() || 
                         conversation.username?.slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <span className="truncate">{conversation.full_name || conversation.username}</span>
                  </Button>
                ))}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Media Upload Dialog */}
      {showMediaUpload && (
        <MediaMessageUpload
          recipientId={selectedConversation?.user_id || ''}
          onMediaSent={() => {
            setShowMediaUpload(false);
            fetchConversations();
            if (selectedConversation) {
              fetchMessages(selectedConversation.user_id);
            }
          }}
          isOpen={showMediaUpload}
          onClose={() => setShowMediaUpload(false)}
        />
      )}

      {/* Call Dialog */}
      {showCallDialog && selectedConversation && (
        <CallInterface
          isOpen={showCallDialog}
          onClose={handleCallEnd}
          recipientId={selectedConversation.user_id}
          recipientName={selectedConversation.full_name || selectedConversation.username}
          recipientAvatar={selectedConversation.avatar_url}
          callType={callType}
          callId={currentCallId || undefined}
        />
      )}

      {/* Chat Theme Dialog */}
      {showChatThemeDialog && selectedConversation && (
        <ChatThemeDialog
          open={showChatThemeDialog}
          onClose={() => setShowChatThemeDialog(false)}
          otherUserId={selectedConversation.user_id}
          userId={user?.id || ''}
          currentTheme={chatTheme}
          onThemeUpdate={(theme) => setChatTheme(theme)}
        />
      )}

      {/* Group Chat Dialog */}
      {showGroupDialog && (
        <GroupChatDialog
          open={showGroupDialog}
          onClose={() => setShowGroupDialog(false)}
          userId={user?.id || ''}
          onGroupCreated={() => {
            setShowGroupDialog(false);
            toast({
              title: "Group Created",
              description: "Your group chat has been created successfully",
            });
            // Refresh groups/conversations
            fetchConversations();
          }}
        />
      )}



      {/* Camera Interface */}
      {showCamera && (
        <div className="fixed inset-0 bg-black z-50 flex flex-col">
          <div className="flex-1 relative">
            <video
              ref={(el) => {
                if (el && cameraStream) {
                  el.srcObject = cameraStream;
                  el.play();
                }
              }}
              className="w-full h-full object-cover"
              autoPlay
              playsInline
              muted
            />
            
            {/* Camera Controls */}
            <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-50 p-4">
              <div className="flex items-center justify-center space-x-4">
                <Button
                  variant="ghost"
                  size="lg"
                  className="h-12 w-12 sm:h-16 sm:w-16 rounded-full bg-white text-black hover:bg-gray-200 touch-target"
                  onClick={() => {
                    if (cameraStream) {
                      cameraStream.getTracks().forEach(track => track.stop());
                      setCameraStream(null);
                    }
                    setShowCamera(false);
                  }}
                >
                  <X className="h-6 w-6 sm:h-8 sm:w-8" />
                </Button>
                
                <Button
                  variant="ghost"
                  size="lg"
                  className="h-16 w-16 sm:h-20 sm:w-20 rounded-full bg-white text-black hover:bg-gray-200 touch-target"
                  onClick={capturePhoto}
                >
                  <div className="h-12 w-12 sm:h-16 sm:w-16 rounded-full border-4 border-black"></div>
                </Button>
                
                <Button
                  variant="ghost"
                  size="lg"
                  className="h-12 w-12 sm:h-16 sm:w-16 rounded-full bg-white text-black hover:bg-gray-200 touch-target"
                  onClick={() => {
                    // Switch camera (front/back)
                    if (cameraStream) {
                      cameraStream.getTracks().forEach(track => track.stop());
                      setCameraStream(null);
                    }
                    handleCameraCapture();
                  }}
                >
                  <Camera className="h-6 w-6 sm:h-8 sm:w-8" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
};

export default Messages;
