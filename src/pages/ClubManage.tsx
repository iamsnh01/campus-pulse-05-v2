import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Settings, Users, Calendar, FileText, BarChart3, MessageSquare, FolderOpen, CheckSquare, Plus, Mic, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useClubs, type ClubWithMembership } from '@/hooks/useClubs';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { WorkingGroupCard } from '@/components/club/WorkingGroupCard';
import { CreateWorkingGroupDialog } from '@/components/club/CreateWorkingGroupDialog';
import { ClubAnalytics } from '@/components/club/ClubAnalytics';
import { CreateAnnouncementDialog } from '@/components/club/CreateAnnouncementDialog';
import { UploadFileDialog } from '@/components/club/UploadFileDialog';
import { CreatePollDialog } from '@/components/club/CreatePollDialog';
import { CreateEventDialog } from '@/components/club/CreateEventDialog';
import { JoinPolicyDialog } from '@/components/club/JoinPolicyDialog';
import { MemberApplicationsDialog } from '@/components/club/MemberApplicationsDialog';
import { SimpleRoleManagement } from '@/components/club/SimpleRoleManagement';
import { PublicVisibilityDialog } from '@/components/club/PublicVisibilityDialog';
import { DmPermissionsDialog } from '@/components/club/DmPermissionsDialog';
import { ExternalIntegrationsDialog } from '@/components/club/ExternalIntegrationsDialog';
import { ClubThemeDialog } from '@/components/club/ClubThemeDialog';
import { ClubBasicInfoDialog } from '@/components/club/ClubBasicInfoDialog';
import { ClubSocialLinksDialog } from '@/components/club/ClubSocialLinksDialog';
import { ClubBrandingDialog } from '@/components/club/ClubBrandingDialog';
import { SimpleClubInviteDialog } from '@/components/club/SimpleClubInviteDialog';
import { ChannelManagement } from '@/components/club/ChannelManagement';
import { CreateEventFormDialog } from '@/components/club/CreateEventFormDialog';
import { EventsHub } from '@/components/club/EventsHub';
import { Label } from '@/components/ui/label';

interface WorkingGroup {
  id: string;
  name: string;
  description: string | null;
  lead_id: string | null;
  member_count: number;
  created_at: string;
}

export function ClubManage() {
  const { clubId } = useParams<{ clubId: string }>();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { getClubById } = useClubs();
  const { toast } = useToast();
  const [club, setClub] = useState<ClubWithMembership | null>(null);
  const [loading, setLoading] = useState(true);
  const [workingGroups, setWorkingGroups] = useState<WorkingGroup[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string | ''>('');
  const [events, setEvents] = useState<any[]>([]);

  useEffect(() => {
    const fetchClub = async () => {
      console.log('ClubManage: fetchClub starting', { clubId, authLoading, user: !!user });
      
      if (!clubId || authLoading) {
        console.log('ClubManage: Early return - no clubId or auth loading');
        return;
      }
      
      if (!user) {
        console.log('ClubManage: No user, redirecting to auth');
        navigate('/auth');
        return;
      }
      
      setLoading(true);
      try {
        console.log('ClubManage: Getting club by ID:', clubId);
        const clubData = await getClubById(clubId);
        console.log('ClubManage: Club data received:', clubData);
        
        if (!clubData) {
          console.log('ClubManage: No club data, redirecting to clubs');
          navigate('/clubs');
          toast({
            title: "Club not found",
            description: "The club you're looking for doesn't exist.",
            variant: "destructive"
          });
          return;
        }

        // Check if user is the owner
        if (clubData.owner_id !== user?.id) {
          console.log('ClubManage: User is not owner, redirecting');
          navigate(`/clubs/${clubId}`);
          toast({
            title: "Access denied",
            description: "You don't have permission to manage this club.",
            variant: "destructive"
          });
          return;
        }

        console.log('ClubManage: Setting club data');
        setClub(clubData);

        // Fetch events for this club
        const { data: eventsData } = await supabase
          .from('club_events')
          .select('id, title, event_date')
          .eq('club_id', clubId)
          .order('event_date', { ascending: true });
        
        setEvents(eventsData || []);
      } catch (error: any) {
        console.error('Error fetching club data:', error);
        toast({
          title: "Error",
          description: "Failed to load club data.",
          variant: "destructive"
        });
      } finally {
        setLoading(false);
      }
    };

    fetchClub();
  }, [clubId, user, authLoading]); // Removed getClubById, navigate, toast to prevent infinite loops

  const handleRefreshData = async () => {
    if (!clubId) return;
    
    // Refetch working groups and other data
    const { data: groups, error } = await supabase
      .from('club_working_groups')
      .select('*')
      .eq('club_id', clubId)
      .order('created_at', { ascending: false });

    if (!error) {
      setWorkingGroups(groups || []);
    }
  };
  const handleWorkingGroupSuccess = () => {
    handleRefreshData();
  };

  const handleManageWorkingGroup = (groupId: string) => {
    navigate(`/clubs/${club?.id}/groups/${groupId}/manage`);
  };

  if (authLoading || loading) {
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

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto p-4 max-w-6xl">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <Button variant="ghost" size="sm" onClick={() => navigate(`/clubs/${clubId}`)}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Club
          </Button>
        </div>

        {/* Club Header */}
        <div className="flex items-center gap-4 mb-8">
          {club.logo_url ? (
            <img 
              src={club.logo_url} 
              alt={`${club.name} logo`}
              className="w-16 h-16 rounded-lg object-cover border"
            />
          ) : (
            <div className="w-16 h-16 rounded-lg bg-muted flex items-center justify-center">
              <Users className="w-6 h-6 text-muted-foreground" />
            </div>
          )}
          <div>
            <h1 className="text-3xl font-bold">{club.name}</h1>
            <p className="text-muted-foreground">Club Management Dashboard</p>
          </div>
        </div>

        {/* Management Tabs */}
        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="grid w-full grid-cols-7">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="working-groups">Working Groups</TabsTrigger>
            <TabsTrigger value="members">Members</TabsTrigger>
            <TabsTrigger value="channels">Channels</TabsTrigger>
            <TabsTrigger value="events">Events</TabsTrigger>
            <TabsTrigger value="content">Content</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="mt-6">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Club Overview</CardTitle>
                  <CardDescription>Public details and quick actions</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="p-4 border rounded-lg">
                      <h4 className="font-medium">Share Updates</h4>
                      <p className="text-sm text-muted-foreground">Post public updates to ConnectX feed</p>
                      <Button variant="outline" className="mt-2">Share Update</Button>
                    </div>
                </CardContent>
              </Card>
              <ClubAnalytics clubId={club.id} />
              
              <Card>
                <CardHeader>
                  <CardTitle>Recent Activity</CardTitle>
                  <CardDescription>Latest club activities and updates</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground text-center py-8">
                    No recent activity. Start by creating working groups, events, or posts!
                  </p>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="working-groups" className="mt-6">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold">Working Groups</h3>
                  <p className="text-muted-foreground">
                    Organize your team into specialized groups with dedicated channels, task boards, and file storage.
                  </p>
                </div>
                <CreateWorkingGroupDialog 
                  clubId={club.id} 
                  onSuccess={handleWorkingGroupSuccess}
                />
              </div>

              {workingGroups.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {workingGroups.map((group) => (
                    <WorkingGroupCard
                      key={group.id}
                      workingGroup={group}
                      onManage={handleManageWorkingGroup}
                      isOwner={true}
                    />
                  ))}
                </div>
              ) : (
                <Card>
                  <CardHeader>
                    <CardTitle>No Working Groups Yet</CardTitle>
                    <CardDescription>
                      Create working groups to organize your team into specialized units like Design Team, Logistics, Tech Crew, etc.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="text-center">
                      <CreateWorkingGroupDialog 
                        clubId={club.id} 
                        onSuccess={handleWorkingGroupSuccess}
                      />
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          <TabsContent value="members" className="mt-6">
            <div className="space-y-6">
              {/* Quick Actions */}
              <Card>
                <CardHeader>
                  <CardTitle>Quick Actions</CardTitle>
                  <CardDescription>Manage membership and invitations</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <h4 className="font-medium">Invite Members</h4>
                        <p className="text-sm text-muted-foreground">Invite via email or share join code/link</p>
                      </div>
                      <SimpleClubInviteDialog clubId={club.id} clubName={club.name} />
                    </div>
                    
                    <div className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <h4 className="font-medium">Join Policy</h4>
                        <p className="text-sm text-muted-foreground capitalize">
                          Current: {club.join_policy.replace('_', ' ')}
                        </p>
                      </div>
                      <JoinPolicyDialog 
                        clubId={club.id}
                        currentPolicy={club.join_policy}
                        onSuccess={handleRefreshData}
                      />
                    </div>
                    
                    <div className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <h4 className="font-medium">Enhanced Role Management</h4>
                        <p className="text-sm text-muted-foreground">
                          Create custom roles and manage detailed permissions
                        </p>
                      </div>
                      <SimpleRoleManagement clubId={club.id} />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Member Management */}
              <Card>
                <CardContent className="p-6">
                  <div className="text-center text-muted-foreground">
                    <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <h3 className="text-lg font-semibold mb-2">Member Management</h3>
                    <p>Member directory and pending requests will be displayed here.</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="channels" className="mt-6">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Channel Management & Notifications</CardTitle>
                  <CardDescription>
                    Manage communication channels, mention permissions, and notification settings
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <h4 className="font-medium">Channel Management</h4>
                        <p className="text-sm text-muted-foreground">
                          Create and manage channels with granular permissions and notification controls
                        </p>
                      </div>
                      <ChannelManagement clubId={club.id} />
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <MessageSquare className="w-5 h-5 text-primary" />
                            #general
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <p className="text-sm text-muted-foreground">
                            Everyday chat and important club-wide updates. Everyone can post, mentions-only notifications by default.
                          </p>
                        </CardContent>
                      </Card>
                      
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <MessageSquare className="w-5 h-5 text-primary" />
                            #announcements
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <p className="text-sm text-muted-foreground">
                            Official club updates only. Admins/PR can post, priority notifications for all members.
                          </p>
                        </CardContent>
                      </Card>
                      
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <Calendar className="w-5 h-5 text-primary" />
                            #events
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <p className="text-sm text-muted-foreground">
                            Event listings, RSVPs, and event-related discussions. Everyone can post, mentions-only notifications.
                          </p>
                        </CardContent>
                      </Card>
                      
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <Users className="w-5 h-5 text-primary" />
                            Committee Channels
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <p className="text-sm text-muted-foreground">
                            Team coordination and project management. Role-based access, all-messages notifications for team members.
                          </p>
                        </CardContent>
                      </Card>
                      
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <FolderOpen className="w-5 h-5 text-primary" />
                            Project Hubs
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <p className="text-sm text-muted-foreground">
                            Task boards with discussions, file sharing, and progress tracking. Project-specific access controls.
                          </p>
                        </CardContent>
                      </Card>
                      
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <MessageSquare className="w-5 h-5 text-primary" />
                            Social Channels
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <p className="text-sm text-muted-foreground">
                            Casual conversations and social interactions. Relaxed permissions, mentions-only notifications.
                          </p>
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="events" className="mt-6">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Events</CardTitle>
                  <CardDescription>Manage events and registrations</CardDescription>
                </CardHeader>
                <CardContent>
                  <EventsHub clubId={club.id} membership={club.membership} />
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle>Event Registration Forms</CardTitle>
                  <CardDescription>Create registration forms for your events</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="p-4 border rounded-lg">
                      <h4 className="font-medium mb-2">Create Event Registration Form</h4>
                      <p className="text-sm text-muted-foreground mb-4">
                        Select an event to create a registration form. This will generate a shareable link that can be sent to all ConnectX users.
                      </p>
                      
                      {events && events.length > 0 ? (
                        <div className="space-y-2">
                          <Label>Select Event:</Label>
                          <select 
                            className="w-full p-2 border rounded-md"
                            onChange={(e) => setSelectedEventId(e.target.value)}
                          >
                            <option value="">Choose an event...</option>
                            {events.map((event: any) => (
                              <option key={event.id} value={event.id}>
                                {event.title} - {new Date(event.event_date).toLocaleDateString()}
                              </option>
                            ))}
                          </select>
                          {selectedEventId && (
                            <CreateEventFormDialog eventId={selectedEventId} />
                          )}
                        </div>
                      ) : (
                        <div className="text-center py-4 text-muted-foreground">
                          <p>No events available. Create an event first to create registration forms.</p>
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="content" className="mt-6">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Announcements & Posts</CardTitle>
                  <CardDescription>Create rich content for your club members</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <CreateAnnouncementDialog 
                      clubId={club.id} 
                      onSuccess={handleRefreshData}
                    />
                    
                    <p className="text-muted-foreground text-center py-8">
                      No posts yet. Create your first announcement!
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Resources & Files</CardTitle>
                  <CardDescription>Manage club documents, images, and resources</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <UploadFileDialog 
                      clubId={club.id} 
                      onSuccess={handleRefreshData}
                    />
                    
                    <p className="text-muted-foreground text-center py-8">
                      No resources uploaded yet. Start building your club's resource library!
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Polls & Voting</CardTitle>
                  <CardDescription>Engage your members with polls and voting</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <CreatePollDialog 
                      clubId={club.id} 
                      onSuccess={handleRefreshData}
                    />
                    
                    <p className="text-muted-foreground text-center py-8">
                      No polls created yet. Engage your members with interactive voting!
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="settings" className="mt-6">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Club Settings</CardTitle>
                  <CardDescription>Configure your club's settings and preferences</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <h4 className="font-medium">Basic Info</h4>
                        <p className="text-sm text-muted-foreground">Name, description, category, college, department, faculty</p>
                      </div>
                      <ClubBasicInfoDialog 
                        clubId={club.id}
                        initial={{ 
                          name: club.name, 
                          tagline: (club as any).tagline || '', 
                          description: club.description || '', 
                          college: club.college, 
                          department: (club as any).department, 
                          faculty_advisor: (club as any).faculty_advisor, 
                          type: club.type 
                        }}
                        onSuccess={handleRefreshData}
                      />
                    </div>
                    <div className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <h4 className="font-medium">Social Links</h4>
                        <p className="text-sm text-muted-foreground">Website, Instagram, LinkedIn</p>
                      </div>
                      <ClubSocialLinksDialog 
                        clubId={club.id}
                        initial={{ website_url: club.website_url, instagram_url: club.instagram_url, linkedin_url: club.linkedin_url }}
                        onSuccess={handleRefreshData}
                      />
                    </div>
                    <div className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <h4 className="font-medium">Branding</h4>
                        <p className="text-sm text-muted-foreground">Logo, banner</p>
                      </div>
                      <ClubBrandingDialog clubId={club.id} onSuccess={handleRefreshData} />
                    </div>
                    <div className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <h4 className="font-medium">Public Visibility</h4>
                        <p className="text-sm text-muted-foreground">
                          Control who can see your club
                        </p>
                      </div>
                      <PublicVisibilityDialog 
                        clubId={club.id}
                        currentVisibility={club.public_profile}
                        onSuccess={handleRefreshData}
                      />
                    </div>
                    
                    <div className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <h4 className="font-medium">DM Permissions</h4>
                        <p className="text-sm text-muted-foreground">
                          Control direct messaging between members
                        </p>
                      </div>
                      <DmPermissionsDialog 
                        clubId={club.id}
                        currentPermissions={club.dm_permissions}
                        onSuccess={handleRefreshData}
                      />
                    </div>
                    
                    <div className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <h4 className="font-medium">External Integrations</h4>
                        <p className="text-sm text-muted-foreground">
                          Connect Instagram, YouTube, GitHub, etc.
                        </p>
                      </div>
                      <ExternalIntegrationsDialog 
                        clubId={club.id}
                        onSuccess={handleRefreshData}
                      />
                    </div>
                    
                    <div className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <h4 className="font-medium">Club Theme</h4>
                        <p className="text-sm text-muted-foreground">
                          Customize colors and branding
                        </p>
                      </div>
                      <ClubThemeDialog 
                        clubId={club.id}
                        onSuccess={handleRefreshData}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}