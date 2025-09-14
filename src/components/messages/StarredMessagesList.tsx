import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Search, Star, Calendar } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';

interface StarredMessage {
  id: string;
  content: string;
  created_at: string;
  sender_id: string;
  media_url?: string;
  media_type?: string;
  sender?: {
    full_name: string;
    username: string;
    avatar_url?: string;
  };
}

interface StarredMessagesListProps {
  open: boolean;
  onClose: () => void;
  conversationId?: string;
  groupId?: string;
  userId: string;
}

export const StarredMessagesList: React.FC<StarredMessagesListProps> = ({
  open,
  onClose,
  conversationId,
  groupId,
  userId,
}) => {
  const [starredMessages, setStarredMessages] = useState<StarredMessage[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open && (conversationId || groupId)) {
      fetchStarredMessages();
    }
  }, [open, conversationId, groupId]);

  const fetchStarredMessages = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('starred_messages')
        .select(`
          id,
          message:enhanced_messages!inner (
            id,
            content,
            created_at,
            sender_id,
            media_url,
            media_type,
            sender:profiles (
              full_name,
              username,
              avatar_url
            )
          )
        `)
        .eq('user_id', userId);

      if (conversationId) {
        query = query.eq('message.receiver_id', conversationId);
      } else if (groupId) {
        query = query.eq('message.group_id', groupId);
      }

      const { data, error } = await query.order('created_at', { ascending: false });

      if (error) throw error;

      const formattedMessages = data?.map(item => ({
        id: item.message.id,
        content: item.message.content,
        created_at: item.message.created_at,
        sender_id: item.message.sender_id,
        media_url: item.message.media_url,
        media_type: item.message.media_type,
        sender: Array.isArray(item.message.sender) ? item.message.sender[0] : item.message.sender,
      })) || [];

      setStarredMessages(formattedMessages);
    } catch (error) {
      console.error('Error fetching starred messages:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUnstarMessage = async (messageId: string) => {
    try {
      await supabase
        .from('starred_messages')
        .delete()
        .eq('message_id', messageId)
        .eq('user_id', userId);

      setStarredMessages(prev => prev.filter(msg => msg.id !== messageId));
    } catch (error) {
      console.error('Error unstarring message:', error);
    }
  };

  const filteredMessages = starredMessages.filter(message =>
    message.content?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    message.sender?.full_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Star className="h-5 w-5 text-yellow-500" />
            <span>Starred Messages ({starredMessages.length})</span>
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search starred messages..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          <div className="max-h-96 overflow-y-auto space-y-3">
            {loading ? (
              <div className="text-center py-8">Loading starred messages...</div>
            ) : filteredMessages.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                {searchTerm ? 'No messages found matching your search.' : 'No starred messages yet.'}
              </div>
            ) : (
              filteredMessages.map((message) => (
                <div key={message.id} className="p-4 rounded-lg border bg-card">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-3 flex-1">
                      <Avatar className="h-8 w-8 mt-1">
                        <AvatarImage src={message.sender?.avatar_url} />
                        <AvatarFallback>
                          {message.sender?.full_name?.slice(0, 2).toUpperCase() || 'U'}
                        </AvatarFallback>
                      </Avatar>
                      
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center space-x-2">
                          <p className="font-medium text-sm">{message.sender?.full_name || 'Unknown User'}</p>
                          <div className="flex items-center text-xs text-muted-foreground">
                            <Calendar className="w-3 h-3 mr-1" />
                            {format(new Date(message.created_at), 'MMM d, yyyy HH:mm')}
                          </div>
                        </div>
                        
                        {message.media_url && (
                          <div className="mt-2 mb-2">
                            {message.media_type?.startsWith('image/') ? (
                              <img 
                                src={message.media_url} 
                                alt="Media" 
                                className="max-w-xs rounded-lg border"
                              />
                            ) : message.media_type?.startsWith('video/') ? (
                              <video 
                                src={message.media_url} 
                                controls 
                                className="max-w-xs rounded-lg border"
                              />
                            ) : (
                              <div className="p-2 bg-muted rounded text-sm">
                                📎 Attachment
                              </div>
                            )}
                          </div>
                        )}
                        
                        {message.content && (
                          <p className="text-sm">{message.content}</p>
                        )}
                      </div>
                    </div>
                    
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleUnstarMessage(message.id)}
                      className="text-yellow-500 hover:text-yellow-600"
                    >
                      <Star className="h-4 w-4 fill-current" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};