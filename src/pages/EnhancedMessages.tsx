import { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Layout } from '@/components/ui/layout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';

import { useAuth } from '@/hooks/useAuth';
import { useResponsive } from '@/hooks/use-mobile';
import { useEnhancedMessages, GroupChat } from '@/hooks/useEnhancedMessages';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

// Import all the new components
import { EnhancedMessageList } from '@/components/messages/EnhancedMessageList';
import { MessageSearch } from '@/components/messages/MessageSearch';
import { GroupChatDialog } from '@/components/messages/GroupChatDialog';
import { ChatThemeDialog } from '@/components/messages/ChatThemeDialog';
import { VanishMode } from '@/components/messages/VanishMode';
import { MessageEffects } from '@/components/messages/MessageEffects';
import { GroupPollDialog } from '@/components/messages/GroupPollDialog';
import { GroupPollView } from '@/components/messages/GroupPollView';
import { TypingIndicator } from '@/components/messages/TypingIndicator';
import { LastSeenStatus } from '@/components/messages/LastSeenStatus';
import { MessageDeliveryStatus } from '@/components/messages/MessageDeliveryStatus';
import { MediaMessageUpload } from '@/components/MediaMessageUpload';
import { GroupMembersList } from '@/components/messages/GroupMembersList';
import { StarredMessagesList } from '@/components/messages/StarredMessagesList';
import { GroupInfoDialog } from '@/components/messages/GroupInfoDialog';

import { 
  Search, 
  Send, 
  Phone, 
  Video, 
  MoreVertical,
  Smile,
  Users,
  MessageCircle,
  Ghost,
  Palette,
  BarChart3,
  Sticker,
  Plus,
  Settings,
  ArrowLeft,
  Sparkles,
  Image,
  Paperclip,
  Mic,
  Camera,
  Star,
  Zap
} from 'lucide-react';

export const EnhancedMessages = () => {
  const { user } = useAuth();
  const { isMobile, isTablet } = useResponsive();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  
  // Enhanced messaging hook
  const {
    messages,
    groups,
    typingUsers,
    lastSeenStatus,
    loading,
    fetchMessages,
    sendMessage,
    markMessagesAsRead,
    updateTypingStatus,
    fetchGroups
  } = useEnhancedMessages(user?.id);

  // UI State
  const [activeTab, setActiveTab] = useState<'chats' | 'groups'>('chats');
  const [selectedConversation, setSelectedConversation] = useState<any>(null);
  const [selectedGroup, setSelectedGroup] = useState<any>(null);
  const [messageInput, setMessageInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  
  // Feature Dialogs
  const [showGroupDialog, setShowGroupDialog] = useState(false);
  const [showSearchDialog, setShowSearchDialog] = useState(false);
  const [showThemeDialog, setShowThemeDialog] = useState(false);
  const [showPollDialog, setShowPollDialog] = useState(false);
  const [showVanishMode, setShowVanishMode] = useState(false);
  const [showMessageEffects, setShowMessageEffects] = useState(false);
  const [showMembersList, setShowMembersList] = useState(false);
  const [showStarredMessages, setShowStarredMessages] = useState(false);
  const [showGroupInfo, setShowGroupInfo] = useState(false);
  const [vanishModeActive, setVanishModeActive] = useState(false);
  
  // Chat settings
  const [chatTheme, setChatTheme] = useState<any>(null);
  const [conversations, setConversations] = useState<any[]>([]);
  const [replyingTo, setReplyingTo] = useState<any>(null);
  
  // Refs
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch conversations
  const fetchConversations = useCallback(async () => {
    if (!user) return;
    
    console.log('Fetching conversations for user:', user.id);

    try {
      // Fetch from the existing messages table with simpler query
      const { data: recentMessages, error: messagesError } = await supabase
        .from('messages')
        .select('*')
        .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
        .order('created_at', { ascending: false })
        .limit(50);

      // Fetch profiles separately to avoid foreign key issues
      const userIds = new Set<string>();
      recentMessages?.forEach((msg: any) => {
        userIds.add(msg.sender_id);
        userIds.add(msg.receiver_id);
      });

      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, username, full_name, avatar_url')
        .in('id', Array.from(userIds));

      const profileMap = new Map();
      profiles?.forEach((profile: any) => {
        profileMap.set(profile.id, profile);
      });

      if (messagesError) {
        console.error('Error fetching messages:', messagesError);
      }
      
      console.log('Fetched messages count:', recentMessages?.length || 0);

      // Process into conversations
      const conversationMap = new Map();
      
      recentMessages?.forEach((msg: any) => {
        const otherUserId = msg.sender_id === user.id ? msg.receiver_id : msg.sender_id;
        const otherUser = profileMap.get(otherUserId);
        
        if (otherUser && !conversationMap.has(otherUserId)) {
          conversationMap.set(otherUserId, {
            user_id: otherUserId,
            username: otherUser.username,
            full_name: otherUser.full_name,
            avatar_url: otherUser.avatar_url,
            last_message: msg.content || 'Media message',
            last_message_time: msg.created_at,
            delivery_status: msg.read ? 'read' : 'delivered',
            is_online: lastSeenStatus.get(otherUserId)?.isOnline,
            last_seen: lastSeenStatus.get(otherUserId)?.lastSeen
          });
        }
      });

      const conversationsArray = Array.from(conversationMap.values());
      console.log('Processed conversations:', conversationsArray);
      setConversations(conversationsArray);
    } catch (error) {
      console.error('Error in fetchConversations:', error);
      setConversations([]);
    }
  }, [user, lastSeenStatus]);

  // Initialize and set up real-time theme updates
  useEffect(() => {
    if (user) {
      fetchConversations();
      fetchGroups();
    }
  }, [user, fetchConversations, fetchGroups]);

  // Set up real-time theme updates
  useEffect(() => {
    if (!user || !selectedConversation) return;

    const conversationKey = [user.id, selectedConversation.user_id].sort().join(':');
    
    const channel = supabase
      .channel(`conversation_themes:${conversationKey}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'conversation_themes',
          filter: `conversation_id=eq.${conversationKey}`
        },
        (payload) => {
          if (payload.eventType === 'UPDATE' || payload.eventType === 'INSERT') {
            setChatTheme(payload.new);
          } else if (payload.eventType === 'DELETE') {
            setChatTheme(null);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, selectedConversation]);

  // Handle conversation selection
  const handleSelectConversation = async (conversation: any) => {
    setSelectedConversation(conversation);
    setSelectedGroup(null);
    await fetchMessages(conversation.user_id, false);
    await markMessagesAsRead(conversation.user_id, false);
    await fetchConversationTheme(conversation.user_id);
  };

  // Handle group selection
  const handleSelectGroup = useCallback(async (group: GroupChat) => {
    console.log('🏘️ Selecting group:', group);
    setSelectedGroup(group);
    setSelectedConversation(null);
    await fetchMessages(group.id, true);
    await markMessagesAsRead(group.id, true);
  }, [fetchMessages, markMessagesAsRead]);

  // Handle sending message
  const handleSendMessage = async () => {
    if (!messageInput.trim()) return;

    try {
      if (vanishModeActive) {
        // Send vanish message
        const { error } = await supabase
          .from('vanish_messages')
          .insert({
            sender_id: user?.id,
            receiver_id: selectedConversation?.user_id,
            group_id: selectedGroup?.id,
            content: messageInput,
            expires_at: new Date(Date.now() + 30000).toISOString() // 30 seconds
          });

        if (error) throw error;
      } else {
        // Send regular enhanced message
        await sendMessage(
          messageInput,
          selectedConversation?.user_id,
          selectedGroup?.id,
          replyingTo?.id
        );
      }

      setMessageInput('');
      setReplyingTo(null);
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Failed to send message');
    }
  };

  // Handle typing
  const handleTyping = () => {
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    updateTypingStatus(
      selectedConversation?.user_id || selectedGroup?.id,
      true,
      !!selectedGroup
    );

    typingTimeoutRef.current = setTimeout(() => {
      updateTypingStatus(
        selectedConversation?.user_id || selectedGroup?.id,
        false,
        !!selectedGroup
      );
    }, 3000);
  };

  // Fetch conversation theme
  const fetchConversationTheme = async (otherUserId: string) => {
    if (!user) return;
    
    const conversationKey = [user.id, otherUserId].sort().join(':');
    
    try {
      const { data, error } = await supabase
        .from('conversation_themes')
        .select('*')
        .eq('conversation_id', conversationKey)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching theme:', error);
        return;
      }

      setChatTheme(data || null);
    } catch (error) {
      console.error('Error fetching conversation theme:', error);
    }
  };

  // Handle theme update
  const handleThemeUpdate = (newTheme: any) => {
    setChatTheme(newTheme);
  };

  // Handle message effects
  const handleMessageEffect = async (messageId: string, effectType: string) => {
    try {
      const { error } = await supabase
        .from('message_effects')
        .insert({
          message_id: messageId,
          effect_type: effectType,
          triggered_by: user?.id
        });

      if (error) throw error;
      toast.success('Effect added!');
    } catch (error) {
      console.error('Error adding effect:', error);
    }
  };

  return (
    <Layout>
      <div className="flex h-[calc(100vh-4rem)]">
        {/* Sidebar - Conversations/Groups List */}
        <div className={`${isMobile && (selectedConversation || selectedGroup) ? 'hidden' : 'block'} w-full md:w-96 border-r bg-background`}>
          <div className="p-4 border-b">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">Messages</h2>
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowSearch(!showSearch)}
                >
                  <Search className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowGroupDialog(true)}
                >
                  <Plus className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowThemeDialog(true)}
                >
                  <Palette className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {showSearch && (
              <Input
                placeholder="Search messages..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="mb-3"
              />
            )}

            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="chats">Chats</TabsTrigger>
                <TabsTrigger value="groups">Groups</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          <ScrollArea className="flex-1">
            {activeTab === 'chats' ? (
              <div>
                {conversations.map((conv) => (
                  <div
                    key={conv.user_id}
                    className={`p-4 cursor-pointer hover:bg-muted/50 transition-colors ${
                      selectedConversation?.user_id === conv.user_id ? 'bg-muted' : ''
                    }`}
                    onClick={() => handleSelectConversation(conv)}
                  >
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <Avatar>
                          <AvatarImage src={conv.avatar_url} />
                          <AvatarFallback>
                            {conv.full_name?.[0]?.toUpperCase() || 'U'}
                          </AvatarFallback>
                        </Avatar>
                        {conv.is_online && (
                          <div className="absolute -bottom-1 -right-1 h-3 w-3 bg-green-500 rounded-full border-2 border-background" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="font-medium truncate">{conv.full_name}</p>
                          {conv.delivery_status && (
                            <MessageDeliveryStatus status={conv.delivery_status} />
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground truncate">
                          {conv.last_message}
                        </p>
                        <LastSeenStatus
                          isOnline={conv.is_online}
                          lastSeen={conv.last_seen}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div>
                {groups.map((group) => (
                  <div
                    key={group.id}
                    className={`p-4 cursor-pointer hover:bg-muted/50 transition-colors ${
                      selectedGroup?.id === group.id ? 'bg-muted' : ''
                    }`}
                    onClick={() => handleSelectGroup(group)}
                  >
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarImage src={group.avatar_url} />
                        <AvatarFallback>
                          <Users className="h-5 w-5" />
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <p className="font-medium">{group.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {group.member_count} members
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </div>

        {/* Chat Area */}
        <div className={`flex-1 flex flex-col ${isMobile && !(selectedConversation || selectedGroup) ? 'hidden' : 'flex'}`}>
          {selectedConversation || selectedGroup ? (
            <>
               {/* Chat Header */}
               <div className="p-4 border-b flex items-center justify-between">
                 <div className="flex items-center gap-3">
                   {isMobile && (
                     <Button
                       variant="ghost"
                       size="icon"
                       onClick={() => {
                         setSelectedConversation(null);
                         setSelectedGroup(null);
                       }}
                     >
                       <ArrowLeft className="h-4 w-4" />
                     </Button>
                   )}
                   <Avatar 
                     className={selectedGroup ? "cursor-pointer" : ""}
                     onClick={() => selectedGroup && setShowGroupInfo(true)}
                   >
                     <AvatarImage src={selectedConversation?.avatar_url || selectedGroup?.avatar_url} />
                     <AvatarFallback>
                       {selectedGroup ? (
                         <Users className="h-5 w-5" />
                       ) : (
                         selectedConversation?.full_name?.[0]?.toUpperCase() || 'U'
                       )}
                     </AvatarFallback>
                   </Avatar>
                   <div 
                     className={selectedGroup ? "cursor-pointer" : ""}
                     onClick={() => selectedGroup && setShowGroupInfo(true)}
                   >
                     <p className="font-medium">
                       {selectedConversation?.full_name || selectedGroup?.name}
                     </p>
                     {selectedConversation && (
                       <LastSeenStatus
                         isOnline={lastSeenStatus.get(selectedConversation.user_id)?.isOnline}
                         lastSeen={lastSeenStatus.get(selectedConversation.user_id)?.lastSeen}
                       />
                     )}
                     {selectedGroup && (
                       <p className="text-sm text-muted-foreground">
                         {selectedGroup.member_count} members
                       </p>
                     )}
                   </div>
                 </div>

                 <div className="flex items-center gap-2">
                   <Button
                     variant="ghost"
                     size="icon"
                     onClick={() => setShowSearchDialog(true)}
                   >
                     <Search className="h-4 w-4" />
                   </Button>
                   <Button
                     variant="ghost"
                     size="icon"
                     onClick={() => setShowStarredMessages(true)}
                   >
                     <Star className="h-4 w-4" />
                   </Button>
                    {selectedGroup && (
                      <>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            console.log('📊 Opening poll dialog for group:', selectedGroup?.id, selectedGroup);
                            setShowPollDialog(true);
                          }}
                        >
                          <BarChart3 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            console.log('👥 Opening members list for group:', selectedGroup?.id, 'Members:', selectedGroup?.members);
                            setShowMembersList(true);
                          }}
                        >
                          <Users className="h-4 w-4" />
                        </Button>
                      </>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        console.log('🌫️ Toggling vanish mode. Current state:', vanishModeActive);
                        setVanishModeActive(!vanishModeActive);
                      }}
                      className={vanishModeActive ? 'text-purple-500' : ''}
                    >
                      <Ghost className="h-4 w-4" />
                    </Button>
                   <Button variant="ghost" size="icon">
                     <Phone className="h-4 w-4" />
                   </Button>
                   <Button variant="ghost" size="icon">
                     <Video className="h-4 w-4" />
                   </Button>
                   <Button variant="ghost" size="icon">
                     <MoreVertical className="h-4 w-4" />
                   </Button>
                 </div>
               </div>

              {/* Messages Area */}
              <div 
                className="flex-1 overflow-hidden relative"
                style={chatTheme ? {
                  background: chatTheme.background_type === 'gradient' 
                    ? chatTheme.background_value 
                    : chatTheme.background_type === 'image'
                    ? `url(${chatTheme.background_value}) center/cover`
                    : chatTheme.background_value
                } : {}}
              >
                <EnhancedMessageList
                  messages={messages}
                  currentUserId={user?.id || ''}
                  participants={new Map(
                    selectedConversation ? [
                      [selectedConversation.user_id, {
                        name: selectedConversation.full_name,
                        avatar: selectedConversation.avatar_url
                      }],
                      [user?.id || '', {
                        name: 'You',
                        avatar: user?.user_metadata?.avatar_url
                      }]
                    ] : []
                  )}
                  onReply={setReplyingTo}
                />

                {/* Typing indicator */}
                {typingUsers.size > 0 && (
                  <div className="absolute bottom-2 left-4">
                    <TypingIndicator
                      users={Array.from(typingUsers.values()).flatMap(arr => arr.map(u => u.username))}
                    />
                  </div>
                )}

                {/* Vanish Mode Overlay */}
                <VanishMode
                  conversationId={selectedConversation?.user_id}
                  groupId={selectedGroup?.id}
                  userId={user?.id || ''}
                  isActive={vanishModeActive}
                  onToggle={() => setVanishModeActive(!vanishModeActive)}
                />
              </div>

              {/* Message Input */}
              <div className="p-4 border-t">
                {replyingTo && (
                  <div className="mb-2 p-2 bg-muted rounded-lg flex items-center justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground">Replying to</p>
                      <p className="text-sm truncate">{replyingTo.content}</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setReplyingTo(null)}
                    >
                      ×
                    </Button>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <MediaMessageUpload
                    recipientId={selectedConversation?.user_id || selectedGroup?.id}
                    onMediaSent={() => fetchMessages(
                      selectedConversation?.user_id || selectedGroup?.id,
                      !!selectedGroup
                    )}
                    isOpen={false}
                    onClose={() => {}}
                  />
                  <Button variant="ghost" size="icon">
                    <Sticker className="h-5 w-5" />
                  </Button>
                  <MessageEffects
                    messageId={messages[messages.length - 1]?.id || ''}
                    onEffectSelect={(effect) => handleMessageEffect(messages[messages.length - 1]?.id, effect)}
                  />
                  <Input
                    placeholder={vanishModeActive ? "Send a disappearing message..." : "Type a message..."}
                    value={messageInput}
                    onChange={(e) => {
                      setMessageInput(e.target.value);
                      handleTyping();
                    }}
                    onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                    className="flex-1"
                  />
                  <Button onClick={handleSendMessage}>
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-muted-foreground">
              <div className="text-center">
                <MessageCircle className="h-12 w-12 mx-auto mb-4" />
                <p>Select a conversation to start messaging</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Dialogs */}
      <GroupChatDialog
        open={showGroupDialog}
        onClose={() => setShowGroupDialog(false)}
        userId={user?.id || ''}
        onGroupCreated={fetchGroups}
      />

      <ChatThemeDialog
        open={showThemeDialog}
        onClose={() => setShowThemeDialog(false)}
        otherUserId={selectedConversation?.user_id}
        userId={user?.id || ''}
        currentTheme={chatTheme}
        onThemeUpdate={handleThemeUpdate}
      />

      {selectedGroup && (
        <GroupPollDialog
          open={showPollDialog}
          onClose={() => setShowPollDialog(false)}
          groupId={selectedGroup.id}
          userId={user?.id || ''}
          onPollCreated={() => {
            // Refresh messages to show new poll
            fetchMessages(selectedGroup.id, true);
          }}
        />
      )}

      {showSearch && (
        <MessageSearch
          userId={user?.id || ''}
          onClose={() => setShowSearch(false)}
          onMessageClick={(messageId) => {
            // Navigate to message
            console.log('Navigate to message:', messageId);
          }}
        />
      )}

      {/* Additional dialogs for new features */}
      {showSearchDialog && (
        <MessageSearch
          userId={user?.id || ''}
          onClose={() => setShowSearchDialog(false)}
          onMessageClick={(messageId) => {
            console.log('Navigate to message:', messageId);
          }}
        />
      )}

      {/* Group Members List */}
      {selectedGroup && (
        <GroupMembersList
          open={showMembersList}
          onClose={() => setShowMembersList(false)}
          members={selectedGroup.members || []}
          isAdmin={selectedGroup.userRole === 'admin'}
          currentUserId={user?.id || ''}
          onPromoteToAdmin={(userId) => {
            console.log('👑 Promote to admin:', userId);
            // TODO: Implement promote to admin
          }}
          onRemoveMember={(userId) => {
            console.log('🚫 Remove member:', userId);
            // TODO: Implement remove member
          }}
        />
      )}

      {/* Starred Messages */}
      <StarredMessagesList
        open={showStarredMessages}
        onClose={() => setShowStarredMessages(false)}
        conversationId={selectedConversation?.user_id}
        groupId={selectedGroup?.id}
        userId={user?.id || ''}
      />

      {/* Group Info Dialog */}
      {selectedGroup && (
        <GroupInfoDialog
          open={showGroupInfo}
          onClose={() => setShowGroupInfo(false)}
          group={selectedGroup}
          isAdmin={selectedGroup.members?.some(m => m.user_id === user?.id && m.role === 'admin') || false}
          currentUserId={user?.id || ''}
          onShowMembers={() => {
            setShowGroupInfo(false);
            setShowMembersList(true);
          }}
          onAddMembers={() => {
            setShowGroupInfo(false);
            setShowGroupDialog(true);
          }}
          onShowStarredMessages={() => {
            setShowGroupInfo(false);
            setShowStarredMessages(true);
          }}
          onManageGroup={() => {
            setShowGroupInfo(false);
            // TODO: Open group management dialog
          }}
        />
      )}
    </Layout>
  );
};