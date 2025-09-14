import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { 
  User, 
  MapPin, 
  Calendar, 
  Award, 
  Github, 
  Linkedin, 
  Instagram,
  Globe,
  BookOpen,
  Users,
  MessageCircle,
  UserPlus,
  Eye,
  Star,
  ExternalLink,
  Trophy,
  Target,
  Activity
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';

interface Achievement {
  id: string;
  title: string;
  description: string;
  category: string;
  achievement_date: string;
  image_url?: string;
  certificate_url?: string;
  tags: string[];
  visibility: string;
}

interface EnhancedUserProfileProps {
  userId: string;
  isOpen: boolean;
  onClose: () => void;
  onConnect?: (userId: string) => void;
  onMessage?: (userId: string) => void;
}

export const EnhancedUserProfile = ({ 
  userId, 
  isOpen, 
  onClose, 
  onConnect, 
  onMessage 
}: EnhancedUserProfileProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [profile, setProfile] = useState<any>(null);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [mutualConnections, setMutualConnections] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [connectionStatus, setConnectionStatus] = useState<string>('none');

  useEffect(() => {
    if (isOpen && userId) {
      loadProfileData();
      recordProfileVisit();
    }
  }, [isOpen, userId]);

  const loadProfileData = async () => {
    setLoading(true);
    
    try {
      // Load profile
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (profileError) throw profileError;
      
      // Load achievements
      const { data: achievementsData } = await supabase
        .from('user_achievements')
        .select('*')
        .eq('user_id', userId)
        .in('visibility', ['public', 'campus_only'])
        .order('achievement_date', { ascending: false });

      // Load mutual connections if user is logged in
      let mutualData = [];
      if (user) {
        const { data } = await supabase
          .rpc('calculate_mutual_connections', {
            user1_id: user.id,
            user2_id: userId
          });
        
        // Get mutual connection details
        const { data: mutualProfiles } = await supabase
          .from('mutual_connections')
          .select(`
            mutual_connections,
            mutual_count
          `)
          .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`)
          .or(`user1_id.eq.${userId},user2_id.eq.${userId}`)
          .single();

        if (mutualProfiles && mutualProfiles.mutual_connections.length > 0) {
          const { data: connectionProfiles } = await supabase
            .from('profiles')
            .select('id, full_name, username, avatar_url')
            .in('id', mutualProfiles.mutual_connections);
          
          mutualData = connectionProfiles || [];
        }

        // Check connection status
        const { data: connectionRequest } = await supabase
          .from('connection_requests')
          .select('status')
          .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
          .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
          .single();

        if (connectionRequest) {
          setConnectionStatus(connectionRequest.status);
        } else {
          // Check if already following
          const { data: following } = await supabase
            .from('followers')
            .select('id')
            .eq('follower_id', user.id)
            .eq('following_id', userId)
            .single();

          setConnectionStatus(following ? 'connected' : 'none');
        }
      }

      setProfile(profileData);
      setAchievements(achievementsData || []);
      setMutualConnections(mutualData);
    } catch (error) {
      console.error('Error loading profile:', error);
      toast({
        title: "Error",
        description: "Failed to load profile data",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const recordProfileVisit = async () => {
    if (!user || user.id === userId) return;

    try {
      await supabase.rpc('record_profile_visit', {
        visitor_id: user.id,
        visited_profile_id: userId
      });
    } catch (error) {
      console.error('Error recording visit:', error);
    }
  };

  const handleConnect = () => {
    onConnect?.(userId);
    setConnectionStatus('pending');
  };

  const handleMessage = () => {
    onMessage?.(userId);
  };

  if (!isOpen || loading || !profile) {
    return null;
  }

  const achievementsByCategory = achievements.reduce((acc, achievement) => {
    const category = achievement.category || 'other';
    if (!acc[category]) acc[category] = [];
    acc[category].push(achievement);
    return acc;
  }, {} as Record<string, Achievement[]>);

  const categoryIcons = {
    academic: BookOpen,
    technical: Trophy,
    sports: Target,
    cultural: Star,
    other: Award
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="sr-only">User Profile</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Header Section */}
          <div className="flex flex-col md:flex-row gap-6">
            <div className="flex flex-col items-center text-center space-y-4">
              <Avatar className="h-24 w-24">
                <AvatarImage src={profile.avatar_url} />
                <AvatarFallback className="text-2xl">
                  {profile.full_name?.charAt(0) || profile.username?.charAt(0)}
                </AvatarFallback>
              </Avatar>
              
              <div>
                <h2 className="text-2xl font-bold">{profile.full_name}</h2>
                <p className="text-muted-foreground">@{profile.username}</p>
                {profile.is_verified && (
                  <Badge variant="secondary" className="mt-2">
                    <Star className="h-3 w-3 mr-1" />
                    Verified
                  </Badge>
                )}
              </div>

              {user && user.id !== userId && (
                <div className="flex gap-2">
                  <Button
                    onClick={handleConnect}
                    disabled={connectionStatus === 'pending' || connectionStatus === 'connected'}
                    variant={connectionStatus === 'connected' ? 'secondary' : 'default'}
                  >
                    <UserPlus className="h-4 w-4 mr-2" />
                    {connectionStatus === 'connected' 
                      ? 'Connected' 
                      : connectionStatus === 'pending' 
                        ? 'Pending' 
                        : 'Connect'
                    }
                  </Button>
                  <Button variant="outline" onClick={handleMessage}>
                    <MessageCircle className="h-4 w-4 mr-2" />
                    Message
                  </Button>
                </div>
              )}
            </div>

            <div className="flex-1 space-y-4">
              {/* Basic Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {profile.university && (
                  <div className="flex items-center gap-2 text-sm">
                    <BookOpen className="h-4 w-4 text-muted-foreground" />
                    <span>{profile.university}</span>
                  </div>
                )}
                
                {profile.major && (
                  <div className="flex items-center gap-2 text-sm">
                    <Target className="h-4 w-4 text-muted-foreground" />
                    <span>{profile.major}</span>
                  </div>
                )}
                
                {profile.batch && (
                  <div className="flex items-center gap-2 text-sm">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <span>Batch {profile.batch}</span>
                  </div>
                )}
                
                {profile.graduation_year && (
                  <div className="flex items-center gap-2 text-sm">
                    <Activity className="h-4 w-4 text-muted-foreground" />
                    <span>Graduating {profile.graduation_year}</span>
                  </div>
                )}
              </div>

              {/* Bio */}
              {profile.bio && (
                <div>
                  <h3 className="font-medium mb-2">About</h3>
                  <p className="text-sm text-muted-foreground">{profile.bio}</p>
                </div>
              )}

              {/* Social Links */}
              <div className="flex flex-wrap gap-2">
                {profile.github_url && (
                  <Button variant="outline" size="sm" asChild>
                    <a href={profile.github_url} target="_blank" rel="noopener noreferrer">
                      <Github className="h-4 w-4 mr-2" />
                      GitHub
                      <ExternalLink className="h-3 w-3 ml-1" />
                    </a>
                  </Button>
                )}
                
                {profile.linkedin_url && (
                  <Button variant="outline" size="sm" asChild>
                    <a href={profile.linkedin_url} target="_blank" rel="noopener noreferrer">
                      <Linkedin className="h-4 w-4 mr-2" />
                      LinkedIn
                      <ExternalLink className="h-3 w-3 ml-1" />
                    </a>
                  </Button>
                )}
                
                {profile.blog_url && (
                  <Button variant="outline" size="sm" asChild>
                    <a href={profile.blog_url} target="_blank" rel="noopener noreferrer">
                      <Globe className="h-4 w-4 mr-2" />
                      Blog
                      <ExternalLink className="h-3 w-3 ml-1" />
                    </a>
                  </Button>
                )}
              </div>

              {/* Mutual Connections */}
              {mutualConnections.length > 0 && (
                <div>
                  <h3 className="font-medium mb-2 flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    {mutualConnections.length} Mutual Connection{mutualConnections.length !== 1 ? 's' : ''}
                  </h3>
                  <div className="flex -space-x-2">
                    {mutualConnections.slice(0, 5).map((connection) => (
                      <Avatar key={connection.id} className="h-8 w-8 border-2 border-background">
                        <AvatarImage src={connection.avatar_url} />
                        <AvatarFallback className="text-xs">
                          {connection.full_name?.charAt(0) || connection.username?.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                    ))}
                    {mutualConnections.length > 5 && (
                      <div className="h-8 w-8 rounded-full bg-muted border-2 border-background flex items-center justify-center text-xs">
                        +{mutualConnections.length - 5}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          <Separator />

          {/* Detailed Tabs */}
          <Tabs defaultValue="overview" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="achievements">Achievements</TabsTrigger>
              <TabsTrigger value="skills">Skills & Interests</TabsTrigger>
              <TabsTrigger value="activity">Activity</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Quick Stats</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Profile Views</span>
                      <span>{profile.profile_views || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Achievements</span>
                      <span>{achievements.length}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Last Active</span>
                      <span>
                        {profile.last_active_at 
                          ? new Date(profile.last_active_at).toLocaleDateString()
                          : 'Unknown'
                        }
                      </span>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Badges</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {(profile.badges || []).map((badge: string) => (
                        <Badge key={badge} variant="secondary">
                          {badge.replace('_', ' ')}
                        </Badge>
                      ))}
                      {(!profile.badges || profile.badges.length === 0) && (
                        <p className="text-sm text-muted-foreground">No badges yet</p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="achievements" className="space-y-4">
              {Object.entries(achievementsByCategory).length > 0 ? (
                Object.entries(achievementsByCategory).map(([category, categoryAchievements]) => {
                  const IconComponent = categoryIcons[category as keyof typeof categoryIcons] || Award;
                  
                  return (
                    <Card key={category}>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 capitalize">
                          <IconComponent className="h-5 w-5" />
                          {category} ({categoryAchievements.length})
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {categoryAchievements.map((achievement) => (
                            <div key={achievement.id} className="border rounded-lg p-3 space-y-2">
                              <div className="flex items-start justify-between">
                                <h4 className="font-medium">{achievement.title}</h4>
                                {achievement.achievement_date && (
                                  <Badge variant="outline" className="text-xs">
                                    {new Date(achievement.achievement_date).getFullYear()}
                                  </Badge>
                                )}
                              </div>
                              
                              {achievement.description && (
                                <p className="text-sm text-muted-foreground">
                                  {achievement.description}
                                </p>
                              )}
                              
                              {achievement.tags.length > 0 && (
                                <div className="flex flex-wrap gap-1">
                                  {achievement.tags.map((tag) => (
                                    <Badge key={tag} variant="secondary" className="text-xs">
                                      {tag}
                                    </Badge>
                                  ))}
                                </div>
                              )}
                              
                              {achievement.certificate_url && (
                                <Button variant="ghost" size="sm" asChild>
                                  <a href={achievement.certificate_url} target="_blank" rel="noopener noreferrer">
                                    View Certificate
                                    <ExternalLink className="h-3 w-3 ml-1" />
                                  </a>
                                </Button>
                              )}
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })
              ) : (
                <Card>
                  <CardContent className="text-center py-8">
                    <Award className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">No achievements shared yet</p>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="skills" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Skills</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {(profile.skills || []).map((skill: string) => (
                        <Badge key={skill} variant="default">
                          {skill}
                        </Badge>
                      ))}
                      {(!profile.skills || profile.skills.length === 0) && (
                        <p className="text-sm text-muted-foreground">No skills listed</p>
                      )}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Interests</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {(profile.interests || []).map((interest: string) => (
                        <Badge key={interest} variant="secondary">
                          {interest}
                        </Badge>
                      ))}
                      {(!profile.interests || profile.interests.length === 0) && (
                        <p className="text-sm text-muted-foreground">No interests listed</p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {(profile.extracurricular || []).length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Extracurricular Activities</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {profile.extracurricular.map((activity: string) => (
                        <Badge key={activity} variant="outline">
                          {activity}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="activity">
              <Card>
                <CardContent className="text-center py-8">
                  <Activity className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">Activity timeline coming soon</p>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  );
};