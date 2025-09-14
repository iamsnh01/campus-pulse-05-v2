import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { 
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
  Trophy,
  Brain,
  Target,
  Users,
  TrendingUp,
  CheckCircle,
  Star,
  Zap,
  X
} from 'lucide-react';
import { type ScoredProfile } from '@/lib/advancedSearch';
import { StatusIndicator } from '@/components/StatusIndicator';
import { BadgeDisplay } from '@/components/BadgeDisplay';
import { SearchHighlight } from '@/components/SearchHighlight';

interface EnhancedProfileCardProps {
  profile: ScoredProfile;
  connectionStatus: string;
  onConnect?: (userId: string) => void;
  onAccept?: (requestId: string) => void;
  onReject?: (requestId: string) => void;
  requestId?: string;
  showMLScoring?: boolean;
  className?: string;
  searchQuery?: string; // Add search query for highlighting
}

export const EnhancedProfileCard: React.FC<EnhancedProfileCardProps> = ({
  profile,
  connectionStatus,
  onConnect,
  onAccept,
  onReject,
  requestId,
  showMLScoring = false,
  className = "",
  searchQuery = ""
}) => {
  const [showDetails, setShowDetails] = useState(false);
  const navigate = useNavigate();

  const handleMessage = () => {
    navigate(`/messages?user=${profile.id}`);
  };

  const getConnectionStatusColor = () => {
    switch (connectionStatus) {
      case 'connected': return 'bg-green-500';
      case 'pending': return 'bg-yellow-500';
      case 'received': return 'bg-blue-500';
      default: return 'bg-gray-500';
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600 dark:text-green-400';
    if (score >= 60) return 'text-blue-600';
    if (score >= 40) return 'text-yellow-600 dark:text-yellow-400';
    return 'text-gray-600 dark:text-gray-400';
  };

  const getScoreLabel = (score: number) => {
    if (score >= 90) return 'Perfect Match';
    if (score >= 80) return 'Excellent';
    if (score >= 70) return 'Great';
    if (score >= 60) return 'Good';
    if (score >= 50) return 'Fair';
    return 'Low';
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours}h ago`;
    if (diffInHours < 168) return `${Math.floor(diffInHours / 24)}d ago`;
    return `${Math.floor(diffInHours / 168)}w ago`;
  };

  return (
    <Card className={`relative overflow-hidden transition-all duration-300 hover:shadow-lg border-2 border-gray-300 hover:border-primary/30 profile-card bg-white ${className}`}>
      {/* ML Score Badge */}
      {showMLScoring && (
        <div className="absolute top-3 right-3 z-10">
          <Badge className={`${getScoreColor(profile.relevanceScore)} bg-white border-2 shadow-sm`}>
            <Brain className="h-3 w-3 mr-1" />
            {profile.relevanceScore}%
          </Badge>
        </div>
      )}

      <CardHeader className="pb-3 bg-gradient-to-r from-purple-500 via-pink-500 to-orange-500 border-b-2 border-purple-300">
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="relative">
            <Avatar className="h-12 w-12 border-2 border-gray-300">
              <AvatarImage src={profile.avatar_url || undefined} />
              <AvatarFallback className="bg-gradient-to-br from-purple-500 to-pink-500 text-white font-bold">
                {profile.full_name?.[0] || profile.username?.[0] || 'U'}
              </AvatarFallback>
            </Avatar>
            <div className={`absolute -bottom-1 -right-1 h-4 w-4 rounded-full border-2 border-white ${getConnectionStatusColor()}`} />
            {profile.is_verified && (
              <div className="absolute -top-1 -right-1">
                <CheckCircle className="h-4 w-4 text-blue-500 bg-white rounded-full" />
              </div>
            )}
          </div>
          
          <div className="w-full">
            <div className="flex items-center justify-center space-x-2">
              <h3 className="font-bold text-sm text-white text-center">
                <SearchHighlight 
                  text={profile.full_name || profile.username || 'Anonymous'} 
                  query={searchQuery}
                />
              </h3>
              <StatusIndicator userId={profile.id} size="sm" />
            </div>
            
            <div className="flex items-center justify-center space-x-2 text-xs text-white mt-1 font-bold">
              <span>{profile.major}</span>
              <span>•</span>
              <span>{profile.university}</span>
            </div>
            
            <div className="flex items-center justify-center space-x-1 mt-1">
              <MapPin className="h-3 w-3 text-white" />
              <span className="text-xs text-white font-bold">{profile.batch}</span>
              <span className="text-xs text-white font-bold">•</span>
              <Eye className="h-3 w-3 text-white" />
              <span className="text-xs text-white font-bold">{profile.profile_views || 0} views</span>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {/* ML Scoring Details */}
        {showMLScoring && (
          <div className="space-y-2 p-3 bg-gray-50/50 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Brain className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                <span className="text-sm font-medium text-foreground">AI Match Analysis</span>
              </div>
              <Badge variant="outline" className={getScoreColor(profile.relevanceScore)}>
                {getScoreLabel(profile.relevanceScore)}
              </Badge>
            </div>

            {/* Score Breakdown */}
            <div className="space-y-2 text-xs text-foreground">
              <div className="flex justify-between items-center">
                <span className="flex items-center gap-1">
                  <Target className="h-3 w-3" />
                  Skills Match
                </span>
                <div className="flex items-center gap-2">
                  <Progress value={profile.matchBreakdown.skillsMatch} className="h-1 w-12" />
                  <span className="w-8 text-right">{profile.matchBreakdown.skillsMatch}%</span>
                </div>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="flex items-center gap-1">
                  <Sparkles className="h-3 w-3" />
                  Interests
                </span>
                <div className="flex items-center gap-2">
                  <Progress value={profile.matchBreakdown.interestsMatch} className="h-1 w-12" />
                  <span className="w-8 text-right">{profile.matchBreakdown.interestsMatch}%</span>
                </div>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="flex items-center gap-1">
                  <Users className="h-3 w-3" />
                  Demographics
                </span>
                <div className="flex items-center gap-2">
                  <Progress value={profile.matchBreakdown.demographicMatch} className="h-1 w-12" />
                  <span className="w-8 text-right">{profile.matchBreakdown.demographicMatch}%</span>
                </div>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="flex items-center gap-1">
                  <TrendingUp className="h-3 w-3" />
                  Activity
                </span>
                <div className="flex items-center gap-2">
                  <Progress value={profile.matchBreakdown.activityScore} className="h-1 w-12" />
                  <span className="w-8 text-right">{profile.matchBreakdown.activityScore}%</span>
                </div>
              </div>
            </div>

            {/* Match Reasons */}
            {profile.matchReasons.length > 0 && (
              <div className="space-y-1">
                <span className="text-xs font-medium text-purple-700 dark:text-purple-300">Why this match:</span>
                <div className="space-y-1">
                  {profile.matchReasons.slice(0, 2).map((reason, index) => (
                    <div key={index} className="flex items-center space-x-1 text-xs text-purple-600 dark:text-purple-400">
                      <Star className="h-2 w-2 fill-current" />
                      <span>{reason}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Bio */}
        {profile.bio && (
          <div className="p-3 bg-gradient-to-r from-purple-500 via-pink-500 to-orange-500 rounded-lg border-2 border-purple-300 shadow-lg">
            <p className="text-sm text-white line-clamp-2 font-medium">
              {profile.bio}
            </p>
          </div>
        )}

        {/* Skills */}
        {profile.skills && profile.skills.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center space-x-1">
              <Target className="h-3 w-3 text-blue-600" />
              <span className="text-xs font-bold text-black">Skills</span>
            </div>
            <div className="flex flex-wrap gap-1">
              {profile.skills.slice(0, 4).map((skill, index) => (
                <Badge key={index} variant="secondary" className="text-xs bg-blue-200 dark:bg-blue-800 text-black border-2 border-blue-400 dark:border-blue-600 font-bold">
                  {skill}
                </Badge>
              ))}
              {profile.skills.length > 4 && (
                <Badge variant="outline" className="text-xs text-black border-2 border-gray-400 dark:border-gray-500 font-bold">
                  +{profile.skills.length - 4} more
                </Badge>
              )}
            </div>
          </div>
        )}

        {/* Interests */}
        {profile.interests && profile.interests.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center space-x-1">
              <Sparkles className="h-3 w-3 text-blue-600" />
              <span className="text-xs font-bold text-black">Interests</span>
            </div>
            <div className="flex flex-wrap gap-1">
              {profile.interests.slice(0, 3).map((interest, index) => (
                <Badge key={index} variant="outline" className="text-xs bg-teal-200 dark:bg-teal-800 text-black border-2 border-teal-400 dark:border-teal-600 font-bold">
                  {interest}
                </Badge>
              ))}
              {profile.interests.length > 3 && (
                <Badge variant="outline" className="text-xs text-black border-2 border-gray-400 dark:border-gray-500 font-bold">
                  +{profile.interests.length - 3} more
                </Badge>
              )}
            </div>
          </div>
        )}

        {/* Badges */}
        {profile.badges && profile.badges.length > 0 && (
          <BadgeDisplay variant="compact" />
        )}

        {/* Social Links */}
        <div className="flex items-center space-x-2">
          {profile.github_url && (
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
              <Github className="h-4 w-4" />
            </Button>
          )}
          {profile.linkedin_url && (
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
              <Linkedin className="h-4 w-4" />
            </Button>
          )}
          {profile.instagram_url && (
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
              <Instagram className="h-4 w-4" />
            </Button>
          )}
        </div>

        <Separator />

        {/* Action Buttons */}
        <div className="flex space-x-2">
          {connectionStatus === 'none' && onConnect && (
            <Button size="sm" onClick={() => onConnect(profile.id)} className="flex-1">
              <Users className="h-4 w-4 mr-2" />
              Connect
            </Button>
          )}
          
          {connectionStatus === 'pending' && (
            <Button size="sm" variant="outline" disabled className="flex-1">
              <Calendar className="h-4 w-4 mr-2" />
              Pending
            </Button>
          )}
          
          {connectionStatus === 'received' && onAccept && onReject && requestId && (
            <div className="flex space-x-2 w-full">
              <Button size="sm" onClick={() => onAccept(requestId)} className="flex-1">
                <CheckCircle className="h-4 w-4 mr-1" />
                Accept
              </Button>
              <Button size="sm" variant="outline" onClick={() => onReject(requestId)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          )}
          
          {connectionStatus === 'connected' && (
            <Button size="sm" variant="outline" className="flex-1" onClick={handleMessage}>
              <MessageCircle className="h-4 w-4 mr-2" />
              Message
            </Button>
          )}
        </div>

      </CardContent>
    </Card>
  );
};