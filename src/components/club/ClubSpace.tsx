import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Layout } from '@/components/ui/layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/hooks/useAuth';
import { useClubs } from '@/hooks/useClubs';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

import { 
  Users, 
  Calendar, 
  MessageSquare, 
  Image, 
  Settings, 
  Crown,
  Star,
  MapPin,
  Globe,
  Instagram,
  Linkedin,
  ExternalLink,
  Plus,
  Bell,
  Shield,
  Award,
  Clock,
  TrendingUp
} from 'lucide-react';

interface ClubSpaceProps {
  clubId: string;
}

export const ClubSpace = ({ clubId }: ClubSpaceProps) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [club, setClub] = useState<any>(null);
  const [membership, setMembership] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState({
    totalMembers: 0,
    upcomingEvents: 0,
    recentPosts: 0,
    activeProjects: 0
  });

  useEffect(() => {
    fetchClubData();
  }, [clubId]);

  const fetchClubData = async () => {
    try {
      // Fetch club details
      const { data: clubData, error: clubError } = await supabase
        .from('clubs')
        .select('*')
        .eq('id', clubId)
        .single();

      if (clubError) throw clubError;
      setClub(clubData);

      // Fetch user membership
      if (user) {
        console.log('ClubSpace - Fetching membership for user:', user.id, 'club:', clubId);
        const { data: membershipData, error: membershipError } = await supabase
          .from('club_members')
          .select('*')
          .eq('club_id', clubId)
          .eq('user_id', user.id)
          .single();

        console.log('ClubSpace - Membership result:', { membershipData, membershipError });
        setMembership(membershipData);
      }

      // Fetch stats
      await fetchClubStats(clubId);

    } catch (error) {
      console.error('Error fetching club data:', error);
      toast({
        title: "Error",
        description: "Failed to load club information.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchClubStats = async (clubId: string) => {
    try {
      // Fetch member count
      const { count: memberCount } = await supabase
        .from('club_members')
        .select('*', { count: 'exact', head: true })
        .eq('club_id', clubId);

      // Fetch upcoming events
      const { count: eventCount } = await supabase
        .from('club_events')
        .select('*', { count: 'exact', head: true })
        .eq('club_id', clubId)
        .gte('event_date', new Date().toISOString())
        .eq('status', 'published');

      // Fetch recent posts
      const { count: postCount } = await supabase
        .from('club_posts')
        .select('*', { count: 'exact', head: true })
        .eq('club_id', clubId)
        .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString());

      // Fetch active tasks
      const { count: taskCount } = await supabase
        .from('club_tasks')
        .select('*', { count: 'exact', head: true })
        .eq('club_id', clubId)
        .in('status', ['todo', 'in_progress']);

      setStats({
        totalMembers: memberCount || 0,
        upcomingEvents: eventCount || 0,
        recentPosts: postCount || 0,
        activeProjects: taskCount || 0
      });
    } catch (error) {
      console.error('Error fetching club stats:', error);
    }
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'owner': return 'bg-purple-500';
      case 'admin': return 'bg-red-500';
      case 'team_lead': return 'bg-blue-500';
      case 'team_member': return 'bg-green-500';
      default: return 'bg-gray-500';
    }
  };

  const canManageClub = () => {
    console.log('ClubSpace - canManageClub check:', {
      membership,
      user: user?.id,
      clubOwner: club?.owner_id,
      isOwner: user?.id === club?.owner_id,
      hasMembership: !!membership,
      membershipRole: membership?.role
    });
    
    // Allow access if user is the club owner OR has admin/owner role
    return user?.id === club?.owner_id || membership?.role === 'owner' || membership?.role === 'admin';
  };

  if (loading) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-8">
          <div className="animate-pulse space-y-6">
            <div className="h-32 bg-muted rounded"></div>
            <div className="grid gap-6">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-24 bg-muted rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  if (!club) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-8">
          <Card>
            <CardContent className="text-center py-12">
              <h2 className="text-2xl font-semibold mb-4">Club Not Found</h2>
              <p className="text-muted-foreground mb-6">
                The club you're looking for doesn't exist or you don't have access to it.
              </p>
              <Button onClick={() => navigate('/clubs')}>
                Back to Clubs
              </Button>
            </CardContent>
          </Card>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
        {/* Club Header */}
        <div className="relative">
          {/* Banner */}
          <div className="h-48 bg-gradient-to-r from-purple-600 via-pink-600 to-orange-500 relative overflow-hidden">
            {club.banner_url && (
              <img 
                src={club.banner_url} 
                alt={club.name}
                className="w-full h-full object-cover"
              />
            )}
            <div className="absolute inset-0 bg-black/20"></div>
            
            {/* Club Info Overlay */}
            <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
              <div className="container mx-auto">
                <div className="flex items-end space-x-4">
                  {/* Logo */}
                  <div className="relative">
                    <Avatar className="h-20 w-20 ring-4 ring-white/20">
                      <AvatarImage src={club.logo_url || undefined} />
                      <AvatarFallback className="text-2xl font-bold bg-white/20 text-white">
                        {club.name[0]}
                      </AvatarFallback>
                    </Avatar>
                    {club.status === 'approved' && (
                      <div className="absolute -top-1 -right-1 h-6 w-6 rounded-full bg-green-500 border-2 border-white flex items-center justify-center">
                        <Shield className="h-3 w-3 text-white" />
                      </div>
                    )}
                  </div>
                  
                  {/* Club Details */}
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h1 className="text-3xl font-bold">{club.name}</h1>
                      <Badge variant="secondary" className="text-sm">
                        {club.type}
                      </Badge>
                      {club.status === 'approved' && (
                        <Badge className="bg-green-500 text-white">
                          <Star className="h-3 w-3 mr-1" />
                          Verified
                        </Badge>
                      )}
                    </div>
                    
                    <p className="text-white/90 text-lg mb-3 max-w-2xl">
                      {club.description}
                    </p>
                    
                    <div className="flex items-center space-x-6 text-sm">
                      <div className="flex items-center space-x-1">
                        <Users className="h-4 w-4" />
                        <span>{stats.totalMembers} members</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <MapPin className="h-4 w-4" />
                        <span>{club.college}</span>
                      </div>
                      {membership && (
                        <Badge className={getRoleBadgeColor(membership.role)}>
                          {membership.role.replace('_', ' ')}
                        </Badge>
                      )}
                    </div>
                  </div>
                  
                  {/* Action Buttons */}
                  <div className="flex items-center space-x-3">
                    {!membership ? (
                      <Button size="lg" className="bg-white text-primary hover:bg-white/90">
                        <Plus className="h-4 w-4 mr-2" />
                        Join Club
                      </Button>
                    ) : (
                      <Button variant="outline" size="lg" className="bg-white/10 text-white border-white/20 hover:bg-white/20">
                        <Bell className="h-4 w-4 mr-2" />
                        Notifications
                      </Button>
                    )}
                    
                    {canManageClub() && (
                      <Button 
                        variant="outline" 
                        size="lg" 
                        className="bg-white/10 text-white border-white/20 hover:bg-white/20"
                        onClick={() => navigate(`/clubs/${clubId}/manage`)}
                      >
                        <Settings className="h-4 w-4 mr-2" />
                        Manage
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="container mx-auto px-4 py-8">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            <Card className="border-primary/20">
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <Users className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Total Members</p>
                    <p className="text-2xl font-bold">{stats.totalMembers}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-primary/20">
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <Calendar className="h-5 w-5 text-green-600" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Upcoming Events</p>
                    <p className="text-2xl font-bold">{stats.upcomingEvents}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-primary/20">
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-purple-100 rounded-lg">
                    <MessageSquare className="h-5 w-5 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Recent Posts</p>
                    <p className="text-2xl font-bold">{stats.recentPosts}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-primary/20">
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-orange-100 rounded-lg">
                    <TrendingUp className="h-5 w-5 text-orange-600" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Active Projects</p>
                    <p className="text-2xl font-bold">{stats.activeProjects}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="grid w-full grid-cols-7 bg-card/50 backdrop-blur-sm border border-border/50">
              <TabsTrigger value="overview" className="data-[state=active]:bg-white data-[state=active]:shadow-sm">
                Overview
              </TabsTrigger>
              <TabsTrigger value="announcements" className="data-[state=active]:bg-white data-[state=active]:shadow-sm">
                Announcements
              </TabsTrigger>
              <TabsTrigger value="events" className="data-[state=active]:bg-white data-[state=active]:shadow-sm">
                Events
              </TabsTrigger>
              <TabsTrigger value="discussions" className="data-[state=active]:bg-white data-[state=active]:shadow-sm">
                Discussions
              </TabsTrigger>
              <TabsTrigger value="gallery" className="data-[state=active]:bg-white data-[state=active]:shadow-sm">
                Gallery
              </TabsTrigger>
              <TabsTrigger value="members" className="data-[state=active]:bg-white data-[state=active]:shadow-sm">
                Members
              </TabsTrigger>
              <TabsTrigger value="gamification" className="data-[state=active]:bg-white data-[state=active]:shadow-sm">
                🏆 Gamification
              </TabsTrigger>
            </TabsList>

            {/* Overview Tab */}
            <TabsContent value="overview" className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* About Section */}
                <Card className="lg:col-span-2">
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Crown className="h-5 w-5 text-primary" />
                      <span>About {club.name}</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-muted-foreground leading-relaxed">
                      {club.description}
                    </p>
                    
                    {club.tags && club.tags.length > 0 && (
                      <div>
                        <h4 className="font-semibold mb-2">Tags</h4>
                        <div className="flex flex-wrap gap-2">
                          {club.tags.map((tag: string, index: number) => (
                            <Badge key={index} variant="outline">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Social Links */}
                    {(club.website_url || club.instagram_url || club.linkedin_url) && (
                      <div>
                        <h4 className="font-semibold mb-2">Connect With Us</h4>
                        <div className="flex space-x-3">
                          {club.website_url && (
                            <Button variant="outline" size="sm" asChild>
                              <a href={club.website_url} target="_blank" rel="noopener noreferrer">
                                <Globe className="h-4 w-4 mr-2" />
                                Website
                              </a>
                            </Button>
                          )}
                          {club.instagram_url && (
                            <Button variant="outline" size="sm" asChild>
                              <a href={club.instagram_url} target="_blank" rel="noopener noreferrer">
                                <Instagram className="h-4 w-4 mr-2" />
                                Instagram
                              </a>
                            </Button>
                          )}
                          {club.linkedin_url && (
                            <Button variant="outline" size="sm" asChild>
                              <a href={club.linkedin_url} target="_blank" rel="noopener noreferrer">
                                <Linkedin className="h-4 w-4 mr-2" />
                                LinkedIn
                              </a>
                            </Button>
                          )}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Quick Actions */}
                <Card>
                  <CardHeader>
                    <CardTitle>Quick Actions</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <Button className="w-full" variant="outline">
                      <Calendar className="h-4 w-4 mr-2" />
                      View Events
                    </Button>
                    <Button className="w-full" variant="outline">
                      <MessageSquare className="h-4 w-4 mr-2" />
                      Join Discussion
                    </Button>
                    <Button className="w-full" variant="outline">
                      <Users className="h-4 w-4 mr-2" />
                      Meet Members
                    </Button>
                    {canManageClub() && (
                      <Button className="w-full" variant="outline">
                        <Settings className="h-4 w-4 mr-2" />
                        Manage Club
                      </Button>
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Other tabs will be implemented as separate components */}
            <TabsContent value="announcements" className="space-y-6">
              <Card>
                <CardContent className="p-6">
                  <div className="text-center text-muted-foreground">
                    <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <h3 className="text-lg font-semibold mb-2">Announcements</h3>
                    <p>Club announcements and updates will appear here.</p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="events" className="space-y-6">
              <Card>
                <CardContent className="p-6">
                  <div className="text-center text-muted-foreground">
                    <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <h3 className="text-lg font-semibold mb-2">Events</h3>
                    <p>Upcoming and past club events will be displayed here.</p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="discussions" className="space-y-6">
              <Card>
                <CardContent className="p-6">
                  <div className="text-center text-muted-foreground">
                    <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <h3 className="text-lg font-semibold mb-2">Discussions</h3>
                    <p>Club discussions and conversations will appear here.</p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="gallery" className="space-y-6">
              <Card>
                <CardContent className="p-6">
                  <div className="text-center text-muted-foreground">
                    <Image className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <h3 className="text-lg font-semibold mb-2">Media Gallery</h3>
                    <p>Club photos, videos, and media will be displayed here.</p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="members" className="space-y-6">
              <Card>
                <CardContent className="p-6">
                  <div className="text-center text-muted-foreground">
                    <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <h3 className="text-lg font-semibold mb-2">Members</h3>
                    <p>Club members and their roles will be listed here.</p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="gamification" className="space-y-6">
              <Card>
                <CardContent className="p-6">
                  <div className="text-center text-muted-foreground">
                    <Award className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <h3 className="text-lg font-semibold mb-2">Gamification</h3>
                    <p>Points, badges, and achievements will be displayed here.</p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </Layout>
  );
};
