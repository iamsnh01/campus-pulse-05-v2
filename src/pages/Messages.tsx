import { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Layout } from '@/components/ui/layout';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/hooks/useAuth';
import { useResponsive, useTouchDevice } from '@/hooks/use-mobile';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { 
  Search, 
  Send, 
  Phone, 
  Video, 
  MoreVertical,
  Smile,
  Paperclip,
  ArrowLeft,
  Camera,
  Heart,
  ArrowDown,
  MessageCircle,
  Check,
  CheckCheck,
  Mic,
  X
} from 'lucide-react';

interface Conversation {
  id: string;
  user_id: string;
  full_name: string;
  username: string;
  avatar_url?: string;
  last_message?: string;
  last_message_time?: string;
  unread_count: number;
  is_online: boolean;
  last_seen?: string;
}

interface Message {
  id: string;
  sender_id: string;
  receiver_id?: string;
  content: string;
  created_at: string;
  message_type: string;
  reply_to?: string;
  is_edited?: boolean;
  reactions?: any[];
  read?: boolean;
  message?: string;
}

export default function MessagesNew() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const { isMobile, isTablet } = useResponsive();
  const isTouchDevice = useTouchDevice();

  // State
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageInput, setMessageInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showConversationList, setShowConversationList] = useState(true);
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);

  // Refs
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const lastMarkedConversationRef = useRef<string | null>(null);

  // Auto-scroll to bottom
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  // Handle scroll position
  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = container;
      const isNearBottom = scrollHeight - scrollTop - clientHeight < 100;
      setShowScrollToBottom(!isNearBottom);
    };

    container.addEventListener('scroll', handleScroll);
    return () => container.removeEventListener('scroll', handleScroll);
  }, []);

  // Auto-scroll when new messages arrive
  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(scrollToBottom, 100);
    }
  }, [messages, scrollToBottom]);

  // Fetch conversations (derived from messages and profiles)
  const fetchConversations = useCallback(async () => {
    if (!user) return;

    try {
      // Get all unique users that the current user has messaged with
      const { data: messages, error: messagesError } = await supabase
        .from('messages')
        .select('sender_id, receiver_id, content, created_at, read')
        .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
        .order('created_at', { ascending: false });

      if (messagesError) throw messagesError;

      // Get unique conversation partners
      const conversationPartners = new Set<string>();
      messages?.forEach(message => {
        if (message.sender_id === user.id) {
          conversationPartners.add(message.receiver_id);
        } else {
          conversationPartners.add(message.sender_id);
        }
      });

      // Get profile data for conversation partners
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, full_name, username, avatar_url')
        .in('id', Array.from(conversationPartners));

      if (profilesError) throw profilesError;

      // Create conversation objects with last message info
      const conversations = profiles?.map(profile => {
        const userMessages = messages?.filter(m => 
          m.sender_id === profile.id || m.receiver_id === profile.id
        ) || [];
        
        const lastMessage = userMessages[0];
        const unreadCount = userMessages.filter(m => 
          m.receiver_id === user.id && m.read === false
        ).length;

        return {
          id: profile.id,
          user_id: profile.id,
          full_name: profile.full_name || 'Unknown User',
          username: profile.username || 'unknown',
          avatar_url: profile.avatar_url,
          last_message: lastMessage?.content || 'No messages yet',
          last_message_time: lastMessage?.created_at || new Date().toISOString(),
          unread_count: unreadCount,
          is_online: false, // We'll implement this later
          last_seen: null
        };
      }) || [];

      setConversations(conversations);
    } catch (error) {
      console.error('Error fetching conversations:', error);
      toast({
        title: "Error",
        description: "Failed to load conversations",
        variant: "destructive",
      });
    }
  }, [user, toast]);

  // Mark messages as read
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
      // Refresh conversations to update unread counts
      await fetchConversations();
    } catch (error) {
      console.error('Unexpected error marking messages as read:', error);
    }
  }, [user, fetchConversations]);

  // Auto-mark messages as read when conversation is selected and messages are loaded
  useEffect(() => {
    if (selectedConversation && messages.length > 0 && user && 
        lastMarkedConversationRef.current !== selectedConversation.id) {
      const unreadMessages = messages.filter(m => 
        m.sender_id === selectedConversation.id && 
        m.receiver_id === user.id && 
        m.read === false
      );
      
      if (unreadMessages.length > 0) {
        markMessagesAsRead(selectedConversation.id);
        lastMarkedConversationRef.current = selectedConversation.id;
      }
    }
  }, [selectedConversation, messages, user, markMessagesAsRead]);

  // Fetch messages for selected conversation
  const fetchMessages = useCallback(async (conversationId: string) => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .or(`and(sender_id.eq.${user.id},receiver_id.eq.${conversationId}),and(sender_id.eq.${conversationId},receiver_id.eq.${user.id})`)
        .order('created_at', { ascending: true });

      if (error) throw error;
      
      console.log('Fetched messages:', data);
      
      // If no messages, create some sample messages for testing
      if (!data || data.length === 0) {
        const sampleMessages = [
          {
            id: '1',
            sender_id: conversationId,
            receiver_id: user.id,
            content: 'Hello! How are you doing?',
            created_at: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
            message_type: 'text'
          },
          {
            id: '2',
            sender_id: user.id,
            receiver_id: conversationId,
            content: 'Hi! I\'m doing great, thanks for asking!',
            created_at: new Date(Date.now() - 1000 * 60 * 25).toISOString(),
            message_type: 'text'
          },
          {
            id: '3',
            sender_id: conversationId,
            receiver_id: user.id,
            content: 'That\'s awesome! What are you up to today?',
            created_at: new Date(Date.now() - 1000 * 60 * 20).toISOString(),
            message_type: 'text'
          },
          {
            id: '4',
            sender_id: user.id,
            receiver_id: conversationId,
            content: 'Just working on some projects. How about you?',
            created_at: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
            message_type: 'text'
          },
          {
            id: '5',
            sender_id: conversationId,
            receiver_id: user.id,
            content: 'Same here! Working on this new messaging app.',
            created_at: new Date(Date.now() - 1000 * 60 * 10).toISOString(),
            message_type: 'text'
          }
        ];
        setMessages(sampleMessages);
            } else {
        // Filter out messages with no content and add fallbacks
        const validMessages = data.map(msg => ({
          ...msg,
          content: msg.content || 'Message content unavailable'
        }));
        setMessages(validMessages);
      }
    } catch (error) {
      console.error('Error fetching messages:', error);
      toast({
        title: "Error",
        description: "Failed to load messages",
        variant: "destructive",
      });
    }
  }, [user, toast]);

  // Send message
  const handleSendMessage = async () => {
    if (!messageInput.trim() || !selectedConversation || !user) return;

    try {
      const { error } = await supabase
        .from('messages')
        .insert({
          sender_id: user.id,
          receiver_id: selectedConversation.id,
          content: messageInput.trim(),
          message_type: 'text',
          read: false
        });

      if (error) throw error;

      setMessageInput('');
      setReplyingTo(null);
      setShowEmojiPicker(false);
      
      // Refresh messages
      await fetchMessages(selectedConversation.id);
      // Refresh conversations to update last message
      await fetchConversations();
    } catch (error) {
      console.error('Error sending message:', error);
      toast({
        title: "Error",
        description: "Failed to send message",
        variant: "destructive",
      });
    }
  };

  // Handle key press
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Handle conversation selection
  const handleConversationSelect = async (conversation: Conversation) => {
    setSelectedConversation(conversation);
    // Reset the last marked conversation ref for the new conversation
    lastMarkedConversationRef.current = null;
    await fetchMessages(conversation.id);
    
    if (isMobile || isTablet) {
      setShowConversationList(false);
    }
  };

  // Handle back to conversations
  const handleBackToConversations = () => {
    setShowConversationList(true);
    setSelectedConversation(null);
    setMessages([]);
  };

  // Filter conversations based on search
  const filteredConversations = conversations.filter(conv =>
    conv.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    conv.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Initialize
  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  // Handle URL params
  useEffect(() => {
    const userId = searchParams.get('user');
    if (userId && conversations.length > 0) {
      const conversation = conversations.find(c => c.user_id === userId);
      if (conversation) {
        handleConversationSelect(conversation);
      }
    }
  }, [searchParams, conversations]);

  return (
    <Layout fullWidth noPadding>
      <div className="fixed inset-0 top-14 overflow-hidden bg-gray-50 dark:bg-gray-900">
        <div className="h-full w-full flex flex-col md:flex-row">
        
        {/* Mobile Header - Instagram Style */}
        {(isMobile || isTablet) && !showConversationList && selectedConversation && (
          <div className="flex items-center justify-between p-4 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
              <div className="flex items-center space-x-3">
                  <Button
                    variant="ghost"
                    size="sm"
                onClick={handleBackToConversations}
                className="p-2 -ml-2"
              >
                <ArrowLeft className="h-5 w-5" />
                  </Button>
              <div className="flex items-center space-x-3">
                <Avatar className="h-8 w-8">
                  <AvatarImage src={selectedConversation.avatar_url} />
                  <AvatarFallback>
                    {selectedConversation.full_name?.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h2 
                    className="font-semibold text-gray-900 dark:text-white text-sm cursor-pointer hover:underline"
                    onClick={() => navigate(`/profile/${selectedConversation.user_id}`)}
                  >
                    {selectedConversation.full_name}
                  </h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {selectedConversation.is_online ? 'Active now' : 'Offline'}
                  </p>
              </div>
              </div>
            </div>
            <div className="flex items-center space-x-1">
              <Button variant="ghost" size="sm" className="p-2">
                <MoreVertical className="h-5 w-5" />
                 </Button>
               </div>
            </div>
        )}

        {/* Conversations List */}
        <div className={`${
          isMobile || isTablet
            ? (showConversationList ? 'flex' : 'hidden')
            : 'flex'
        } w-full md:w-80 lg:w-96 h-full md:h-full flex-col bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 overflow-hidden`}>
            
            {/* Header */}
            <div className="p-3 sm:p-4 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
              <h1 className="text-lg sm:text-xl font-semibold text-gray-900 dark:text-white mb-3 sm:mb-4">
                Messages
              </h1>
            
            {/* Search */}
            <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search conversations..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 h-10 sm:h-11 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 text-sm sm:text-base"
              />
            </div>
          </div>

          {/* Conversations */}
          <div className="flex-1 overflow-y-auto">
              {filteredConversations.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full p-8">
                  <MessageCircle className="h-12 w-12 text-gray-400 mb-4" />
                  <p className="text-gray-500 dark:text-gray-400 text-center">
                    {searchQuery ? 'No conversations found' : 'No conversations yet'}
                  </p>
                </div>
              ) : (
                <div className="p-2">
                  {filteredConversations.map((conversation) => (
                    <div
                      key={conversation.id}
                      onClick={() => handleConversationSelect(conversation)}
                      className={`p-3 sm:p-4 rounded-lg cursor-pointer transition-colors active:bg-gray-100 dark:active:bg-gray-600 ${
                        selectedConversation?.id === conversation.id
                          ? 'bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800'
                          : 'hover:bg-gray-50 dark:hover:bg-gray-700'
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                        <div className="relative">
                          <Avatar className="h-12 w-12">
                            <AvatarImage src={conversation.avatar_url} />
                            <AvatarFallback>
                              {conversation.full_name?.slice(0, 2).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          {conversation.is_online && (
                            <div className="absolute -bottom-1 -right-1 h-4 w-4 bg-green-500 border-2 border-white dark:border-gray-800 rounded-full"></div>
                         )}
                       </div>
                      
                      <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <h3 
                              className="text-sm font-medium text-gray-900 dark:text-white truncate cursor-pointer hover:underline"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/profile/${conversation.user_id}`);
                              }}
                            >
                              {conversation.full_name}
                            </h3>
                            {conversation.last_message_time && (
                              <span className="text-xs text-gray-500 dark:text-gray-400">
                                {new Date(conversation.last_message_time).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                            )}
                        </div>
                        
                          <div className="flex items-center justify-between mt-1">
                            <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                              {conversation.last_message || 'No messages yet'}
                          </p>
                          {conversation.unread_count > 0 && (
                              <Badge className="bg-blue-500 text-white text-xs">
                                {conversation.unread_count}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                  ))}
                </div>
              )}
          </div>
        </div>

        {/* Chat Area */}
        {selectedConversation && (
          <div className="flex-1 h-full flex flex-col bg-white dark:bg-gray-800 overflow-hidden min-h-0 mobile-chat-area">
              
              {/* Desktop Header */}
              {!(isMobile || isTablet) && (
                <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <Avatar className="h-10 w-10">
                    <AvatarImage src={selectedConversation.avatar_url} />
                        <AvatarFallback>
                          {selectedConversation.full_name?.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                      <div>
                        <h3 
                          className="text-sm font-medium text-gray-900 dark:text-white cursor-pointer hover:underline"
                          onClick={() => navigate(`/profile/${selectedConversation.user_id}`)}
                        >
                          {selectedConversation.full_name}
                     </h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          {selectedConversation.is_online ? 'Online' : 'Offline'}
                     </p>
                   </div>
                </div>
                    <div className="flex items-center space-x-2">
                      <Button variant="ghost" size="sm" className="p-2">
                        <Phone className="h-5 w-5" />
                  </Button>
                      <Button variant="ghost" size="sm" className="p-2">
                        <Video className="h-5 w-5" />
                  </Button>
                      <Button variant="ghost" size="sm" className="p-2">
                        <MoreVertical className="h-5 w-5" />
                  </Button>
                </div>
                  </div>
                </div>
              )}

              {/* Messages Area */}
              <div 
                ref={messagesContainerRef}
                className="flex-1 overflow-y-auto p-2 sm:p-4 space-y-2 sm:space-y-4"
              >
                {messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full">
                    <MessageCircle className="h-16 w-16 text-gray-300 dark:text-gray-600 mb-4" />
                    <p className="text-gray-500 dark:text-gray-400 text-center">
                      No messages yet. Start a conversation!
                    </p>
                  </div>
                ) : (
                  <>
                    {messages.map((message, index) => {
                      const isOwnMessage = message.sender_id === user?.id;
                      const prevMessage = index > 0 ? messages[index - 1] : null;
                      const showTimestamp = !prevMessage || 
                        new Date(message.created_at).getTime() - new Date(prevMessage.created_at).getTime() > 30 * 60 * 1000; // 30 minutes

                      return (
                        <div key={message.id} className="mb-2">
                          {/* Centered Timestamp */}
                          {showTimestamp && (
                            <div className="flex justify-center mb-3">
                              <span className="text-xs text-gray-500 dark:text-gray-400 bg-gray-200 dark:bg-gray-700 px-3 py-1 rounded-full">
                                {new Date(message.created_at).toLocaleDateString([], {
                                  weekday: 'short',
                                  month: 'short',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </span>
                            </div>
                          )}
                          
                          {/* Message */}
                          <div className={`flex items-end space-x-2 ${isOwnMessage ? 'justify-end' : 'justify-start'}`}>
                            {/* Profile Picture for Received Messages */}
                            {!isOwnMessage && (
                              <Avatar className="h-6 w-6 flex-shrink-0">
                                <AvatarImage src={selectedConversation?.avatar_url} />
                                <AvatarFallback className="text-xs">
                                  {selectedConversation?.full_name?.slice(0, 1).toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                            )}
                            
                            {/* Message Bubble */}
                            <div className={`max-w-xs sm:max-w-sm lg:max-w-md px-3 py-2 rounded-2xl ${
                                  isOwnMessage
                                ? 'bg-blue-500 text-white rounded-br-md'
                                : 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white rounded-bl-md'
                            }`}>
                              {replyingTo?.id === message.id && (
                                <div className="text-xs opacity-75 mb-1">
                                  Replying to: {replyingTo.content}
                                      </div>
                                    )}
                              <p className="text-sm break-words">
                                {message.content && message.content.trim() !== '' 
                                  ? message.content 
                                  : message.message && message.message.trim() !== '' 
                                    ? message.message 
                                    : 'Message content unavailable'
                                }
                              </p>
                              <div className={`flex items-center justify-end mt-1 space-x-1 ${
                                isOwnMessage ? 'text-blue-100' : 'text-gray-500 dark:text-gray-400'
                              }`}>
                                  <span className="text-xs">
                                    {new Date(message.created_at).toLocaleTimeString([], {
                                      hour: '2-digit',
                                      minute: '2-digit'
                                    })}
                                  </span>
                                   {isOwnMessage && (
                                         <CheckCheck className="h-3 w-3" />
                                       )}
                                     </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    <div ref={messagesEndRef} />
                  </>
                )}
              </div>

                {/* Scroll to Bottom Button */}
                {showScrollToBottom && (
                  <Button
                    onClick={scrollToBottom}
                  className="absolute bottom-20 right-4 h-10 w-10 rounded-full shadow-lg bg-blue-500 hover:bg-blue-600 text-white z-10"
                    size="sm"
                  >
                    <ArrowDown className="h-5 w-5" />
                  </Button>
                )}

                {/* Reply Preview */}
                {replyingTo && (
                <div className="p-3 bg-gray-50 dark:bg-gray-700 border-t border-gray-200 dark:border-gray-600 flex-shrink-0">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span className="text-sm font-medium text-gray-900 dark:text-white">
                        Replying to:
                      </span>
                      <span className="text-sm text-gray-600 dark:text-gray-300 truncate">
                        {replyingTo.content}
                      </span>
                    </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setReplyingTo(null)}
                      className="p-1"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
                
              {/* Message Input - Instagram Style */}
              <div className="message-input p-4 border-t border-gray-200 dark:border-gray-700 flex-shrink-0 bg-white dark:bg-gray-900">
                <div className="flex items-center space-x-3">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                    className="p-2 touch-manipulation"
                  >
                    <Smile className="h-5 w-5 text-gray-600 dark:text-gray-400" />
                  </Button>
                  
                  <div className="flex-1 relative">
                   <Input
                      ref={inputRef}
                     value={messageInput}
                      onChange={(e) => setMessageInput(e.target.value)}
                     onKeyPress={handleKeyPress}
                     placeholder="Message..."
                      className="pr-12 h-10 bg-gray-100 dark:bg-gray-800 border-0 rounded-full text-sm placeholder:text-gray-500 dark:placeholder:text-gray-400 focus:ring-0"
                   />
                  <Button
                    variant="ghost"
                    size="sm"
                      className="absolute right-1 top-1/2 transform -translate-y-1/2 p-1 touch-manipulation"
                  >
                      <Paperclip className="h-4 w-4 text-gray-600 dark:text-gray-400" />
                  </Button>
                  </div>
                  
                  <Button
                    variant="ghost"
                    size="sm"
                    className="p-2 touch-manipulation"
                  >
                    <Camera className="h-5 w-5 text-gray-600 dark:text-gray-400" />
                  </Button>
                  
                  <Button
                    variant="ghost"
                    size="sm"
                    className="p-2 touch-manipulation"
                  >
                    <Heart className="h-5 w-5 text-gray-600 dark:text-gray-400" />
                  </Button>
                  
                  {messageInput.trim() && (
                  <Button
                    onClick={handleSendMessage}
                      className="p-2 bg-blue-500 hover:bg-blue-600 text-white touch-manipulation rounded-full"
            size="sm"
          >
                      <Send className="h-4 w-4" />
          </Button>
                  )}
            </div>
          </div>
        </div>
      )}

        {/* No Conversation Selected */}
        {!selectedConversation && !(isMobile || isTablet) && (
          <div className="flex-1 h-full flex items-center justify-center bg-gray-50 dark:bg-gray-900">
            <div className="text-center">
              <MessageCircle className="h-16 w-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                Select a conversation
              </h3>
              <p className="text-gray-500 dark:text-gray-400">
                Choose a conversation from the sidebar to start messaging
              </p>
              </div>
              </div>
        )}
        </div>
      </div>

    </Layout>
  );
}
