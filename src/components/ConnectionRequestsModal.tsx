import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { 
  Users, 
  UserPlus, 
  UserX, 
  Clock, 
  Check, 
  X, 
  MessageCircle,
  Eye
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface ConnectionRequest {
  id: string;
  sender_id: string;
  receiver_id: string;
  status: 'pending' | 'accepted' | 'rejected';
  created_at: string;
  sender_profile: {
    id: string;
    full_name: string;
    username: string;
    avatar_url: string;
    college_name: string;
    university: string;
    major: string;
    department: string;
    year_of_study: number;
    bio: string;
  };
}

interface ConnectionRequestsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRequestUpdate: () => void;
}

export const ConnectionRequestsModal: React.FC<ConnectionRequestsModalProps> = ({
  isOpen,
  onClose,
  onRequestUpdate
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [requests, setRequests] = useState<ConnectionRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [processingRequest, setProcessingRequest] = useState<string | null>(null);

  // Fetch connection requests
  const fetchConnectionRequests = async () => {
    if (!user) return;

    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('connection_requests')
        .select('*')
        .eq('receiver_id', user.id)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching connection requests:', error);
        toast({
          title: "Error",
          description: "Failed to load connection requests",
          variant: "destructive",
        });
        return;
      }

      // Fetch sender profiles for each request
      const senderIds = data?.map(request => request.sender_id) || [];
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .in('id', senderIds);

      if (profilesError) {
        console.error('Error fetching sender profiles:', profilesError);
      }

      // Transform data to match interface with real profile data
      const transformedRequests = (data || []).map(request => {
        const senderProfile = profiles?.find(profile => profile.id === request.sender_id);
        return {
          ...request,
          status: request.status as 'pending' | 'accepted' | 'rejected',
          sender_profile: {
            id: request.sender_id,
            full_name: senderProfile?.full_name || 'Unknown User',
            username: senderProfile?.username || `user_${request.sender_id.slice(0, 8)}`,
            avatar_url: senderProfile?.avatar_url || '',
            college_name: senderProfile?.college_name || 'Unknown College',
            university: senderProfile?.university || 'Unknown University',
            major: senderProfile?.major || 'Unknown Major',
            department: senderProfile?.department || 'Unknown Department',
            year_of_study: senderProfile?.year_of_study || 1,
            bio: senderProfile?.bio || 'No bio available'
          }
        };
      });

      setRequests(transformedRequests);
    } catch (error) {
      console.error('Error fetching connection requests:', error);
      toast({
        title: "Error",
        description: "Failed to load connection requests",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Accept connection request
  const handleAcceptRequest = async (requestId: string, senderId: string) => {
    if (!user) return;

    setProcessingRequest(requestId);
    try {
      // Update connection request status to accepted
      const { error: updateError } = await supabase
        .from('connection_requests')
        .update({ status: 'accepted' })
        .eq('id', requestId);

      if (updateError) {
        throw updateError;
      }

      // Create mutual follow relationship
      const { error: followError } = await supabase
        .from('followers')
        .insert([
          { follower_id: user.id, following_id: senderId },
          { follower_id: senderId, following_id: user.id }
        ]);

      if (followError) {
        console.error('Error creating follow relationship:', followError);
        // Continue anyway as the request was accepted
      } else {
        // Create notification for the sender that they now have a new follower
        try {
          const { data: currentUserProfile } = await supabase
            .from('profiles')
            .select('full_name, username')
            .eq('id', user.id)
            .single();

          const followerName = currentUserProfile?.full_name || currentUserProfile?.username || 'Someone';

          // Try RPC first, then direct insert
          const { error: notificationError } = await supabase
            .rpc('create_notification', {
              p_user_id: senderId,
              p_type: 'post',
              p_title: 'New Follower',
              p_message: `${followerName} is now following you`,
              p_related_user_id: user.id
            });

          if (notificationError) {
            console.error('Failed to create follow notification:', notificationError);
            // Try direct insert
            await supabase
              .from('notifications')
              .insert({
                user_id: senderId,
                type: 'post',
                title: 'New Follower',
                message: `${followerName} is now following you`,
                related_user_id: user.id
              });
          }
        } catch (notificationErr) {
          console.error('Follow notification creation error:', notificationErr);
        }
      }

      // Remove from local state
      setRequests(prev => prev.filter(req => req.id !== requestId));

      // Show success message
      toast({
        title: "Connection Accepted!",
        description: "You are now connected with this user",
      });

      // Refresh parent component
      onRequestUpdate();

    } catch (error) {
      console.error('Error accepting connection request:', error);
      toast({
        title: "Error",
        description: "Failed to accept connection request",
        variant: "destructive",
      });
    } finally {
      setProcessingRequest(null);
    }
  };

  // Reject connection request
  const handleRejectRequest = async (requestId: string) => {
    if (!user) return;

    setProcessingRequest(requestId);
    try {
      const { error } = await supabase
        .from('connection_requests')
        .update({ status: 'rejected' })
        .eq('id', requestId);

      if (error) {
        throw error;
      }

      // Remove from local state
      setRequests(prev => prev.filter(req => req.id !== requestId));

      toast({
        title: "Request Rejected",
        description: "Connection request has been rejected",
      });

      // Refresh parent component
      onRequestUpdate();

    } catch (error) {
      console.error('Error rejecting connection request:', error);
      toast({
        title: "Error",
        description: "Failed to reject connection request",
        variant: "destructive",
      });
    } finally {
      setProcessingRequest(null);
    }
  };

  // View user profile
  const handleViewProfile = (userId: string) => {
    navigate(`/profile/${userId}`);
    onClose();
  };

  // Send message to user
  const handleSendMessage = (userId: string) => {
    navigate(`/messages?user=${userId}`);
    onClose();
  };

  // Format date
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.ceil(diffDays / 7)} weeks ago`;
    return date.toLocaleDateString();
  };

  // Load requests when modal opens
  useEffect(() => {
    if (isOpen) {
      fetchConnectionRequests();
    }
  }, [isOpen, user]);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Connection Requests
            {requests.length > 0 && (
              <Badge variant="secondary" className="ml-2">
                {requests.length}
              </Badge>
            )}
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : requests.length === 0 ? (
            <div className="text-center py-12">
              <Users className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Pending Requests</h3>
              <p className="text-gray-500 mb-4">
                You don't have any pending connection requests at the moment.
              </p>
              <Button
                variant="outline"
                onClick={() => navigate('/discover')}
                className="flex items-center gap-2"
              >
                <UserPlus className="h-4 w-4" />
                Discover New People
              </Button>
            </div>
          ) : (
            <ScrollArea className="h-[400px] w-full">
              <div className="space-y-4 pr-4">
                {requests.map((request) => (
                  <Card key={request.id} className="transition-all duration-200 hover:shadow-md">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-4">
                        {/* User Avatar */}
                        <Avatar className="h-16 w-16 flex-shrink-0">
                          <AvatarImage src={request.sender_profile.avatar_url} />
                          <AvatarFallback className="text-lg">
                            {request.sender_profile.full_name?.slice(0, 2).toUpperCase() || 
                             request.sender_profile.username?.slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>

                        {/* User Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between mb-2">
                            <div>
                              <h4 className="font-semibold text-lg text-gray-900">
                                {request.sender_profile.full_name || request.sender_profile.username}
                              </h4>
                              <p className="text-sm text-gray-500">
                                @{request.sender_profile.username}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 text-xs text-gray-400">
                              <Clock className="h-3 w-3" />
                              {formatDate(request.created_at)}
                            </div>
                          </div>

                          {/* User Details */}
                          <div className="space-y-1 mb-3">
                            <p className="text-sm text-gray-600">
                              {request.sender_profile.college_name || request.sender_profile.university}
                            </p>
                            <p className="text-sm text-gray-600">
                              {request.sender_profile.major || request.sender_profile.department}
                              {request.sender_profile.year_of_study && 
                                ` • Year ${request.sender_profile.year_of_study}`
                              }
                            </p>
                            {request.sender_profile.bio && (
                              <p className="text-sm text-gray-600 line-clamp-2">
                                {request.sender_profile.bio}
                              </p>
                            )}
                          </div>

                          {/* Action Buttons */}
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              onClick={() => handleAcceptRequest(request.id, request.sender_id)}
                              disabled={processingRequest === request.id}
                              className="flex items-center gap-2 bg-green-600 hover:bg-green-700"
                            >
                              {processingRequest === request.id ? (
                                <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white"></div>
                              ) : (
                                <Check className="h-3 w-3" />
                              )}
                              Accept
                            </Button>

                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleRejectRequest(request.id)}
                              disabled={processingRequest === request.id}
                              className="flex items-center gap-2"
                            >
                              {processingRequest === request.id ? (
                                <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-gray-600"></div>
                              ) : (
                                <X className="h-3 w-3" />
                              )}
                              Reject
                            </Button>

                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleViewProfile(request.sender_id)}
                              className="flex items-center gap-2"
                            >
                              <Eye className="h-3 w-3" />
                              View Profile
                            </Button>

                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleSendMessage(request.sender_id)}
                              className="flex items-center gap-2"
                            >
                              <MessageCircle className="h-3 w-3" />
                              Message
                            </Button>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </ScrollArea>
          )}
        </div>

        <div className="flex items-center justify-between pt-4 border-t">
          <p className="text-sm text-gray-500">
            {requests.length} pending request{requests.length !== 1 ? 's' : ''}
          </p>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
