import React, { useState, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Search, 
  Send, 
  Phone, 
  Video, 
  MoreVertical,
  Smile,
  ArrowLeft,
  Check,
  MessageCircle,
  Users,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import { MediaMessageUpload } from '@/components/MediaMessageUpload';

interface Message {
  id: string;
  sender_id: string;
  receiver_id: string;
  content: string | null;
  created_at: string;
  media_url?: string | null;
  media_type?: string | null;
  file_name?: string | null;
}

interface Conversation {
  user_id: string;
  full_name: string;
  username: string;
  avatar_url: string;
  last_message?: Message;
  unread_count: number;
  is_online?: boolean;
}

interface MobileMessageInterfaceProps {
  conversations: Conversation[];
  selectedConversation: Conversation | null;
  messages: Message[];
  messageInput: string;
  searchQuery: string;
  loading: boolean;
  messagesLoading: boolean;
  sending: boolean;
  isTyping: boolean;
  onlineUsers: Set<string>;
  onSelectConversation: (conversation: Conversation) => void;
  onSendMessage: () => void;
  onMessageInputChange: (value: string) => void;
  onSearchChange: (value: string) => void;
  onCall: (type: 'audio' | 'video') => void;
  onBack: () => void;
  currentUserId?: string;
}

export const MobileMessageInterface: React.FC<MobileMessageInterfaceProps> = ({
  conversations,
  selectedConversation,
  messages,
  messageInput,
  searchQuery,
  loading,
  messagesLoading,
  sending,
  isTyping,
  onlineUsers,
  onSelectConversation,
  onSendMessage,
  onMessageInputChange,
  onSearchChange,
  onCall,
  onBack,
  currentUserId
}) => {
  const [showConversationList, setShowConversationList] = useState(true);
  const [showChat, setShowChat] = useState(false);
  const [pullToRefresh, setPullToRefresh] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new messages arrive
  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  }, []);

  React.useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // Handle conversation selection
  const handleSelectConversation = (conversation: Conversation) => {
    onSelectConversation(conversation);
    setShowConversationList(false);
    setShowChat(true);
    setError(null);
  };

  // Handle back button
  const handleBack = () => {
    if (showChat) {
      setShowChat(false);
      setShowConversationList(true);
    } else {
      onBack();
    }
  };

  // Handle key press for sending messages
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      onSendMessage();
    }
  };

  // Handle pull to refresh
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const target = e.target as HTMLDivElement;
    if (target.scrollTop <= 0 && !pullToRefresh) {
      setPullToRefresh(true);
      // Simulate refresh
      setTimeout(() => {
        setPullToRefresh(false);
      }, 1000);
    }
  };

  // Handle message sending with better error handling
  const handleSendMessageWithErrorHandling = () => {
    try {
      onSendMessage();
    } catch (err) {
      setError('Failed to send message. Please try again.');
      setTimeout(() => setError(null), 3000);
    }
  };

  // Filter conversations based on search
  const filteredConversations = conversations.filter(conv =>
    conv.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    conv.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin h-8 w-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-gray-600">Loading conversations...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Error Toast */}
      {error && (
        <div className="fixed top-4 left-4 right-4 z-50 bg-red-500 text-white p-3 rounded-lg shadow-lg flex items-center space-x-2">
          <AlertCircle className="h-4 w-4" />
          <span className="text-sm">{error}</span>
        </div>
      )}

      {/* Conversation List View */}
      {showConversationList && (
        <div className="h-screen flex flex-col">
          {/* Header */}
          <div className="p-4 border-b border-gray-200 bg-white">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-900">Messages</h2>
              <div className="flex items-center space-x-2">
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="text-green-500 hover:text-green-600"
                >
                  <Users className="h-5 w-5" />
                </Button>
                <Button variant="ghost" size="sm" className="text-blue-500 hover:text-blue-600">
                  <MessageCircle className="h-5 w-5" />
                </Button>
              </div>
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search conversations..."
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                className="pl-10 bg-gray-50 border-gray-200 rounded-lg"
              />
            </div>
          </div>

          {/* Conversations List */}
          <ScrollArea className="flex-1" onScroll={handleScroll}>
            {pullToRefresh && (
              <div className="flex items-center justify-center py-2 text-gray-500">
                <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                <span className="text-sm">Refreshing...</span>
              </div>
            )}
            
            {filteredConversations.length === 0 ? (
              <div className="text-center py-8 px-4">
                <MessageCircle className="h-12 w-12 mx-auto mb-3 text-gray-400" />
                <p className="text-sm text-gray-500 mb-1">No conversations yet</p>
                <p className="text-xs text-gray-400">Start connecting with other students!</p>
                <Button 
                  className="mt-4"
                  size="sm"
                >
                  Find People
                </Button>
              </div>
            ) : (
              <div>
                {filteredConversations.map((conversation) => (
                  <div
                    key={conversation.user_id}
                    className={`px-4 py-3 cursor-pointer transition-colors active:bg-gray-100 ${
                      selectedConversation?.user_id === conversation.user_id
                        ? 'bg-blue-50 border-r-2 border-blue-500'
                        : 'hover:bg-gray-50'
                    }`}
                    onClick={() => handleSelectConversation(conversation)}
                  >
                    <div className="flex items-center space-x-3">
                      <div className="relative">
                        <Avatar className="h-12 w-12">
                          <AvatarImage src={conversation.avatar_url || ''} />
                          <AvatarFallback className="bg-blue-500 text-white font-semibold">
                            {conversation.full_name?.[0]?.toUpperCase() || conversation.username?.[0]?.toUpperCase() || 'U'}
                          </AvatarFallback>
                        </Avatar>
                        {onlineUsers.has(conversation.user_id) && (
                          <div className="absolute -bottom-1 -right-1 h-4 w-4 bg-green-500 border-2 border-white rounded-full"></div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <h4 className="text-sm font-medium text-gray-900 truncate">
                            {conversation.full_name || conversation.username}
                          </h4>
                          {conversation.unread_count > 0 && (
                            <Badge className="bg-blue-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center p-0">
                              {conversation.unread_count}
                            </Badge>
                          )}
                        </div>
                        {conversation.last_message && (
                          <p className="text-xs text-gray-500 truncate">
                            {conversation.last_message.media_url 
                              ? (conversation.last_message.media_type === 'image' ? '📷 Image' : '🎥 Video') + (conversation.last_message.content ? `: ${conversation.last_message.content}` : '')
                              : conversation.last_message.content
                            }
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </div>
      )}

      {/* Chat View */}
      {showChat && selectedConversation && (
        <div className="h-screen flex flex-col">
          {/* Chat Header */}
          <div className="border-b border-gray-200 p-4 flex items-center space-x-3 bg-white">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleBack}
              className="text-gray-600 hover:text-gray-800"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div className="relative">
              <Avatar className="h-10 w-10">
                <AvatarImage src={selectedConversation.avatar_url || ''} />
                <AvatarFallback className="bg-blue-500 text-white font-semibold">
                  {selectedConversation.full_name?.[0]?.toUpperCase() || selectedConversation.username?.[0]?.toUpperCase() || 'U'}
                </AvatarFallback>
              </Avatar>
              {onlineUsers.has(selectedConversation.user_id) && (
                <div className="absolute -bottom-1 -right-1 h-3 w-3 bg-green-500 border-2 border-white rounded-full"></div>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-gray-900 truncate">
                {selectedConversation.full_name || selectedConversation.username}
              </h3>
              <p className="text-sm text-gray-500 truncate">
                @{selectedConversation.username}
                {onlineUsers.has(selectedConversation.user_id) ? (
                  <span className="ml-2 text-green-500">• online</span>
                ) : (
                  <span className="ml-2 text-gray-400">• offline</span>
                )}
              </p>
            </div>
            <div className="flex items-center space-x-1">
              <Button 
                variant="ghost" 
                size="sm" 
                className="text-gray-600 hover:text-gray-800"
                onClick={() => onCall('audio')}
              >
                <Phone className="h-4 w-4" />
              </Button>
              <Button 
                variant="ghost" 
                size="sm"
                className="text-gray-600 hover:text-gray-800"
                onClick={() => onCall('video')}
              >
                <Video className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm" className="text-gray-600 hover:text-gray-800">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 bg-gray-50 overflow-hidden">
            <ScrollArea className="h-full" ref={scrollAreaRef}>
              <div className="p-4 space-y-4">
                {messagesLoading ? (
                  <div className="flex items-center justify-center h-32">
                    <div className="text-center">
                      <div className="animate-spin h-8 w-8 border-2 border-gray-300 border-t-gray-600 rounded-full mx-auto mb-2"></div>
                      <p className="text-sm text-gray-500">Loading messages...</p>
                    </div>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex items-center justify-center h-32">
                    <div className="text-center">
                      <MessageCircle className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                      <p className="text-sm text-gray-500">No messages yet</p>
                      <p className="text-xs text-gray-400">Start the conversation!</p>
                    </div>
                  </div>
                ) : (
                  messages.map((message, index) => {
                    const isOwnMessage = message.sender_id === currentUserId;
                    const nextMessage = index < messages.length - 1 ? messages[index + 1] : null;
                    const showTime = !nextMessage || 
                      nextMessage.sender_id !== message.sender_id ||
                      new Date(nextMessage.created_at).getTime() - new Date(message.created_at).getTime() > 5 * 60 * 1000;
                    
                    return (
                      <div
                        key={message.id}
                        className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}
                      >
                        <div className={`flex items-end space-x-2 max-w-[75%] ${isOwnMessage ? 'flex-row-reverse space-x-reverse' : ''}`}>
                          {!isOwnMessage && (
                            <Avatar className="h-8 w-8 flex-shrink-0">
                              <AvatarImage src={selectedConversation.avatar_url || ''} />
                              <AvatarFallback className="text-xs bg-gray-500 text-white font-semibold">
                                {selectedConversation.full_name?.[0]?.toUpperCase() || selectedConversation.username?.[0]?.toUpperCase() || 'U'}
                              </AvatarFallback>
                            </Avatar>
                          )}
                          
                          <div
                            className={`px-4 py-2.5 rounded-2xl text-sm max-w-xs ${
                              isOwnMessage
                                ? 'bg-blue-500 text-white'
                                : 'bg-white text-gray-900 shadow-sm border border-gray-100'
                            }`}
                          >
                            {message.media_url && (
                              <div className="mb-2">
                                {message.media_type === 'image' ? (
                                  <img 
                                    src={message.media_url}
                                    alt={message.file_name || 'Image'}
                                    className="max-w-full h-auto rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
                                    onClick={() => window.open(message.media_url, '_blank')}
                                  />
                                ) : message.media_type === 'video' ? (
                                  <video 
                                    controls
                                    className="max-w-full h-auto rounded-lg"
                                  >
                                    <source src={message.media_url} type="video/mp4" />
                                    Your browser does not support video playback.
                                  </video>
                                ) : null}
                              </div>
                            )}
                            
                            {message.content && (
                              <div className="whitespace-pre-wrap break-words">{message.content}</div>
                            )}
                            
                            <div className={`flex items-center gap-1 mt-2 text-xs ${isOwnMessage ? 'justify-end text-blue-100' : 'justify-start text-gray-400'}`}>
                              {isOwnMessage && (
                                <span className="flex items-center">
                                  <Check className="h-3 w-3" />
                                </span>
                              )}
                              {showTime && (
                                <span className="opacity-75">
                                  {new Date(message.created_at).toLocaleTimeString([], { 
                                    hour: '2-digit', 
                                    minute: '2-digit' 
                                  })}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                
                {/* Typing indicator */}
                {isTyping && (
                  <div className="flex justify-start">
                    <div className="flex items-end space-x-2 max-w-[70%]">
                      <Avatar className="h-6 w-6 flex-shrink-0">
                        <AvatarImage src={selectedConversation.avatar_url || ''} />
                        <AvatarFallback className="text-xs bg-blue-500 text-white font-semibold">
                          {selectedConversation.full_name?.[0]?.toUpperCase() || selectedConversation.username?.[0]?.toUpperCase() || 'U'}
                        </AvatarFallback>
                      </Avatar>
                      <div className="px-3 py-2 rounded-2xl text-sm bg-white shadow-sm">
                        <div className="flex space-x-1">
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                
                <div ref={messagesEndRef} />
              </div>
            </ScrollArea>
          </div>

          {/* Message Input */}
          <div className="border-t border-gray-200 p-4 bg-white">
            <div className="flex items-center space-x-2 bg-gray-100 rounded-full p-2">
              <MediaMessageUpload 
                recipientId={selectedConversation.user_id}
                onMediaSent={() => {
                  // This will be handled by the parent component
                }}
                isOpen={false}
                onClose={() => {}}
              />
              <Input
                ref={inputRef}
                placeholder="Type a message..."
                value={messageInput}
                onChange={(e) => onMessageInputChange(e.target.value)}
                onKeyPress={handleKeyPress}
                disabled={sending}
                className="flex-1 border-0 bg-transparent focus-visible:ring-0 placeholder:text-gray-500 text-gray-900"
              />
              <Button 
                variant="ghost" 
                size="sm" 
                className="rounded-full text-gray-500 hover:text-gray-700"
                disabled={sending}
              >
                <Smile className="h-4 w-4" />
              </Button>
              <Button 
                onClick={handleSendMessageWithErrorHandling} 
                disabled={sending || !messageInput.trim()}
                size="sm"
                className="rounded-full bg-blue-500 hover:bg-blue-600 text-white transition-all duration-200 disabled:opacity-50 active:scale-95"
              >
                {sending ? (
                  <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </div>
            {sending && (
              <div className="text-xs text-gray-500 mt-2 text-center">
                Sending message...
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}; 