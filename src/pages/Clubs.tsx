import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Layout } from '@/components/ui/layout';
import { Plus, Search, Users, Calendar, MapPin, Star } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { ClubCreationForm } from '@/components/ClubCreationForm';
import { useClubs } from '@/hooks/useClubs';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

const clubTypes = ['Technical', 'Cultural', 'Sports', 'Academic', 'Social', 'Professional', 'Other'];

export default function Clubs() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<string>('');
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  
  const { clubs, loading, userClubs } = useClubs();
  const { toast } = useToast();

  const filteredClubs = clubs?.filter(club => {
    const matchesSearch = club.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         club.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = !selectedType || club.type === selectedType;
    return matchesSearch && matchesType;
  });

  const handleClubClick = (clubId: string) => {
    navigate(`/clubs/${clubId}`);
  };

  const handleJoinClub = async (clubId: string) => {
    if (!user) return;
    
    try {
      const { error } = await supabase
        .from('club_members')
        .insert({
          club_id: clubId,
          user_id: user.id,
          role: 'general_member'
        });
      
      if (!error) {
        // Create notification for club admins about new member
        try {
          const { data: currentUserProfile } = await supabase
            .from('profiles')
            .select('full_name, username')
            .eq('id', user.id)
            .single();

          const memberName = currentUserProfile?.full_name || currentUserProfile?.username || 'Someone';

          // Get club admins
          const { data: clubAdmins } = await supabase
            .from('club_members')
            .select('user_id')
            .eq('club_id', clubId)
            .eq('role', 'admin');

          if (clubAdmins && clubAdmins.length > 0) {
            const adminIds = clubAdmins.map(admin => admin.user_id);
            
            // Create notifications for each admin
            const notificationPromises = adminIds.map(async (adminId) => {
              try {
                const { error: notificationError } = await supabase
                  .rpc('create_notification', {
                    p_user_id: adminId,
                    p_type: 'post',
                    p_title: 'New Club Member',
                    p_message: `${memberName} joined your club`,
                    p_related_user_id: user.id
                  });

                if (notificationError) {
                  // Try direct insert
                  await supabase
                    .from('notifications')
                    .insert({
                      user_id: adminId,
                      type: 'post',
                      title: 'New Club Member',
                      message: `${memberName} joined your club`,
                      related_user_id: user.id
                    });
                }
              } catch (notificationErr) {
                console.error('Club join notification creation error for admin:', adminId, notificationErr);
              }
            });

            // Wait for all notifications to be created
            await Promise.all(notificationPromises);
            console.log(`Created notifications for ${adminIds.length} club admins`);
          }
        } catch (notificationErr) {
          console.error('Club join notification creation error:', notificationErr);
        }

        toast({
          title: "Success",
          description: "Successfully joined the club!",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to join club. Please try again.",
        variant: "destructive"
      });
    }
  };

  return (
    <Layout>
      {/* Header Section */}
      <header className="bg-gradient-primary text-white py-12 -mx-4 sm:-mx-6 lg:-mx-8">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-4xl font-bold mb-2">Connect X Clubs</h1>
              <p className="text-xl text-white/90">
                Discover, join, and create amazing clubs with verified students
              </p>
            </div>
            
            <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
              <DialogTrigger asChild>
                <Button size="lg" variant="secondary" className="mt-4 md:mt-0 bg-white text-primary hover:bg-white/90">
                  <Plus className="w-4 h-4 mr-2" />
                  Create Club
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Create New Club</DialogTitle>
                  <DialogDescription>
                    Start a new club and build your community. Your club will be reviewed before going public.
                  </DialogDescription>
                </DialogHeader>
                <ClubCreationForm onSuccess={() => setShowCreateDialog(false)} />
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </header>

      <div className="py-8">
        <Tabs defaultValue="discover" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="discover">Discover Clubs</TabsTrigger>
            <TabsTrigger value="my-clubs">My Clubs ({userClubs?.length || 0})</TabsTrigger>
          </TabsList>

          <TabsContent value="discover" className="space-y-6">
            {/* Search and Filters */}
            <div className="flex flex-col md:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search clubs..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              
              <div className="flex flex-wrap gap-2">
                <Button
                  variant={selectedType === '' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedType('')}
                >
                  All
                </Button>
                {clubTypes.map((type) => (
                  <Button
                    key={type}
                    variant={selectedType === type ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setSelectedType(type)}
                  >
                    {type}
                  </Button>
                ))}
              </div>
            </div>

            {/* Clubs Grid */}
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[...Array(6)].map((_, i) => (
                  <Card key={i} className="animate-pulse">
                    <div className="h-48 bg-muted rounded-t-lg"></div>
                    <CardContent className="p-6">
                      <div className="h-4 bg-muted rounded mb-2"></div>
                      <div className="h-3 bg-muted rounded mb-4"></div>
                      <div className="flex gap-2 mb-4">
                        <div className="h-6 w-16 bg-muted rounded"></div>
                        <div className="h-6 w-20 bg-muted rounded"></div>
                      </div>
                      <div className="h-10 bg-muted rounded"></div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredClubs?.map((club) => (
                  <Card 
                    key={club.id} 
                    className="group hover:shadow-lg transition-all duration-200 cursor-pointer"
                    onClick={() => handleClubClick(club.id)}
                  >
                    {club.banner_url && (
                      <div className="relative h-48 overflow-hidden rounded-t-lg">
                        <img
                          src={club.banner_url}
                          alt={club.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        />
                      </div>
                    )}
                    
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3">
                          {club.logo_url && (
                            <img
                              src={club.logo_url}
                              alt={club.name}
                              className="w-10 h-10 rounded-full object-cover"
                            />
                          )}
                          <div>
                            <h3 className="font-semibold text-lg text-foreground group-hover:text-primary transition-colors">
                              {club.name}
                            </h3>
                            <p className="text-sm text-muted-foreground flex items-center gap-1">
                              <MapPin className="w-3 h-3" />
                              {club.college}
                            </p>
                          </div>
                        </div>
                        {club.status === 'approved' && (
                          <Badge variant="secondary" className="text-xs">
                            <Star className="w-3 h-3 mr-1" />
                            Verified
                          </Badge>
                        )}
                      </div>

                      <p className="text-muted-foreground text-sm mb-4 line-clamp-2">
                        {club.description}
                      </p>

                      <div className="flex flex-wrap gap-2 mb-4">
                        <Badge variant="outline">{club.type}</Badge>
                        {club.tags?.slice(0, 2).map((tag) => (
                          <Badge key={tag} variant="secondary" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                        {club.tags && club.tags.length > 2 && (
                          <Badge variant="secondary" className="text-xs">
                            +{club.tags.length - 2} more
                          </Badge>
                        )}
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Users className="w-4 h-4" />
                            {club.member_count}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            Active
                          </span>
                        </div>

                        <Button
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleJoinClub(club.id);
                          }}
                          className="hover-scale"
                        >
                          {club.join_policy === 'open' ? 'Join' : 'Apply'}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {!loading && filteredClubs?.length === 0 && (
              <div className="text-center py-12">
                <div className="w-24 h-24 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
                  <Users className="w-12 h-12 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">No clubs found</h3>
                <p className="text-muted-foreground mb-4">
                  Try adjusting your search or create a new club to get started.
                </p>
                <Button onClick={() => setShowCreateDialog(true)}>
                  <Plus className="w-4 h-4 mr-2" />
                  Create Club
                </Button>
              </div>
            )}
          </TabsContent>

          <TabsContent value="my-clubs" className="space-y-6">
            {userClubs && userClubs.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {userClubs.map((membership) => (
                  <Card 
                    key={membership.club_id} 
                    className="group hover:shadow-lg transition-all duration-200 cursor-pointer"
                    onClick={() => handleClubClick(membership.club_id)}
                  >
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-lg">Club Name</CardTitle>
                        <Badge variant="outline" className="capitalize">
                          {membership.role.replace('_', ' ')}
                        </Badge>
                      </div>
                      <CardDescription>
                        Joined {new Date(membership.joined_at).toLocaleDateString()}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Button className="w-full" variant="outline">
                        Manage Club
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="w-24 h-24 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
                  <Users className="w-12 h-12 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">No clubs yet</h3>
                <p className="text-muted-foreground mb-4">
                  Join some clubs to see them here, or create your own!
                </p>
                <div className="flex gap-2 justify-center">
                  <Button variant="outline" onClick={() => setShowCreateDialog(true)}>
                    <Plus className="w-4 h-4 mr-2" />
                    Create Club
                  </Button>
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}