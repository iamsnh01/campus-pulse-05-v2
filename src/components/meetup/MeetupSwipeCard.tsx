import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { 
  Coffee, BookOpen, Utensils, Activity, 
  MapPin, Clock, Users, GraduationCap, 
  Building2, X, Heart, Info
} from 'lucide-react';

interface MeetupSwipeCardProps {
  candidate: {
    id: string;
    user_id: string;
    intent: string;
    starts_at: string;
    expires_at: string;
    location_name: string;
    group_mode: boolean;
    profile: {
      full_name: string;
      username: string;
      profile_pic_url: string;
      college_name: string;
      department: string;
      year_of_study: number;
      verified: boolean;
      status: string;
    };
    match_score: number;
  };
  onSwipe: (direction: 'left' | 'right') => void;
}

const intentIcons = {
  eat: { icon: Utensils, color: 'bg-orange-100 text-orange-700' },
  study: { icon: BookOpen, color: 'bg-blue-100 text-blue-700' },
  coffee: { icon: Coffee, color: 'bg-amber-100 text-amber-700' },
  activity: { icon: Activity, color: 'bg-green-100 text-green-700' },
};

export const MeetupSwipeCard = ({ candidate, onSwipe }: MeetupSwipeCardProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const intentData = intentIcons[candidate.intent as keyof typeof intentIcons] || intentIcons.activity;
  const IntentIcon = intentData.icon;

  const formatTime = (timeString: string) => {
    const time = new Date(timeString);
    const now = new Date();
    const diffMinutes = Math.round((time.getTime() - now.getTime()) / (1000 * 60));
    
    if (diffMinutes <= 0) return 'Now';
    if (diffMinutes < 60) return `In ${diffMinutes}m`;
    return `In ${Math.round(diffMinutes / 60)}h ${diffMinutes % 60}m`;
  };

  const getDuration = () => {
    const start = new Date(candidate.starts_at);
    const end = new Date(candidate.expires_at);
    const diffMinutes = Math.round((end.getTime() - start.getTime()) / (1000 * 60));
    
    if (diffMinutes < 60) return `${diffMinutes}m`;
    return `${Math.floor(diffMinutes / 60)}h ${diffMinutes % 60}m`;
  };

  const handleSwipe = async (direction: 'left' | 'right') => {
    setIsLoading(true);
    
    try {
      // Record the swipe
      await (supabase as any).from('swipe_history').insert({
        swiper_id: user?.id,
        swiped_user_id: candidate.user_id,
        availability_id: candidate.id,
        direction,
        created_at: new Date().toISOString()
      });

      if (direction === 'right') {
        // Check for mutual match
        const { data: mutualSwipe } = await (supabase as any)
          .from('swipe_history')
          .select('*')
          .eq('swiper_id', candidate.user_id)
          .eq('swiped_user_id', user?.id)
          .eq('direction', 'right')
          .maybeSingle();

        if (mutualSwipe) {
          // Create a match
          const { error: matchError } = await (supabase as any)
            .from('meetup_matches')
            .insert({
              user1_id: user?.id,
              user2_id: candidate.user_id,
              availability1_id: candidate.id, // Assuming user has their own availability
              availability2_id: candidate.id,
              status: 'matched'
            });

          if (!matchError) {
            toast({
              title: "It's a Match! 🎉",
              description: `You matched with ${candidate.profile.full_name} for ${candidate.intent}!`
            });
          }
        }
      }

      onSwipe(direction);
    } catch (error) {
      console.error('Error recording swipe:', error);
      toast({
        title: 'Error',
        description: 'Failed to record swipe. Please try again.',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-sm mx-auto overflow-hidden relative">
      {/* Match Score Badge */}
      {candidate.match_score > 80 && (
        <div className="absolute top-4 right-4 z-10">
          <Badge className="bg-gradient-to-r from-pink-500 to-purple-500 text-white">
            {candidate.match_score}% Match
          </Badge>
        </div>
      )}

      <CardContent className="p-0">
        {/* Header with Avatar and Basic Info */}
        <div className="p-6 bg-gradient-to-br from-background to-muted/20">
          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16">
              <AvatarImage 
                src={candidate.profile.profile_pic_url} 
                alt={candidate.profile.full_name} 
              />
              <AvatarFallback>
                {candidate.profile.full_name.split(' ').map(n => n[0]).join('')}
              </AvatarFallback>
            </Avatar>
            
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h3 className="font-semibold">{candidate.profile.full_name}</h3>
                {candidate.profile.verified && (
                  <Badge variant="secondary" className="text-xs">
                    Verified
                  </Badge>
                )}
              </div>
              <p className="text-sm text-muted-foreground">
                @{candidate.profile.username}
              </p>
              
              {/* Status indicator */}
              <div className="flex items-center gap-1 mt-1">
                <div className="h-2 w-2 rounded-full bg-green-500"></div>
                <span className="text-xs text-muted-foreground capitalize">
                  {candidate.profile.status}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Intent & Timing */}
        <div className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-full ${intentData.color}`}>
                <IntentIcon className="h-4 w-4" />
              </div>
              <div>
                <p className="font-medium capitalize">{candidate.intent}</p>
                <p className="text-sm text-muted-foreground">
                  {formatTime(candidate.starts_at)} • {getDuration()}
                </p>
              </div>
            </div>
            
            {candidate.group_mode && (
              <Badge variant="outline" className="flex items-center gap-1">
                <Users className="h-3 w-3" />
                Group
              </Badge>
            )}
          </div>

          {/* Location */}
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <MapPin className="h-4 w-4" />
            <span>{candidate.location_name}</span>
          </div>

          {/* Academic Info */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <Building2 className="h-4 w-4 text-muted-foreground" />
              <span>{candidate.profile.college_name}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <GraduationCap className="h-4 w-4 text-muted-foreground" />
              <span>
                {candidate.profile.department} • Year {candidate.profile.year_of_study}
              </span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-4 p-6 pt-0">
          <Button
            variant="outline"
            size="lg"
            className="flex-1 flex items-center gap-2"
            onClick={() => handleSwipe('left')}
            disabled={isLoading}
          >
            <X className="h-4 w-4" />
            Pass
          </Button>
          
          <Button
            size="lg"
            className="flex-1 flex items-center gap-2 bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600"
            onClick={() => handleSwipe('right')}
            disabled={isLoading}
          >
            <Heart className="h-4 w-4" />
            {isLoading ? 'Matching...' : 'Match'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};