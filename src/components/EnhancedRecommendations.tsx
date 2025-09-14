import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ClickableAvatar } from '@/components/ui/clickable-avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import {
  Brain, 
  Heart, 
  Users, 
  Sparkles, 
  TrendingUp, 
  Target,
  MessageCircle,
  UserPlus,
  Eye,
  ThumbsUp,
  X,
  RefreshCw,
  Zap
} from 'lucide-react';

interface Recommendation {
  user_id: string;
  recommended_user_id: string;
  score: number;
  confidence: number;
  explanation: string;
  recommendation_reason: string;
  match_highlights: string[];
  candidate_profile: {
    id: string;
    full_name: string;
    username: string;
    bio: string;
    avatar_url: string;
    university: string;
    major: string;
    skills: string[];
    interests: string[];
    verification_status: string;
  };

}

interface EnhancedRecommendationsProps {
  className?: string;
}

export const EnhancedRecommendations: React.FC<EnhancedRecommendationsProps> = ({ className }) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<'smart' | 'explore' | 'similar' | 'diverse'>('smart');
  const [mlConfidence, setMlConfidence] = useState(0);
  const [personalizationLevel, setPersonalizationLevel] = useState(0);
  const [algorithmVersion, setAlgorithmVersion] = useState('');

  useEffect(() => {
    if (user) {
      fetchRecommendations();
    }
  }, [user, mode]);

  const fetchRecommendations = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('recommend-users', {
        body: { 
          user_id: user.id, 
          limit: 12,
          mode: mode
        }
      });

      if (error) throw error;

      if (data.success && data.recommendations) {
        setRecommendations(data.recommendations);
        setMlConfidence(data.ml_confidence || 0);
        setPersonalizationLevel(data.personalization_level || 0);
        setAlgorithmVersion(data.algorithm_version || '');
      }
    } catch (error) {
      console.error('Error fetching recommendations:', error);
      toast({
        title: "Error",
        description: "Failed to load recommendations. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const recordFeedback = async (targetUserId: string, feedbackType: 'view' | 'like' | 'connect' | 'reject' | 'message') => {
    if (!user) return;

    try {
      await supabase.functions.invoke('recommend-users', {
        body: {
          user_id: user.id,
          feedback_type: feedbackType,
          target_user_id: targetUserId
        }
      });

      // Update UI to reflect feedback
      setRecommendations(prev => prev.map(rec => 
        rec.recommended_user_id === targetUserId 
          ? { ...rec, user_feedback: feedbackType }
          : rec
      ));

      toast({
        title: "Feedback Recorded",
        description: "Thank you! This helps improve your recommendations.",
      });
    } catch (error) {
      console.error('Error recording feedback:', error);
    }
  };

  const getModeDescription = (mode: string) => {
    switch (mode) {
      case 'smart': return 'AI-optimized mix of similarity and diversity';
      case 'explore': return 'Discover users outside your usual connections';
      case 'similar': return 'Find users most similar to you';
      case 'diverse': return 'Connect with users from different backgrounds';
      default: return '';
    }
  };

  const getReasonIcon = (reason: string) => {
    switch (reason) {
      case 'academic_professional': return <Brain className="h-4 w-4" />;
      case 'social_network': return <Users className="h-4 w-4" />;
      case 'shared_interests': return <Heart className="h-4 w-4" />;
      case 'similar_preferences': return <Target className="h-4 w-4" />;
      default: return <Sparkles className="h-4 w-4" />;
    }
  };

  const renderRecommendationCard = (rec: Recommendation) => (
    <Card key={rec.recommended_user_id} className="h-full">
      <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-3">
              <ClickableAvatar
                src={rec.candidate_profile.avatar_url}
                name={rec.candidate_profile.full_name || rec.candidate_profile.username}
                className="h-12 w-12"
                enableViewer={true}
              />
              <div>
                <h3 
                  className="font-semibold text-base cursor-pointer hover:underline"
                  onClick={() => navigate(`/profile/${rec.candidate_profile.id}`)}
                >
                  {rec.candidate_profile.full_name || rec.candidate_profile.username}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {rec.candidate_profile.major}
                </p>
                {rec.candidate_profile.verification_status === 'verified' && (
                  <Badge variant="secondary" className="text-xs mt-1">
                    <Zap className="h-3 w-3 mr-1" />
                    Verified
                  </Badge>
                )}
              </div>
            </div>
          <div className="text-right">
            <div className="flex items-center space-x-1">
              {getReasonIcon(rec.recommendation_reason)}
              <span className="text-lg font-bold text-primary">
                {Math.round(rec.score * 100)}%
              </span>
            </div>
            <div className="text-xs text-muted-foreground">
              {Math.round(rec.confidence * 100)}% confident
            </div>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="pt-0">
        {/* Bio */}
        {rec.candidate_profile.bio && (
          <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
            {rec.candidate_profile.bio}
          </p>
        )}

        {/* Match Highlights */}
        {rec.match_highlights.length > 0 && (
          <div className="mb-3">
            <h4 className="text-xs font-semibold text-muted-foreground mb-1">Why you'll connect:</h4>
            <div className="space-y-1">
              {rec.match_highlights.slice(0, 2).map((highlight, index) => (
                <div key={index} className="text-xs text-primary bg-primary/10 rounded px-2 py-1">
                  {highlight}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Skills/Interests Preview */}
        <div className="mb-3">
          <div className="flex flex-wrap gap-1">
            {(rec.candidate_profile.skills || []).slice(0, 3).map((skill, index) => (
              <Badge key={index} variant="outline" className="text-xs">
                {skill}
              </Badge>
            ))}
          </div>
        </div>



        {/* Action Buttons */}
        <div className="flex space-x-2">
          <Button 
            size="sm" 
            variant="outline"
            onClick={() => recordFeedback(rec.recommended_user_id, 'view')}
            className="flex-1"
          >
            <Eye className="h-3 w-3 mr-1" />
            View
          </Button>
          <Button 
            size="sm" 
            variant="outline"
            onClick={() => recordFeedback(rec.recommended_user_id, 'like')}
          >
            <ThumbsUp className="h-3 w-3" />
          </Button>
          <Button 
            size="sm" 
            onClick={() => recordFeedback(rec.recommended_user_id, 'connect')}
          >
            <UserPlus className="h-3 w-3 mr-1" />
            Connect
          </Button>
          <Button 
            size="sm" 
            variant="ghost"
            onClick={() => recordFeedback(rec.recommended_user_id, 'reject')}
          >
            <X className="h-3 w-3" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className={className}>
      <Card className="mb-6">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center">
                <Brain className="h-5 w-5 mr-2" />
                AI-Powered Recommendations
              </CardTitle>
              <CardDescription>
                Advanced machine learning finds your perfect connections
              </CardDescription>
            </div>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={fetchRecommendations}
              disabled={loading}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </CardHeader>
        
        <CardContent>
          {/* Algorithm Stats */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-primary">{Math.round(mlConfidence * 100)}%</div>
              <div className="text-xs text-muted-foreground">ML Confidence</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-primary">{Math.round(personalizationLevel * 100)}%</div>
              <div className="text-xs text-muted-foreground">Personalization</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-primary">{algorithmVersion}</div>
              <div className="text-xs text-muted-foreground">Algorithm</div>
            </div>
          </div>

          {/* Mode Selection */}
          <Tabs value={mode} onValueChange={(value) => setMode(value as any)} className="mb-6">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="smart">Smart</TabsTrigger>
              <TabsTrigger value="explore">Explore</TabsTrigger>
              <TabsTrigger value="similar">Similar</TabsTrigger>
              <TabsTrigger value="diverse">Diverse</TabsTrigger>
            </TabsList>
            
            <div className="mt-2 text-sm text-muted-foreground text-center">
              {getModeDescription(mode)}
            </div>
          </Tabs>
        </CardContent>
      </Card>

      {/* Recommendations Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <RefreshCw className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {recommendations.map(renderRecommendationCard)}
        </div>
      )}

      {recommendations.length === 0 && !loading && (
        <Card>
          <CardContent className="text-center py-12">
            <Brain className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Recommendations Yet</h3>
            <p className="text-muted-foreground mb-4">
              Complete your profile and connect with others to get personalized recommendations.
            </p>
            <Button onClick={fetchRecommendations}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Generate Recommendations
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
};