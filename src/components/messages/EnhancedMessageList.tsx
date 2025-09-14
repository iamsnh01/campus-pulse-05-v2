import React, { useEffect, useRef } from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { MessageDeliveryStatus } from './MessageDeliveryStatus';
import { format, isToday, isYesterday } from 'date-fns';
import { ChevronDown, Reply } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { EnhancedMessage } from '@/hooks/useEnhancedMessages';

interface EnhancedMessageListProps {
  messages: EnhancedMessage[];
  currentUserId: string;
  participants: Map<string, { name: string; avatar?: string }>;
  onReply?: (message: EnhancedMessage) => void;
  showScrollToBottom?: boolean;
  onScrollToBottom?: () => void;
}

export const EnhancedMessageList: React.FC<EnhancedMessageListProps> = ({
  messages,
  currentUserId,
  participants,
  onReply,
  showScrollToBottom = false,
  onScrollToBottom
}) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Auto-scroll to bottom on new messages
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const formatMessageTime = (date: string) => {
    const messageDate = new Date(date);
    if (isToday(messageDate)) {
      return format(messageDate, 'h:mm a');
    } else if (isYesterday(messageDate)) {
      return `Yesterday ${format(messageDate, 'h:mm a')}`;
    } else {
      return format(messageDate, 'MMM d, h:mm a');
    }
  };

  const renderDateSeparator = (date: string) => {
    const messageDate = new Date(date);
    let dateText = '';
    
    if (isToday(messageDate)) {
      dateText = 'Today';
    } else if (isYesterday(messageDate)) {
      dateText = 'Yesterday';
    } else {
      dateText = format(messageDate, 'MMMM d, yyyy');
    }

    return (
      <div className="flex items-center justify-center my-4">
        <div className="bg-muted px-3 py-1 rounded-full text-xs text-muted-foreground">
          {dateText}
        </div>
      </div>
    );
  };

  let lastDate: string | null = null;

  return (
    <div className="relative flex-1">
      <ScrollArea className="h-full" ref={scrollAreaRef}>
        <div className="p-4 space-y-4">
          {messages.map((message, index) => {
            const isOwnMessage = message.sender_id === currentUserId;
            const sender = participants.get(message.sender_id);
            const messageDate = format(new Date(message.created_at), 'yyyy-MM-dd');
            const showDate = messageDate !== lastDate;
            lastDate = messageDate;

            return (
              <React.Fragment key={message.id}>
                {showDate && renderDateSeparator(message.created_at)}
                
                <div
                  className={cn(
                    'flex',
                    isOwnMessage ? 'justify-end' : 'justify-start'
                  )}
                >
                  <div
                    className={cn(
                      'flex items-end gap-2 max-w-[70%]',
                      isOwnMessage && 'flex-row-reverse'
                    )}
                  >
                    {!isOwnMessage && (
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={sender?.avatar} />
                        <AvatarFallback>
                          {sender?.name?.[0]?.toUpperCase() || '?'}
                        </AvatarFallback>
                      </Avatar>
                    )}

                    <div className="space-y-1">
                      {!isOwnMessage && sender && (
                        <p className="text-xs text-muted-foreground pl-3">
                          {sender.name}
                        </p>
                      )}

                      <div
                        className={cn(
                          'rounded-2xl px-4 py-2 max-w-full break-words',
                          isOwnMessage
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted'
                        )}
                      >
                        {message.reply_to && (
                          <div className="mb-2 p-2 rounded bg-black/10 border-l-2 border-muted-foreground">
                            <p className="text-xs opacity-70">Replying to</p>
                            <p className="text-sm truncate">
                              {messages.find(m => m.id === message.reply_to)?.content || 'Message'}
                            </p>
                          </div>
                        )}

                        {message.media_url && (
                          <div className="mb-2">
                            {message.media_type?.startsWith('image') ? (
                              <img
                                src={message.media_url}
                                alt="Shared image"
                                className="rounded-lg max-w-full"
                              />
                            ) : message.media_type?.startsWith('video') ? (
                              <video
                                src={message.media_url}
                                controls
                                className="rounded-lg max-w-full"
                              />
                            ) : (
                              <a
                                href={message.media_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-primary underline"
                              >
                                {message.file_name || 'Download file'}
                              </a>
                            )}
                          </div>
                        )}

                        {message.content && (
                          <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                        )}

                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs opacity-70">
                            {formatMessageTime(message.created_at)}
                          </span>
                          {isOwnMessage && (
                            <MessageDeliveryStatus status={message.delivery_status} />
                          )}
                          {message.edited_at && (
                            <span className="text-xs opacity-70">edited</span>
                          )}
                        </div>
                      </div>

                      {onReply && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => onReply(message)}
                        >
                          <Reply className="h-3 w-3" />
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </React.Fragment>
            );
          })}
          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>

      {showScrollToBottom && (
        <Button
          size="icon"
          variant="secondary"
          className="absolute bottom-4 right-4 rounded-full shadow-lg"
          onClick={onScrollToBottom}
        >
          <ChevronDown className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
};