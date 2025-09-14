import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { MeetupFilters } from '@/components/meetup/MeetupFilters';
import { AvailabilityCard } from '@/components/meetup/AvailabilityCard';
import { MeetupSwipeCard } from '@/components/meetup/MeetupSwipeCard';
import { 
  Zap, Users, Clock, MessageCircle, 
  MapPin, TrendingUp, Filter, RefreshCw 
} from 'lucide-react';

export default function CampusMeetup() {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [loading, setLoading] = useState(true);
  const [userProfile, setUserProfile] = useState(null);
  const [campusLocations, setCampusLocations] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [filters, setFilters] = useState<{
    department?: string[];
    yearOfStudy?: number[];
    sameCollege?: boolean;
  }>({});
  const [activeAvailability, setActiveAvailability] = useState(null);
  const [matches, setMatches] = useState([]);

  useEffect(() => {
    if (user) {
      loadUserData();
      loadCampusData();
      loadMatches();
    }
  }, [user]);

  useEffect(() => {
    if (userProfile && campusLocations.length > 0) {
      loadCandidates();
    }
  }, [userProfile, filters, campusLocations]);

  const loadUserData = async () => {
    try {
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user?.id)
        .single();

      if (error) throw error;
      setUserProfile(profile);

      // Check for active availability
      const { data: availability } = await (supabase as any)
        .from('availability_cards')
        .select('*')
        .eq('user_id', user?.id)
        .eq('status', 'active')
        .gte('expires_at', new Date().toISOString())
        .maybeSingle();

      setActiveAvailability(availability);
    } catch (error) {
      console.error('Error loading user data:', error);
      toast({
        title: 'Error',
        description: 'Failed to load profile data.',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const loadCampusData = async () => {
    try {
      const { data: locations, error } = await (supabase as any)
        .from('campus_locations')
        .select('*')
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      setCampusLocations(locations || []);
    } catch (error) {
      console.error('Error loading campus data:', error);
    }
  };

  const loadMatches = async () => {
    try {
      const { data, error } = await (supabase as any)
        .from('meetup_matches')
        .select(`
          *,
          user1:profiles!meetup_matches_user1_id_fkey(*),
          user2:profiles!meetup_matches_user2_id_fkey(*)
        `)
        .or(`user1_id.eq.${user?.id},user2_id.eq.${user?.id}`)
        .eq('status', 'matched')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setMatches(data || []);
    } catch (error) {
      console.error('Error loading matches:', error);
    }
  };

  const loadCandidates = async () => {
    if (!userProfile) return;

    try {
      let query = (supabase as any)
        .from('availability_cards')
        .select(`
          *,
          campus_locations(*),
          profile:profiles(*)
        `)
        .eq('status', 'active')
        .gte('expires_at', new Date().toISOString())
        .neq('user_id', user?.id);

      // Apply college filter
      if (filters.sameCollege) {
        query = query.eq('profile.college_name', userProfile.college_name);
      }

      // Apply department filter
      if (filters.department?.length > 0) {
        query = query.in('profile.department', filters.department);
      }

      // Apply year filter
      if (filters.yearOfStudy?.length > 0) {
        query = query.in('profile.year_of_study', filters.yearOfStudy);
      }

      const { data, error } = await query.order('created_at', { ascending: false });

      if (error) throw error;

      // Calculate match scores and sort by relevance
      const candidatesWithScores = (data || []).map(candidate => ({
        ...candidate,
        location_name: candidate.campus_locations?.name || 'Unknown',
        match_score: calculateMatchScore(candidate, userProfile)
      })).sort((a, b) => b.match_score - a.match_score);

      setCandidates(candidatesWithScores);
      setCurrentCardIndex(0);
    } catch (error) {
      console.error('Error loading candidates:', error);
      toast({
        title: 'Error',
        description: 'Failed to load available users.',
        variant: 'destructive'
      });
    }
  };

  const calculateMatchScore = (candidate, userProfile) => {
    let score = 0;
    
    // Same college bonus
    if (candidate.profile.college_name === userProfile.college_name) {
      score += 40;
    }
    
    // Same department bonus
    if (candidate.profile.department === userProfile.department) {
      score += 25;
    }
    
    // Same year bonus
    if (candidate.profile.year_of_study === userProfile.year_of_study) {
      score += 20;
    }
    
    // Verified user bonus
    if (candidate.profile.verified) {
      score += 10;
    }
    
    // Active status bonus
    if (candidate.profile.status === 'available') {
      score += 5;
    }

    return Math.min(100, score);
  };

  const handleSwipe = (direction) => {
    if (direction === 'right') {
      // Handle right swipe (like)
      console.log('Liked candidate');
    }
    
    // Move to next card
    setCurrentCardIndex(prev => prev + 1);
  };

  const handleGoLive = (availability) => {
    setActiveAvailability(availability);
    toast({
      title: 'You\'re Live!',
      description: 'Others can now see your availability and match with you.'
    });
  };

  const handleStopLive = async () => {
    if (!activeAvailability) return;

    try {
      await (supabase as any)
        .from('availability_cards')
        .update({ status: 'inactive' })
        .eq('id', activeAvailability.id);

      setActiveAvailability(null);
      toast({
        title: 'Stopped Live',
        description: 'You\'re no longer visible for meetups.'
      });
    } catch (error) {
      console.error('Error stopping live:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  const currentCandidate = candidates[currentCardIndex];
  const hasMoreCandidates = currentCardIndex < candidates.length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-2">Campus Meetup</h1>
          <p className="text-muted-foreground">
            Find someone nearby to eat, study, or grab coffee—right now.
          </p>
        </div>

        <Tabs defaultValue="discover" className="w-full">
          <TabsList className="grid w-full grid-cols-4 mb-8">
            <TabsTrigger value="discover">Discover</TabsTrigger>
            <TabsTrigger value="create">Create</TabsTrigger>
            <TabsTrigger value="matches">Matches</TabsTrigger>
            <TabsTrigger value="activity">Activity</TabsTrigger>
          </TabsList>

          {/* Discover Tab */}
          <TabsContent value="discover" className="space-y-6">
            {/* Active Status */}
            {activeAvailability && (
              <Card className="border-green-200 bg-green-50">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-3 w-3 rounded-full bg-green-500 animate-pulse" />
                      <div>
                        <p className="font-medium text-green-800">You're Live!</p>
                        <p className="text-sm text-green-600">
                          Looking for {activeAvailability.intent} • 
                          Expires in {Math.round((new Date(activeAvailability.expires_at).getTime() - new Date().getTime()) / (1000 * 60))} min
                        </p>
                      </div>
                    </div>
                    <Button variant="outline" size="sm" onClick={handleStopLive}>
                      Stop Live
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Filters */}
            <div className="flex gap-4">
              {userProfile && (
                <MeetupFilters
                  filters={filters}
                  onFiltersChange={setFilters}
                  userProfile={userProfile}
                />
              )}
              
              <Button
                variant="outline"
                size="sm"
                onClick={loadCandidates}
                className="flex items-center gap-2"
              >
                <RefreshCw className="h-4 w-4" />
                Refresh
              </Button>
            </div>

            {/* Swipe Cards */}
            <div className="flex justify-center">
              {hasMoreCandidates && currentCandidate ? (
                <MeetupSwipeCard
                  candidate={currentCandidate}
                  onSwipe={handleSwipe}
                />
              ) : (
                <Card className="w-full max-w-sm mx-auto">
                  <CardContent className="p-8 text-center">
                    <Users className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                    <h3 className="font-semibold mb-2">No more matches</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      Try adjusting your filters or check back later for new people.
                    </p>
                    <Button onClick={loadCandidates}>
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Refresh
                    </Button>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          {/* Create Tab */}
          <TabsContent value="create">
            <div className="flex justify-center">
              <AvailabilityCard
                onGoLive={handleGoLive}
                campusLocations={campusLocations}
              />
            </div>
          </TabsContent>

          {/* Matches Tab */}
          <TabsContent value="matches">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {matches.map((match) => {
                const otherUser = match.user1_id === user?.id ? match.user2 : match.user1;
                return (
                  <Card key={match.id}>
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="h-12 w-12 rounded-full bg-gradient-to-r from-pink-500 to-purple-500 flex items-center justify-center text-white font-semibold">
                          {otherUser.full_name.split(' ').map(n => n[0]).join('')}
                        </div>
                        <div>
                          <h3 className="font-semibold">{otherUser.full_name}</h3>
                          <p className="text-sm text-muted-foreground">
                            {otherUser.department} • Year {otherUser.year_of_study}
                          </p>
                        </div>
                      </div>
                      
                      <Button size="sm" className="w-full">
                        <MessageCircle className="h-4 w-4 mr-2" />
                        Chat
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
              
              {matches.length === 0 && (
                <div className="col-span-full text-center py-8">
                  <Users className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <h3 className="font-semibold mb-2">No matches yet</h3>
                  <p className="text-sm text-muted-foreground">
                    Start swiping to find your first match!
                  </p>
                </div>
              )}
            </div>
          </TabsContent>

          {/* Activity Tab */}
          <TabsContent value="activity">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Your Activity
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <Clock className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-muted-foreground">Activity stats coming soon...</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}