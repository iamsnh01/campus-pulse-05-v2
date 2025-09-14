import React, { useState, memo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { StatusIndicator } from '@/components/StatusIndicator';
import { BadgeDisplay } from '@/components/BadgeDisplay';
import { 
  Users, 
  Heart,
  MessageCircle,
  Github,
  Linkedin,
  Instagram,
  Globe,
  Sparkles,
  MapPin,
  Calendar,
  Eye,
  Star,
  Phone,
  Video,
  UserPlus,
  Check,
  Clock,
  X,
  User
} from 'lucide-react';
import { MessageDialog } from '@/components/MessageDialog';
import { CallDialog } from '@/components/CallDialog';
import { useActivityTracker } from '@/hooks/useActivityTracker';
import { SearchHighlight } from '@/components/SearchHighlight';

interface UserProfile {
  id: string;
  full_name: string;
  username: string;
  bio: string;
  avatar_url?: string;
  university: string;
  major: string;
  batch: string;
  skills: string[];
  interests: string[];
  clubs: string[];
  github_url: string;
  linkedin_url: string;
  instagram_url: string;
  blog_url: string;
  status?: string;
  profile_views?: number;
  badges?: string[];
  last_active_at?: string;
  relationship_status?: string;
  is_verified?: boolean;
}

interface Match {
  id: string;
  matched_user_id: string;
  match_score: number;
  match_reason: string;
  match_type: string;
}

interface SmartUserCardProps {
  profile: UserProfile;
  match?: Match;
  connectionStatus: 'connected' | 'pending' | 'received' | 'none';
  onConnect: (userId: string) => void;
  onAccept?: (requestId: string) => void;
  onReject?: (requestId: string) => void;
  requestId?: string;
  className?: string;
  searchQuery?: string; // Add search query for highlighting
}

export const SmartUserCard = memo(({ 
  profile, 
  match, 
  connectionStatus, 
  onConnect, 
  onAccept, 
  onReject,
  requestId,
  className = "",
  searchQuery = ""
}: SmartUserCardProps) => {
  const { incrementProfileView } = useActivityTracker();
  const [isHovered, setIsHovered] = useState(false);
  const [showCallDialog, setShowCallDialog] = useState(false);
  const [callType, setCallType] = useState<'audio' | 'video'>('audio');
  const navigate = useNavigate();

  const handleCardClick = () => {
    incrementProfileView(profile.id);
  };

  const handleViewProfile = () => {
    navigate(`/profile/${profile.id}`);
  };

  const handleCall = (type: 'audio' | 'video') => {
    setCallType(type);
    setShowCallDialog(true);
  };

  const getStatusColor = (status?: string) => {
    switch (status) {
      case 'available': return 'bg-success';
      case 'busy': return 'bg-warning';
      case 'away': return 'bg-muted';
      default: return 'bg-muted';
    }
  };

  const getLastActiveText = (lastActive?: string) => {
    if (!lastActive) return '';
    const now = new Date();
    const lastActiveDate = new Date(lastActive);
    const diffInMinutes = Math.floor((now.getTime() - lastActiveDate.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Active now';
    if (diffInMinutes < 60) return `Active ${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `Active ${Math.floor(diffInMinutes / 60)}h ago`;
    return `Active ${Math.floor(diffInMinutes / 1440)}d ago`;
  };

  const renderConnectionButton = () => {
    switch (connectionStatus) {
      case 'connected':
        return (
          <div className="space-y-2 w-full">
            {/* Primary Actions Row */}
            <div className="flex gap-2">
              <Button 
                size="sm"
                onClick={() => handleCall('audio')}
                className="flex-1 gap-1 text-xs h-9 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white shadow-lg hover:shadow-xl transition-all duration-300"
              >
                <Phone className="h-3 w-3" />
                <span>Call</span>
              </Button>
              <MessageDialog recipientProfile={{
                id: profile.id,
                full_name: profile.full_name,
                username: profile.username,
                avatar_url: profile.avatar_url || ''
              }} showCallButtons={false} />
            </div>
            
            {/* Profile Button - Full Width */}
            <Button 
              size="sm" 
              onClick={handleViewProfile}
              className="w-full gap-2 text-xs h-10 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white shadow-lg hover:shadow-xl transition-all duration-300 font-medium"
            >
              <User className="h-4 w-4" />
              <span>View Full Profile</span>
            </Button>
          </div>
        );
      
      case 'pending':
        return (
          <div className="flex gap-2 w-full">
            <Button size="sm" variant="outline" disabled className="flex-1 gap-1 text-xs h-9 border-gray-200 text-gray-400">
              <Clock className="h-3 w-3" />
              <span>Request Sent</span>
            </Button>
            <Button 
              size="sm" 
              onClick={handleViewProfile}
              className="gap-1 text-xs px-3 py-1 h-9 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white shadow-lg hover:shadow-xl transition-all duration-300"
            >
              <User className="h-3 w-3" />
            </Button>
          </div>
        );
      
      case 'received':
        return (
          <div className="flex gap-2 w-full">
            <Button 
              size="sm"
              onClick={() => onAccept?.(requestId!)}
              className="flex-1 gap-1 text-xs h-9 bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white shadow-lg hover:shadow-xl transition-all duration-300"
            >
              <Check className="h-3 w-3" />
              <span>Accept</span>
            </Button>
            <Button 
              size="sm" 
              variant="outline"
              onClick={() => onReject?.(requestId!)}
              className="gap-1 text-xs px-3 py-1 h-9 border-red-200 text-red-600 hover:bg-red-50 hover:border-red-300 transition-all duration-300"
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        );
      
      default:
        return (
          <div className="flex gap-2 w-full">
            <Button 
              size="sm"
              onClick={() => onConnect(profile.id)}
              className="flex-1 gap-1 text-xs h-9 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white shadow-lg hover:shadow-xl transition-all duration-300"
            >
              <UserPlus className="h-3 w-3" />
              <span>Connect</span>
            </Button>
            <Button 
              size="sm" 
              onClick={handleViewProfile}
              className="gap-1 text-xs px-3 py-1 h-9 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white shadow-lg hover:shadow-xl transition-all duration-300"
            >
              <User className="h-3 w-3" />
            </Button>
          </div>
        );
    }
  };

  return (
    <Card 
      className={`group transition-all duration-500 hover:shadow-2xl hover:-translate-y-2 cursor-pointer w-full max-w-sm h-full flex flex-col bg-white border-2 border-gray-300 shadow-lg hover:shadow-2xl profile-card ${className}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={handleCardClick}
    >
      <CardContent className="p-0 flex flex-col h-full overflow-hidden">
        {/* Header with strong contrast background */}
        <div className="relative h-20 sm:h-24 bg-gray-100 dark:bg-gray-900 rounded-t-lg flex-shrink-0 border-b-2 border-gray-300 dark:border-gray-600">
          {match && (
            <div className="absolute top-2 sm:top-3 right-2 sm:right-3 bg-white dark:bg-gray-800 rounded-full px-2 sm:px-3 py-1 shadow-lg border-2 border-gray-300 dark:border-gray-600">
              <div className="flex items-center gap-1 text-xs sm:text-sm font-bold text-black">
                <Sparkles className="h-3 w-3 text-blue-600" />
                <span>{Math.round((match.match_score || 0) * 100)}%</span>
              </div>
            </div>
          )}
          
          {/* Status indicator */}
          {profile.status && (
            <div className="absolute top-2 sm:top-3 left-2 sm:left-3">
              <div className={`w-2 h-2 sm:w-3 sm:h-3 rounded-full ${getStatusColor(profile.status)} border-2 border-white dark:border-gray-800`} />
            </div>
          )}
        </div>

        <div className="p-4 sm:p-6 -mt-6 sm:-mt-8 relative flex-1 flex flex-col min-h-0">
          {/* Avatar and User Info - Centered Layout */}
          <div className="flex flex-col items-center text-center mb-3 sm:mb-4">
            <div className="relative flex-shrink-0 mb-2">
              <Avatar className="h-12 w-12 sm:h-16 sm:w-16 border-4 border-white shadow-xl ring-2 ring-purple-200 group-hover:ring-purple-400 transition-all duration-300">
                <AvatarImage src={profile.avatar_url || undefined} />
                <AvatarFallback className="text-sm sm:text-lg font-semibold bg-gradient-to-br from-purple-500 to-pink-500 text-white">
                  {profile.full_name?.[0] || profile.username?.[0] || 'U'}
                </AvatarFallback>
              </Avatar>
              
              {/* Status Indicator */}
              <div className="absolute -bottom-1 -right-1">
                <StatusIndicator userId={profile.id} size="sm" />
              </div>
              
              {/* Badges */}
              {profile.badges && profile.badges.length > 0 && (
                <div className="absolute -top-1 sm:-top-2 -right-1 sm:-right-2">
                  <div className="bg-warning text-warning-foreground rounded-full p-1">
                    <Star className="h-2 w-2 sm:h-3 sm:w-3" />
                  </div>
                </div>
              )}
            </div>

            {/* User Info - Centered */}
            <div className="w-full">
              <h3 className="text-base sm:text-lg font-bold text-black text-center">
                <SearchHighlight 
                  text={profile.full_name || profile.username} 
                  query={searchQuery}
                />
              </h3>
              {profile.username && profile.full_name && (
                <p className="text-xs sm:text-sm text-black font-bold text-center">
                  @<SearchHighlight text={profile.username} query={searchQuery} />
                </p>
              )}
            </div>
          </div>

          {/* Content Section */}
          <div className="space-y-2 sm:space-y-3 flex-1 min-h-0 overflow-hidden">

            {/* College & Major */}
            {(profile.university || profile.major) && (
              <div className="flex items-center justify-center gap-1 text-xs sm:text-sm text-white min-w-0 p-3 bg-gradient-to-r from-purple-500 via-pink-500 to-orange-500 rounded-lg border-2 border-purple-300 shadow-lg">
                <MapPin className="h-3 w-3 flex-shrink-0 text-white" />
                <span className="truncate font-bold text-center">
                  {profile.major && profile.university 
                    ? `${profile.major} • ${profile.university}`
                    : profile.major || profile.university
                  }
                </span>
              </div>
            )}

            {/* Bio */}
            {profile.bio && (
              <div className="p-3 bg-gradient-to-r from-purple-500 via-pink-500 to-orange-500 rounded-lg border-2 border-purple-300 shadow-lg">
                <p className="text-xs sm:text-sm line-clamp-2 text-white overflow-hidden font-medium text-center">
                  "<SearchHighlight text={profile.bio} query={searchQuery} />"
                </p>
              </div>
            )}

            {/* Extended Profile Info for Connected Users */}
            {connectionStatus === 'connected' && (
              <div className="space-y-2">
                {/* Social Links */}
                {(profile.github_url || profile.linkedin_url || profile.instagram_url || profile.blog_url) && (
                  <div className="space-y-1">
                    <div className="flex items-center gap-1">
                      <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                      <span className="text-xs font-semibold text-black">Social Links</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {profile.github_url && (
                        <Badge variant="outline" className="text-xs bg-gray-100 dark:bg-gray-800 text-black border-gray-200 dark:border-gray-700">
                          <a href={profile.github_url} target="_blank" rel="noopener noreferrer" className="hover:text-blue-600 dark:hover:text-blue-400">
                            GitHub
                          </a>
                        </Badge>
                      )}
                      {profile.linkedin_url && (
                        <Badge variant="outline" className="text-xs bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-100 border-blue-200 dark:border-blue-700">
                          <a href={profile.linkedin_url} target="_blank" rel="noopener noreferrer" className="hover:text-blue-600 dark:hover:text-blue-400">
                            LinkedIn
                          </a>
                        </Badge>
                      )}
                      {profile.instagram_url && (
                        <Badge variant="outline" className="text-xs bg-pink-100 dark:bg-pink-900/50 text-pink-800 dark:text-pink-100 border-pink-200 dark:border-pink-700">
                          <a href={profile.instagram_url} target="_blank" rel="noopener noreferrer" className="hover:text-pink-600 dark:hover:text-pink-400">
                            Instagram
                          </a>
                        </Badge>
                      )}
                      {profile.blog_url && (
                        <Badge variant="outline" className="text-xs bg-green-100 dark:bg-green-900/50 text-green-800 dark:text-green-100 border-green-200 dark:border-green-700">
                          <a href={profile.blog_url} target="_blank" rel="noopener noreferrer" className="hover:text-green-600 dark:hover:text-green-400">
                            Blog
                          </a>
                        </Badge>
                      )}
                    </div>
                  </div>
                )}

                {/* Clubs */}
                {profile.clubs && profile.clubs.length > 0 && (
                  <div className="space-y-1">
                    <div className="flex items-center gap-1">
                      <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                      <span className="text-xs font-semibold text-black">Clubs</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {profile.clubs.slice(0, 2).map((club, index) => (
                        <Badge key={index} variant="secondary" className="text-xs bg-orange-100 dark:bg-orange-900/50 text-orange-800 dark:text-orange-100 border-orange-200 dark:border-orange-700">
                          {club}
                        </Badge>
                      ))}
                      {profile.clubs.length > 2 && (
                        <Badge variant="outline" className="text-xs text-orange-600 dark:text-orange-300 border-orange-300 dark:border-orange-600">
                          +{profile.clubs.length - 2} more
                        </Badge>
                      )}
                    </div>
                  </div>
                )}

                {/* Interests - Show more for connected users */}
                {profile.interests && profile.interests.length > 0 && (
                  <div className="space-y-1">
                    <div className="flex items-center gap-1">
                      <div className="w-2 h-2 bg-teal-500 rounded-full"></div>
                      <span className="text-xs font-semibold text-black">Interests</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {profile.interests.slice(0, 3).map((interest, index) => (
                        <Badge key={index} variant="secondary" className="text-xs bg-teal-100 dark:bg-teal-900/50 text-teal-800 dark:text-teal-100 border-teal-200 dark:border-teal-700">
                          {interest}
                        </Badge>
                      ))}
                      {profile.interests.length > 3 && (
                        <Badge variant="outline" className="text-xs text-teal-600 dark:text-teal-300 border-teal-300 dark:border-teal-600">
                          +{profile.interests.length - 3} more
                        </Badge>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Match Reason */}
            {match?.match_reason && (
              <div className="p-3 bg-green-200 dark:bg-green-800 rounded-lg border-2 border-green-400 dark:border-green-600">
                <div className="flex items-center gap-2 mb-1">
                  <Sparkles className="h-3 w-3 text-green-700 dark:text-green-300" />
                  <span className="text-xs font-bold text-green-800 dark:text-green-100">Perfect Match!</span>
                </div>
                <p className="text-xs text-black font-medium">
                  {match.match_reason}
                </p>
              </div>
            )}

            {/* Badges */}
            <BadgeDisplay variant="compact" className="mb-2 sm:mb-3" />

            {/* Skills - Enhanced */}
            {profile.skills && profile.skills.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                  <span className="text-xs font-bold text-black">Skills</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {profile.skills.slice(0, 2).map((skill, index) => (
                    <Badge key={index} variant="secondary" className="text-xs bg-blue-200 dark:bg-blue-800 text-black border-2 border-blue-400 dark:border-blue-600 font-bold">
                      {skill}
                    </Badge>
                  ))}
                  {profile.skills.length > 2 && (
                    <Badge variant="outline" className="text-xs text-black border-2 border-gray-400 font-bold">
                      +{profile.skills.length - 2} more
                    </Badge>
                  )}
                </div>
              </div>
            )}

            {/* Match Type Badge */}
            {match && (
              <div>
                <Badge variant="outline" className="text-xs capitalize">
                  {match.match_type.replace('_', ' ')} Match
                </Badge>
              </div>
            )}


              {/* Action Buttons */}
              <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
                {renderConnectionButton()}
              </div>
            </div>
          </div>
        </CardContent>

      {/* Call Dialog */}
      <CallDialog
        isOpen={showCallDialog}
        onClose={() => setShowCallDialog(false)}
        recipientId={profile.id}
        recipientName={profile.full_name || profile.username || 'Unknown User'}
        recipientAvatar={profile.avatar_url}
        callType={callType}
      />
    </Card>
  );
});

SmartUserCard.displayName = 'SmartUserCard';