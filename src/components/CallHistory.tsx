import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Phone, Video, PhoneIncoming, PhoneOutgoing, PhoneMissed, Clock } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface CallRecord {
  id: string;
  caller_id: string;
  receiver_id: string;
  call_type: string;
  status: string;
  created_at: string;
  duration?: number;
  caller_profile?: {
    full_name: string;
    username: string;
    avatar_url: string;
  };
  receiver_profile?: {
    full_name: string;
    username: string;
    avatar_url: string;
  };
}

interface CallHistoryProps {
  onStartCall: (userId: string, callType: 'audio' | 'video') => void;
}

export const CallHistory = ({ onStartCall }: CallHistoryProps) => {
  const { user } = useAuth();
  const [callHistory, setCallHistory] = useState<CallRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchCallHistory();
    }
  }, [user]);

  const fetchCallHistory = async () => {
    if (!user) return;

    try {
      const { data: calls, error } = await supabase
        .from('user_calls')
        .select('*')
        .or(`caller_id.eq.${user.id},receiver_id.eq.${user.id}`)
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;

      setCallHistory(calls || []);
    } catch (error) {
      console.error('Error fetching call history:', error);
    } finally {
      setLoading(false);
    }
  };

  const getCallIcon = (call: CallRecord) => {
    const isOutgoing = call.caller_id === user?.id;
    const wasAnswered = call.status === 'answered';
    
    if (call.call_type === 'video') {
      return <Video className="h-4 w-4" />;
    }
    
    if (!wasAnswered && !isOutgoing) {
      return <PhoneMissed className="h-4 w-4 text-red-500" />;
    }
    
    if (isOutgoing) {
      return <PhoneOutgoing className="h-4 w-4 text-green-500" />;
    }
    
    return <PhoneIncoming className="h-4 w-4 text-blue-500" />;
  };

  const getCallStatus = (call: CallRecord) => {
    const isOutgoing = call.caller_id === user?.id;
    
    switch (call.status) {
      case 'answered':
        return 'Answered';
      case 'rejected':
        return isOutgoing ? 'Declined' : 'Rejected';
      case 'ended':
        return 'Ended';
      default:
        return 'Missed';
    }
  };

  const getOtherUser = (call: CallRecord) => {
    const isOutgoing = call.caller_id === user?.id;
    return isOutgoing ? call.receiver_profile : call.caller_profile;
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="p-4">
        <div className="animate-pulse space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-center space-x-3">
              <div className="h-12 w-12 bg-gray-200 rounded-full"></div>
              <div className="space-y-2 flex-1">
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="px-4 pt-4">
        <h3 className="text-sm font-medium text-muted-foreground mb-3">RECENT CALLS</h3>
      </div>
      
      <ScrollArea className="h-64">
        <div className="px-4 space-y-2">
          {callHistory.length === 0 ? (
            <div className="text-center py-8">
              <Phone className="h-12 w-12 mx-auto mb-3 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">No call history yet</p>
            </div>
          ) : (
            callHistory.map((call) => {
              const otherUser = getOtherUser(call);
              const isOutgoing = call.caller_id === user?.id;
              
              return (
                <div
                  key={call.id}
                  className="flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50 group cursor-pointer"
                  onClick={() => otherUser && onStartCall(
                    isOutgoing ? call.receiver_id : call.caller_id,
                    call.call_type as 'audio' | 'video'
                  )}
                >
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={otherUser?.avatar_url} />
                    <AvatarFallback>
                      {otherUser?.full_name?.[0] || otherUser?.username?.[0] || 'U'}
                    </AvatarFallback>
                  </Avatar>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2">
                      {getCallIcon(call)}
                      <span className="text-sm font-medium truncate">
                        {otherUser?.full_name || otherUser?.username || 'Unknown User'}
                      </span>
                    </div>
                    
                    <div className="flex items-center space-x-2 text-xs text-muted-foreground">
                      <span>{getCallStatus(call)}</span>
                      {call.status === 'answered' && call.duration && call.duration > 0 && (
                        <>
                          <span>•</span>
                          <Clock className="h-3 w-3" />
                          <span>{formatDuration(call.duration)}</span>
                        </>
                      )}
                    </div>
                  </div>
                  
                  <div className="text-xs text-muted-foreground">
                    {formatDistanceToNow(new Date(call.created_at), { addSuffix: true })}
                  </div>
                  
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        otherUser && onStartCall(
                          isOutgoing ? call.receiver_id : call.caller_id,
                          call.call_type as 'audio' | 'video'
                        );
                      }}
                    >
                      <Phone className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </ScrollArea>
    </div>
  );
};