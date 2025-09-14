import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Users, Calendar, Link, Instagram, Linkedin, MapPin, Crown, Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useClubs, type ClubWithMembership } from '@/hooks/useClubs';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { ClubSpace } from '@/components/club/ClubSpace';
import { ActivityHub } from '@/components/club/ActivityHub';
import { EventsHub } from '@/components/club/EventsHub';

export function ClubDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { getClubById, joinClub, leaveClub, canAccessClub } = useClubs();
  const { toast } = useToast();
  const [club, setClub] = useState<ClubWithMembership | null>(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    const fetchClub = async () => {
      if (!id) return;
      
      setLoading(true);
      try {
        const clubData = await getClubById(id);
        
        if (!clubData) {
          navigate('/clubs');
          toast({
            title: "Club not found",
            description: "The club you're looking for doesn't exist or you don't have access to it.",
            variant: "destructive"
          });
          return;
        }

        if (!canAccessClub(clubData, clubData.membership)) {
          navigate('/clubs');
          toast({
            title: "Access denied",
            description: "You don't have permission to view this club.",
            variant: "destructive"
          });
          return;
        }

        setClub(clubData);
      } catch (error) {
        console.error('Error fetching club:', error);
        toast({
          title: "Error",
          description: "Failed to load club. Please try again.",
          variant: "destructive"
        });
      } finally {
        setLoading(false);
      }
    };

    fetchClub();
  }, [id]); // Only depend on id, not the functions

  const handleJoinLeave = async () => {
    if (!club || !user) return;

    setJoining(true);
    try {
      if (club.membership) {
        await leaveClub(club.id);
        setClub({ ...club, membership: undefined });
        toast({
          title: "Left club",
          description: `You have left ${club.name}`,
        });
      } else {
        await joinClub(club.id);
        // Refetch club data to get updated membership
        const updatedClub = await getClubById(club.id);
        if (updatedClub) setClub(updatedClub);
        toast({
          title: "Joined club",
          description: `Welcome to ${club.name}!`,
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update membership. Please try again.",
        variant: "destructive"
      });
    } finally {
      setJoining(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto p-4">
          <div className="flex items-center gap-4 mb-6">
            <Button variant="ghost" size="sm" onClick={() => navigate('/clubs')}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Clubs
            </Button>
          </div>
          <div className="animate-pulse space-y-4">
            <div className="h-48 bg-muted rounded-lg"></div>
            <div className="h-8 bg-muted rounded w-1/3"></div>
            <div className="h-4 bg-muted rounded w-2/3"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!club) {
    return null;
  }

  // Use the new ClubSpace component for enhanced club experience
  return <ClubSpace clubId={club.id} />;
}