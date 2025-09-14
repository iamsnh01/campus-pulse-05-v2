import { useState, useEffect } from 'react';
import { Layout } from '@/components/ui/layout';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { 
  Users, 
  Send, 
  Clock,
  User,
  MessageCircle,
  ArrowLeft
} from 'lucide-react';

interface SmartMatch {
  id: string;
  user1_id: string;
  user2_id: string;
  created_at: string;
  expires_at: string;
  user1_revealed: boolean;
  user2_revealed: boolean;
  user1_connected: boolean;
  user2_connected: boolean;
  is_active: boolean;
}

interface AnonymousMessage {
  id: string;
  smart_match_id: string;
  sender_id: string;
  content: string | null;
  created_at: string;
  is_anonymous: boolean;
}

export const SmartMatch = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  
  // Smart Match states
  const [currentSmartMatch, setCurrentSmartMatch] = useState<SmartMatch | null>(null);
  const [anonymousMessages, setAnonymousMessages] = useState<AnonymousMessage[]>([]);
  const [smartMatchPartner, setSmartMatchPartner] = useState<any>(null);
  const [timeRemaining, setTimeRemaining] = useState<number>(300); // 5 minutes in seconds
  const [canRevealIdentity, setCanRevealIdentity] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());
  const [messageInput, setMessageInput] = useState('');

  // Smart Match functions
  const findSmartMatch = async () => {
    if (!user) return;

    setIsSearching(true);
    try {
      // Find an online user who is not the current user and not already in a smart match
      const onlineUserIds = Array.from(onlineUsers).filter(id => id !== user.id);
      
      if (onlineUserIds.length === 0) {
        toast({
          title: "No matches available",
          description: "No other users are currently online.",
          variant: "destructive"
        });
        return;
      }

      // Randomly select an online user
      const randomIndex = Math.floor(Math.random() * onlineUserIds.length);
      const partnerId = onlineUserIds[randomIndex];

      // Create a new smart match
      const expiresAt = new Date();
      expiresAt.setMinutes(expiresAt.getMinutes() + 5); // 5 minutes from now

      const { data: smartMatch, error } = await (supabase as any)
        .from('smart_matches')
        .insert({
          user1_id: user.id,
          user2_id: partnerId,
          expires_at: expiresAt.toISOString(),
          user1_revealed: false,
          user2_revealed: false,
          user1_connected: false,
          user2_connected: false,
          is_active: true
        })
        .select()
        .single();

      if (error) throw error;

      setCurrentSmartMatch(smartMatch);
      setTimeRemaining(300);
      setCanRevealIdentity(false);

      // Fetch partner info
      const { data: partnerProfile } = await supabase
        .from('profiles')
        .select('id, full_name, username, avatar_url')
        .eq('id', partnerId)
        .single();

      if (partnerProfile) {
        setSmartMatchPartner({
          id: partnerProfile.id,
          name: partnerProfile.full_name || partnerProfile.username || 'Anonymous User',
          avatar: partnerProfile.avatar_url
        });
      }

      toast({
        title: "Smart Match Found!",
        description: "You've been matched with an anonymous user. Chat for 5 minutes, then decide to reveal your identity.",
      });

    } catch (error) {
      console.error('Error finding smart match:', error);
      toast({
        title: "Error",
        description: "Failed to find a smart match. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSearching(false);
    }
  };

  const sendAnonymousMessage = async (content: string) => {
    if (!currentSmartMatch || !user) return;

    try {
      const { data: message, error } = await (supabase as any)
        .from('anonymous_messages')
        .insert({
          smart_match_id: currentSmartMatch.id,
          sender_id: user.id,
          content: content,
          is_anonymous: true
        })
        .select()
        .single();

      if (error) throw error;

      setAnonymousMessages(prev => [...prev, message]);
      setMessageInput('');
    } catch (error) {
      console.error('Error sending anonymous message:', error);
      toast({
        title: "Error",
        description: "Failed to send message.",
        variant: "destructive"
      });
    }
  };

  const revealIdentity = async () => {
    if (!currentSmartMatch || !user) return;

    try {
      const isUser1 = currentSmartMatch.user1_id === user.id;
      const updateField = isUser1 ? 'user1_revealed' : 'user2_revealed';

      const { error } = await (supabase as any)
        .from('smart_matches')
        .update({ [updateField]: true })
        .eq('id', currentSmartMatch.id);

      if (error) throw error;

      setCurrentSmartMatch(prev => prev ? { ...prev, [updateField]: true } : null);
      
      toast({
        title: "Identity Revealed!",
        description: "Your identity has been revealed to your match.",
      });

    } catch (error) {
      console.error('Error revealing identity:', error);
      toast({
        title: "Error",
        description: "Failed to reveal identity.",
        variant: "destructive"
      });
    }
  };

  const connectWithPartner = async () => {
    if (!currentSmartMatch || !user || !smartMatchPartner) return;

    try {
      // Create a connection between the users
      const { error: connectionError } = await (supabase as any)
        .from('connections')
        .insert({
          user_id: user.id,
          connected_user_id: smartMatchPartner.id,
          status: 'accepted'
        });

      if (connectionError) throw connectionError;

      // Update smart match to mark as connected
      const isUser1 = currentSmartMatch.user1_id === user.id;
      const updateField = isUser1 ? 'user1_connected' : 'user2_connected';

      const { error: matchError } = await (supabase as any)
        .from('smart_matches')
        .update({ [updateField]: true })
        .eq('id', currentSmartMatch.id);

      if (matchError) throw matchError;

      toast({
        title: "Connected!",
        description: "You are now connected with your match. You can continue chatting in the regular messages.",
      });

      // Reset smart match
      setCurrentSmartMatch(null);
      setAnonymousMessages([]);
      setSmartMatchPartner(null);
      setTimeRemaining(300);
      setCanRevealIdentity(false);

    } catch (error) {
      console.error('Error connecting with partner:', error);
      toast({
        title: "Error",
        description: "Failed to connect with partner.",
        variant: "destructive"
      });
    }
  };

  const skipReveal = () => {
    setCanRevealIdentity(false);
    toast({
      title: "Skipped",
      description: "You chose not to reveal your identity. The chat will end.",
    });
    
    // End the smart match
    setCurrentSmartMatch(null);
    setAnonymousMessages([]);
    setSmartMatchPartner(null);
    setTimeRemaining(300);
    setCanRevealIdentity(false);
  };

  // Setup online status tracking
  useEffect(() => {
    if (!user) return;

    // Set up presence channel for the user
    const presenceChannel = supabase.channel(`presence-${user.id}`, {
      config: {
        presence: {
          key: user.id,
        },
      },
    });

    // Track user's own presence
    presenceChannel
      .on('presence', { event: 'sync' }, () => {
        console.log('Presence sync');
      })
      .on('presence', { event: 'join' }, ({ key, newPresences }) => {
        console.log('User joined:', key, newPresences);
        setOnlineUsers(prev => new Set([...prev, key]));
      })
      .on('presence', { event: 'leave' }, ({ key, leftPresences }) => {
        console.log('User left:', key, leftPresences);
        setOnlineUsers(prev => {
          const newSet = new Set(prev);
          newSet.delete(key);
          return newSet;
        });
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await presenceChannel.track({
            user_id: user.id,
            online_at: new Date().toISOString(),
          });
        }
      });

    // Set up global presence channel to track all users
    const globalPresenceChannel = supabase.channel('global-presence')
      .on('presence', { event: 'sync' }, () => {
        console.log('Global presence sync');
      })
      .on('presence', { event: 'join' }, ({ key, newPresences }) => {
        console.log('Global user joined:', key, newPresences);
        setOnlineUsers(prev => new Set([...prev, key]));
      })
      .on('presence', { event: 'leave' }, ({ key, leftPresences }) => {
        console.log('Global user left:', key, leftPresences);
        setOnlineUsers(prev => {
          const newSet = new Set(prev);
          newSet.delete(key);
          return newSet;
        });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(presenceChannel);
      supabase.removeChannel(globalPresenceChannel);
    };
  }, [user]);

  // Timer effect for Smart Match
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (currentSmartMatch && timeRemaining > 0) {
      interval = setInterval(() => {
        setTimeRemaining(prev => {
          if (prev <= 1) {
            setCanRevealIdentity(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [currentSmartMatch, timeRemaining]);

  return (
    <Layout>
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 p-4">
          <div className="flex items-center space-x-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => window.history.back()}
              className="text-gray-600 hover:text-gray-800"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <h1 className="text-xl font-semibold text-gray-900">Smart Match</h1>
              <p className="text-sm text-gray-500">Connect with anonymous users</p>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="max-w-2xl mx-auto p-6">
          {!currentSmartMatch ? (
            /* Find Match Screen */
            <div className="text-center">
              <div className="mb-8">
                <Users className="h-16 w-16 mx-auto mb-4 text-gray-400" />
                <h2 className="text-2xl font-semibold text-gray-900 mb-2">Find Anonymous Match</h2>
                <p className="text-gray-600 mb-6">
                  Connect with other online users anonymously. Chat for 5 minutes, then decide to reveal your identity.
                </p>
                
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                  <h3 className="font-semibold text-blue-900 mb-2">How it works:</h3>
                  <ul className="text-sm text-blue-800 space-y-1">
                    <li>• Find a random online user</li>
                    <li>• Chat anonymously for 5 minutes</li>
                    <li>• Choose to reveal your identity</li>
                    <li>• Connect permanently if both agree</li>
                  </ul>
                </div>

                <div className="text-sm text-gray-500 mb-6">
                  <p>Currently online: {onlineUsers.size} users</p>
                </div>

                <Button
                  onClick={findSmartMatch}
                  disabled={isSearching || onlineUsers.size === 0}
                  className="bg-green-500 hover:bg-green-600 text-white px-8 py-3 text-lg"
                >
                  {isSearching ? (
                    <div className="flex items-center space-x-2">
                      <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></div>
                      <span>Finding match...</span>
                    </div>
                  ) : (
                    <div className="flex items-center space-x-2">
                      <Users className="h-5 w-5" />
                      <span>Start Smart Match</span>
                    </div>
                  )}
                </Button>
              </div>
            </div>
          ) : (
            /* Chat Screen */
            <div className="bg-white rounded-lg shadow-lg">
              {/* Chat Header */}
              <div className="border-b border-gray-200 p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={smartMatchPartner?.avatar || undefined} />
                      <AvatarFallback className="bg-gray-500 text-white">
                        {smartMatchPartner?.name?.[0] || 'A'}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <h3 className="font-semibold text-gray-900">Anonymous User</h3>
                      <p className="text-sm text-gray-500">Smart Match</p>
                    </div>
                  </div>
                  
                  {/* Timer */}
                  <div className="text-center">
                    <div className="text-2xl font-bold text-gray-900">
                      {Math.floor(timeRemaining / 60)}:{(timeRemaining % 60).toString().padStart(2, '0')}
                    </div>
                    <div className="text-xs text-gray-500">Time remaining</div>
                  </div>
                </div>
              </div>

              {/* Messages */}
              <div className="h-96 overflow-y-auto p-4 bg-gray-50">
                {anonymousMessages.length === 0 ? (
                  <div className="text-center py-8">
                    <MessageCircle className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                    <p className="text-sm text-gray-500">Start chatting anonymously...</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {anonymousMessages.map((message) => (
                      <div
                        key={message.id}
                        className={`flex ${message.sender_id === user?.id ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`px-4 py-2 rounded-lg text-sm max-w-xs ${
                            message.sender_id === user?.id
                              ? 'bg-gray-700 text-white'
                              : 'bg-white text-gray-900 border border-gray-200'
                          }`}
                        >
                          {message.content}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Message Input */}
              <div className="border-t border-gray-200 p-4">
                <div className="flex space-x-2">
                  <Input
                    placeholder="Type anonymously..."
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    onKeyPress={(e) => {
                      if (e.key === 'Enter' && messageInput.trim()) {
                        sendAnonymousMessage(messageInput.trim());
                      }
                    }}
                    className="flex-1"
                  />
                  <Button
                    onClick={() => {
                      if (messageInput.trim()) {
                        sendAnonymousMessage(messageInput.trim());
                      }
                    }}
                    disabled={!messageInput.trim()}
                    className="bg-gray-700 hover:bg-gray-800 text-white"
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* Action Buttons */}
              {canRevealIdentity && (
                <div className="border-t border-gray-200 p-4 space-y-3">
                  <h4 className="font-semibold text-gray-900 text-center mb-3">
                    Time's up! What would you like to do?
                  </h4>
                  <div className="space-y-2">
                    <Button
                      onClick={revealIdentity}
                      className="w-full bg-green-500 hover:bg-green-600 text-white"
                    >
                      <User className="h-4 w-4 mr-2" />
                      Reveal My Identity
                    </Button>
                    <Button
                      onClick={connectWithPartner}
                      className="w-full bg-blue-500 hover:bg-blue-600 text-white"
                    >
                      <Users className="h-4 w-4 mr-2" />
                      Connect & Continue Chatting
                    </Button>
                    <Button
                      onClick={skipReveal}
                      variant="outline"
                      className="w-full"
                    >
                      Skip & End Chat
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}; 