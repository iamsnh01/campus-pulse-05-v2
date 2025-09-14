import React, { useState, useEffect, useRef } from 'react';
import { Camera, Send, Users, RefreshCw, Heart, MessageCircle, User, Sparkles, GraduationCap, Shield, Trash2, MoreVertical, Image as ImageIcon, Smile, Video, Phone, Search, Crown, Star, Zap, Target, TrendingUp } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/contexts/ThemeContext';

interface ChatMessage {
  id: string;
  username: string;
  content: string;
  created_at: string;
  message_type: 'text' | 'image';
  media_url?: string;
  reactions?: { [key: string]: string[] };
  reply_to?: {
    id: string;
    username: string;
    content: string;
  };
  reply_count?: number;
}

interface OnlineUser {
  username: string;
  lastSeen: string;
  isOnline?: boolean;
  role?: 'admin' | 'moderator' | 'member' | string;
  realName?: string;
  userId?: string;
}

export default function PhotographerChat() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState<OnlineUser[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'text' | 'image'>('all');
  const [isMuted, setIsMuted] = useState(false);
  const [showOnlineUsers, setShowOnlineUsers] = useState(true);
  const [presenceChannel, setPresenceChannel] = useState<any>(null);
  const [replyingTo, setReplyingTo] = useState<ChatMessage | null>(null);
  const [showReactions, setShowReactions] = useState<string | null>(null);
  const [showScrollButton, setShowScrollButton] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Get user display name - only real authenticated user name
  const getUserDisplayName = () => {
    if (user && user.id !== 'guest-user') {
      if (user.user_metadata?.full_name) return user.user_metadata.full_name;
      if (user.user_metadata?.name) return user.user_metadata.name;
      if (user.email) return user.email.split('@')[0];
    }
    return 'Guest';
  };

  const [myUsername, setMyUsername] = useState(getUserDisplayName());

  // Auto-scroll to bottom
  const scrollToBottom = (force = false) => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    if (messages.length > 0) {
      scrollToBottom(true);
    }
  }, [messages]);

  // Scroll to bottom when component mounts
  useEffect(() => {
    const timer = setTimeout(() => {
      scrollToBottom(true);
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  // Add scroll event listener to show/hide scroll button
  useEffect(() => {
    const handleScroll = () => {
      const container = document.querySelector('.messages-container');
      if (container) {
        const isNearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 100;
        setShowScrollButton(!isNearBottom);
      }
    };
    
    const container = document.querySelector('.messages-container');
    if (container) {
      container.addEventListener('scroll', handleScroll);
      return () => container.removeEventListener('scroll', handleScroll);
    }
  }, []);

  // Filter messages based on search and type
  const filteredMessages = messages.filter(msg => {
    const matchesSearch = msg.content.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = filterType === 'all' || msg.message_type === filterType;
    return matchesSearch && matchesType;
  });

  // Load messages from database and localStorage
  const loadMessages = async () => {
    setLoading(true);
    try {
      // First try to load from database
      const { supabase } = await import('@/integrations/supabase/client');
      
      const { data: dbMessages, error } = await supabase
        .from('lens_of_truth_chat_messages')
        .select('*')
        .order('created_at', { ascending: true })
        .limit(100); // Load last 100 messages

      if (error) {
        console.error('Error loading messages from database:', error);
        // Fallback to localStorage
        loadMessagesFromStorage();
      } else if (dbMessages && dbMessages.length > 0) {
        // Convert database messages to our format
        const formattedMessages: ChatMessage[] = dbMessages.map(msg => ({
          id: msg.id || msg.created_at,
          username: msg.username || 'Unknown',
          content: msg.content || '',
          created_at: msg.created_at || new Date().toISOString(),
          message_type: (msg.message_type === 'image' ? 'image' : 'text') as 'text' | 'image',
          media_url: msg.media_url || undefined,
          reply_to: undefined // reply_to_message_id doesn't exist in the table
        }));
        
        setMessages(formattedMessages);
        // Save to localStorage as backup
        saveMessagesToStorage(formattedMessages);
      } else {
        // No database messages, try localStorage
        loadMessagesFromStorage();
      }
    } catch (error) {
      console.error('Error loading messages:', error);
      // Fallback to localStorage
      loadMessagesFromStorage();
    } finally {
      setLoading(false);
    }
  };

  // Load messages from localStorage (fallback)
  const loadMessagesFromStorage = () => {
    try {
      const stored = localStorage.getItem('lens-chat-messages');
      if (stored) {
        const parsed = JSON.parse(stored);
        setMessages(parsed);
      }
    } catch (error) {
      console.error('Error loading messages from storage:', error);
    }
  };

  // Save messages to localStorage
  const saveMessagesToStorage = (messagesToSave: ChatMessage[]) => {
    try {
      localStorage.setItem('lens-chat-messages', JSON.stringify(messagesToSave));
    } catch (error) {
      console.error('Error saving messages to storage:', error);
    }
  };

  // Get real user names from profiles
  const getRealUserNames = async (userIds: string[]) => {
    try {
      const { supabase } = await import('@/integrations/supabase/client');
      
      const { data: profiles, error } = await supabase
        .from('profiles')
        .select('id, full_name, username')
        .in('id', userIds);

      if (error) {
        console.error('Error fetching user profiles:', error);
        return {};
      }

      const nameMap: { [key: string]: string } = {};
      profiles?.forEach(profile => {
        nameMap[profile.id] = profile.full_name || profile.username || 'Unknown';
      });

      return nameMap;
    } catch (error) {
      console.error('Error getting real user names:', error);
      return {};
    }
  };

  // Initialize presence system
  const initializePresence = () => {
    try {
      const { supabase } = require('@/integrations/supabase/client');
      
      const channel = supabase.channel('lens-presence', {
        config: {
          presence: {
            key: myUsername,
          },
        },
      });

      channel
        .on('presence', { event: 'sync' }, async () => {
          const presenceState = channel.presenceState();
          const onlineUsersList = Object.entries(presenceState).map(([key, presence]: [string, any]) => ({
            username: key,
            lastSeen: new Date().toISOString(),
            isOnline: true,
            role: 'member',
            userId: presence[0]?.user_id || key
          }));
          
          // Get real names for online users
          const userIds = onlineUsersList.map(u => u.userId).filter(Boolean);
          if (userIds.length > 0) {
            const realNames = await getRealUserNames(userIds);
            onlineUsersList.forEach(user => {
              if (user.userId && realNames[user.userId]) {
                // Store realName in a separate property that doesn't conflict with type
                (user as any).displayName = realNames[user.userId];
              }
            });
          }
          
          setOnlineUsers(onlineUsersList);
        })
        .on('presence', { event: 'join' }, async ({ key, newPresences }) => {
          console.log('Presence join event triggered');
          const newUser = {
            username: key,
            lastSeen: new Date().toISOString(),
            isOnline: true,
            role: 'member',
            userId: newPresences[0]?.user_id || key
          };

          // Get real name for new user
          if (newUser.userId && newUser.userId !== key) {
            const realNames = await getRealUserNames([newUser.userId]);
            if (realNames[newUser.userId]) {
              (newUser as any).displayName = realNames[newUser.userId];
            }
          }

          setOnlineUsers(prev => [...prev.filter(u => u.username !== key), newUser]);
        })
        .on('presence', { event: 'leave' }, ({ key, leftPresences }) => {
          console.log('Presence leave event triggered');
          setOnlineUsers(prev => prev.filter(u => u.username !== key));
        })
        .subscribe(async (status) => {
          if (status === 'SUBSCRIBED') {
            await channel.track({
              username: myUsername,
              last_seen: new Date().toISOString(),
              isOnline: true,
              role: 'member',
              user_id: user?.id || 'guest-user'
            });
          }
        });

      setPresenceChannel(channel);

      // Heartbeat to keep presence alive
      const heartbeat = setInterval(() => {
        channel.track({
          username: myUsername,
          last_seen: new Date().toISOString(),
          isOnline: true,
          role: 'member',
          user_id: user?.id || 'guest-user'
        });
      }, 30000);

      return () => {
        clearInterval(heartbeat);
        if (channel) {
          channel.untrack();
          channel.unsubscribe();
        }
      };
    } catch (error) {
      console.error('Error initializing presence:', error);
    }
  };

  // Send message
  const sendMessage = async () => {
    if (!newMessage.trim() || loading) return;

    const messageContent = newMessage.trim();
    const replyData = replyingTo;
    
    // Clear input immediately
    setNewMessage('');
    setReplyingTo(null);

    const newChatMessage: ChatMessage = {
      id: Date.now().toString(),
      username: myUsername,
      content: messageContent,
      created_at: new Date().toISOString(),
      message_type: 'text',
      reply_to: replyData || undefined
    };

    // Add to local state immediately
    setMessages(prev => [...prev, newChatMessage]);

    try {
      // Try to save to database
      const { supabase } = await import('@/integrations/supabase/client');
      const { data, error } = await supabase
        .from('lens_of_truth_chat_messages')
        .insert({ 
          user_id: user?.id || 'guest-user', 
          username: myUsername,
          content: messageContent,
          message_type: 'text',
          reply_to_message_id: replyData?.id || null
        })
        .select()
        .single();

      if (error) {
        console.error('Error saving message to database:', error);
        // Keep message in local state even if database save fails
      } else if (data) {
        // Update message with database ID
        setMessages(prev => prev.map(msg => 
          msg.id === newChatMessage.id ? { ...msg, id: data.id } : msg
        ));
      }
    } catch (error) {
      console.error('Error saving message to database:', error);
      // Keep message in local state even if database save fails
    }
  };

  // Handle image upload
  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type and size
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) { // 5MB limit
      alert('Image size must be less than 5MB');
      return;
    }

    setUploadingImage(true);

    const reader = new FileReader();
    reader.onload = async (e) => {
      const result = e.target?.result as string;
      
      const newImageMessage: ChatMessage = {
        id: Date.now().toString(),
        username: myUsername,
        content: `Shared image: ${file.name}`,
        created_at: new Date().toISOString(),
        message_type: 'image',
        media_url: result
      };

      // Add to local state immediately
      setMessages(prev => [...prev, newImageMessage]);
      setUploadingImage(false);

      // Try to save to database
      try {
        const { supabase } = await import('@/integrations/supabase/client');
        const { data, error } = await supabase
          .from('lens_of_truth_chat_messages')
          .insert({ 
            user_id: user?.id || 'guest-user', 
            username: myUsername,
            content: `Shared image: ${file.name}`,
            message_type: 'image',
            media_url: result
          })
          .select()
          .single();

        if (error) {
          console.error('Error saving image message to database:', error);
          // Keep message in local state even if database save fails
        } else if (data) {
          // Update message with database ID
          setMessages(prev => prev.map(msg => 
            msg.id === newImageMessage.id ? { ...msg, id: data.id } : msg
          ));
        }
      } catch (error) {
        console.error('Error saving image message to database:', error);
        // Keep message in local state even if database save fails
      }
    };

    reader.readAsDataURL(file);
  };

  // Delete message
  const deleteMessage = async (messageId: string) => {
    if (confirm('Are you sure you want to delete this message?')) {
      try {
        // Try to delete from database first
        const { supabase } = await import('@/integrations/supabase/client');
        await supabase
          .from('lens_of_truth_chat_messages')
          .delete()
          .eq('id', messageId);
        
        // Remove from local state
        setMessages(prev => prev.filter(msg => msg.id !== messageId));
      } catch (error) {
        console.error('Error deleting message:', error);
        // Still remove from local state
        setMessages(prev => prev.filter(msg => msg.id !== messageId));
      }
    }
  };

  // Handle reactions
  const handleReaction = (messageId: string, reaction: string) => {
    setMessages(prev => prev.map(msg => {
      if (msg.id === messageId) {
        const currentReactions = msg.reactions || {};
        const userReactions = currentReactions[reaction] || [];
        
        if (userReactions.includes(myUsername)) {
          // Remove reaction
          const updatedReactions = {
            ...currentReactions,
            [reaction]: userReactions.filter(u => u !== myUsername)
          };
          return { ...msg, reactions: updatedReactions };
        } else {
          // Add reaction
          const updatedReactions = {
            ...currentReactions,
            [reaction]: [...userReactions, myUsername]
          };
          return { ...msg, reactions: updatedReactions };
        }
      }
      return msg;
    }));
  };

  // Handle reply
  const handleReply = (message: ChatMessage) => {
    setReplyingTo(message);
  };

  // Update username when user changes
  useEffect(() => {
    const newUsername = getUserDisplayName();
    if (newUsername !== myUsername) {
      setMyUsername(newUsername);
    }
  }, [user]);

  // Initialize on mount
  useEffect(() => {
    // Load messages first
    loadMessages();
    
    // Initialize presence with a small delay to ensure user is loaded
    const timer = setTimeout(() => {
      console.log('Initializing presence system...');
      initializePresence();
      
      // Add current user to online list as fallback
      setOnlineUsers([{ 
        username: myUsername, 
        lastSeen: new Date().toISOString(), 
        isOnline: true, 
        role: 'member',
        realName: myUsername
      }]);
    }, 1000);
    
    // Cleanup function for presence
    return () => {
      clearTimeout(timer);
      // Cleanup presence when component unmounts
      if (presenceChannel) {
        presenceChannel.untrack();
        presenceChannel.unsubscribe();
      }
    };
  }, [presenceChannel]);

  // Save messages whenever they change
  useEffect(() => {
    if (messages.length > 0) {
      saveMessagesToStorage(messages);
    }
  }, [messages]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 dark:from-gray-900 dark:to-gray-800">
      <div className="w-full max-w-4xl mx-auto p-4">
        
        {/* Enhanced Mobile Header */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-700 dark:from-blue-700 dark:to-indigo-800 rounded-3xl p-6 mb-6 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-white/20 dark:bg-white/10 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                <Camera className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">Photographer Chat</h1>
                <p className="text-blue-100 dark:text-blue-200 text-sm flex items-center gap-2">
                  <span className="flex items-center gap-1">
                    <MessageCircle className="w-4 h-4" />
                    {messages.length} messages
                  </span>
                  <span className="w-1.5 h-1.5 bg-blue-200 dark:bg-blue-300 rounded-full"></span>
                  <span className="flex items-center gap-1">
                    <Users className="w-4 h-4" />
                    {onlineUsers.length} online
                  </span>
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <button 
                onClick={() => setIsMuted(!isMuted)}
                className={`p-3 rounded-xl transition-all duration-200 ${
                  isMuted ? 'bg-red-500/20 dark:bg-red-500/30 text-red-200' : 'bg-white/20 dark:bg-white/10 hover:bg-white/30 dark:hover:bg-white/20'
                }`}
              >
                {isMuted ? '🔇' : '🔊'}
              </button>
              <div className="w-2 h-2 bg-green-400 dark:bg-green-300 rounded-full animate-pulse"></div>
            </div>
          </div>
        </div>

        {/* Enhanced Mobile Chat Layout */}
        <div className="space-y-6">
          
          {/* Enhanced Online Users */}
          <div className="bg-white dark:bg-gray-800 rounded-3xl p-5 shadow-sm border border-gray-100 dark:border-gray-700">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-gray-800 dark:text-gray-200 flex items-center gap-2">
                <div className="w-3 h-3 bg-green-400 dark:bg-green-300 rounded-full animate-pulse"></div>
                Online Users ({onlineUsers.length})
              </h3>
              <button 
                onClick={() => setShowOnlineUsers(!showOnlineUsers)}
                className="text-blue-500 dark:text-blue-400 text-sm font-medium hover:text-blue-600 dark:hover:text-blue-300 transition-colors"
              >
                {showOnlineUsers ? 'Hide' : 'Show'}
              </button>
            </div>
            
            {showOnlineUsers && (
              <div className="space-y-3">
                {onlineUsers.length === 0 ? (
                  <div className="text-center py-6">
                    <Users className="w-8 h-8 text-gray-400 dark:text-gray-500 mx-auto mb-2" />
                    <p className="text-gray-500 dark:text-gray-400 text-sm">No users online</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    {onlineUsers.map((user) => (
                      <div key={user.username} className="flex items-center gap-3 p-3 bg-blue-50 dark:bg-blue-900/30 rounded-2xl border border-blue-100 dark:border-blue-800">
                        <div className="w-8 h-8 bg-blue-500 dark:bg-blue-600 rounded-full flex items-center justify-center">
                          <span className="text-white text-sm font-bold">
                            {((user as any).displayName || user.username).charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <span className="text-sm font-medium text-blue-700 dark:text-blue-300 truncate block">
                            {user.username === myUsername ? 'You' : ((user as any).displayName || user.username)}
                          </span>
                          {(user as any).displayName && (user as any).displayName !== user.username && (
                            <span className="text-xs text-blue-500 dark:text-blue-400 block">
                              @{user.username}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Enhanced Mobile Chat Area */}
          <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
            
            {/* Enhanced Chat Header */}
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/30 dark:to-indigo-900/30 p-5 border-b border-gray-100 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <h2 className="text-lg font-bold text-gray-800 dark:text-gray-200">Live Chat</h2>
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 bg-green-100 dark:bg-green-900/50 text-green-700 dark:text-green-300 text-xs font-medium rounded-full flex items-center gap-1">
                      <div className="w-2 h-2 bg-green-400 dark:bg-green-300 rounded-full animate-pulse"></div>
                      Live
                    </span>
                    <span className="text-gray-500 dark:text-gray-400 text-xs">
                      {new Date().toLocaleTimeString()}
                    </span>
                  </div>
                </div>
                
                {/* Enhanced Filter */}
                <div className="flex items-center gap-2">
                  <select 
                    value={filterType} 
                    onChange={(e) => setFilterType(e.target.value as any)}
                    className="px-3 py-2 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl text-sm focus:outline-none focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 dark:focus:ring-blue-400/20 text-gray-900 dark:text-gray-100"
                  >
                    <option value="all">All</option>
                    <option value="text">Text</option>
                    <option value="image">Images</option>
                  </select>
                  <button
                    onClick={() => scrollToBottom(true)}
                    className="p-2 bg-blue-500 dark:bg-blue-600 text-white rounded-xl hover:bg-blue-600 dark:hover:bg-blue-700 transition-colors"
                    title="Scroll to bottom"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>

            {/* Enhanced Messages Area */}
            <div className="messages-container h-[450px] overflow-y-auto p-5 space-y-4 bg-gray-50/50 dark:bg-gray-900/50">
              {loading && messages.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-10 h-10 border-3 border-blue-500 dark:border-blue-400 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                  <p className="text-gray-600 dark:text-gray-300 text-sm font-medium">Loading messages...</p>
                </div>
              ) : filteredMessages.length === 0 ? (
                <div className="text-center py-12">
                  <MessageCircle className="w-10 h-10 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
                  <p className="text-gray-500 dark:text-gray-400 text-sm font-medium">No messages found</p>
                  <p className="text-gray-400 dark:text-gray-500 text-xs mt-1">Start the conversation!</p>
                </div>
              ) : (
                <>
                  {/* Enhanced Welcome Message */}
                  <div className="bg-gradient-to-r from-blue-500 to-indigo-600 dark:from-blue-600 dark:to-indigo-700 rounded-2xl p-5 text-white text-center mb-6">
                    <div className="flex items-center justify-center gap-3 mb-3">
                      <Camera className="w-6 h-6" />
                      <Sparkles className="w-6 h-6" />
                      <Users className="w-6 h-6" />
                    </div>
                    <h3 className="font-bold mb-2">Welcome to Photographer Chat!</h3>
                    <p className="text-blue-100 dark:text-blue-200 text-sm">Share your photos and connect with other photographers</p>
                  </div>

                  {/* Enhanced Chat Messages */}
                  {filteredMessages.map((msg, index) => (
                    <div 
                      key={msg.id} 
                      className={`flex gap-3 ${msg.username === myUsername ? 'justify-end' : 'justify-start'}`}
                    >
                      {msg.username !== myUsername && (
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 dark:from-blue-600 dark:to-indigo-700 rounded-2xl flex items-center justify-center flex-shrink-0 shadow-sm">
                          <span className="text-white text-sm font-bold">
                            {msg.username.charAt(0).toUpperCase()}
                          </span>
                        </div>
                      )}
                      
                      <div className={`max-w-xs ${msg.username === myUsername ? 'order-first' : ''}`}>
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-xs font-medium text-gray-600 dark:text-gray-400">{msg.username}</span>
                          {msg.username === myUsername && (
                            <span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 text-xs rounded-full font-medium">You</span>
                          )}
                          <span className="text-xs text-gray-400 dark:text-gray-500">
                            {new Date(msg.created_at).toLocaleTimeString('en-US', { 
                              hour: '2-digit', 
                              minute: '2-digit' 
                            })}
                          </span>
                          
                          {/* Enhanced Delete Button */}
                          {msg.username === myUsername && (
                            <button
                              onClick={() => deleteMessage(msg.id)}
                              className="text-red-400 dark:text-red-300 hover:text-red-600 dark:hover:text-red-400 text-xs p-1 hover:bg-red-50 dark:hover:bg-red-900/30 rounded transition-colors"
                            >
                              ✕
                            </button>
                          )}
                        </div>
                        
                        <div className={`rounded-2xl px-4 py-3 shadow-sm ${
                          msg.username === myUsername 
                            ? 'bg-gradient-to-r from-blue-500 to-indigo-600 dark:from-blue-600 dark:to-indigo-700 text-white' 
                            : 'bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600'
                        }`}>
                          {msg.media_url ? (
                            <div className="space-y-3">
                              <img 
                                src={msg.media_url} 
                                alt="Shared image" 
                                className="max-w-full h-auto rounded-xl cursor-pointer hover:opacity-90 transition-opacity"
                                style={{ maxHeight: '250px' }}
                                onClick={() => {
                                  if (msg.media_url?.startsWith('data:')) {
                                    const newWindow = window.open();
                                    if (newWindow) {
                                      newWindow.document.write(`<img src="${msg.media_url}" style="max-width:100%; height:auto;" />`);
                                    }
                                  } else {
                                    window.open(msg.media_url, '_blank');
                                  }
                                }}
                              />
                              <p className="text-xs opacity-80">Click image to view full size</p>
                            </div>
                          ) : (
                            <p className="text-sm leading-relaxed">{msg.content}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </>
              )}
              
              <div ref={messagesEndRef} />
            </div>
          </div>

          {/* Enhanced Message Input */}
          <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-700 p-5">
            {/* Enhanced Reply Indicator */}
            {replyingTo && (
              <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/30 rounded-2xl border border-blue-200 dark:border-blue-800">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-blue-700 dark:text-blue-300 font-medium">
                    Replying to {replyingTo.username}: {replyingTo.content.substring(0, 40)}...
                  </span>
                  <button 
                    onClick={() => setReplyingTo(null)}
                    className="text-blue-400 dark:text-blue-300 hover:text-blue-600 dark:hover:text-blue-400 text-sm p-1 hover:bg-blue-100 dark:hover:bg-blue-900/50 rounded transition-colors"
                  >
                    ✕
                  </button>
                </div>
              </div>
            )}
            
            <div className="flex gap-3 items-end">
              <div className="flex-1 relative">
                <textarea
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      if (!loading) {
                        sendMessage();
                      }
                    }
                  }}
                  placeholder="Type your message..."
                  disabled={loading || uploadingImage}
                  rows={1}
                  className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-2xl text-sm resize-none focus:outline-none focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 dark:focus:ring-blue-400/20 transition-all duration-200 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400"
                  style={{ minHeight: '48px' }}
                />
                
                {/* Enhanced Image Upload Button */}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={loading || uploadingImage}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 p-2 text-gray-400 dark:text-gray-500 hover:text-blue-500 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/50 rounded-xl transition-all duration-200"
                >
                  {uploadingImage ? (
                    <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <ImageIcon className="w-5 h-5" />
                  )}
                </button>
              </div>
              
              <button
                onClick={sendMessage}
                disabled={loading || uploadingImage || !newMessage.trim()}
                className="bg-gradient-to-r from-blue-500 to-indigo-600 dark:from-blue-600 dark:to-indigo-700 text-white px-6 py-3 rounded-2xl hover:from-blue-600 hover:to-indigo-700 dark:hover:from-blue-700 dark:hover:to-indigo-800 disabled:from-gray-300 disabled:to-gray-400 dark:disabled:from-gray-600 dark:disabled:to-gray-700 disabled:cursor-not-allowed transition-all duration-200 font-medium shadow-sm hover:shadow-md"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
            
            {/* Hidden file input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />
            
            {/* Enhanced Bottom Actions */}
            <div className="mt-4 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
              <button 
                onClick={loadMessages}
                className="text-blue-500 dark:text-blue-400 hover:text-blue-600 dark:hover:text-blue-300 font-medium transition-colors flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" />
                Refresh
              </button>
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1">
                  <ImageIcon className="w-3 h-3" />
                  Click image icon to share photos
                </span>
                <span className="flex items-center gap-1">
                  <Zap className="w-3 h-3" />
                  Press Enter to send
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
