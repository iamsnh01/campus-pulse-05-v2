import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Layout } from '@/components/ui/layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';

import { StatusManager } from '@/components/StatusManager';
import { StatusIndicator } from '@/components/StatusIndicator';
import { ProfileStatusIndicator } from '@/components/ProfileStatusIndicator';
import { BadgeDisplay } from '@/components/BadgeDisplay';
import { Leaderboard } from '@/components/Leaderboard';
import { ActivityFeed } from '@/components/ActivityFeed';
import { MessageDialog } from '@/components/MessageDialog';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { ConnectionRequestsModal } from '@/components/ConnectionRequestsModal';
import { UserCode } from '@/components/UserCode';
import { useAuth } from '@/hooks/useAuth';
import { useActivityTracker } from '@/hooks/useActivityTracker';
import { usePresence } from '@/hooks/usePresence';
import { useConnectionStatus } from '@/hooks/useConnectionStatus';
import { useResponsive, useTouchDevice } from '@/hooks/use-mobile';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { 
  User, 
  Edit, 
  Save, 
  Camera, 
  Mail, 
  GraduationCap,
  MapPin,
  Calendar,
  Trophy,
  Star,
  Users,
  Upload,
  X,
  Heart,
  Music,
  Palette,
  Eye,
  Zap,
  Coffee,
  BookOpen,
  UserCheck,
  Activity,
  ArrowLeft,
  MessageCircle,
  UserPlus,
  Github,
  Linkedin,
  Instagram,
  Globe,
  Clock,
  Check,
  Link,
  FolderOpen,
  ExternalLink,
  Settings,
  Search
} from 'lucide-react';

export const Profile = () => {
  const { user } = useAuth();
  const { userId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { isMobile, isTablet, isDesktop } = useResponsive();
  const isTouchDevice = useTouchDevice();
  const { awardBadge } = useActivityTracker();
  const { getUserPresence } = usePresence();
  const [profile, setProfile] = useState<any>({
    full_name: '',
    username: '',
    bio: '',
    university: '',
    major: '',
    batch: '',
    graduation_year: null,
    skills: [],
    interests: [],
    clubs: [],
    github_url: '',
    linkedin_url: '',
    instagram_url: '',
    blog_url: '',
    avatar_url: '',
    email: '',
    college_name: '',
    department: '',
    year_of_study: null,
    gender: '',
    status: 'available',
    crush_tag: '',
    profile_music_url: '',
    theme_skin: 'minimal',
    badges: [],
    profile_views: 0,
    last_active_at: '',
    anonymous_nickname: '',
    relationship_status: '',
    connections_count: 0,
    posts_count: 0,
    achievements_count: 0,
    updated_at: '',
    connections: [],
    pending_requests: 0,
    mutual_connections: 0,
    user_code: null
  });
  const [loading, setLoading] = useState(true);
  const [initialProfile, setInitialProfile] = useState<any>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showConnectionRequests, setShowConnectionRequests] = useState(false);
  const [showAllConnections, setShowAllConnections] = useState(false);
  const [showMessageDialog, setShowMessageDialog] = useState(false);
  const [selectedRecipient, setSelectedRecipient] = useState<any>(null);

  // Function to refresh connection data after request updates
  const handleConnectionRequestUpdate = () => {
    if (profileUserId) {
      fetchActivityData(profileUserId);
    }
  };

  // Handle accepting a connection request
  const handleAcceptConnection = async () => {
    if (!user || !profileUserId) return;

    try {
      // Find the connection request
      const { data: connectionRequest, error: requestError } = await supabase
        .from('connection_requests')
        .select('id')
        .eq('sender_id', profileUserId)
        .eq('receiver_id', user.id)
        .eq('status', 'pending')
        .single();

      if (requestError || !connectionRequest) {
        console.error('Connection request not found:', requestError);
        toast({
          title: "Error",
          description: "Connection request not found",
          variant: "destructive",
        });
        return;
      }

      // Accept the connection request using the RPC function
      const { error: acceptError } = await supabase
        .rpc('accept_connection_request', { request_id: connectionRequest.id });

      if (acceptError) {
        console.error('Error accepting connection request:', acceptError);
        toast({
          title: "Error",
          description: "Failed to accept connection request",
          variant: "destructive",
        });
        return;
      }

      // Show success message
      toast({
        title: "Connection Accepted!",
        description: "You are now connected with this user",
      });

      // Refresh the profile data
      fetchActivityData(profileUserId);

    } catch (error) {
      console.error('Error accepting connection:', error);
      toast({
        title: "Error",
        description: "Failed to accept connection request",
        variant: "destructive",
      });
    }
  };

  // Handle declining a connection request
  const handleDeclineConnection = async () => {
    if (!user || !profileUserId) return;

    try {
      // Update the connection request status to rejected
      const { error: declineError } = await supabase
        .from('connection_requests')
        .update({ status: 'rejected' })
        .eq('sender_id', profileUserId)
        .eq('receiver_id', user.id)
        .eq('status', 'pending');

      if (declineError) {
        console.error('Error declining connection request:', declineError);
        toast({
          title: "Error",
          description: "Failed to decline connection request",
          variant: "destructive",
        });
        return;
      }

      // Show success message
      toast({
        title: "Connection Declined",
        description: "Connection request has been declined",
      });

      // Refresh the profile data
      fetchActivityData(profileUserId);

    } catch (error) {
      console.error('Error declining connection:', error);
      toast({
        title: "Error",
        description: "Failed to decline connection request",
        variant: "destructive",
      });
    }
  };


  const [skillInput, setSkillInput] = useState('');
  const [interestInput, setInterestInput] = useState('');
  const [activeTab, setActiveTab] = useState('profile');

  
  // Determine if this is the current user's profile or someone else's
  const isOwnProfile = !userId || userId === user?.id;
  const profileUserId = userId || user?.id;
  
  // Use the connection status hook
  const { connectionStatus } = useConnectionStatus(isOwnProfile ? undefined : profileUserId);



  useEffect(() => {
    if (profileUserId) {
      fetchProfile();
    }
  }, [profileUserId, isOwnProfile]);



  // Real-time subscription for profile changes
  useEffect(() => {
    if (!profileUserId) return;

    const profileSubscription = supabase
      .channel('profile_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'profiles',
          filter: `id=eq.${profileUserId}`
        },
        (payload) => {
          console.log('Profile change detected:', payload);
          fetchProfile(); // Refresh profile when changes occur
        }
      )
      .subscribe((status) => {
        console.log('Profile subscription status:', status);
      });

    // Real-time subscription for posts changes
    const postsSubscription = supabase
      .channel('posts_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'posts',
          filter: `user_id=eq.${profileUserId}`
        },
        (payload) => {
          console.log('Posts change detected:', payload);
          fetchActivityData(profileUserId); // Refresh activity data when posts change
        }
      )
      .subscribe((status) => {
        console.log('Posts subscription status:', status);
      });

    // Real-time subscription for followers changes (both directions)
    const followersSubscription = supabase
      .channel('followers_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'followers',
          filter: `follower_id=eq.${profileUserId}`
        },
        (payload) => {
          console.log('Followers change detected (as follower):', payload);
          fetchActivityData(profileUserId); // Refresh connections when followers change
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'followers',
          filter: `following_id=eq.${profileUserId}`
        },
        (payload) => {
          console.log('Followers change detected (as following):', payload);
          fetchActivityData(profileUserId); // Refresh connections when followers change
        }
      )
      .subscribe((status) => {
        console.log('Followers subscription status:', status);
      });

    // Real-time subscription for connection requests changes
    const connectionRequestsSubscription = supabase
      .channel('connection_requests_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'followers',
          filter: `following_id=eq.${profileUserId}`
        },
        (payload) => {
          console.log('Connection request change detected:', payload);
          fetchActivityData(profileUserId); // Refresh connections when requests change
        }
      )
      .subscribe((status) => {
        console.log('Connection requests subscription status:', status);
      });

          // Real-time subscription for all profile changes
      const profileChangesSubscription = supabase
        .channel('profile_changes')
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'profiles',
            filter: `id=eq.${profileUserId}`
          },
          (payload) => {
            console.log('Profile change detected:', payload);
            console.log('Old data:', payload.old);
            console.log('New data:', payload.new);
            
            // Update all changed profile fields in real-time
            if (payload.new) {
              setProfile(prev => ({
                ...prev,
                // Basic info
                full_name: payload.new.full_name || prev.full_name,
                username: payload.new.username || prev.username,
                bio: payload.new.bio || prev.bio,
                avatar_url: payload.new.avatar_url || prev.avatar_url,
                profile_pic_url: payload.new.profile_pic_url || prev.profile_pic_url,
                
                // Education fields
                college_name: payload.new.college_name || prev.college_name,
                university: payload.new.university || prev.university,
                department: payload.new.department || prev.department,
                major: payload.new.major || prev.major,
                year_of_study: payload.new.year_of_study || prev.year_of_study,
                graduation_year: payload.new.graduation_year || prev.graduation_year,
                batch: payload.new.batch || prev.batch,
                
                // Personal info
                gender: payload.new.gender || prev.gender,
                relationship_status: (() => {
                  // Validate relationship_status from real-time updates
                  if (payload.new.relationship_status && ['single', 'taken', 'complicated', 'prefer_not_to_say'].includes(payload.new.relationship_status)) {
                    return payload.new.relationship_status;
                  }
                  return prev.relationship_status;
                })(),
                status: payload.new.status || prev.status,
                
                // Social links
                github_url: payload.new.github_url || prev.github_url,
                linkedin_url: payload.new.linkedin_url || prev.linkedin_url,
                instagram_url: payload.new.instagram_url || prev.instagram_url,
                blog_url: payload.new.blog_url || prev.blog_url,
                website: payload.new.website || prev.website,
                
                // Other fields
                location: payload.new.location || prev.location,
                phone: payload.new.phone || prev.phone,
                skills: payload.new.skills || prev.skills,
                interests: payload.new.interests || prev.interests,
                clubs: payload.new.clubs || prev.clubs,
                badges: payload.new.badges || prev.badges,
                updated_at: payload.new.updated_at || prev.updated_at
              }));
              
              console.log('Profile updated in real-time with new data');
            }
          }
        )
        .subscribe((status) => {
          console.log('Profile changes subscription status:', status);
        });

    return () => {
      profileSubscription.unsubscribe();
      postsSubscription.unsubscribe();
      followersSubscription.unsubscribe();
      connectionRequestsSubscription.unsubscribe();
      profileChangesSubscription.unsubscribe();
    };
  }, [profileUserId]);

  const fetchProfile = async () => {
    if (!profileUserId) return;

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', profileUserId)
        .single();

      if (error) throw error;

      if (data) {
        console.log('Raw profile data from database:', data);
        console.log('Education fields:', {
          college_name: data.college_name,
          university: data.university,
          department: data.department,
          major: data.major,
          year_of_study: data.year_of_study,
          graduation_year: data.graduation_year,
          batch: data.batch
        });
        
        // Validate and clean up relationship_status if it's invalid
        let cleanRelationshipStatus = data.relationship_status;
        if (data.relationship_status && !['single', 'taken', 'complicated', 'prefer_not_to_say'].includes(data.relationship_status)) {
          console.warn('Invalid relationship_status from database, resetting to null:', data.relationship_status);
          cleanRelationshipStatus = null;
        }
        
        const profileData = {
          ...data,
          relationship_status: cleanRelationshipStatus, // Use cleaned value
          skills: data.skills || [],
          interests: data.interests || [],
          clubs: data.clubs || [],
          badges: data.badges || [],
          connections_count: 0, // Will be updated by fetchActivityData
          posts_count: 0, // Will be updated by fetchActivityData
          achievements_count: data.achievements_count || (data.badges ? data.badges.length : 0),
          updated_at: data.updated_at || data.created_at || '',
          connections: [], // Will be updated by fetchActivityData
          pending_requests: 0, // Will be updated by fetchActivityData
          mutual_connections: 0, // Will be updated by fetchActivityData
          status: data.status || 'available' // Ensure status is included
        };
        
        setProfile(profileData);
        // Store initial profile for comparison when checking username uniqueness
        setInitialProfile(profileData);
      }

      // Fetch additional activity data
      await fetchActivityData(profileUserId);
    } catch (error) {
      console.error('Error fetching profile:', error);
    } finally {
      setLoading(false);
    }
  };

  // Function to manually clean up deleted user connections
  const cleanupDeletedConnections = async (userId: string) => {
    try {
      console.log('Starting manual cleanup of deleted connections...');
      
      // Get all follower relationships for this user
      const { data: followersData, error: followersError } = await supabase
        .from('followers')
        .select('*')
        .or(`follower_id.eq.${userId},following_id.eq.${userId}`);

      if (followersError) {
        console.error('Error fetching followers for cleanup:', followersError);
        return;
      }

      if (!followersData) return;

      // Get all unique user IDs from relationships
      const allUserIds = new Set<string>();
      followersData.forEach(f => {
        allUserIds.add(f.follower_id);
        allUserIds.add(f.following_id);
      });

      // Check which profiles still exist
      const { data: existingProfiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id')
        .in('id', Array.from(allUserIds));

      if (profilesError) {
        console.error('Error checking existing profiles:', profilesError);
        return;
      }

      const existingProfileIds = new Set(existingProfiles?.map(p => p.id) || []);
      const deletedUserIds = Array.from(allUserIds).filter(id => !existingProfileIds.has(id));

      if (deletedUserIds.length > 0) {
        console.log('Found deleted user IDs:', deletedUserIds);
        
        // Remove all relationships involving deleted users
        const { error: deleteError } = await supabase
          .from('followers')
          .delete()
          .or(`follower_id.in.(${deletedUserIds.join(',')}),following_id.in.(${deletedUserIds.join(',')})`);

        if (deleteError) {
          console.error('Error deleting relationships:', deleteError);
        } else {
          console.log('Successfully cleaned up relationships for deleted users');
        }
      }

      // Refresh the connections data
      await fetchActivityData(userId);
      
    } catch (error) {
      console.error('Error in cleanupDeletedConnections:', error);
    }
  };

  const fetchActivityData = async (userId: string) => {
    try {
      console.log('Fetching activity data for user:', userId);
      
      // Fetch posts count
      const { count: postsCount, error: postsError } = await supabase
        .from('posts')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId);

      if (postsError) {
        console.error('Error fetching posts count:', postsError);
      }

      // Fetch connections count and data (using followers table)
      const { count: connectionsCount, error: connectionsError } = await supabase
        .from('followers')
        .select('*', { count: 'exact', head: true })
        .or(`follower_id.eq.${userId},following_id.eq.${userId}`);

      if (connectionsError) {
        console.error('Error fetching connections count:', connectionsError);
      }

      // Fetch actual connections data (mutual followers = connections)
      // First get all followers and following relationships
      const { data: followersData, error: followersError } = await supabase
        .from('followers')
        .select('*')
        .or(`follower_id.eq.${userId},following_id.eq.${userId}`);

      if (followersError) {
        console.error('Error fetching followers data:', followersError);
      }

      console.log('Raw followers data:', followersData);

      // Find mutual connections (where both users follow each other)
      let connectionsData: any[] = [];
      if (followersData) {
        const followers = new Set(followersData.filter(f => f.follower_id === userId).map(f => f.following_id));
        const following = new Set(followersData.filter(f => f.following_id === userId).map(f => f.follower_id));
        
        console.log('Followers set:', followers);
        console.log('Following set:', following);
        
        // Mutual connections are users who follow each other
        const mutualIds = [...followers].filter(id => following.has(id));
        
        console.log('Mutual connection IDs:', mutualIds);
        
        // Get profile data for mutual connections
        if (mutualIds.length > 0) {
          const { data: profilesData, error: profilesError } = await supabase
            .from('profiles')
            .select('id, full_name, username, avatar_url, college_name, university')
            .in('id', mutualIds);
          
          if (profilesError) {
            console.error('Error fetching profiles data:', profilesError);
          }
          
          if (profilesData) {
            // Filter out any profiles that might be invalid or deleted
            const validProfiles = profilesData.filter(profile => {
              if (!profile || !profile.id) return false;
              
              // Check if profile has valid name/username
              const hasValidName = profile.full_name && profile.full_name.trim().length > 0;
              const hasValidUsername = profile.username && profile.username.trim().length > 0;
              
              if (!hasValidName && !hasValidUsername) return false;
              
              // Check for common patterns that might indicate deleted accounts
              const name = (profile.full_name || profile.username || '').toLowerCase();
              const isDeletedPattern = name.includes('deleted') || 
                                     name.includes('removed') || 
                                     name === '' || 
                                     name === 'null' || 
                                     name === 'undefined';
              
              if (isDeletedPattern) return false;
              
              return true;
            });
            
            console.log('All profiles fetched from database:', profilesData);
            console.log('Valid profiles after filtering:', validProfiles);
            console.log('Filtered out profiles:', profilesData.filter(p => !validProfiles.includes(p)));
            
            // Debug specific users
            const shaikProfile = profilesData.find(p => p.full_name?.toLowerCase().includes('shaik') || p.username?.toLowerCase().includes('shaik'));
            const amaanProfile = profilesData.find(p => p.full_name?.toLowerCase().includes('amaan') || p.username?.toLowerCase().includes('amaan'));
            console.log('Shaik profile found:', shaikProfile);
            console.log('Amaan profile found:', amaanProfile);
            
            connectionsData = validProfiles.map(profile => ({
              ...profile,
              connection_type: 'mutual'
            }));
            
            // Clean up orphaned follower relationships for deleted accounts
            if (profilesData.length !== validProfiles.length) {
              const validProfileIds = new Set(validProfiles.map(p => p.id));
              const orphanedIds = mutualIds.filter(id => !validProfileIds.has(id));
              
              if (orphanedIds.length > 0) {
                console.log('Cleaning up orphaned follower relationships for deleted accounts:', orphanedIds);
                
                // Remove orphaned follower relationships
                const { error: cleanupError } = await supabase
                  .from('followers')
                  .delete()
                  .or(`follower_id.in.(${orphanedIds.join(',')}),following_id.in.(${orphanedIds.join(',')})`);
                
                if (cleanupError) {
                  console.error('Error cleaning up orphaned relationships:', cleanupError);
                } else {
                  console.log('Successfully cleaned up orphaned relationships');
                }
              }
            }
            
            // Manual cleanup for specific known deleted users
            const knownDeletedUsers = ['shaik', 'amaan'];
            const deletedUserIds = profilesData
              .filter(p => {
                const name = (p.full_name || p.username || '').toLowerCase();
                return knownDeletedUsers.some(deleted => name.includes(deleted));
              })
              .map(p => p.id);
            
            if (deletedUserIds.length > 0) {
              console.log('Found known deleted users, cleaning up their relationships:', deletedUserIds);
              
              const { error: manualCleanupError } = await supabase
                .from('followers')
                .delete()
                .or(`follower_id.in.(${deletedUserIds.join(',')}),following_id.in.(${deletedUserIds.join(',')})`);
              
              if (manualCleanupError) {
                console.error('Error in manual cleanup:', manualCleanupError);
              } else {
                console.log('Successfully cleaned up known deleted users');
              }
            }
          }
        }
      }

      // Fetch pending requests count
      const { count: pendingRequestsCount, error: requestsError } = await supabase
        .from('connection_requests')
        .select('*', { count: 'exact', head: true })
        .eq('receiver_id', userId)
        .eq('status', 'pending');

      if (requestsError) {
        console.error('Error fetching pending requests count:', requestsError);
      }

      // Calculate mutual connections (if viewing another user's profile)
      let mutualConnections = 0;
      if (!isOwnProfile && user) {
        const { data: mutualData, error: mutualError } = await supabase
          .from('followers')
          .select('*')
          .or(`follower_id.eq.${user.id},following_id.eq.${user.id}`);
        
        if (mutualError) {
          console.error('Error fetching mutual connections data:', mutualError);
        }
        
        if (mutualData && connectionsData) {
          const userConnections = new Set(
            mutualData.map(c => c.follower_id === user.id ? c.following_id : c.follower_id)
          );
          const profileConnections = new Set(
            connectionsData.map(c => c.follower_id === userId ? c.following_id : c.follower_id)
          );
          mutualConnections = [...userConnections].filter(id => profileConnections.has(id)).length;
          
          console.log('Mutual connections calculation:', {
            userConnections: [...userConnections],
            profileConnections: [...profileConnections],
            mutualConnections
          });
        }
      }

      // Also log the profile state update
      console.log('Updating profile with connections:', {
        connections_count: connectionsData.length,
        connections: connectionsData,
        pending_requests: pendingRequestsCount,
        mutual_connections: mutualConnections
      });

      // Update profile with activity data
      setProfile(prev => ({
        ...prev,
        posts_count: postsCount || 0,
        connections_count: connectionsData.length || 0, // Use actual mutual connections count
        connections: connectionsData || [],
        pending_requests: pendingRequestsCount || 0,
        mutual_connections: mutualConnections
      }));
    } catch (error) {
      console.error('Error fetching activity data:', error);
    }
  };

  const handleMessageConnection = (connectionId: string) => {
    const connection = profile.connections.find((c: any) => c.id === connectionId);
    if (connection) {
      setSelectedRecipient(connection);
      setShowMessageDialog(true);
    }
  };



  const updateProfile = async () => {
    if (!user) return;

    setLoading(true);
    
    try {
      // Check if username has changed and validate uniqueness
      if (profile.username !== initialProfile?.username) {
        const { data: existingUser, error: checkError } = await supabase
          .from('profiles')
          .select('id')
          .eq('username', profile.username)
          .neq('id', user.id)
          .maybeSingle();

        if (checkError) {
          console.error('Error checking username:', checkError);
          toast({
            title: "Error",
            description: "Failed to validate username. Please try again.",
            variant: "destructive"
          });
          setLoading(false);
          return;
        }

        if (existingUser) {
          toast({
            title: "Username Taken",
            description: `The username "@${profile.username}" is already taken. Please choose another one.`,
            variant: "destructive"
          });
          setLoading(false);
          return;
        }
      }

      // Validate relationship_status to ensure it's a valid enum value
      let validRelationshipStatus = profile.relationship_status;
      if (profile.relationship_status && !['single', 'taken', 'complicated', 'prefer_not_to_say'].includes(profile.relationship_status)) {
        console.warn('Invalid relationship_status detected, resetting to null:', profile.relationship_status);
        validRelationshipStatus = null;
      }
      
      // Prepare profile data for update, converting empty strings to null for optional fields
      const profileUpdate = {
        full_name: profile.full_name || '',
        username: profile.username || '',
        bio: profile.bio || '',

        college_name: profile.college_name || null,
        department: profile.department || null,
        year_of_study: profile.year_of_study || null,
        graduation_year: profile.graduation_year || null,

        gender: profile.gender || null,
        status: profile.status || 'available',

        relationship_status: validRelationshipStatus,
        skills: profile.skills || [],
        interests: profile.interests || [],
        updated_at: new Date().toISOString()
      };



      const { error } = await supabase
        .from('profiles')
        .update(profileUpdate)
        .eq('id', user.id);

      if (error) {
        console.error('Supabase error:', error);
        throw error;
      }

      // Refresh the profile data to show the updated values
      await fetchProfile();

      toast({
        title: "Profile Updated",
        description: "Your profile has been successfully updated and will refresh automatically!"
      });

      setIsEditing(false);
    } catch (error: any) {
      console.error('Error updating profile:', error);
      toast({
        title: "Error",
        description: `Failed to update profile: ${error.message || 'Please try again.'}`,
        variant: "destructive"
      });
    }
  };

  const uploadAvatar = async (event: React.ChangeEvent<HTMLInputElement>) => {
    try {
      setUploading(true);
      
      if (!event.target.files || event.target.files.length === 0) {
        throw new Error('You must select an image to upload.');
      }

      const file = event.target.files[0];
      const fileExt = file.name.split('.').pop();
      const filePath = `${user?.id}/${user?.id}-${Math.random()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file);

      if (uploadError) {
        throw uploadError;
      }

      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      const updatedProfile = { ...profile, avatar_url: publicUrl };
      setProfile(updatedProfile);

      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: publicUrl })
        .eq('id', user?.id);

      if (updateError) throw updateError;

      toast({
        title: "Avatar Updated",
        description: "Your profile picture has been updated!"
      });
    } catch (error) {
      console.error('Error uploading avatar:', error);
      toast({
        title: "Error",
        description: "Failed to upload avatar. Please try again.",
        variant: "destructive"
      });
    } finally {
      setUploading(false);
    }
  };

  const addSkill = (skill: string) => {
    if (skill && !profile.skills.includes(skill)) {
      setProfile({ ...profile, skills: [...profile.skills, skill] });
    }
  };

  const removeSkill = (skill: string) => {
    setProfile({ 
      ...profile, 
      skills: profile.skills.filter((s: string) => s !== skill) 
    });
  };

  const addInterest = (interest: string) => {
    if (interest && !profile.interests.includes(interest)) {
      setProfile({ ...profile, interests: [...profile.interests, interest] });
    }
  };

  const removeInterest = (interest: string) => {
    setProfile({ 
      ...profile, 
      interests: profile.interests.filter((i: string) => i !== interest) 
    });
  };

  const addClub = (club: string) => {
    if (club && !profile.clubs.includes(club)) {
      setProfile({ ...profile, clubs: [...profile.clubs, club] });
    }
  };

  const removeClub = (club: string) => {
    setProfile({ 
      ...profile, 
      clubs: profile.clubs.filter((c: string) => c !== club) 
    });
  };

  const formatLastActive = (lastActive?: string) => {
    if (!lastActive) return '';
    const now = new Date();
    const lastActiveDate = new Date(lastActive);
    const diffMinutes = Math.floor((now.getTime() - lastActiveDate.getTime()) / (1000 * 60));
    
    if (diffMinutes < 1) return 'Active now';
    if (diffMinutes < 60) return `Active ${diffMinutes}m ago`;
    if (diffMinutes < 1440) return `Active ${Math.floor(diffMinutes / 60)}h ago`;
    return `Active ${Math.floor(diffMinutes / 1440)}d ago`;
  };



  const currentPresence = getUserPresence(user?.id || '');

  if (loading) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-8">
          <div className="space-y-6">
            <Card className="animate-pulse">
              <CardContent className="p-8">
                <div className="flex items-center gap-6">
                  <div className="h-24 w-24 bg-muted rounded-full" />
                  <div className="flex-1 space-y-4">
                    <div className="h-8 bg-muted rounded w-1/3" />
                    <div className="h-4 bg-muted rounded w-1/2" />
                    <div className="h-4 bg-muted rounded w-2/3" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout className="p-0">
      <div className="min-h-screen bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900">
        {/* Hero Section */}
        <div className="relative">
          {/* Background Image */}
          <div className="absolute inset-0 bg-gradient-to-br from-blue-600/20 to-purple-600/20">
            <div className="absolute inset-0 bg-black/40"></div>
          </div>
          
          {/* Mobile Hero Layout */}
          {(isMobile || isTablet) && (
            <div className="relative px-4 py-6 sm:py-8">
              <div className="max-w-7xl mx-auto">
                {/* Mobile: Centered, Stacked Layout */}
                <div className="text-center space-y-4">
                  {/* Avatar Section */}
                  <div className="relative inline-block">
                    <Avatar className="h-24 w-24 sm:h-28 sm:w-28 border-4 border-white/30 shadow-xl ring-4 ring-white/20">
                      <AvatarImage src={profile.avatar_url || undefined} />
                      <AvatarFallback className="text-2xl sm:text-3xl font-bold bg-gradient-to-br from-white/20 to-white/10">
                        {profile.full_name || profile.username || 'User'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="absolute -bottom-2 -right-2">
                      {isOwnProfile ? (
                        <StatusIndicator userId={user.id} size="lg" />
                      ) : (
                        <ProfileStatusIndicator status={profile.status || 'offline'} size="lg" />
                      )}
                    </div>
                  </div>
                  
                  {/* Mobile: Centered Text */}
                  <div className="space-y-3">
                    <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-white to-white/90 bg-clip-text text-transparent break-words">
                      {profile.full_name || profile.username || 'Anonymous User'}
                    </h1>
                    
                    {profile.username && (
                      <p className="text-lg sm:text-xl opacity-90 font-medium break-all">@{profile.username}</p>
                    )}
                    
                    {/* Mobile: Status Badges */}
                    <div className="flex flex-wrap justify-center gap-2">
                      {profile.badges && profile.badges.length > 0 && (
                        profile.badges.slice(0, 3).map((badge: string, index: number) => (
                          <Badge key={index} variant="secondary" className="bg-white/20 text-white border-white/30 backdrop-blur-sm text-xs">
                            ⭐ {badge}
                          </Badge>
                        ))
                      )}
                    </div>
                    
                    {/* Mobile: Status Display */}
                    <div className="flex flex-col items-center gap-3">
                      <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-full px-4 py-2">
                        <ProfileStatusIndicator status={profile.status || 'offline'} size="sm" />
                        <p className="italic font-medium text-sm">
                          {profile.status === 'available' && 'Available'}
                          {profile.status === 'vibing' && 'Vibing'}
                          {profile.status === 'studying' && 'Studying'}
                          {profile.status === 'offline' && 'Offline'}
                        </p>
                      </div>

                      {profile.relationship_status && (
                        <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-full px-4 py-2">
                          <Heart className="h-4 w-4 text-pink-400 flex-shrink-0" />
                          <p className="italic font-medium text-sm">
                            {profile.relationship_status === 'single' && 'Single'}
                            {profile.relationship_status === 'taken' && 'In a relationship'}
                            {profile.relationship_status === 'complicated' && "It's complicated"}
                            {profile.relationship_status === 'prefer_not_to_say' && 'Prefer not to say'}
                          </p>
                        </div>
                      )}
                    </div>
                    
                    {/* Mobile: Action Buttons */}
                    {isOwnProfile && (
                      <div className="pt-2">
                        <StatusManager onStatusUpdate={() => fetchProfile()} />
                      </div>
                    )}
                    
                    {!isOwnProfile && (
                      <div className="flex flex-col gap-3 pt-2">
                        <Button 
                          size="default"
                          className="bg-primary hover:bg-primary/90 text-primary-foreground border-0 shadow-lg hover:shadow-xl transition-all duration-300 backdrop-blur-sm w-full touch-target mobile-button"
                          onClick={() => navigate(`/messages?user=${profile.id}`)}
                        >
                          <MessageCircle className="h-4 w-4 mr-2" />
                          Message
                        </Button>
                        {connectionStatus === 'connected' ? (
                          <Button 
                            size="default"
                            className="bg-success hover:bg-success/90 text-success-foreground border-0 shadow-lg hover:shadow-xl transition-all duration-300 backdrop-blur-sm w-full touch-target mobile-button"
                          >
                            <UserCheck className="h-4 w-4 mr-2" />
                            Connected
                          </Button>
                        ) : connectionStatus === 'pending' ? (
                          <Button 
                            size="default"
                            variant="outline"
                            className="border-white/30 text-white hover:bg-white/20 backdrop-blur-sm shadow-lg hover:shadow-xl transition-all duration-300 w-full touch-target"
                            disabled
                          >
                            <Clock className="h-4 w-4 mr-2" />
                            Request Sent
                          </Button>
                        ) : connectionStatus === 'received' ? (
                          <div className="flex gap-2">
                            <Button 
                              size="default"
                              className="bg-success hover:bg-success/90 text-success-foreground border-0 shadow-lg hover:shadow-xl transition-all duration-300 backdrop-blur-sm flex-1 touch-target mobile-button"
                              onClick={handleAcceptConnection}
                            >
                              <Check className="h-4 w-4 mr-2" />
                              Accept
                            </Button>
                            <Button 
                              size="default"
                              variant="outline"
                              className="border-destructive text-destructive hover:bg-destructive/20 backdrop-blur-sm shadow-lg hover:shadow-xl transition-all duration-300 flex-1 touch-target"
                              onClick={handleDeclineConnection}
                            >
                              <X className="h-4 w-4 mr-2" />
                              Decline
                            </Button>
                          </div>
                        ) : (
                          <Button 
                            size="default"
                            className="bg-success hover:bg-success/90 text-success-foreground border-0 shadow-lg hover:shadow-xl transition-all duration-300 backdrop-blur-sm w-full touch-target mobile-button"
                          >
                            <UserPlus className="h-4 w-4 mr-2" />
                            Connect
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
          
          {/* Desktop Hero Layout */}
          {isDesktop && (
            <div className="relative px-6 lg:px-8 py-12 lg:py-16">
              <div className="max-w-7xl mx-auto">
                {/* Desktop: Horizontal, Side-by-Side Layout */}
                <div className="relative flex flex-row items-center gap-8">
                  <div className="relative flex-shrink-0">
                    <Avatar className="h-28 w-28 lg:h-32 lg:w-32 border-4 border-white/30 shadow-xl ring-4 ring-white/20">
                      <AvatarImage src={profile.avatar_url || undefined} />
                      <AvatarFallback className="text-3xl lg:text-4xl font-bold bg-gradient-to-br from-white/20 to-white/10">
                        {profile.full_name || profile.username || 'User'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="absolute -bottom-2 -right-2">
                      {isOwnProfile ? (
                        <StatusIndicator userId={user.id} size="lg" />
                      ) : (
                        <ProfileStatusIndicator status={profile.status || 'offline'} size="lg" />
                      )}
                    </div>
                  </div>
                  
                  <div className="flex-1 space-y-4 min-w-0">
                    <div className="flex flex-wrap items-center gap-4 mb-3">
                      <h1 className="text-3xl lg:text-4xl xl:text-5xl font-bold bg-gradient-to-r from-white to-white/90 bg-clip-text text-transparent break-words">
                        {profile.full_name || profile.username || 'Anonymous User'}
                      </h1>
                      {profile.badges && profile.badges.length > 0 && (
                        <div className="flex gap-2">
                          {profile.badges.slice(0, 4).map((badge: string, index: number) => (
                            <Badge key={index} variant="secondary" className="bg-white/20 text-white border-white/30 backdrop-blur-sm text-sm">
                              ⭐ {badge}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                    
                    {profile.username && (
                      <p className="text-xl lg:text-2xl opacity-90 font-medium break-all">@{profile.username}</p>
                    )}
                    
                    {/* Desktop: Horizontal Status Layout */}
                    <div className="flex items-center gap-6 mb-6">
                      <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-full px-4 py-2">
                        <ProfileStatusIndicator status={profile.status || 'offline'} size="sm" />
                        <p className="italic font-medium text-base">
                          {profile.status === 'available' && 'Available'}
                          {profile.status === 'vibing' && 'Vibing'}
                          {profile.status === 'studying' && 'Studying'}
                          {profile.status === 'offline' && 'Offline'}
                        </p>
                      </div>

                      {profile.relationship_status && (
                        <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-full px-4 py-2">
                          <Heart className="h-4 w-4 text-pink-400 flex-shrink-0" />
                          <p className="italic font-medium text-base">
                            {profile.relationship_status === 'single' && 'Single'}
                            {profile.relationship_status === 'taken' && 'In a relationship'}
                            {profile.relationship_status === 'complicated' && "It's complicated"}
                            {profile.relationship_status === 'prefer_not_to_say' && 'Prefer not to say'}
                          </p>
                        </div>
                      )}
                    </div>
                    
                    {/* Desktop: Action Buttons */}
                    <div className="flex items-center gap-4">
                      {isOwnProfile && <StatusManager onStatusUpdate={() => fetchProfile()} />}
                      
                      {!isOwnProfile && (
                        <>
                          <Button 
                            size="lg"
                            className="bg-primary hover:bg-primary/90 text-primary-foreground border-0 shadow-lg hover:shadow-xl transition-all duration-300 backdrop-blur-sm touch-target"
                            onClick={() => navigate(`/messages?user=${profile.id}`)}
                          >
                            <MessageCircle className="h-4 w-4 mr-2" />
                            Message
                          </Button>
                          {connectionStatus === 'connected' ? (
                            <Button 
                              size="lg"
                              className="bg-success hover:bg-success/90 text-success-foreground border-0 shadow-lg hover:shadow-xl transition-all duration-300 backdrop-blur-sm touch-target"
                            >
                              <UserCheck className="h-4 w-4 mr-2" />
                              Connected
                            </Button>
                          ) : connectionStatus === 'pending' ? (
                            <Button 
                              size="lg"
                              variant="outline"
                              className="border-white/30 text-white hover:bg-white/20 backdrop-blur-sm shadow-lg hover:shadow-xl transition-all duration-300 touch-target"
                              disabled
                            >
                              <Clock className="h-4 w-4 mr-2" />
                              Request Sent
                            </Button>
                          ) : connectionStatus === 'received' ? (
                            <div className="flex gap-3">
                              <Button 
                                size="lg"
                                className="bg-success hover:bg-success/90 text-success-foreground border-0 shadow-lg hover:shadow-xl transition-all duration-300 backdrop-blur-sm touch-target"
                                onClick={handleAcceptConnection}
                              >
                                <Check className="h-4 w-4 mr-2" />
                                Accept
                              </Button>
                              <Button 
                                size="lg"
                                variant="outline"
                                className="border-destructive text-destructive hover:bg-destructive/20 backdrop-blur-sm shadow-lg hover:shadow-xl transition-all duration-300 touch-target"
                                onClick={handleDeclineConnection}
                              >
                                <X className="h-4 w-4 mr-2" />
                                Decline
                            </Button>
                            </div>
                          ) : (
                            <Button 
                              size="lg"
                              className="bg-success hover:bg-success/90 text-success-foreground border-0 shadow-lg hover:shadow-xl transition-all duration-300 backdrop-blur-sm touch-target"
                            >
                              <UserPlus className="h-4 w-4 mr-2" />
                              Connect
                            </Button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Main Content */}
        <div className="px-3 sm:px-4 md:px-6 lg:px-8 py-4 sm:py-6 md:py-8 lg:py-12">
          <div className="max-w-7xl mx-auto">
            
            {/* Mobile Layout: Vertical Stack */}
            {(isMobile || isTablet) && (
              <div className="space-y-6">
                {/* Mobile: Simplified Tabs */}
                <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-lg p-1">
                  <div className={`grid ${isOwnProfile ? 'grid-cols-3' : 'grid-cols-2'} gap-1`}>
                    <button 
                      onClick={() => setActiveTab('profile')}
                      className={`py-3 px-4 text-sm font-medium rounded-md transition-all duration-200 touch-target ${
                        activeTab === 'profile' 
                          ? 'bg-white/20 text-white shadow-lg' 
                          : 'text-white/70 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      Profile
                    </button>
                    <button 
                      onClick={() => setActiveTab('activity')}
                      className={`py-3 px-4 text-sm font-medium rounded-md transition-all duration-200 touch-target ${
                        activeTab === 'activity' 
                          ? 'bg-white/20 text-white shadow-lg' 
                          : 'text-white/70 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      Activity
                    </button>
                    {isOwnProfile && (
                      <button 
                        onClick={() => setActiveTab('settings')}
                        className={`py-3 px-4 text-sm font-medium rounded-md transition-all duration-200 touch-target ${
                          activeTab === 'settings' 
                            ? 'bg-white/20 text-white shadow-lg' 
                            : 'text-white/70 hover:text-white hover:bg-white/10'
                        }`}
                      >
                        Settings
                      </button>
                    )}
                  </div>
                </div>

                {/* Mobile: Profile Content */}
                {activeTab === 'profile' && (
                  <div className="space-y-4">
                    {/* Basic Information */}
                    <Card className="bg-white/10 backdrop-blur-sm border-white/20">
                      <CardHeader className="p-4">
                        <CardTitle className="text-white flex items-center gap-2 text-base">
                          <User className="h-4 w-4" />
                          Basic Information
                          <Badge variant="secondary" className="ml-2 text-xs bg-green-500/20 text-green-400 border-green-500/30">
                            Live
                          </Badge>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="p-4 pt-0 space-y-3">
                        <div className="space-y-3">
                          <div className="p-3 bg-white/5 rounded-lg border border-white/10">
                            <Label className="text-white/70 text-xs font-medium uppercase tracking-wide mb-2 block">Full Name</Label>
                            <p className="text-white font-medium text-sm break-words">{profile.full_name || 'Not specified'}</p>
                          </div>
                          <div className="p-3 bg-white/5 rounded-lg border border-white/10">
                            <Label className="text-white/70 text-xs font-medium uppercase tracking-wide mb-2 block">Username</Label>
                            <p className="text-white font-medium text-sm break-all">@{profile.username || 'Not specified'}</p>
                          </div>
                          <div className="p-3 bg-white/5 rounded-lg border border-white/10">
                            <Label className="text-white/70 text-xs font-medium uppercase tracking-wide mb-2 block">Gender</Label>
                            <p className="text-white font-medium text-sm">{profile.gender || 'Not specified'}</p>
                          </div>
                          <div className="p-3 bg-white/5 rounded-lg border border-white/10">
                            <Label className="text-white/70 text-xs font-medium uppercase tracking-wide mb-2 block">Relationship</Label>
                            <p className="text-white font-medium text-sm">
                              {profile.relationship_status === 'single' && 'Single'}
                              {profile.relationship_status === 'taken' && 'In a relationship'}
                              {profile.relationship_status === 'complicated' && "It's complicated"}
                              {profile.relationship_status === 'prefer_not_to_say' && 'Prefer not to say'}
                              {!profile.relationship_status && 'Not specified'}
                            </p>
                          </div>
                        </div>
                        
                        {profile.bio && (
                          <div className="p-3 bg-white/5 rounded-lg border border-white/10">
                            <Label className="text-white text-sm">Bio</Label>
                            <p className="text-white/90 text-sm break-words">{profile.bio}</p>
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    {/* Education */}
                    <Card className="bg-white/10 backdrop-blur-sm border-white/20">
                      <CardHeader className="p-4">
                        <CardTitle className="text-white flex items-center gap-2 text-base">
                          <GraduationCap className="h-4 w-4" />
                          Education
                          <Badge variant="secondary" className="ml-2 text-xs bg-green-500/20 text-green-400 border-green-500/30">
                            Live
                          </Badge>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="p-4 pt-0 space-y-3">
                        {(profile.college_name === 'Default College' || profile.department === 'General') && (
                          <div className="p-3 bg-gradient-to-r from-yellow-500/10 to-orange-500/10 border border-yellow-500/30 rounded-lg">
                            <div className="flex items-start gap-3">
                              <div className="flex-shrink-0 w-6 h-6 bg-yellow-500/20 rounded-full flex items-center justify-center">
                                <span className="text-yellow-400 text-sm">💡</span>
                              </div>
                              <div className="min-w-0 flex-1">
                                <h4 className="font-medium text-yellow-300 mb-1 text-sm">Customize Your Profile</h4>
                                <p className="text-xs text-yellow-200/80">
                                  Click <strong>Settings</strong> to add your real college and department details! 🚀
                                </p>
                              </div>
                            </div>
                          </div>
                        )}
                        <div className="space-y-3">
                          <div className="p-3 bg-white/5 rounded-lg border border-white/10">
                            <Label className="text-white/70 text-xs font-medium uppercase tracking-wide mb-2 block">College</Label>
                            <p className="text-white font-medium text-sm break-words">
                              {profile.college_name || profile.university || 'Not specified'}
                            </p>
                          </div>
                          <div className="p-3 bg-white/5 rounded-lg border border-white/10">
                            <Label className="text-white/70 text-xs font-medium uppercase tracking-wide mb-2 block">Department</Label>
                            <p className="text-white font-medium text-sm break-words">
                              {profile.department || profile.major || 'Not specified'}
                            </p>
                          </div>
                          <div className="p-3 bg-white/5 rounded-lg border border-white/10">
                            <Label className="text-white/70 text-xs font-medium uppercase tracking-wide mb-2 block">Year</Label>
                            <p className="text-white font-medium text-sm">{profile.year_of_study || profile.batch || 'Not specified'}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Skills & Interests */}
                    {(profile.skills?.length > 0 || profile.interests?.length > 0) && (
                      <Card className="bg-white/10 backdrop-blur-sm border-white/20">
                        <CardHeader className="p-4">
                          <CardTitle className="text-white text-base">Skills & Interests</CardTitle>
                        </CardHeader>
                        <CardContent className="p-4 pt-0 space-y-4">
                          {profile.skills && profile.skills.length > 0 && (
                            <div>
                              <Label className="text-white/70 text-xs font-medium uppercase tracking-wide mb-2 block">Skills</Label>
                              <div className="flex flex-wrap gap-2">
                                {profile.skills.map((skill: string, index: number) => (
                                  <Badge key={index} variant="secondary" className="bg-white/20 text-white border-white/30 backdrop-blur-sm text-xs">
                                    {skill}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          )}
                          
                          {profile.interests && profile.interests.length > 0 && (
                            <div>
                              <Label className="text-white/70 text-xs font-medium uppercase tracking-wide mb-2 block">Interests</Label>
                              <div className="flex flex-wrap gap-2">
                                {profile.interests.map((interest: string, index: number) => (
                                  <Badge key={index} variant="secondary" className="bg-white/20 text-white border-white/30 backdrop-blur-sm text-xs">
                                    {interest}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    )}

                    {/* Social Links */}
                    {(profile.github_url || profile.linkedin_url || profile.instagram_url || profile.website) && (
                      <Card className="bg-white/10 backdrop-blur-sm border-white/20">
                        <CardHeader className="p-4">
                          <CardTitle className="text-white text-base">Social Links</CardTitle>
                        </CardHeader>
                        <CardContent className="p-4 pt-0 space-y-2">
                          {profile.github_url && (
                            <a href={profile.github_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-white/90 hover:text-white transition-colors p-3 rounded-lg hover:bg-white/10 touch-target">
                              <Github className="h-4 w-4 flex-shrink-0" />
                              <span className="text-sm break-all">GitHub</span>
                            </a>
                          )}
                          {profile.linkedin_url && (
                            <a href={profile.linkedin_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-white/90 hover:text-white transition-colors p-3 rounded-lg hover:bg-white/10 touch-target">
                              <Linkedin className="h-4 w-4 flex-shrink-0" />
                              <span className="text-sm break-all">LinkedIn</span>
                            </a>
                          )}
                          {profile.instagram_url && (
                            <a href={profile.instagram_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-white/90 hover:text-white transition-colors p-3 rounded-lg hover:bg-white/10 touch-target">
                              <Instagram className="h-4 w-4 flex-shrink-0" />
                              <span className="text-sm break-all">Instagram</span>
                            </a>
                          )}
                          {profile.website && (
                            <a href={profile.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-white/90 hover:text-white transition-colors p-3 rounded-lg hover:bg-white/10 touch-target">
                              <Globe className="h-4 w-4 flex-shrink-0" />
                              <span className="text-sm break-all">Website</span>
                            </a>
                          )}
                        </CardContent>
                      </Card>
                    )}

                    {/* User Code - Only visible to the user themselves */}
                    {isOwnProfile && (
                      <div className="w-full">
                        <UserCode 
                          userCode={profile.user_code} 
                          email={profile.email} 
                          isOwnProfile={isOwnProfile} 
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* Mobile: Activity Content */}
                {activeTab === 'activity' && (
                  <div className="space-y-4">
                    <Card className="bg-white/10 backdrop-blur-sm border-white/20">
                      <CardHeader className="p-4">
                        <CardTitle className="text-white text-base">Activity & Status</CardTitle>
                      </CardHeader>
                      <CardContent className="p-4 pt-0 space-y-4">
                        <div className="flex items-center justify-between p-3 border border-white/20 rounded-lg bg-white/5">
                          <div className="flex items-center gap-3">
                            <StatusIndicator userId={profile.id} size="lg" showLabel />
                          </div>
                          <span className="text-sm text-white/70">
                            {formatLastActive(profile.last_active_at)}
                          </span>
                        </div>
                        
                        {profile.badges && profile.badges.length > 0 && (
                          <div>
                            <Label className="text-white text-sm font-medium mb-2 block">Achievements</Label>
                            <div className="flex flex-wrap gap-2">
                              {profile.badges.map((badge: string, index: number) => (
                                <Badge key={index} variant="secondary" className="bg-white/20 text-white border-white/30 backdrop-blur-sm text-xs">
                                  ⭐ {badge}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="grid grid-cols-2 gap-3">
                          <div className="text-center p-3 bg-blue-500/20 rounded-lg border border-green-500/30">
                            <div className="text-xl font-bold text-blue-400">{profile.profile_views || 0}</div>
                            <div className="text-xs text-blue-300">Profile Views</div>
                          </div>
                          <div className="text-center p-3 bg-green-500/20 rounded-lg border border-green-500/30">
                            <div className="text-xl font-bold text-green-400">{profile.achievements_count || 0}</div>
                            <div className="text-xs text-green-300">Achievements</div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                )}

                {/* Mobile: Settings Content */}
                {isOwnProfile && activeTab === 'settings' && (
                  <div className="space-y-4">
                    <Card className="bg-white/10 backdrop-blur-sm border-white/20">
                      <CardHeader className="p-4">
                        <CardTitle className="text-white flex items-center gap-2 text-base">
                          <Settings className="h-4 w-4" />
                          Profile Settings
                        </CardTitle>
                        <CardDescription className="text-white/70 text-sm">
                          Update your profile information
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="p-4 pt-0 space-y-4">
                        {/* Avatar Upload */}
                        <div className="flex flex-col items-center gap-3">
                          <Avatar className="h-20 w-20 border-2 border-white/30">
                            <AvatarImage src={profile.avatar_url || undefined} />
                            <AvatarFallback className="text-xl bg-white/10">
                              {profile.full_name?.charAt(0) || profile.username?.charAt(0) || 'U'}
                            </AvatarFallback>
                          </Avatar>
                          <Label htmlFor="mobile-avatar-upload" className="cursor-pointer">
                            <div className="flex items-center gap-2 bg-primary/80 text-primary-foreground px-4 py-2 rounded-full hover:bg-primary transition-colors touch-target">
                              {uploading ? (
                                <>
                                  <div className="animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full" />
                                  <span className="text-sm">Uploading...</span>
                                </>
                              ) : (
                                <>
                                  <Camera className="h-4 w-4" />
                                  <span className="text-sm">Change Avatar</span>
                                </>
                              )}
                            </div>
                          </Label>
                          <input
                            id="mobile-avatar-upload"
                            type="file"
                            accept="image/*"
                            onChange={uploadAvatar}
                            className="hidden"
                            disabled={uploading}
                          />
                          <p className="text-xs text-white/60 text-center">
                            JPG, PNG up to 5MB
                          </p>
                        </div>

                        {/* Basic Info */}
                        <div className="space-y-3">
                          <div>
                            <Label className="text-white/70 text-xs mb-1 block">Full Name</Label>
                            <Input
                              value={profile.full_name || ''}
                              onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                              placeholder="Enter your full name"
                              className="bg-white/10 border-white/20 text-white placeholder:text-white/50"
                            />
                          </div>
                          <div>
                            <Label className="text-white/70 text-xs mb-1 block">Username</Label>
                            <div className="relative">
                              <Input
                                value={profile.username || ''}
                                onChange={(e) => {
                                  // Only allow alphanumeric and underscore
                                  const value = e.target.value.replace(/[^a-zA-Z0-9_]/g, '');
                                  setProfile({ ...profile, username: value });
                                }}
                                placeholder="Enter your username"
                                className="bg-white/10 border-white/20 text-white placeholder:text-white/50 pr-12"
                                maxLength={20}
                              />
                              {profile.username && (
                                <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-white/50">
                                  {profile.username.length}/20
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-white/50 mt-1">
                              Letters, numbers, and underscores only
                            </p>
                          </div>
                          <div>
                            <Label className="text-white/70 text-xs mb-1 block">Gender</Label>
                            <Select 
                              value={profile.gender || ''} 
                              onValueChange={(value) => setProfile({ ...profile, gender: value })}
                            >
                              <SelectTrigger className="bg-white/10 border-white/20 text-white">
                                <SelectValue placeholder="Select your gender" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="male">Male</SelectItem>
                                <SelectItem value="female">Female</SelectItem>
                                <SelectItem value="non_binary">Non-binary</SelectItem>
                                <SelectItem value="genderfluid">Genderfluid</SelectItem>
                                <SelectItem value="agender">Agender</SelectItem>
                                <SelectItem value="prefer_not_to_say">Prefer not to say</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label className="text-white/70 text-xs mb-1 block">Relationship Status</Label>
                            <Select 
                              value={profile.relationship_status || ''} 
                              onValueChange={(value) => setProfile({ ...profile, relationship_status: value })}
                            >
                              <SelectTrigger className="bg-white/10 border-white/20 text-white">
                                <SelectValue placeholder="Select relationship status" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="single">Single</SelectItem>
                                <SelectItem value="taken">Taken</SelectItem>
                                <SelectItem value="complicated">It's complicated</SelectItem>
                                <SelectItem value="prefer_not_to_say">Prefer not to say</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        {/* Bio */}
                        <div>
                          <Label className="text-white/70 text-xs mb-1 block">Bio</Label>
                          <Textarea
                            value={profile.bio || ''}
                            onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                            placeholder="Tell us about yourself"
                            rows={3}
                            className="bg-white/10 border-white/20 text-white placeholder:text-white/50"
                          />
                        </div>

                        {/* Education */}
                        <div className="space-y-3">
                          <div>
                            <Label className="text-white/70 text-xs mb-1 block">College Name</Label>
                            <Input
                              value={profile.college_name === 'Default College' ? '' : (profile.college_name || '')}
                              onChange={(e) => setProfile({ ...profile, college_name: e.target.value })}
                              placeholder="Your college name"
                              className={`bg-white/10 border-white/20 text-white placeholder:text-white/50 ${
                                profile.college_name === 'Default College' ? 'border-yellow-500/50' : ''
                              }`}
                            />
                            {profile.college_name === 'Default College' && (
                              <p className="text-xs text-yellow-400 mt-1">Enter your actual college</p>
                            )}
                          </div>
                          <div>
                            <Label className="text-white/70 text-xs mb-1 block">Department</Label>
                            <Input
                              value={profile.department === 'General' ? '' : (profile.department || '')}
                              onChange={(e) => setProfile({ ...profile, department: e.target.value })}
                              placeholder="Your department"
                              className={`bg-white/10 border-white/20 text-white placeholder:text-white/50 ${
                                profile.department === 'General' ? 'border-yellow-500/50' : ''
                              }`}
                            />
                            {profile.department === 'General' && (
                              <p className="text-xs text-yellow-400 mt-1">Enter your actual department</p>
                            )}
                          </div>
                          <div>
                            <Label className="text-white/70 text-xs mb-1 block">Year of Study</Label>
                            <Select
                              value={profile.year_of_study?.toString() || ''}
                              onValueChange={(value) => setProfile({ ...profile, year_of_study: parseInt(value) || null })}
                            >
                              <SelectTrigger className="bg-white/10 border-white/20 text-white">
                                <SelectValue placeholder="Select year of study" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="1">1st Year</SelectItem>
                                <SelectItem value="2">2nd Year</SelectItem>
                                <SelectItem value="3">3rd Year</SelectItem>
                                <SelectItem value="4">4th Year</SelectItem>
                                <SelectItem value="5">5th Year</SelectItem>
                                <SelectItem value="6">6th Year (PhD/Extended)</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        {/* Save Button */}
                        <Button 
                          onClick={updateProfile}
                          className="w-full bg-primary hover:bg-primary/90 text-primary-foreground touch-target"
                          disabled={loading}
                        >
                          {loading ? (
                            <>
                              <div className="animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full mr-2" />
                              Saving...
                            </>
                          ) : (
                            <>
                              <Save className="h-4 w-4 mr-2" />
                              Save Changes
                            </>
                          )}
                        </Button>
                      </CardContent>
                    </Card>
                  </div>
                )}
              </div>
            )}

            {/* Desktop Layout: Full Tabs with Sidebar */}
            {isDesktop && (
              <Tabs defaultValue="profile" className="space-y-6">
                <TabsList className="grid w-full grid-cols-4 lg:w-auto h-auto p-1 bg-white/10 backdrop-blur-sm border-white/20">
                  <TabsTrigger value="profile" className="text-sm data-[state=active]:bg-white/20 data-[state=active]:text-white touch-target">Profile</TabsTrigger>
                  <TabsTrigger value="activity" className="text-sm data-[state=active]:bg-white/20 data-[state=active]:text-white touch-target">Activity</TabsTrigger>
                  <TabsTrigger value="connections" className="text-sm data-[state=active]:bg-white/20 data-[state=active]:text-white touch-target">Connections</TabsTrigger>
                  <TabsTrigger value="settings" className="text-sm data-[state=active]:bg-white/20 data-[state=active]:text-white touch-target">Settings</TabsTrigger>
                </TabsList>

                {/* Desktop: Profile Tab */}
                <TabsContent value="profile" className="space-y-6">
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Left Column - Basic Info */}
                    <div className="lg:col-span-1 space-y-6">
                      {/* Basic Information */}
                      <Card className="bg-white/10 backdrop-blur-sm border-white/20">
                        <CardHeader className="p-6">
                          <CardTitle className="text-white flex items-center gap-2 text-base">
                            <User className="h-5 w-5" />
                            Basic Information
                            <Badge variant="secondary" className="ml-2 text-xs bg-green-500/20 text-green-400 border-green-500/30">
                              Live Updates
                            </Badge>
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="p-6 pt-0 space-y-4">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="p-3 bg-white/5 rounded-lg border border-white/10">
                              <Label className="text-white/70 text-xs font-medium uppercase tracking-wide mb-2 block">Full Name</Label>
                              <p className="text-white font-medium text-base break-words">{profile.full_name || 'Not specified'}</p>
                            </div>
                            <div className="p-3 bg-white/5 rounded-lg border border-white/10">
                              <Label className="text-white/70 text-xs font-medium uppercase tracking-wide mb-2 block">Username</Label>
                              <p className="text-white font-medium text-base break-all">@{profile.username || 'Not specified'}</p>
                            </div>
                            <div className="p-3 bg-white/5 rounded-lg border border-white/10">
                              <Label className="text-white/70 text-xs font-medium uppercase tracking-wide mb-2 block">Gender</Label>
                              <p className="text-white font-medium text-base">{profile.gender || 'Not specified'}</p>
                            </div>
                            <div className="p-3 bg-white/5 rounded-lg border border-white/10">
                              <Label className="text-white/70 text-xs font-medium uppercase tracking-wide mb-2 block">Relationship Status</Label>
                              <p className="text-white font-medium text-base">
                                {profile.relationship_status === 'single' && 'Single'}
                                {profile.relationship_status === 'taken' && 'In a relationship'}
                                {profile.relationship_status === 'complicated' && "It's complicated"}
                                {profile.relationship_status === 'prefer_not_to_say' && 'Prefer not to say'}
                                {!profile.relationship_status && 'Not specified'}
                              </p>
                            </div>
                          </div>
                          
                          {profile.bio && (
                            <div>
                              <Label className="text-white text-sm">Bio</Label>
                              <p className="text-white/90 text-base break-words">{profile.bio}</p>
                            </div>
                          )}
                        </CardContent>
                      </Card>

                      {/* User Code - Only visible to the user themselves */}
                      {isOwnProfile && (
                        <div className="w-full">
                          <UserCode 
                            userCode={profile.user_code} 
                            email={profile.email} 
                            isOwnProfile={isOwnProfile} 
                          />
                        </div>
                      )}

                      {/* Education */}
                      <Card className="bg-white/10 backdrop-blur-sm border-white/20">
                        <CardHeader className="p-6">
                          <CardTitle className="text-white flex items-center gap-2 text-base">
                            <GraduationCap className="h-5 w-5" />
                            Education
                            <Badge variant="secondary" className="ml-2 text-xs bg-green-500/20 text-green-400 border-green-500/30">
                              Live Updates
                            </Badge>
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="p-6 pt-0 space-y-4">
                          {(profile.college_name === 'Default College' || profile.department === 'General') && (
                            <div className="p-4 bg-gradient-to-r from-yellow-500/10 to-orange-500/10 border border-yellow-500/30 rounded-lg">
                              <div className="flex items-start gap-3">
                                <div className="flex-shrink-0 w-8 h-8 bg-yellow-500/20 rounded-full flex items-center justify-center">
                                  <span className="text-yellow-400 text-lg">💡</span>
                                </div>
                                <div className="min-w-0 flex-1">
                                  <h4 className="font-medium text-yellow-300 mb-1">Customize Your Profile</h4>
                                  <p className="text-sm text-yellow-200/80">
                                    Your profile is showing default values. Click the <strong>Settings tab</strong> to add your real college, department, and other details. All changes update in real-time! 🚀
                                  </p>
                                </div>
                              </div>
                            </div>
                          )}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="p-3 bg-white/5 rounded-lg border border-white/10">
                              <Label className="text-white/70 text-xs font-medium uppercase tracking-wide mb-2 block">College</Label>
                              <p className="text-white font-medium text-base break-words">
                                {profile.college_name || profile.university || 'Not specified'}
                                {(profile.college_name === 'Default College' || profile.college_name === 'Unknown College') && (
                                  <span className="text-xs text-yellow-400 ml-2 font-normal">(Default)</span>
                                )}
                              </p>
                            </div>
                            <div className="p-3 bg-white/5 rounded-lg border border-white/10">
                              <Label className="text-white/70 text-xs font-medium uppercase tracking-wide mb-2 block">Department</Label>
                              <p className="text-white font-medium text-base break-words">
                                {profile.department || profile.major || 'Not specified'}
                                {(profile.department === 'General' || profile.department === 'Unknown Department') && (
                                  <span className="text-xs text-yellow-400 ml-2 font-normal">(Default)</span>
                                )}
                              </p>
                            </div>
                            <div className="p-3 bg-white/5 rounded-lg border border-white/10">
                              <Label className="text-white/70 text-xs font-medium uppercase tracking-wide mb-2 block">Year of Study</Label>
                              <p className="text-white font-medium text-base">{profile.year_of_study || profile.batch || 'Not specified'}</p>
                            </div>
                            <div className="p-3 bg-white/5 rounded-lg border border-white/10">
                              <Label className="text-white/70 text-xs font-medium uppercase tracking-wide mb-2 block">Graduation Year</Label>
                              <p className="text-white font-medium text-base">{profile.graduation_year || 'Not specified'}</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      {/* Social Links */}
                      {(profile.github_url || profile.linkedin_url || profile.instagram_url || profile.website) && (
                        <Card className="bg-white/10 backdrop-blur-sm border-white/20">
                          <CardHeader className="p-6">
                            <CardTitle className="text-white flex items-center gap-2 text-base">
                              <Link className="h-5 w-5" />
                              Social Links
                              <Badge variant="secondary" className="ml-2 text-xs bg-green-500/20 text-green-400 border-green-500/30">
                                Live Updates
                              </Badge>
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="p-6 pt-0 space-y-3">
                            {profile.github_url && (
                              <a href={profile.github_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-white/90 hover:text-white transition-colors p-2 rounded-lg hover:bg-white/10 touch-target">
                                <Github className="h-4 w-4 flex-shrink-0" />
                                <span className="text-sm break-all">GitHub</span>
                              </a>
                            )}
                            {profile.linkedin_url && (
                              <a href={profile.linkedin_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-white/90 hover:text-white transition-colors p-2 rounded-lg hover:bg-white/10 touch-target">
                                <Linkedin className="h-4 w-4 flex-shrink-0" />
                                <span className="text-sm break-all">LinkedIn</span>
                              </a>
                            )}
                            {profile.instagram_url && (
                              <a href={profile.instagram_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-white/90 hover:text-white transition-colors p-2 rounded-lg hover:bg-white/10 touch-target">
                                <Instagram className="h-4 w-4 flex-shrink-0" />
                                <span className="text-sm break-all">Instagram</span>
                              </a>
                            )}
                            {profile.website && (
                              <a href={profile.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-white/90 hover:text-white transition-colors p-2 rounded-lg hover:bg-white/10 touch-target">
                                <Globe className="h-4 w-4 flex-shrink-0" />
                                <span className="text-sm break-all">Website</span>
                              </a>
                            )}
                          </CardContent>
                        </Card>
                      )}
                    </div>

                    {/* Right Column - Skills & Interests */}
                    <div className="lg:col-span-2 space-y-6">
                      {/* Skills */}
                      {profile.skills && profile.skills.length > 0 && (
                        <Card className="bg-white/10 backdrop-blur-sm border-white/20">
                          <CardHeader className="p-6">
                            <CardTitle className="text-white flex items-center gap-2 text-base">
                              <Zap className="h-5 w-5" />
                              Skills
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="p-6 pt-0">
                            <div className="flex flex-wrap gap-2">
                              {profile.skills.map((skill: string, index: number) => (
                                <Badge key={index} variant="secondary" className="bg-white/20 text-white border-white/30 backdrop-blur-sm text-sm touch-target">
                                  {skill}
                                </Badge>
                              ))}
                            </div>
                          </CardContent>
                        </Card>
                      )}

                      {/* Interests */}
                      {profile.interests && profile.interests.length > 0 && (
                        <Card className="bg-white/10 backdrop-blur-sm border-white/20">
                          <CardHeader className="p-6">
                            <CardTitle className="text-white flex items-center gap-2 text-base">
                              <Heart className="h-5 w-5" />
                              Interests
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="p-6 pt-0">
                            <div className="flex flex-wrap gap-2">
                              {profile.interests.map((interest: string, index: number) => (
                                <Badge key={index} variant="secondary" className="bg-white/20 text-white border-white/30 backdrop-blur-sm text-sm touch-target">
                                  {interest}
                                </Badge>
                              ))}
                            </div>
                          </CardContent>
                        </Card>
                      )}

                      {/* Projects */}
                      {profile.project_links && profile.project_links.length > 0 && (
                        <Card className="bg-white/10 backdrop-blur-sm border-white/20">
                          <CardHeader className="p-6">
                            <CardTitle className="text-white flex items-center gap-2 text-base">
                              <FolderOpen className="h-5 w-5" />
                              Projects
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="p-6 pt-0 space-y-3">
                            {profile.project_links.map((project: string, index: number) => (
                              <a key={index} href={project} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-white/90 hover:text-white transition-colors p-2 rounded-lg hover:bg-white/10 touch-target">
                                <ExternalLink className="h-4 w-4 flex-shrink-0" />
                                <span className="text-sm break-all">Project {index + 1}</span>
                              </a>
                            ))}
                          </CardContent>
                        </Card>
                      )}
                    </div>
                  </div>
                </TabsContent>

                {/* Activity Tab */}
                <TabsContent value="activity" className="space-y-6">
                  <Card className="bg-white/10 backdrop-blur-sm border-white/20">
                    <CardHeader className="p-4 sm:p-6">
                      <CardTitle className="text-white flex items-center gap-2 text-sm sm:text-base">
                        <Activity className="h-4 w-4 sm:h-5 sm:w-5" />
                        Activity & Status
                        <Badge variant="secondary" className="ml-2 text-xs bg-green-500/20 text-green-400 border-green-500/30">
                          Live Updates
                        </Badge>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-4 sm:p-6 pt-0 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between p-3 sm:p-4 border border-white/20 rounded-lg bg-white/5">
                        <div className="flex items-center gap-3 mb-3 sm:mb-0">
                          <StatusIndicator userId={profile.id} size="lg" showLabel />
                        </div>
                        <span className="text-sm text-white/70">
                          {formatLastActive(profile.last_active_at)}
                        </span>
                      </div>
                      
                      {profile.badges && profile.badges.length > 0 && (
                        <div>
                          <h4 className="font-medium mb-3 text-white text-sm sm:text-base">Achievements</h4>
                          <div className="flex flex-wrap gap-2">
                            {profile.badges.map((badge: string, index: number) => (
                              <Badge key={index} variant="secondary" className="flex items-center gap-1 bg-white/20 text-white border-white/30 backdrop-blur-sm text-xs touch-target">
                                ⭐ {badge}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 p-3 sm:p-4 border border-white/20 rounded-lg bg-white/5">
                        <div className="text-center">
                          <div className="text-xl sm:text-2xl font-bold text-blue-400">{profile.profile_views || 0}</div>
                          <div className="text-sm text-white/70">Profile Views</div>
                        </div>
                        <div className="text-center">
                          <div className="text-xl sm:text-2xl font-bold text-green-400">{profile.achievements_count || 0}</div>
                          <div className="text-sm text-white/70">Achievements</div>
                        </div>
                      </div>

                      {/* Recent Activity */}
                      <div>
                        <h4 className="font-medium mb-3 text-white text-sm sm:text-base">Recent Activity</h4>
                        <div className="space-y-3">
                          <div className="flex items-center gap-3 p-3 bg-white/5 rounded-lg border border-white/10">
                            <div className="w-2 h-2 bg-green-400 rounded-full flex-shrink-0"></div>
                            <span className="text-sm text-white/90 flex-1">Profile updated recently</span>
                            <span className="text-xs text-white/60 flex-shrink-0">
                              {profile.updated_at ? new Date(profile.updated_at).toLocaleDateString() : 'Recently'}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 p-3 bg-white/5 rounded-lg border border-white/10">
                            <div className="w-2 h-2 bg-blue-400 rounded-full flex-shrink-0"></div>
                            <span className="text-sm text-white/90 flex-1">Last active</span>
                            <span className="text-xs text-white/60 flex-shrink-0">
                              {formatLastActive(profile.last_active_at)}
                            </span>
                          </div>
                          {profile.profile_views > 0 && (
                            <div className="flex items-center gap-3 p-3 bg-white/5 rounded-lg border border-white/10">
                              <div className="w-2 h-2 bg-purple-400 rounded-full flex-shrink-0"></div>
                              <span className="text-sm text-white/90 flex-1">Profile viewed {profile.profile_views} times</span>
                              <span className="text-xs text-white/60 flex-shrink-0">Total</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Activity Stats */}
                      <div>
                        <h4 className="font-medium mb-3 text-white text-sm sm:text-base">Activity Statistics</h4>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                          <div className="text-center p-3 bg-blue-500/20 rounded-lg border border-blue-500/30">
                            <div className="text-lg sm:text-xl font-bold text-blue-400">{profile.profile_views || 0}</div>
                            <div className="text-xs text-blue-300">Profile Views</div>
                          </div>
                          <div className="text-center p-3 bg-green-500/20 rounded-lg border border-green-500/30">
                            <div className="text-lg sm:text-xl font-bold text-green-400">{profile.badges?.length || 0}</div>
                            <div className="text-xs text-green-300">Badges Earned</div>
                          </div>
                          <div className="text-center p-3 bg-purple-500/20 rounded-lg border border-purple-500/30">
                            <div className="text-lg sm:text-xl font-bold text-purple-400">{profile.connections_count || 0}</div>
                            <div className="text-xs text-purple-300">Connections</div>
                          </div>
                          <div className="text-center p-3 bg-orange-500/20 rounded-lg border border-orange-500/30">
                            <div className="text-lg sm:text-xl font-bold text-orange-400">{profile.posts_count || 0}</div>
                            <div className="text-xs text-orange-300">Posts Made</div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* Connections Tab */}
                <TabsContent value="connections" className="space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Users className="h-5 w-5" />
                        Connections
                        <Badge variant="secondary" className="ml-2">
                          {profile.connections_count || 0}
                        </Badge>
                        <Badge variant="secondary" className="ml-2 text-xs bg-green-500/20 text-green-400 border-green-500/30">
                          Live Updates
                        </Badge>
                      </CardTitle>
                      <CardDescription>
                        Manage your connections and network
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      {/* Connection Stats */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 bg-gray-50 rounded-lg">
                        <div className="text-center">
                          <div className="text-2xl font-bold text-blue-600">{profile.connections_count || 0}</div>
                          <div className="text-sm text-gray-600">Total Connections</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-green-600">{profile.mutual_connections || 0}</div>
                          <div className="text-sm text-gray-600">Mutual Connections</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-purple-600">{profile.pending_requests || 0}</div>
                          <div className="text-sm text-gray-600">Pending Requests</div>
                        </div>
                      </div>

                      {/* Connection Actions */}
                      {isOwnProfile && (
                        <div className="space-y-4">
                          <div className="flex items-center justify-between p-4 border rounded-lg">
                            <div>
                              <h4 className="font-medium">Connection Requests</h4>
                              <p className="text-sm text-gray-600">Manage incoming connection requests</p>
                            </div>
                            <Button
                              variant="outline"
                              onClick={() => setShowConnectionRequests(true)}
                              className="flex items-center gap-2"
                            >
                              <Users className="h-4 w-4" />
                              View Requests
                              {profile.pending_requests > 0 && (
                                <Badge variant="destructive" className="ml-1">
                                  {profile.pending_requests}
                                </Badge>
                              )}
                            </Button>
                          </div>

                          <div className="flex items-center justify-between p-4 border rounded-lg">
                            <div>
                              <h4 className="font-medium">Find New Connections</h4>
                              <p className="text-sm text-gray-600">Discover people to connect with</p>
                            </div>
                            <Button
                              variant="outline"
                              onClick={() => navigate('/discover')}
                              className="flex items-center gap-2"
                            >
                              <Search className="h-4 w-4" />
                              Discover
                            </Button>
                          </div>
                        </div>
                      )}

                      {/* Current Connections */}
                      <div>
                        <div className="flex items-center justify-between mb-4">
                          <h4 className="font-medium">Your Connections</h4>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => cleanupDeletedConnections(profileUserId)}
                            className="text-xs"
                          >
                            Clean Up
                          </Button>
                        </div>
                        {profile.connections && profile.connections.length > 0 ? (
                          <div className="space-y-3">
                            {profile.connections.slice(0, 6).map((connection: any) => (
                              <div key={connection.id} className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 transition-colors">
                                <div className="flex items-center gap-3">
                                  <Avatar className="h-10 w-10">
                                    <AvatarImage src={connection.avatar_url} />
                                    <AvatarFallback>
                                      {connection.full_name?.slice(0, 2).toUpperCase() || 
                                       connection.username?.slice(0, 2).toUpperCase()}
                                    </AvatarFallback>
                                  </Avatar>
                                  <div>
                                    <p className="font-medium text-sm">{connection.full_name || connection.username || 'Deleted User'}</p>
                                    <p className="text-xs text-gray-500">{connection.college_name || connection.university || 'Account Deleted'}</p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => navigate(`/profile/${connection.id}`)}
                                    className="text-xs"
                                  >
                                    View Profile
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleMessageConnection(connection.id)}
                                    className="text-xs"
                                  >
                                    Message
                                  </Button>
                                </div>
                              </div>
                            ))}
                            {profile.connections.length > 6 && (
                              <div className="text-center pt-4">
                                <Button
                                  variant="outline"
                                  onClick={() => setShowAllConnections(true)}
                                  className="w-full"
                                >
                                  View All {profile.connections.length} Connections
                                </Button>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="text-center py-8">
                            <Users className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                            <h4 className="font-medium text-gray-900 mb-2">No Connections Yet</h4>
                            <p className="text-gray-500 mb-4">Start building your network by connecting with other students</p>
                            <Button
                              onClick={() => navigate('/discover')}
                              className="flex items-center gap-2"
                            >
                              <Search className="h-4 w-4" />
                              Find People to Connect With
                            </Button>
                          </div>
                        )}
                      </div>

                      {/* Mutual Connections */}
                      {!isOwnProfile && profile.mutual_connections > 0 && (
                        <div>
                          <h4 className="font-medium mb-4">Mutual Connections</h4>
                          <div className="text-center p-4 bg-blue-50 rounded-lg">
                            <Users className="h-8 w-8 mx-auto mb-2 text-blue-600" />
                            <p className="text-sm text-blue-700">
                              You have {profile.mutual_connections} mutual connections with {profile.full_name || profile.username}
                            </p>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* Settings Tab */}
                {isOwnProfile && (
                  <TabsContent value="settings" className="space-y-6">
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <Settings className="h-5 w-5" />
                          Profile Settings
                        </CardTitle>
                        <CardDescription>
                          Update your profile information and preferences
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4 sm:space-y-6">
                        {/* Help Message */}
                        {(profile.college_name === 'Default College' || profile.department === 'General') && (
                          <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                            <div className="flex items-start gap-3">
                              <div className="flex-shrink-0 w-8 h-8 bg-blue-500/20 rounded-full flex items-center justify-center">
                                <span className="text-blue-400 text-lg">🎯</span>
                              </div>
                              <div>
                                <h4 className="font-medium text-blue-300 mb-1">Quick Setup</h4>
                                <p className="text-sm text-blue-200/80">
                                  Fill in your education details below. The fields with default values are highlighted. Once you save, these will update in real-time across your profile! ✨
                                </p>
                              </div>
                            </div>
                          </div>
                        )}
                        

                        
                        {/* Avatar Upload */}
                        <div className="flex flex-col sm:flex-row items-center gap-4">
                          <Avatar className="h-16 w-16 sm:h-20 sm:w-20">
                            <AvatarImage src={profile.avatar_url || undefined} />
                            <AvatarFallback className="text-lg sm:text-xl">
                              {profile.full_name || profile.username || 'User'}
                            </AvatarFallback>
                          </Avatar>
                          <div className="w-full sm:w-auto">
                            <Label htmlFor="avatar-upload" className="cursor-pointer">
                              <div className="flex items-center justify-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-md hover:bg-primary/90 transition-colors w-full sm:w-auto touch-target">
                                {uploading ? (
                                  <>
                                    <div className="animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full" />
                                    <span className="text-sm sm:text-base">Uploading...</span>
                                  </>
                                ) : (
                                  <>
                                    <Camera className="h-4 w-4" />
                                    <span className="text-sm sm:text-base">Change Avatar</span>
                                  </>
                                )}
                              </div>
                            </Label>
                            <input
                              id="avatar-upload"
                              type="file"
                              accept="image/*"
                              onChange={uploadAvatar}
                              className="hidden"
                              disabled={uploading}
                            />
                            <p className="text-xs text-muted-foreground mt-2 text-center sm:text-left">
                              JPG, PNG up to 5MB
                            </p>
                          </div>
                        </div>

                        {/* Basic Info */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <Label htmlFor="full_name" className="text-sm font-medium">Full Name</Label>
                            <Input
                              id="full_name"
                              value={profile.full_name || ''}
                              onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                              placeholder="Enter your full name"
                              className="mt-1"
                            />
                          </div>
                          <div>
                            <Label htmlFor="username" className="text-sm font-medium">Username</Label>
                            <div className="relative">
                              <Input
                                id="username"
                                value={profile.username || ''}
                                onChange={(e) => {
                                  // Only allow alphanumeric and underscore
                                  const value = e.target.value.replace(/[^a-zA-Z0-9_]/g, '');
                                  setProfile({ ...profile, username: value });
                                }}
                                placeholder="Enter your username"
                                className="mt-1 pr-8"
                                maxLength={20}
                              />
                              {profile.username && (
                                <span className="absolute right-2 top-1/2 -translate-y-1/2 text-sm text-muted-foreground mt-1">
                                  {profile.username.length}/20
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">
                              Letters, numbers, and underscores only. Must be unique.
                            </p>
                          </div>
                        </div>

                        {/* Personal Info */}
                        <div className="space-y-4">
                          <div>
                            <h4 className="text-sm font-medium text-gray-700 mb-3">Personal Information</h4>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                              <Label htmlFor="gender" className="text-sm font-medium">Gender</Label>
                              <Select 
                                value={profile.gender || ''} 
                                onValueChange={(value) => setProfile({ ...profile, gender: value })}
                              >
                                <SelectTrigger className="mt-1">
                                  <SelectValue placeholder="Select your gender" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="male">Male</SelectItem>
                                  <SelectItem value="female">Female</SelectItem>
                                  <SelectItem value="non_binary">Non-binary</SelectItem>
                                  <SelectItem value="genderfluid">Genderfluid</SelectItem>
                                  <SelectItem value="agender">Agender</SelectItem>
                                  <SelectItem value="prefer_not_to_say">Prefer not to say</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div>
                              <Label htmlFor="year_of_study" className="text-sm font-medium">Year of Study</Label>
                              <Select
                                value={profile.year_of_study?.toString() || ''}
                                onValueChange={(value) => setProfile({ ...profile, year_of_study: parseInt(value) || null })}
                              >
                                <SelectTrigger className="mt-1">
                                  <SelectValue placeholder="Select year of study" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="1">1st Year</SelectItem>
                                  <SelectItem value="2">2nd Year</SelectItem>
                                  <SelectItem value="3">3rd Year</SelectItem>
                                  <SelectItem value="4">4th Year</SelectItem>
                                  <SelectItem value="5">5th Year</SelectItem>
                                  <SelectItem value="6">6th Year (PhD/Extended)</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                          </div>

                          {/* Graduation Year Field */}
                          <div className="space-y-2">
                            <Label htmlFor="graduation_year" className="text-sm font-medium flex items-center gap-2">
                              <GraduationCap className="h-4 w-4" />
                              Expected Graduation Year
                            </Label>
                            <Select
                              value={profile.graduation_year?.toString() || ''}
                              onValueChange={(value) => setProfile({ ...profile, graduation_year: parseInt(value) || null })}
                            >
                              <SelectTrigger className="mt-1">
                                <SelectValue placeholder="Select graduation year" />
                              </SelectTrigger>
                              <SelectContent>
                                {(() => {
                                  const currentYear = new Date().getFullYear();
                                  const years = Array.from({ length: 15 }, (_, i) => currentYear - 5 + i);
                                  return years.map((year) => (
                                    <SelectItem key={year} value={year.toString()}>
                                      {year}
                                    </SelectItem>
                                  ));
                                })()}
                              </SelectContent>
                            </Select>
                            <p className="text-xs text-muted-foreground">
                              This helps us connect you with peers in your academic cohort
                            </p>
                          </div>
                        </div>

                        <div>
                          <Label htmlFor="bio">Bio</Label>
                          <Textarea
                            id="bio"
                            value={profile.bio || ''}
                            onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                            placeholder="Tell us about yourself"
                            rows={4}
                          />
                        </div>

                        {/* Education */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <Label htmlFor="college_name">College Name</Label>
                            <Input
                              id="college_name"
                              value={profile.college_name === 'Default College' ? '' : (profile.college_name || '')}
                              onChange={(e) => setProfile({ ...profile, college_name: e.target.value })}
                              placeholder="Your college name"
                              className={profile.college_name === 'Default College' ? 'border-yellow-500/50 bg-yellow-500/5' : ''}
                            />
                            {profile.college_name === 'Default College' && (
                              <p className="text-xs text-yellow-500 mt-1">Replace default value with your actual college</p>
                            )}
                          </div>

                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <Label htmlFor="department">Department</Label>
                            <Input
                              id="department"
                              value={profile.department === 'General' ? '' : (profile.department || '')}
                              onChange={(e) => setProfile({ ...profile, department: e.target.value })}
                              placeholder="Your department"
                              className={profile.department === 'General' ? 'border-yellow-500/50 bg-yellow-500/5' : ''}
                            />
                            {profile.department === 'General' && (
                              <p className="text-xs text-yellow-500 mt-1">Replace default value with your actual department</p>
                            )}
                          </div>

                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                        </div>

                        {/* Skills & Interests */}
                        <div className="space-y-4">
                          <div>
                            <h4 className="text-sm font-medium text-gray-700 mb-3">Skills & Interests</h4>
                          </div>
                          
                          {/* Skills */}
                          <div>
                            <Label htmlFor="skills" className="text-sm font-medium">Skills</Label>
                            <div className="mt-1 space-y-2">
                              {profile.skills && profile.skills.length > 0 && (
                                <div className="flex flex-wrap gap-2">
                                  {profile.skills.map((skill: string, index: number) => (
                                    <div key={index} className="flex items-center gap-1 bg-blue-100 text-blue-800 px-2 py-1 rounded-md text-sm">
                                      <span>{skill}</span>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const newSkills = profile.skills.filter((_, i) => i !== index);
                                          setProfile({ ...profile, skills: newSkills });
                                        }}
                                        className="text-blue-600 hover:text-blue-800 ml-1"
                                      >
                                        ×
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              )}
                              <div className="flex gap-2">
                                <Input
                                  id="skill-input"
                                  placeholder="Add a skill"
                                  value={skillInput}
                                  onChange={(e) => setSkillInput(e.target.value)}
                                  onKeyPress={(e) => {
                                    if (e.key === 'Enter' && skillInput.trim()) {
                                      e.preventDefault();
                                      const newSkills = [...(profile.skills || []), skillInput.trim()];
                                      setProfile({ ...profile, skills: newSkills });
                                      setSkillInput('');
                                    }
                                  }}
                                  className="flex-1"
                                />
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    if (skillInput.trim()) {
                                      const newSkills = [...(profile.skills || []), skillInput.trim()];
                                      setProfile({ ...profile, skills: newSkills });
                                      setSkillInput('');
                                    }
                                  }}
                                >
                                  Add
                                </Button>
                              </div>
                            </div>
                          </div>

                          {/* Interests */}
                          <div>
                            <Label htmlFor="interests" className="text-sm font-medium">Interests</Label>
                            <div className="mt-1 space-y-2">
                              {profile.interests && profile.interests.length > 0 && (
                                <div className="flex flex-wrap gap-2">
                                  {profile.interests.map((interest: string, index: number) => (
                                    <div key={index} className="flex items-center gap-1 bg-green-100 text-green-800 px-2 py-1 rounded-md text-sm">
                                      <span>{interest}</span>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const newInterests = profile.interests.filter((_, i) => i !== index);
                                          setProfile({ ...profile, interests: newInterests });
                                        }}
                                        className="text-green-600 hover:text-green-800 ml-1"
                                      >
                                        ×
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              )}
                              <div className="flex gap-2">
                                <Input
                                  id="interest-input"
                                  placeholder="Add an interest"
                                  value={interestInput}
                                  onChange={(e) => setInterestInput(e.target.value)}
                                  onKeyPress={(e) => {
                                    if (e.key === 'Enter' && interestInput.trim()) {
                                      e.preventDefault();
                                      const newInterests = [...(profile.interests || []), interestInput.trim()];
                                      setProfile({ ...profile, interests: newInterests });
                                      setInterestInput('');
                                    }
                                  }}
                                  className="flex-1"
                                />
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    if (interestInput.trim()) {
                                      const newInterests = [...(profile.interests || []), interestInput.trim()];
                                      setProfile({ ...profile, interests: newInterests });
                                      setInterestInput('');
                                    }
                                  }}
                                >
                                  Add
                                </Button>
                              </div>
                            </div>
                          </div>
                        </div>





                        {/* Save Button */}
                        <div className="flex justify-end">
                          <Button 
                            onClick={updateProfile} 
                            disabled={uploading || isEditing} 
                            className="w-full sm:w-auto"
                          >
                            {uploading ? (
                              <>
                                <div className="animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full mr-2" />
                                Saving...
                              </>
                            ) : (
                              <>
                                <Save className="h-4 w-4 mr-2" />
                                Save Changes
                              </>
                            )}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>
                )}
              </Tabs>
            )}
          </div>
        </div>
      </div>

      {/* Connection Requests Modal */}
      <ConnectionRequestsModal
        isOpen={showConnectionRequests}
        onClose={() => setShowConnectionRequests(false)}
        onRequestUpdate={handleConnectionRequestUpdate}
      />

      {/* All Connections Modal */}
      <Dialog open={showAllConnections} onOpenChange={setShowAllConnections}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              All Connections ({profile.connections.length})
            </DialogTitle>
            <DialogDescription>
              View and manage all your connections
            </DialogDescription>
          </DialogHeader>
          
          <div className="overflow-y-auto max-h-[60vh] space-y-3">
            {profile.connections.map((connection: any) => (
              <div key={connection.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                <div className="flex items-center gap-3">
                  <Avatar className="h-12 w-12">
                    <AvatarImage src={connection.avatar_url || undefined} />
                    <AvatarFallback className="bg-gradient-to-br from-purple-500 to-pink-500 text-white font-bold">
                      {connection.full_name?.[0] || connection.username?.[0] || 'U'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-sm truncate">
                      {connection.full_name || connection.username || 'Deleted User'}
                    </h3>
                    <p className="text-xs text-muted-foreground truncate">
                      {connection.university || connection.college_name || 'Account Deleted'}
                    </p>
                    {connection.major && (
                      <p className="text-xs text-muted-foreground truncate">
                        {connection.major}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setShowAllConnections(false);
                      navigate(`/profile/${connection.id}`);
                    }}
                    className="text-xs"
                  >
                    View Profile
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setShowAllConnections(false);
                      handleMessageConnection(connection.id);
                    }}
                    className="text-xs"
                  >
                    Message
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Message Dialog */}
      {selectedRecipient && (
        <MessageDialog
          recipientProfile={selectedRecipient}
        />
      )}
    </Layout>
  );
};

export default Profile;