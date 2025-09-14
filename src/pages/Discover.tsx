import { useState, useEffect, useMemo } from 'react';
import { Layout } from '@/components/ui/layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { advancedSearchEngine, type AdvancedSearchOptions, type ScoredProfile } from '@/lib/advancedSearch';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { SmartUserCard } from '@/components/SmartUserCard';
import { AdvancedFilters } from '@/components/AdvancedFilters';
import { EnhancedSearch } from '@/components/EnhancedSearch';
import { MatchFeedback } from '@/components/MatchFeedback';
import { EnhancedUserProfile } from '@/components/EnhancedUserProfile';
import { AdvancedSearchPanel } from '@/components/AdvancedSearchPanel';
import { EnhancedProfileCard } from '@/components/EnhancedProfileCard';
import { ModernSearchInterface } from '@/components/ModernSearchInterface';
import { 
  Users, 
  Heart,
  Trophy,
  Search,
  Filter,
  Sparkles,
  RefreshCw,
  TrendingUp,
  Zap,
  Plus,
  Calendar,
  MapPin,
  Clock,
  Globe,
  X
} from 'lucide-react';

interface UserProfile {
  id: string;
  full_name: string;
  username: string;
  bio: string;
  avatar_url?: string;
  university: string;
  major: string;
  batch: string;
  gender?: string;
  skills: string[];
  interests: string[];
  clubs: string[];
  github_url: string;
  linkedin_url: string;
  instagram_url: string;
  blog_url: string;
  status?: string;
  profile_views?: number;
  badges?: string[];
  last_active_at?: string;
  relationship_status?: string;
  is_verified?: boolean;
  created_at?: string;
}

interface Match {
  id: string;
  matched_user_id: string;
  match_score: number;
  match_reason: string;
  match_type: string;
  profile: UserProfile;
}

export const Discover = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [matches, setMatches] = useState<Match[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [connectionRequests, setConnectionRequests] = useState<any[]>([]);
  const [connectedUsers, setConnectedUsers] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingExplore, setLoadingExplore] = useState(true);
  const [generatingMatches, setGeneratingMatches] = useState(false);
  const [teams, setTeams] = useState<any[]>([]);
  const [userTeams, setUserTeams] = useState<any[]>([]);
  const [loadingTeams, setLoadingTeams] = useState(false);
  const [showCreateTeam, setShowCreateTeam] = useState(false);
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  const [newTeam, setNewTeam] = useState({
    name: '',
    description: '',
    project_type: 'hackathon',
    skills_needed: [] as string[],
    max_members: 5,
    requirements: ''
  });
  const [filters, setFilters] = useState<AdvancedSearchOptions>({
    query: '',
    skills: [],
    interests: [],
    university: 'any_university',
    major: 'any_major', 
    batch: 'any_batch',
    gender: 'any_gender',
    minMatchScore: 0,
    fuzzyThreshold: 0.7,
    semanticSearch: true,
    useCollaborativeFiltering: true,
    personalizedRanking: true
  });
  
  const [scoredProfiles, setScoredProfiles] = useState<ScoredProfile[]>([]);
  const [isAdvancedSearch, setIsAdvancedSearch] = useState(false);
  
  // Pagination state for students
  const [studentsPerPage, setStudentsPerPage] = useState(30); // Increased from 20 to 30 for better UX
  const [currentStudentsPage, setCurrentStudentsPage] = useState(1);
  
  // Data for filter options
  const [universities, setUniversities] = useState<string[]>([]);
  const [majors, setMajors] = useState<string[]>([]);
  const [batches, setBatches] = useState<string[]>([]);
  const [availableSkills, setAvailableSkills] = useState<string[]>([]);
  const [availableInterests, setAvailableInterests] = useState<string[]>([]);

  useEffect(() => {
    if (user) {
      // Don't fetch old matches - we'll generate fresh ones when needed
      // fetchMatches();
      fetchAllUsers();
      fetchConnectionStatus();
      fetchFilterData();
      fetchTeams();
      fetchUserTeams();
      
      // Set up real-time subscription for new users
      const profilesSubscription = supabase
        .channel('profiles_realtime')
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'profiles'
          },
          async (payload) => {
            const newProfile = payload.new as any;
            console.log('🆕 New user joined:', newProfile.username || newProfile.full_name);
            
            // Add new user to the list (excluding current user)
            if (newProfile.id !== user.id) {
              setAllUsers(prev => [{
                ...newProfile,
                clubs: newProfile.clubs || [],
                github_url: '',
                linkedin_url: '',
                instagram_url: '',
                blog_url: ''
              }, ...prev]);
              
              // Show toast notification
              toast({
                title: "New User Joined! 🎉",
                description: `${newProfile.full_name || newProfile.username || 'A new student'} just joined the platform`,
                duration: 5000,
              });
            }
          }
        )
        .on(
          'postgres_changes',
          {
            event: 'DELETE',
            schema: 'public',
            table: 'profiles'
          },
          (payload) => {
            const deletedProfile = payload.old as any;
            console.log('🗑️ User deleted:', deletedProfile.username || deletedProfile.full_name);
            
            // Remove deleted user from the list
            setAllUsers(prev => prev.filter(profile => profile.id !== deletedProfile.id));
          }
        )
        .subscribe();

      // Cleanup subscription on unmount
      return () => {
        profilesSubscription.unsubscribe();
      };
    }
  }, [user]);

  const fetchMatches = async () => {
    if (!user) return;

    // Don't load old matches - we'll generate fresh ones with proper scoring
    console.log('🔄 fetchMatches: Skipping old database matches to prevent inflated scores');
    setMatches([]);
    setLoading(false);
    return;

    // Try advanced recommendations first
    const recQuery = await supabase
      .from('user_recommendations')
      .select('*')
      .eq('user_id', user.id)
      .order('score', { ascending: false });

    let recData = recQuery.data || [];

    if ((recData?.length || 0) === 0) {
      // Generate recommendations via Edge Function, then re-fetch
      await supabase.functions.invoke('recommend-users', {
        body: { user_id: user.id, limit: 20 }
      });
      const { data: freshRecs } = await supabase
        .from('user_recommendations')
        .select('*')
        .eq('user_id', user.id)
        .order('score', { ascending: false });
      recData = freshRecs || [];
    }

    if (recData && recData.length > 0) {
      const recUserIds = recData.map((r: any) => r.recommended_user_id);
      const { data: profiles } = await supabase
        .from('profiles')
        .select('*')
        .in('id', recUserIds);

      const enriched = recData.map((r: any) => ({
        id: r.id,
        matched_user_id: r.recommended_user_id,
        match_score: Math.min(r.score, 100),
        match_reason: r.reason,
        match_type: 'recommended',
        profile: (profiles || []).find((p: any) => p.id === r.recommended_user_id) || ({} as UserProfile)
      }));

      setMatches(enriched as Match[]);
      setLoading(false);
      return;
    }

    // Fallback to existing matches if recommendations are unavailable
    const { data: matchData } = await supabase
      .from('user_matches')
      .select('*')
      .eq('user_id', user.id)
      .order('match_score', { ascending: false });

    if (matchData && matchData.length > 0) {
      const userIds = matchData.map(match => match.matched_user_id);
      const { data: profiles } = await supabase
        .from('profiles')
        .select('*')
        .in('id', userIds);

      const enrichedMatches = matchData.map((match: any) => ({
        ...match,
        match_score: Math.min(match.match_score || 0, 100), // Cap at 100%
        profile: profiles?.find(p => p.id === match.matched_user_id) || ({} as UserProfile)
      }));

      setMatches(enrichedMatches as Match[]);
    }
    setLoading(false);
  };

  const fetchAllUsers = async (forceRefresh = false) => {
    if (!user) return;

    console.log('🔄 fetchAllUsers: Starting to fetch all users...', forceRefresh ? '(FORCE REFRESH)' : '');
    setLoadingExplore(true);
    
    try {
      // Add cache-busting parameter to force fresh data
      const cacheBuster = forceRefresh ? `&_t=${Date.now()}` : '';
      
      // Fetch all users without limit to show the complete platform
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, username, avatar_url, university, major, batch, gender, skills, interests, bio, status, is_verified, clubs')
        .neq('id', user.id)
        .order('created_at', { ascending: false }); // Order by newest first

      if (error) {
        console.error('❌ fetchAllUsers error:', error);
        setLoadingExplore(false);
        return;
      }

      if (data) {
        console.log(`✅ fetchAllUsers: Found ${data.length} users`);
        setAllUsers(data.map(user => ({
          ...user,
          clubs: user.clubs || [],
          github_url: '',
          linkedin_url: '',
          instagram_url: '',
          blog_url: ''
        })));
        setLoadingExplore(false);
      } else {
        console.log('⚠️ fetchAllUsers: No data returned');
        setAllUsers([]);
        setLoadingExplore(false);
      }
    } catch (error) {
      console.error('❌ fetchAllUsers exception:', error);
      setAllUsers([]);
      setLoadingExplore(false);
    }
  };

  const fetchFilterData = async () => {
    if (!user) return;

    console.log('🔄 fetchFilterData: Starting to fetch filter options...');
    
    try {
      // Use a smaller sample for filter options to improve performance
      const { data } = await supabase
        .from('profiles')
        .select('university, major, batch, skills, interests')
        .neq('id', user.id)
        .limit(100); // Limit to 100 users for filter options

      if (data) {
        console.log(`✅ fetchFilterData: Processing ${data.length} profiles for filter options`);
        
        const uniqueUniversities = [...new Set(data.map(p => p.university).filter(Boolean).filter(u => u.trim().length > 0))];
        const uniqueMajors = [...new Set(data.map(p => p.major).filter(Boolean).filter(m => m.trim().length > 0))];
        const uniqueBatches = [...new Set(data.map(p => p.batch).filter(Boolean).filter(b => b.trim().length > 0))];
        const allSkills = [...new Set(data.flatMap(p => p.skills || []).filter(s => s && s.trim().length > 0))];
        const allInterests = [...new Set(data.flatMap(p => p.interests || []).filter(i => i && i.trim().length > 0))];

        setUniversities(uniqueUniversities);
        setMajors(uniqueMajors);
        setBatches(uniqueBatches);
        setAvailableSkills(allSkills);
        setAvailableInterests(allInterests);
        
        console.log(`✅ Filter options loaded: ${uniqueUniversities.length} universities, ${uniqueMajors.length} majors, ${uniqueBatches.length} batches, ${allSkills.length} skills, ${allInterests.length} interests`);
      }
    } catch (error) {
      console.error('❌ fetchFilterData error:', error);
    }
  };

  const fetchConnectionStatus = async () => {
    if (!user) return;

    // Fetch connection requests
    const { data: requests } = await supabase
      .from('connection_requests')
      .select('*')
      .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`);

    setConnectionRequests(requests || []);

    // Fetch connected users (mutual followers)
    const { data: connections } = await supabase
      .from('followers')
      .select('following_id')
      .eq('follower_id', user.id);

    setConnectedUsers(connections?.map(c => c.following_id) || []);
  };

  const fetchTeams = async () => {
    if (!user) return;
    
    setLoadingTeams(true);
    try {
      // First, fetch teams without joins
      const { data: teamsData, error: teamsError } = await supabase
        .from('teams')
        .select('*')
        .eq('status', 'recruiting')
        .order('created_at', { ascending: false });

      if (teamsError) throw teamsError;

      if (teamsData && teamsData.length > 0) {
        // Get unique creator IDs and team IDs
        const creatorIds = [...new Set(teamsData.map(team => team.created_by))];
        const teamIds = teamsData.map(team => team.id);

        // Fetch creator profiles
        let creatorProfiles = {};
        if (creatorIds.length > 0) {
          const { data: profiles, error: profilesError } = await supabase
            .from('profiles')
            .select('id, full_name, username, avatar_url')
            .in('id', creatorIds);

          if (!profilesError && profiles) {
            creatorProfiles = profiles.reduce((acc, profile) => {
              acc[profile.id] = profile;
              return acc;
            }, {});
          }
        }

        // Fetch team members
        let teamMembersData = {};
        if (teamIds.length > 0) {
          const { data: members, error: membersError } = await supabase
            .from('team_members')
            .select('*')
            .in('team_id', teamIds);

          if (!membersError && members) {
            teamMembersData = members.reduce((acc, member) => {
              if (!acc[member.team_id]) acc[member.team_id] = [];
              acc[member.team_id].push(member);
              return acc;
            }, {});
          }
        }

        // Combine data
        const teamsWithData = teamsData.map(team => ({
          ...team,
          profiles: creatorProfiles[team.created_by] || null,
          team_members: teamMembersData[team.id] || []
        }));

        setTeams(teamsWithData);
      } else {
        setTeams([]);
      }
    } catch (error) {
      console.error('Error fetching teams:', error);
      setTeams([]);
    } finally {
      setLoadingTeams(false);
    }
  };

  const fetchUserTeams = async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from('team_members')
        .select('*, teams(*)')
        .eq('user_id', user.id);
      
      if (error) throw error;
      
      const userTeamData = data?.map(member => member.teams) || [];
      setUserTeams(userTeamData as any[]);
    } catch (error) {
      console.error('Error fetching user teams:', error);
    }
  };

  const loadMoreStudents = () => {
    setCurrentStudentsPage(prev => prev + 1);
  };

  const resetStudentsPagination = () => {
    setCurrentStudentsPage(1);
  };

  // Wrapper function to reset pagination when filters change
  const handleFiltersChange = (newFilters: AdvancedSearchOptions) => {
    console.log('🔧 Filters changed:', newFilters);
    console.log('🔍 Search query:', newFilters.query);
    console.log('🔍 Previous search query:', filters.query);
    setFilters(newFilters);
    resetStudentsPagination();
  };

  const createTeam = async () => {
    if (!user || !newTeam.name.trim()) return;

    try {
      const { error } = await supabase
        .from('teams')
        .insert({
          name: newTeam.name.trim(),
          description: newTeam.description.trim(),
          project_type: newTeam.project_type,
          skills_needed: newTeam.skills_needed,
          max_members: newTeam.max_members,
          requirements: newTeam.requirements.trim(),
          created_by: user.id
        });

      if (error) throw error;

      // Create notification for potential team members about new team
      try {
        const { data: currentUserProfile } = await supabase
          .from('profiles')
          .select('full_name, username')
          .eq('id', user.id)
          .single();

        const creatorName = currentUserProfile?.full_name || currentUserProfile?.username || 'Someone';

        // Get users who might be interested in this team based on skills
        const { data: potentialMembers } = await supabase
          .from('profiles')
          .select('id')
          .contains('skills', newTeam.skills_needed)
          .neq('id', user.id)
          .limit(20); // Limit to avoid spam

        if (potentialMembers && potentialMembers.length > 0) {
          const memberIds = potentialMembers.map(member => member.id);
          
          // Create notifications for potential members
          const notificationPromises = memberIds.map(async (memberId) => {
            try {
              const { error: notificationError } = await supabase
                .rpc('create_notification', {
                  p_user_id: memberId,
                  p_type: 'post',
                  p_title: 'New Team Created',
                  p_message: `${creatorName} created a new team: ${newTeam.name.trim()}`,
                  p_related_user_id: user.id
                });

              if (notificationError) {
                // Try direct insert
                await supabase
                  .from('notifications')
                  .insert({
                    user_id: memberId,
                    type: 'post',
                    title: 'New Team Created',
                    message: `${creatorName} created a new team: ${newTeam.name.trim()}`,
                    related_user_id: user.id
                  });
              }
            } catch (notificationErr) {
              console.error('Team creation notification error for potential member:', memberId, notificationErr);
            }
          });

          // Wait for all notifications to be created
          await Promise.all(notificationPromises);
          console.log(`Created notifications for ${memberIds.length} potential team members`);
        }
      } catch (notificationErr) {
        console.error('Team creation notification error:', notificationErr);
      }

      toast({
        title: "Team Created!",
        description: "Your team has been created successfully."
      });

      setNewTeam({
        name: '',
        description: '',
        project_type: 'hackathon',
        skills_needed: [],
        max_members: 5,
        requirements: ''
      });
      setShowCreateTeam(false);
      fetchTeams();
      fetchUserTeams();
    } catch (error) {
      console.error('Error creating team:', error);
      toast({
        title: "Error",
        description: "Failed to create team. Please try again.",
        variant: "destructive"
      });
    }
  };

  const applyToTeam = async (teamId: string, message: string, skills: string[]) => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('team_applications')
        .insert({
          team_id: teamId,
          user_id: user.id,
          message: message.trim(),
          skills_offered: skills
        });

      if (error) throw error;

      // Create notification for team leader about new application
      try {
        const { data: currentUserProfile } = await supabase
          .from('profiles')
          .select('full_name, username')
          .eq('id', user.id)
          .single();

        const applicantName = currentUserProfile?.full_name || currentUserProfile?.username || 'Someone';

        // Get team details to find the leader
        const { data: teamData } = await supabase
          .from('teams')
          .select('created_by, name')
          .eq('id', teamId)
          .single();

        if (teamData && teamData.created_by !== user.id) {
          // Try RPC first, then direct insert
          const { error: notificationError } = await supabase
            .rpc('create_notification', {
              p_user_id: teamData.created_by,
              p_type: 'post',
              p_title: 'New Team Application',
              p_message: `${applicantName} applied to join your team: ${teamData.name}`,
              p_related_user_id: user.id
            });

          if (notificationError) {
            console.error('Failed to create team application notification:', notificationError);
            // Try direct insert
            await supabase
              .from('notifications')
              .insert({
                user_id: teamData.created_by,
                type: 'post',
                title: 'New Team Application',
                message: `${applicantName} applied to join your team: ${teamData.name}`,
                related_user_id: user.id
              });
          }
        }
      } catch (notificationErr) {
        console.error('Team application notification creation error:', notificationErr);
      }

      toast({
        title: "Application Sent!",
        description: "Your application has been sent to the team leader."
      });
    } catch (error) {
      console.error('Error applying to team:', error);
      toast({
        title: "Error",
        description: "Failed to send application. You may have already applied.",
        variant: "destructive"
      });
    }
  };

  const deleteAllTeams = async () => {
    if (!user) return;

    try {
      // Delete all team applications, members, and teams in parallel for efficiency
      const [applicationsResult, membersResult, teamsResult] = await Promise.all([
        supabase.from('team_applications').delete().neq('id', '00000000-0000-0000-0000-000000000000'),
        supabase.from('team_members').delete().neq('id', '00000000-0000-0000-0000-000000000000'),
        supabase.from('teams').delete().neq('id', '00000000-0000-0000-0000-000000000000')
      ]);

      // Check for errors
      if (applicationsResult.error) {
        console.error('Error deleting team applications:', applicationsResult.error);
        throw applicationsResult.error;
      }

      if (membersResult.error) {
        console.error('Error deleting team members:', membersResult.error);
        throw membersResult.error;
      }

      if (teamsResult.error) {
        console.error('Error deleting teams:', teamsResult.error);
        throw teamsResult.error;
      }

      // Clear local state
      setTeams([]);
      setUserTeams([]);

      toast({
        title: "All Teams Deleted!",
        description: "All teams, team members, and applications have been successfully removed.",
        variant: "default"
      });

      // Close confirmation dialog
      setShowDeleteConfirmation(false);

      // Refresh the page data
      fetchTeams();
      fetchUserTeams();
    } catch (error) {
      console.error('Error deleting all teams:', error);
      toast({
        title: "Error",
        description: "Failed to delete all teams. Please try again.",
        variant: "destructive"
      });
    }
  };

  const generateSmartMatches = async (mode: string = 'similarity') => {
    if (!user) return;
    
    setGeneratingMatches(true);
    setLoading(true); // Also set the main loading state
    
    try {
      // Clear existing matches to prevent old inflated scores from showing
      setMatches([]);
      
      // For now, skip Edge Functions and go directly to basic matching
      // This ensures the filters work properly
      await generateBasicMatches();
      
      return;
    } catch (error) {
      console.error('All matching methods failed:', error);
      
      // Try basic matching as last resort
      try {
        await generateBasicMatches();
        
        // Set basic matches for Smart Matches tab display
        // Note: Smart Matches will be filtered by the filteredMatches logic
        
        toast({
          title: "Basic Matches Generated",
          description: "Used simplified matching algorithm.",
        });
      } catch (basicError) {
        console.error('Basic matching also failed:', basicError);
        toast({
          title: "Error",
          description: "Failed to generate matches. Please try again.",
          variant: "destructive"
        });
      }
    } finally {
      setGeneratingMatches(false);
      setLoading(false); // Clear the main loading state
    }
  };



      // Fallback basic matching function - FIXED VERSION
  const generateBasicMatches = async () => {
    if (!user) return;

    try {
        // Get current user profile first
        const { data: currentUserData, error: currentUserError } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();

        if (currentUserError || !currentUserData) {
          console.error('Failed to get current user profile:', currentUserError);
          toast({
            title: "Error",
            description: "Failed to load your profile. Please try again.",
            variant: "destructive"
          });
          return;
        }

        const currentUser = currentUserData as UserProfile;

                          // Get all other users with filters applied
                    let query = supabase
                      .from('profiles')
                      .select('*')
                      .neq('id', user.id);

                    // Apply filters if they exist
                    if (filters.university && filters.university !== 'any_university') {
                      query = query.eq('university', filters.university);
                    }
                    if (filters.major && filters.major !== 'any_major') {
                      query = query.eq('major', filters.major);
                    }
                    if (filters.batch && filters.batch !== 'any_batch') {
                      query = query.eq('batch', filters.batch);
                    }
                    
                    // Apply skills filter if specified
                    if (filters.skills && filters.skills.length > 0) {
                      console.log('🔧 Applying skills filter:', filters.skills);
                      // For now, we'll filter in JavaScript after fetching
                      // This ensures compatibility with different database setups
                    }
                    
                    // Apply interests filter if specified
                    if (filters.interests && filters.interests.length > 0) {
                      console.log('🔧 Applying interests filter:', filters.interests);
                      // For now, we'll filter in JavaScript after fetching
                      // This ensures compatibility with different database setups
                    }

      const { data: otherUsers, error: usersError } = await query.limit(100);

      if (usersError || !otherUsers) {
        console.error('Failed to fetch other users:', usersError);
        toast({
          title: "Error",
          description: "Failed to load potential matches. Please try again.",
          variant: "destructive"
        });
        return;
      }

                                              console.log(`Found ${otherUsers.length} potential users for matching`);

                    // Apply skills and interests filters in JavaScript
                    let filteredUsers = otherUsers;
                    
                    if (filters.skills && filters.skills.length > 0) {
                      const beforeCount = filteredUsers.length;
                      
                      filteredUsers = filteredUsers.filter(user => {
                        if (!user.skills || !Array.isArray(user.skills)) {
                          return false;
                        }
                        
                        const hasMatch = filters.skills.some(requiredSkill => 
                          user.skills.some(userSkill => 
                            userSkill.toLowerCase().includes(requiredSkill.toLowerCase()) ||
                            requiredSkill.toLowerCase().includes(userSkill.toLowerCase())
                          )
                        );
                        
                        return hasMatch;
                      });
                      
                      console.log(`🔧 After skills filter: ${filteredUsers.length} users (was ${beforeCount})`);
                    }
                    
                    if (filters.interests && filters.interests.length > 0) {
                      const beforeCount = filteredUsers.length;
                      
                      filteredUsers = filteredUsers.filter(user => {
                        if (!user.interests || !Array.isArray(user.interests)) {
                          return false;
                        }
                        
                        const hasMatch = filters.interests.some(requiredInterest => 
                          user.interests.some(userInterest => 
                            userInterest.toLowerCase().includes(requiredInterest.toLowerCase()) ||
                            requiredInterest.toLowerCase().includes(userInterest.toLowerCase())
                          )
                        );
                        
                        return hasMatch;
                      });
                      
                      console.log(`🔧 After interests filter: ${filteredUsers.length} users (was ${beforeCount})`);
                    }
                    
                    // Ensure filteredUsers is defined and has content
                    if (!filteredUsers || filteredUsers.length === 0) {
                      console.log('⚠️ No users match the applied filters');
                      
                      // Check if minimum match score is too restrictive
                      if (filters.minMatchScore > 0) {
                        console.log('⚠️ Minimum match score might be too high. Try lowering it.');
                      }
                      
                      toast({
                        title: "No Matches Found",
                        description: "No users match your current filter criteria. Try adjusting your filters or lowering the minimum match score.",
                        variant: "destructive"
                      });
                      setGeneratingMatches(false);
                      return;
                    }

              // Calculate basic similarity scores
        const basicMatches = filteredUsers
        .map(otherUser => {
          let score = 0;
          let reasons = [];

          // Skills similarity (40 points max)
          if (currentUser.skills && otherUser.skills && Array.isArray(currentUser.skills) && Array.isArray(otherUser.skills)) {
            const skillOverlap = currentUser.skills.filter(skill => 
              otherUser.skills.includes(skill)
            ).length;
            if (skillOverlap > 0) {
              const skillScore = Math.min((skillOverlap / Math.max(currentUser.skills.length, otherUser.skills.length)) * 40, 40);
              score += skillScore;
              reasons.push(`Shared ${skillOverlap} skills (${skillScore.toFixed(1)} pts)`);
            }
          }

          // Interests similarity (30 points max)
          if (currentUser.interests && otherUser.interests && Array.isArray(currentUser.interests) && Array.isArray(otherUser.interests)) {
            const interestOverlap = currentUser.interests.filter(interest => 
              otherUser.interests.includes(interest)
            ).length;
            if (interestOverlap > 0) {
              const interestScore = Math.min((interestOverlap / Math.max(currentUser.interests.length, otherUser.interests.length)) * 30, 30);
              score += interestScore;
              reasons.push(`Shared ${interestOverlap} interests (${interestScore.toFixed(1)} pts)`);
            }
          }

          // University bonus (15 points)
          if (currentUser.university && otherUser.university && currentUser.university === otherUser.university) {
            score += 15;
            reasons.push('Same university');
          }

          // Major bonus (10 points)
          if (currentUser.major && otherUser.major && currentUser.major === otherUser.major) {
            score += 10;
            reasons.push('Same major');
          }

          // Batch bonus (5 points)
          if (currentUser.batch && otherUser.batch && currentUser.batch === otherUser.batch) {
            score += 5;
            reasons.push('Same batch');
          }

          // Verification bonus (5 points)
          if (otherUser.is_verified) {
            score += 5;
            reasons.push('Verified student');
          }

          // Ensure the profile object has all required fields
          const enrichedProfile = {
            ...otherUser,
            // Ensure these fields exist with fallbacks
            full_name: otherUser.full_name || otherUser.username || 'Anonymous User',
            username: otherUser.username || `user_${otherUser.id.slice(0, 8)}`,
            avatar_url: otherUser.avatar_url || '',
            bio: otherUser.bio || '',
            university: otherUser.university || 'Not specified',
            major: otherUser.major || 'Not specified',
            batch: otherUser.batch || 'Not specified',
            skills: otherUser.skills || [],
            interests: otherUser.interests || [],
            clubs: otherUser.clubs || [],
            github_url: otherUser.github_url || '',
            linkedin_url: otherUser.linkedin_url || '',
            instagram_url: otherUser.instagram_url || '',
            blog_url: otherUser.blog_url || '',
            status: otherUser.status || 'active',
            profile_views: otherUser.profile_views || 0,
            badges: otherUser.badges || [],
            last_active_at: otherUser.last_active_at || new Date().toISOString(),
            relationship_status: otherUser.relationship_status || 'single',
            is_verified: otherUser.is_verified || false,
            created_at: otherUser.created_at || new Date().toISOString()
          };

          return {
            id: `match-${otherUser.id}`,
            matched_user_id: otherUser.id,
            match_score: Math.min(score, 100),
            match_reason: reasons.join(', ') || 'Good potential match',
            match_type: 'basic',
            profile: enrichedProfile
          };
        })
        .filter(match => match.match_score >= 10) // Lower threshold to show more matches
        .sort((a, b) => b.match_score - a.match_score)
        .slice(0, 15); // Top 15 matches

      console.log(`Generated ${basicMatches.length} basic matches`);
      console.log('Sample match:', basicMatches[0]);

      if (basicMatches.length === 0) {
        toast({
          title: "No Matches Found",
          description: "Try adjusting your filters or complete your profile with more skills and interests.",
          variant: "destructive"
        });
        return;
      }

      // Update local state with matches
      setMatches(basicMatches);
      
      // Show success message
      toast({
        title: "Basic Matches Generated!",
        description: `Found ${basicMatches.length} potential matches using simplified algorithm.`,
      });

    } catch (error) {
      console.error('Error in generateBasicMatches:', error);
      toast({
        title: "Error",
        description: "Failed to generate basic matches. Please try again.",
        variant: "destructive"
      });
    } finally {
      // Always clear the loading state
      setGeneratingMatches(false);
    }
  };

  const sendConnectionRequest = async (receiverId: string) => {
    if (!user) return;

    try {
      // Check if request already exists
      const { data: existingRequest } = await supabase
        .from('connection_requests')
        .select('id, status')
        .eq('sender_id', user.id)
        .eq('receiver_id', receiverId)
        .single();

      if (existingRequest) {
        if (existingRequest.status === 'pending') {
          toast({
            title: "Request Already Sent",
            description: "Your connection request is pending approval"
          });
          return;
        } else if (existingRequest.status === 'accepted') {
          toast({
            title: "Already Connected",
            description: "You're already connected with this user"
          });
          return;
        }
      }

      // Check if already connected
      const { data: connection } = await supabase
        .from('followers')
        .select('id')
        .eq('follower_id', user.id)
        .eq('following_id', receiverId)
        .single();

      if (connection) {
        toast({
          title: "Already Connected",
          description: "You're already connected with this user"
        });
        return;
      }

      // Create connection request
      const { error: requestError } = await supabase
        .from('connection_requests')
        .insert({ 
          sender_id: user.id, 
          receiver_id: receiverId,
          status: 'pending'
        });

      if (requestError) throw requestError;

      // Get current user's profile for notification
      const { data: currentUserProfile } = await supabase
        .from('profiles')
        .select('full_name, username')
        .eq('id', user.id)
        .single();

      const senderName = currentUserProfile?.full_name || currentUserProfile?.username || 'Someone';

      // Create notification for the receiving user
      const { error: notificationError } = await supabase
        .rpc('create_notification', {
          p_user_id: receiverId,
          p_type: 'follow',
          p_title: 'New Connection Request',
          p_message: `${senderName} wants to connect with you`,
          p_related_user_id: user.id
        });

      if (notificationError) {
        console.error('Failed to create notification:', notificationError);
      }

      toast({
        title: "Request Sent",
        description: "Connection request sent successfully!"
      });

      fetchConnectionStatus();
    } catch (error) {
      console.error('Connection request error:', error);
      toast({
        title: "Error",
        description: "Failed to send connection request. Please try again.",
        variant: "destructive"
      });
    }
  };

  const acceptConnectionRequest = async (requestId: string) => {
    try {
      const { data, error } = await supabase
        .rpc('accept_connection_request', { request_id: requestId });

      if (error) throw error;

      if (data) {
        // Get the connection request details to notify the sender
        const { data: requestData } = await supabase
          .from('connection_requests')
          .select('sender_id, receiver_id')
          .eq('id', requestId)
          .single();

        if (requestData) {
          // Create notification for the sender that their request was accepted
          try {
            const { data: currentUserProfile } = await supabase
              .from('profiles')
              .select('full_name, username')
              .eq('id', user?.id)
              .single();

            const accepterName = currentUserProfile?.full_name || currentUserProfile?.username || 'Someone';

            // Try RPC first, then direct insert
            const { error: notificationError } = await supabase
              .rpc('create_notification', {
                p_user_id: requestData.sender_id,
                p_type: 'connection_accepted',
                p_title: 'Connection Accepted!',
                p_message: `${accepterName} accepted your connection request`,
                p_related_user_id: user?.id
              });

            if (notificationError) {
              console.error('Failed to create connection accepted notification:', notificationError);
              // Try direct insert
              await supabase
                .from('notifications')
                .insert({
                  user_id: requestData.sender_id,
                  type: 'connection_accepted',
                  title: 'Connection Accepted!',
                  message: `${accepterName} accepted your connection request`,
                  related_user_id: user?.id
                });
            }
          } catch (notificationErr) {
            console.error('Connection accepted notification creation error:', notificationErr);
          }
        }

        toast({
          title: "Connection Accepted",
          description: "You are now connected!"
        });
        fetchConnectionStatus();
      } else {
        toast({
          title: "Error",
          description: "Failed to accept connection request",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Accept request error:', error);
      toast({
        title: "Error",
        description: "Failed to accept connection request",
        variant: "destructive"
      });
    }
  };

  const rejectConnectionRequest = async (requestId: string) => {
    try {
      const { error } = await supabase
        .from('connection_requests')
        .update({ status: 'rejected' })
        .eq('id', requestId);

      if (error) throw error;

      toast({
        title: "Request Rejected",
        description: "Connection request rejected"
      });
      fetchConnectionStatus();
    } catch (error) {
      console.error('Reject request error:', error);
      toast({
        title: "Error",
        description: "Failed to reject connection request",
        variant: "destructive"
      });
    }
  };

  const getConnectionStatus = (userId: string) => {
    // Check if already connected
    if (connectedUsers.includes(userId)) {
      return 'connected';
    }
    
    // Check if request exists
    const sentRequest = connectionRequests.find(
      req => req.sender_id === user?.id && req.receiver_id === userId && req.status === 'pending'
    );
    if (sentRequest) return 'pending';
    
    const receivedRequest = connectionRequests.find(
      req => req.receiver_id === user?.id && req.sender_id === userId && req.status === 'pending'
    );
    if (receivedRequest) return 'received';
    
    // Check for accepted requests (both sent and received)
    const acceptedSentRequest = connectionRequests.find(
      req => req.sender_id === user?.id && req.receiver_id === userId && req.status === 'accepted'
    );
    if (acceptedSentRequest) return 'connected';
    
    const acceptedReceivedRequest = connectionRequests.find(
      req => req.receiver_id === user?.id && req.sender_id === userId && req.status === 'accepted'
    );
    if (acceptedReceivedRequest) return 'connected';
    
    return 'none';
  };

  // Advanced filtering with ML-based scoring
  const applyAdvancedFilters = useMemo(() => {
    return (profiles: UserProfile[]): ScoredProfile[] => {
      if (!profiles || profiles.length === 0) return [];
      
      let filteredProfiles = [...profiles];

      // Apply basic filters first (university, major, batch)
      filteredProfiles = filteredProfiles.filter(profile => {
        // University filter
        if (filters.university && filters.university !== 'any_university') {
          if (profile.university !== filters.university) {
            return false;
          }
        }
        
        // Major filter
        if (filters.major && filters.major !== 'any_major') {
          if (profile.major !== filters.major) {
            return false;
          }
        }
        
        // Batch filter
        if (filters.batch && filters.batch !== 'any_batch') {
          if (profile.batch !== filters.batch) {
            return false;
          }
        }
        
        return true;
      });

      // Text search with fuzzy matching
      if (filters.query.trim()) {
        try {
          const textSearchResults = advancedSearchEngine.textSearch(filteredProfiles as any, filters.query, filters.fuzzyThreshold);
          filteredProfiles = textSearchResults as any;
        } catch (error) {
          console.warn('Fuzzy search failed, falling back to basic search:', error);
          // Fallback to basic text search
          const query = filters.query.toLowerCase();
          filteredProfiles = filteredProfiles.filter(profile => 
            profile.full_name?.toLowerCase().includes(query) ||
            profile.username?.toLowerCase().includes(query) ||
            profile.bio?.toLowerCase().includes(query) ||
            profile.skills?.some(skill => skill.toLowerCase().includes(query)) ||
            profile.interests?.some(interest => interest.toLowerCase().includes(query))
          );
        }
      }

      // Skills filter
      if (filters.skills.length > 0) {
        filteredProfiles = filteredProfiles.filter(profile => {
          if (!profile.skills || profile.skills.length === 0) {
            return false;
          }
          
          // Check if profile has at least one of the required skills
          const hasMatchingSkill = filters.skills.some(requiredSkill => 
            profile.skills.some(profileSkill => 
              profileSkill.toLowerCase().includes(requiredSkill.toLowerCase()) ||
              requiredSkill.toLowerCase().includes(profileSkill.toLowerCase())
            )
          );
          
          return hasMatchingSkill;
        });
      }

      // Interests filter
      if (filters.interests.length > 0) {
        filteredProfiles = filteredProfiles.filter(profile => {
          if (!profile.interests || profile.interests.length === 0) {
            return false;
          }
          
          // Check if profile has at least one of the required interests
          const hasMatchingInterest = filters.interests.some(requiredInterest => 
            profile.interests.some(profileInterest => 
              profileInterest.toLowerCase().includes(requiredInterest.toLowerCase()) ||
              requiredInterest.toLowerCase().includes(profileInterest.toLowerCase())
            )
          );
          
          return hasMatchingInterest;
        });
      }

      // Calculate relevance scores for all profiles
      const scoredResults = filteredProfiles.map(profile => {
        try {
          return advancedSearchEngine.calculateRelevanceScore(profile as any, filters, user as any);
        } catch (error) {
          console.warn('Scoring failed for profile:', profile.id, error);
          // Fallback scoring
          return {
            ...profile,
            relevanceScore: 50, // Default neutral score
            matchBreakdown: {
              skillsMatch: 50,
              interestsMatch: 50,
              demographicMatch: 50,
              activityScore: 50,
              verificationBonus: profile.is_verified ? 10 : 0,
              totalScore: 50
            },
            matchReasons: ['Basic compatibility']
          } as ScoredProfile;
        }
      });

      // Filter by minimum match score
      const filteredScored = scoredResults.filter(profile => 
        profile.relevanceScore >= filters.minMatchScore
      );

      // Sort by relevance score (descending)
      return filteredScored.sort((a, b) => b.relevanceScore - a.relevanceScore);
    };
  }, [filters, user]);

  // Unified filter function that works for both modes
  const applyFilters = (profiles: UserProfile[], includeMatches = false) => {
    // Always apply advanced filtering for better results
    const scored = applyAdvancedFilters(profiles as any);
    setScoredProfiles(scored as any);
    
    // Return the filtered profiles
    return (scored as any).map((sp: any) => sp as UserProfile);
  };



  // Define filteredMatches early to avoid scope issues
  const filteredMatches = useMemo(() => {
    console.log(`🔍 Smart Matches: Starting with ${matches.length} matches, search query: "${filters.query}"`);
    
    return matches.filter(match => {
      if (!match.profile) return false;

      // Normalize match score to 0-100 range and filter
      const normalizedScore = Math.min(Math.max(match.match_score || 0, 0), 100);
      
      // Apply minimum match score filter
      if (filters.minMatchScore > 0 && normalizedScore < filters.minMatchScore) {
        return false;
      }
      
      // Update the match score if it was inflated
      if (match.match_score !== normalizedScore) {
        match.match_score = normalizedScore;
      }

      // Apply the same filters as Explore All tab
      const profile = match.profile;
      
      // University filter
      if (filters.university && filters.university !== 'any_university') {
        if (profile.university !== filters.university) return false;
      }
      
      // Major filter
      if (filters.major && filters.major !== 'any_major') {
        if (profile.major !== filters.major) return false;
      }
      
      // Batch filter
      if (filters.batch && filters.batch !== 'any_batch') {
        if (profile.batch !== filters.batch) return false;
      }

      // Skills filter
      if (filters.skills.length > 0) {
        if (!profile.skills || profile.skills.length === 0) return false;
        
        const hasMatchingSkill = filters.skills.some(requiredSkill => 
          profile.skills.some(profileSkill => 
            profileSkill.toLowerCase().includes(requiredSkill.toLowerCase()) ||
            requiredSkill.toLowerCase().includes(profileSkill.toLowerCase())
          )
        );
        
        if (!hasMatchingSkill) return false;
      }

      // Interests filter
      if (filters.interests.length > 0) {
        if (!profile.interests || profile.interests.length === 0) return false;
        
        const hasMatchingInterest = filters.interests.some(requiredInterest => 
          profile.interests.some(profileInterest => 
            profileInterest.toLowerCase().includes(requiredInterest.toLowerCase()) ||
            requiredInterest.toLowerCase().includes(profileInterest.toLowerCase())
          )
        );
        
        if (!hasMatchingInterest) return false;
      }

      // Text search filter
      if (filters.query && filters.query.trim()) {
        const query = filters.query.toLowerCase().trim();
        console.log(`🔍 Smart Matches: Searching for "${query}" in profile:`, profile.full_name);
        
        const matchesText = 
          profile.full_name?.toLowerCase().includes(query) ||
          profile.username?.toLowerCase().includes(query) ||
          profile.bio?.toLowerCase().includes(query) ||
          profile.skills?.some(skill => skill.toLowerCase().includes(query)) ||
          profile.interests?.some(interest => interest.toLowerCase().includes(query));
        
        if (!matchesText) {
          console.log(`❌ Profile "${profile.full_name}" did not match search query "${query}"`);
          return false;
        } else {
          console.log(`✅ Profile "${profile.full_name}" matched search query "${query}"`);
        }
      }

      return true;
    });
    
    console.log(`🔍 Smart Matches: After filtering, ${filteredMatches.length} matches remain`);
    return filteredMatches;
  }, [matches, filters]);

  // If no filtered matches but we have matches, show all matches with a warning
  if (filteredMatches.length === 0 && matches.length > 0) {
    console.log('⚠️ No matches passed strict filtering, showing all matches instead');
  }

  // Use filtered matches if available, otherwise fall back to all matches
  // BUT: If there's a search query, prioritize filtered results even if empty
  const displayMatches = (filters.query && filters.query.trim()) 
    ? filteredMatches  // Always show filtered results when searching
    : (filteredMatches.length > 0 ? filteredMatches : matches); // Fallback logic for non-search cases
  
  console.log(`🔍 Final displayMatches: ${displayMatches.length} matches (filtered: ${filteredMatches.length}, total: ${matches.length}, search: "${filters.query}")`);

  // Reactive filtered users that updates when filters change
  const filteredUsers = useMemo(() => {
    console.log('🔍 filteredUsers useMemo triggered:', { allUsersLength: allUsers.length, filters });
    
    if (allUsers.length === 0) {
      console.log('⚠️ filteredUsers: No allUsers available');
      return [];
    }
    
    // For Explore All tab, apply only basic filters (university, major, batch, gender)
    // Skills and interests filters are only applied in Smart Matches tab
    console.log('🔍 Applying basic filters to Explore All tab:', {
      university: filters.university,
      major: filters.major,
      batch: filters.batch,
      gender: filters.gender
    });
    
    let filtered = allUsers;
    console.log(`🔍 Starting with ${filtered.length} users`);
    
    // Apply university filter
    if (filters.university && filters.university !== 'any_university') {
      filtered = filtered.filter(user => user.university === filters.university);
      console.log(`🔧 After university filter: ${filtered.length} users`);
    }
    
    // Apply major filter
    if (filters.major && filters.major !== 'any_major') {
      filtered = filtered.filter(user => user.major === filters.major);
      console.log(`🔧 After major filter: ${filtered.length} users`);
    }
    
    // Apply batch filter
    if (filters.batch && filters.batch !== 'any_batch') {
      filtered = filtered.filter(user => user.batch === filters.batch);
      console.log(`🔧 After batch filter: ${filtered.length} users`);
    }
    
    // Apply gender filter
    if (filters.gender && filters.gender !== 'any_gender') {
      filtered = filtered.filter(user => user.gender === filters.gender);
      console.log(`🔧 After gender filter: ${filtered.length} users`);
    }
    
    // Apply search query filter (name and username search)
    if (filters.query && filters.query.trim()) {
      const query = filters.query.toLowerCase().trim();
      console.log(`🔍 Explore All: Searching for "${query}"`);
      
      filtered = filtered.filter(user => {
        const fullName = (user.full_name || '').toLowerCase();
        const username = (user.username || '').toLowerCase();
        const bio = (user.bio || '').toLowerCase();
        
        const matches = fullName.includes(query) || 
                       username.includes(query) || 
                       bio.includes(query);
        
        if (matches) {
          console.log(`✅ Explore All: "${user.full_name}" matched search query "${query}"`);
        }
        
        return matches;
      });
      console.log(`🔧 After search query filter: ${filtered.length} users`);
    }
    
    // Note: Skills and interests filters are NOT applied to Explore All tab
    // They are only applied in Smart Matches tab for more targeted results
    
    console.log(`✅ Final Explore All users: ${filtered.length} out of ${allUsers.length}`);
    return filtered;
  }, [allUsers, filters]);

  const renderUserCard = (profile: UserProfile | ScoredProfile, match?: Match) => {
    // Validate profile data
    if (!profile || !profile.id) {
      console.error('Invalid profile in renderUserCard:', profile);
      return (
        <Card className="border-destructive/20">
          <CardContent className="p-4 text-center">
            <div className="text-destructive text-sm">Invalid Profile Data</div>
          </CardContent>
        </Card>
      );
    }

    const receivedRequest = connectionRequests.find(
      req => req.receiver_id === user?.id && req.sender_id === profile.id && req.status === 'pending'
    );

    // Check if this is a scored profile (has relevanceScore)
    const isScored = 'relevanceScore' in profile;
    
    // Always show enhanced cards with ML scoring when available
    if (isScored) {
      return (
        <EnhancedProfileCard
          key={profile.id}
          profile={profile as ScoredProfile}
          connectionStatus={getConnectionStatus(profile.id)}
          onConnect={sendConnectionRequest}
          onAccept={acceptConnectionRequest}
          onReject={rejectConnectionRequest}
          requestId={receivedRequest?.id}
          showMLScoring={isAdvancedSearch}
          className="animate-fade-up"
          searchQuery={filters.query}
        />
      );
    }

    // Fallback to basic card
    return (
      <SmartUserCard
        key={profile.id}
        profile={profile as UserProfile}
        match={match}
        connectionStatus={getConnectionStatus(profile.id)}
        onConnect={sendConnectionRequest}
        onAccept={acceptConnectionRequest}
        onReject={rejectConnectionRequest}
        requestId={receivedRequest?.id}
        className="animate-fade-up"
        searchQuery={filters.query}
      />
    );
  };

  // Monitor matches changes for debugging
  useEffect(() => {
    console.log('🔍 Matches state changed:', {
      count: matches.length,
      sample: matches.slice(0, 2).map(m => ({
        id: m.id,
        name: m.profile?.full_name,
        score: m.match_score,
        type: m.match_type,
        profileId: m.profile?.id,
        profileValid: !!m.profile && !!m.profile.id
      }))
    });
  }, [matches]);

  // Monitor filteredMatches changes for debugging
  useEffect(() => {
    console.log('🔍 FilteredMatches state changed:', {
      count: filteredMatches.length,
      sample: filteredMatches.slice(0, 2).map(m => ({
        id: m.id,
        name: m.profile?.full_name,
        score: m.match_score,
        type: m.match_type,
        profileId: m.profile?.id,
        profileValid: !!m.profile && !!m.profile.id
      }))
    });
  }, [filteredMatches]);

  return (
    <Layout>
      <div className="min-h-screen max-w-full overflow-hidden discover-page">
        <div className="container max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 sm:space-y-8">
          {/* Header Section */}
          <div className="text-center space-y-2">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold bg-gradient-primary bg-clip-text text-transparent page-title">
              Discover Amazing People
            </h1>
            <p className="text-muted-foreground text-sm sm:text-base lg:text-lg max-w-2xl mx-auto page-description">
              Find like-minded people, expand your network, and build meaningful connections
            </p>
          </div>

          {/* Main Layout */}
          <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 max-w-full">
            {/* Modern Search Interface */}
            <aside className="lg:w-80 lg:max-w-80 flex-shrink-0 order-1 lg:order-1">
              <div className="lg:sticky lg:top-6">
                <ModernSearchInterface
                  filters={filters}
                  onFiltersChange={handleFiltersChange}
                  universities={universities}
                  majors={majors}
                  batches={batches}
                  availableSkills={availableSkills}
                  availableInterests={availableInterests}
                  resultCount={filteredUsers.length}
                  isLoading={loading}
                />
              </div>
            </aside>

            {/* Main Content */}
            <div className="flex-1 min-w-0 order-2 lg:order-2 max-w-full overflow-hidden">
              <main className="w-full">
                <Tabs defaultValue="explore" className="w-full">
              <TabsList className="grid w-full grid-cols-3 mb-6 h-auto p-1">
                <TabsTrigger value="matches" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm py-2 px-2 sm:px-3 tab-label">
                  <Sparkles className="h-3 w-3 sm:h-4 sm:w-4" />
                  <span className="hidden xs:inline">Smart </span>Matches
                  {displayMatches.length > 0 && (
                    <span className="bg-primary text-primary-foreground text-xs px-1.5 py-0.5 rounded-full hidden sm:inline">
                      {displayMatches.length}
                    </span>
                  )}
                </TabsTrigger>
                <TabsTrigger value="explore" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm py-2 px-2 sm:px-3 tab-label">
                  <Users className="h-3 w-3 sm:h-4 sm:w-4" />
                  <span className="hidden xs:inline">Explore </span>All
                  {filteredUsers.length > 0 && (
                    <span className="bg-primary text-primary-foreground text-xs px-1.5 py-0.5 rounded-full hidden sm:inline">
                      {filteredUsers.length}
                    </span>
                  )}
                </TabsTrigger>
                <TabsTrigger value="team-builder" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm py-2 px-2 sm:px-3 tab-label">
                  <Trophy className="h-3 w-3 sm:h-4 sm:w-4" />
                  <span className="hidden xs:inline">Team </span>Builder
                </TabsTrigger>
              </TabsList>

              <TabsContent value="matches" className="space-y-6">
                <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
                  <div className="flex items-center gap-4">
                    <Button
                      onClick={() => generateSmartMatches()}
                      disabled={generatingMatches}
                      className="gap-2 bg-gradient-to-r from-primary to-primary/70 hover:from-primary/80 hover:to-primary/60 text-primary-foreground shadow-lg hover:shadow-xl transition-all duration-300"
                    >
                      {generatingMatches ? (
                        <>
                          <RefreshCw className="h-4 w-4 animate-spin" />
                          <span className="hidden sm:inline">Generating Smart Matches...</span>
                          <span className="sm:hidden">Generating...</span>
                        </>
                      ) : (
                        <>
                          <Zap className="h-4 w-4" />
                          <span className="hidden sm:inline">Generate Smart Matches</span>
                          <span className="sm:hidden">Generate</span>
                        </>
                      )}
                    </Button>
                    
                    {displayMatches.length > 0 && (
                      <div className="flex items-center gap-2 text-sm">
                        <Sparkles className="h-4 w-4 text-warning" />
                        <span className="text-primary font-medium">
                          {displayMatches.length} perfect match{displayMatches.length !== 1 ? 'es' : ''} found
                        </span>
                        {filters.query && filters.query.trim() && (
                          <span className="text-xs text-muted-foreground bg-muted/50 px-2 py-1 rounded-full">
                            🔍 Filtered by: "{filters.query}"
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                                      <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <TrendingUp className="h-3 w-3" />
                        Sorted by match score
                      </div>
                      <div className="text-xs text-muted-foreground bg-primary/10 px-3 py-1 rounded-full border border-primary/20">
                        🎯 Advanced filters (skills, interests, match score)
                      </div>
                      {filters.query && (
                        <div className="text-xs text-primary bg-primary/10 px-3 py-1 rounded-full border border-primary/20">
                          🔍 Searching: "{filters.query}"
                        </div>
                      )}
                    </div>
                </div>

                {loading ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
                    {[...Array(6)].map((_, i) => (
                      <div key={i} className="flex justify-center">
                        <Card className="animate-pulse h-full w-full max-w-sm">
                          <CardContent className="p-4 sm:p-6">
                            <div className="h-20 sm:h-24 bg-gradient-secondary rounded-t-lg mb-4" />
                            <div className="flex items-start space-x-3 sm:space-x-4">
                              <div className="h-12 w-12 sm:h-16 sm:w-16 bg-muted rounded-full flex-shrink-0" />
                              <div className="flex-1 space-y-2 min-w-0">
                                <div className="h-3 sm:h-4 bg-muted rounded w-3/4" />
                                <div className="h-3 bg-muted rounded w-1/2" />
                                <div className="h-3 bg-muted rounded w-full" />
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </div>
                    ))}
                  </div>
                ) : displayMatches.length > 0 ? (
                  <div className="space-y-6">
                    {/* Results Header */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <Sparkles className="h-5 w-5 text-warning" />
                        <span className="font-semibold text-lg">
                          {displayMatches.length} Smart Matches
                        </span>
                        <Zap className="h-4 w-4 text-primary animate-pulse" />
                      </div>
                      <div className="text-sm text-muted-foreground">
                        Sorted by match score
                      </div>
                    </div>

                    {/* Debug Info */}
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-800">
                      <div className="font-semibold mb-2">🔍 Debug Info:</div>
                      <div>Total matches: {matches.length}</div>
                      <div>Filtered matches: {filteredMatches.length}</div>
                      <div>Display matches: {displayMatches.length}</div>
                      <div>First match profile: {displayMatches[0]?.profile?.full_name || 'No name'}</div>
                      <div>First match score: {displayMatches[0]?.match_score || 'No score'}</div>
                    </div>

                    {/* Cards Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                      {displayMatches.map((match, index) => {
                        // Ensure profile exists and has required data
                        if (!match.profile || !match.profile.id) {
                          console.error('Invalid match data:', match);
                          return null;
                        }

                        return (
                          <div 
                            key={match.profile.id} 
                            className="transform transition-all duration-300 hover:scale-105 hover:shadow-xl"
                            style={{
                              animationDelay: `${index * 0.1}s`,
                              animation: 'fadeInUp 0.6s ease-out forwards'
                            }}
                          >
                            {renderUserCard(match.profile, match)}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : matches.length === 0 ? (
                  <Card className="border-dashed border-2 bg-gradient-to-br from-primary/10 to-primary/5">
                    <CardContent className="p-12 text-center">
                      <div className="bg-gradient-to-r from-primary to-primary/70 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
                        <Sparkles className="h-10 w-10 text-primary-foreground" />
                      </div>
                      <h3 className="text-2xl font-bold mb-3 bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
                        Ready to Find Your Perfect Matches?
                      </h3>
                      <p className="text-muted-foreground mb-8 max-w-md mx-auto text-lg">
                        Our AI will analyze your profile and find students with similar interests, 
                        skills, and goals. Start building meaningful connections today!
                      </p>
                      <div className="flex flex-col sm:flex-row gap-4 justify-center">
                        <Button 
                          onClick={() => generateSmartMatches()} 
                          disabled={generatingMatches}
                          size="lg"
                          className="gap-3 bg-gradient-to-r from-primary to-primary/70 hover:from-primary/80 hover:to-primary/60 text-primary-foreground shadow-lg hover:shadow-xl transition-all duration-300"
                        >
                          {generatingMatches ? (
                            <>
                              <RefreshCw className="h-5 w-5 animate-spin" />
                              <span>Generating Smart Matches...</span>
                            </>
                          ) : (
                            <>
                              <Zap className="h-5 w-5" />
                              <span>Generate Smart Matches</span>
                            </>
                          )}
                        </Button>
                        <Button 
                          variant="outline"
                          size="lg"
                          onClick={() => window.location.href = '/profile'}
                          className="gap-2 border-primary/20 text-primary hover:bg-primary/10"
                        >
                          <Users className="h-5 w-5" />
                          <span>Complete Your Profile</span>
                        </Button>
                      </div>
                      <div className="mt-6 text-sm text-muted-foreground">
                        <p>💡 Tip: Complete your profile with skills and interests for better matches!</p>
                      </div>
                    </CardContent>
                  </Card>
                ) : filteredMatches.length === 0 && filters.query && filters.query.trim() ? (
                  <Card>
                    <CardContent className="p-8 text-center">
                      <Search className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                      <h3 className="text-lg font-semibold mb-2">No Search Results Found</h3>
                      <p className="text-muted-foreground mb-4">
                        No profiles match your search query "{filters.query}"
                      </p>
                      <Button variant="outline" onClick={() => handleFiltersChange({ ...filters, query: '' })}>
                        Clear Search
                      </Button>
                    </CardContent>
                  </Card>
                ) : (
                  <Card>
                    <CardContent className="p-8 text-center">
                      <Search className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                      <h3 className="text-lg font-semibold mb-2">No Matches Found</h3>
                      <p className="text-muted-foreground">
                        Try adjusting your filters to find more matches
                      </p>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>

              <TabsContent value="explore" className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="text-sm text-muted-foreground">
                    {filteredUsers.length} user{filteredUsers.length !== 1 ? 's' : ''} found
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        fetchAllUsers(true);
                      }}
                      className="gap-2 text-xs"
                    >
                      <RefreshCw className="h-3 w-3" />
                      Refresh
                    </Button>
                    {filters.query && (
                      <div className="text-xs text-primary bg-primary/10 px-3 py-1 rounded-full border border-primary/20">
                        🔍 Search: "{filters.query}"
                      </div>
                    )}
                    <div className="text-xs text-muted-foreground bg-muted/50 px-3 py-1 rounded-full">
                      💡 Basic filters only (university, major, batch)
                    </div>
                  </div>
                </div>

                {loadingExplore ? (
                  <div className="space-y-6">
                    <div className="text-center">
                      <div className="inline-flex items-center justify-center p-4 bg-primary/10 rounded-full mb-4">
                        <RefreshCw className="h-8 w-8 text-primary animate-spin" />
                      </div>
                      <h3 className="text-lg font-semibold mb-2">Loading Students...</h3>
                      <p className="text-muted-foreground">Fetching student profiles for you</p>
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
                      {[...Array(6)].map((_, i) => (
                        <div key={i} className="flex justify-center">
                          <Card className="animate-pulse h-full w-full max-w-sm">
                            <CardContent className="p-4 sm:p-6">
                              <div className="h-20 sm:h-24 bg-gradient-secondary rounded-t-lg mb-4" />
                              <div className="flex items-start space-x-3 sm:space-x-4">
                                <div className="h-12 w-12 sm:h-16 sm:w-16 bg-muted rounded-full flex-shrink-0" />
                                <div className="flex-1 space-y-2 min-w-0">
                                  <div className="h-3 sm:h-4 bg-muted rounded w-3/4" />
                                  <div className="h-3 bg-muted rounded w-1/2" />
                                  <div className="h-3 bg-muted rounded w-full" />
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : filteredUsers.length > 0 ? (
                  <div className="space-y-6">
                    {/* Results Header */}
                    <div className="flex items-center justify-between results-header">
                      <div className="flex items-center space-x-2">
                        <Users className="h-5 w-5 text-primary" />
                        <span className="font-semibold text-lg">
                          {filteredUsers.length} All Students
                        </span>
                        <Globe className="h-4 w-4 text-success" />
                        {allUsers.length > 0 && (
                          <div className="flex items-center ml-2">
                            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse mr-1"></div>
                            <span className="text-xs text-green-600">Live</span>
                          </div>
                        )}
                      </div>
                        <div className="text-sm text-muted-foreground">
                          <div className="flex items-center justify-between">
                            <span>Browse all students</span>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                fetchAllUsers(true);
                              }}
                              className="h-6 px-2 text-xs"
                            >
                              <RefreshCw className="h-3 w-3 mr-1" />
                              Refresh
                            </Button>
                          </div>
                        </div>
                    </div>

                    {/* Cards Grid - Enhanced Pinterest/Instagram Style */}
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8 card-grid">
                      {loadingExplore ? (
                        // Loading skeleton
                        Array.from({ length: 6 }).map((_, index) => (
                          <div key={index} className="animate-pulse loading-skeleton">
                            <Card className="h-80">
                              <CardContent className="p-6">
                                <div className="flex items-center space-x-4 mb-4">
                                  <div className="rounded-full bg-muted h-12 w-12"></div>
                                  <div className="space-y-2 flex-1">
                                    <div className="h-4 bg-muted rounded w-3/4"></div>
                                    <div className="h-3 bg-muted rounded w-1/2"></div>
                                  </div>
                                </div>
                                <div className="space-y-2">
                                  <div className="h-3 bg-muted rounded"></div>
                                  <div className="h-3 bg-muted rounded w-5/6"></div>
                                  <div className="h-3 bg-muted rounded w-4/6"></div>
                                </div>
                              </CardContent>
                            </Card>
                          </div>
                        ))
                      ) : (
                        filteredUsers.slice(0, currentStudentsPage * studentsPerPage).map((profile, index) => (
                          <div 
                            key={profile.id} 
                            className="transform transition-all duration-500 hover:scale-105 hover:shadow-2xl card-container"
                            style={{
                              animationDelay: `${index * 0.1}s`,
                              animation: 'fadeInUp 0.6s ease-out forwards'
                            }}
                          >
                            {renderUserCard(profile)}
                          </div>
                        ))
                      )}
                    </div>
                    
                    {/* Show more button if there are more users */}
                    {filteredUsers.length > currentStudentsPage * studentsPerPage && (
                      <div className="text-center mt-8">
                        <Button 
                          variant="outline" 
                          size="lg"
                          onClick={loadMoreStudents}
                        >
                          <Users className="h-4 w-4 mr-2" />
                          Load More Students ({filteredUsers.length - (currentStudentsPage * studentsPerPage)} more)
                        </Button>
                      </div>
                    )}
                  </div>
                ) : (
                  <Card className="border-dashed border-2">
                    <CardContent className="p-12 text-center">
                      <div className="inline-flex items-center justify-center p-4 bg-muted/50 rounded-full mb-6">
                        <Search className="h-12 w-12 text-muted-foreground" />
                      </div>
                      <h3 className="text-xl font-semibold mb-3">
                        {allUsers.length === 0 ? 'No Students Found' : 'No Matches Found'}
                      </h3>
                      <div className="text-muted-foreground space-y-3 max-w-md mx-auto">
                        {allUsers.length === 0 ? (
                          <>
                            <p>There are no other students in the platform yet.</p>
                            <p className="text-sm">Be the first to invite your friends and classmates to join!</p>
                          </>
                        ) : (
                          <>
                            <p>Try adjusting your search criteria to find more students.</p>
                            <div className="text-sm space-y-1">
                              <p>Suggestions:</p>
                              <ul className="text-left space-y-1">
                                <li>• Remove or modify skill filters</li>
                                <li>• Try different keywords</li>
                                <li>• Expand university or major filters</li>
                                <li>• Lower the minimum match score</li>
                              </ul>
                            </div>
                          </>
                        )}
                      </div>
                      <div className="flex gap-3 justify-center mt-6">
                        {allUsers.length > 0 && (
                          <Button
                            variant="outline"
                            onClick={() => {
                              handleFiltersChange({
                                query: '',
                                skills: [],
                                interests: [],
                                university: 'any_university',
                                major: 'any_major',
                                batch: 'any_batch',
                                gender: 'any_gender',
                                minMatchScore: 0,
                                fuzzyThreshold: 0.7,
                                semanticSearch: true,
                                useCollaborativeFiltering: true,
                                personalizedRanking: true
                              });
                              resetStudentsPagination();
                            }}
                          >
                            <RefreshCw className="h-4 w-4 mr-2" />
                            Clear Filters
                          </Button>
                        )}
                        <Button
                          onClick={() => window.location.href = '/profile'}
                          className="bg-gradient-to-r from-primary to-primary/70 hover:from-primary/80 hover:to-primary/60"
                        >
                          <Users className="h-4 w-4 mr-2" />
                          Complete Your Profile
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>

              <TabsContent value="team-builder" className="space-y-6">
                {/* Header with Create Team Button */}
                <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Trophy className="h-5 w-5 text-warning" />
                    <h2 className="text-xl font-semibold">Team Builder</h2>
                  </div>
                  
                  <div className="flex gap-2">
                    <Button 
                      variant="destructive" 
                      onClick={() => setShowDeleteConfirmation(true)}
                      className="gap-2"
                      disabled={teams.length === 0 && userTeams.length === 0}
                    >
                      <X className="h-4 w-4" />
                      Delete All Teams
                    </Button>
                    
                    <Dialog open={showCreateTeam} onOpenChange={setShowCreateTeam}>
                      <DialogTrigger asChild>
                        <Button className="gap-2 bg-gradient-primary hover:shadow-glow transition-all">
                          <Plus className="h-4 w-4" />
                          Create Team
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-2xl">
                        <DialogHeader>
                          <DialogTitle>Create New Team</DialogTitle>
                        </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <label className="text-sm font-medium">Team Name</label>
                          <Input
                            placeholder="Enter team name..."
                            value={newTeam.name}
                            onChange={(e) => setNewTeam({...newTeam, name: e.target.value})}
                          />
                        </div>
                        
                        <div>
                          <label className="text-sm font-medium">Description</label>
                          <Textarea
                            placeholder="Describe your project or goal..."
                            value={newTeam.description}
                            onChange={(e) => setNewTeam({...newTeam, description: e.target.value})}
                          />
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="text-sm font-medium">Project Type</label>
                            <Select 
                              value={newTeam.project_type} 
                              onValueChange={(value) => setNewTeam({...newTeam, project_type: value})}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="hackathon">Hackathon</SelectItem>
                                <SelectItem value="startup">Startup</SelectItem>
                                <SelectItem value="research">Research</SelectItem>
                                <SelectItem value="study_group">Study Group</SelectItem>
                                <SelectItem value="competition">Competition</SelectItem>
                                <SelectItem value="open_source">Open Source</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          
                          <div>
                            <label className="text-sm font-medium">Max Members</label>
                            <Select 
                              value={newTeam.max_members.toString()} 
                              onValueChange={(value) => setNewTeam({...newTeam, max_members: parseInt(value)})}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="3">3 members</SelectItem>
                                <SelectItem value="4">4 members</SelectItem>
                                <SelectItem value="5">5 members</SelectItem>
                                <SelectItem value="6">6 members</SelectItem>
                                <SelectItem value="8">8 members</SelectItem>
                                <SelectItem value="10">10 members</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        
                        <div>
                          <label className="text-sm font-medium">Skills Needed</label>
                          <div className="flex flex-wrap gap-2 mt-2">
                            {availableSkills.slice(0, 20).map(skill => (
                              <Badge
                                key={skill}
                                variant={newTeam.skills_needed.includes(skill) ? "default" : "outline"}
                                className="cursor-pointer"
                                onClick={() => {
                                  const skills = newTeam.skills_needed.includes(skill)
                                    ? newTeam.skills_needed.filter(s => s !== skill)
                                    : [...newTeam.skills_needed, skill];
                                  setNewTeam({...newTeam, skills_needed: skills});
                                }}
                              >
                                {skill}
                              </Badge>
                            ))}
                          </div>
                        </div>
                        
                        <div>
                          <label className="text-sm font-medium">Requirements</label>
                          <Textarea
                            placeholder="Any specific requirements or preferences..."
                            value={newTeam.requirements}
                            onChange={(e) => setNewTeam({...newTeam, requirements: e.target.value})}
                          />
                        </div>
                        
                        <div className="flex justify-end gap-2">
                          <Button variant="outline" onClick={() => setShowCreateTeam(false)}>
                            Cancel
                          </Button>
                          <Button onClick={createTeam} disabled={!newTeam.name.trim()}>
                            Create Team
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>

                  {/* Delete All Teams Confirmation Dialog */}
                  <Dialog open={showDeleteConfirmation} onOpenChange={setShowDeleteConfirmation}>
                    <DialogContent className="max-w-md">
                      <DialogHeader>
                        <DialogTitle className="text-destructive">⚠️ Delete All Teams</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4">
                        <p className="text-sm text-muted-foreground">
                          This action will permanently delete <strong>ALL</strong> teams, team members, and team applications. 
                          This action cannot be undone.
                        </p>
                        <div className="flex justify-end gap-2">
                          <Button 
                            variant="outline" 
                            onClick={() => setShowDeleteConfirmation(false)}
                          >
                            Cancel
                          </Button>
                          <Button 
                            variant="destructive" 
                            onClick={deleteAllTeams}
                            className="gap-2"
                          >
                            <X className="h-4 w-4" />
                            Delete All Teams
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                  </div>
                </div>

                {/* My Teams Section */}
                {userTeams.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold mb-4">My Teams</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {userTeams.map((teamMember) => (
                        <Card key={teamMember.id} className="border-primary/20">
                          <CardHeader className="pb-3">
                            <div className="flex items-center justify-between">
                              <CardTitle className="text-base">{teamMember.teams.name}</CardTitle>
                              <Badge variant={teamMember.role === 'leader' ? 'default' : 'outline'}>
                                {teamMember.role}
                              </Badge>
                            </div>
                            <CardDescription className="text-sm">
                              {teamMember.teams.description}
                            </CardDescription>
                          </CardHeader>
                          <CardContent className="pt-0">
                            <div className="space-y-2">
                              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Trophy className="h-3 w-3" />
                                {teamMember.teams.project_type}
                              </div>
                              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Users className="h-3 w-3" />
                                {teamMember.teams.current_members}/{teamMember.teams.max_members} members
                              </div>
                              {teamMember.teams.skills_needed.length > 0 && (
                                <div className="flex flex-wrap gap-1 mt-2">
                                  {teamMember.teams.skills_needed.slice(0, 3).map(skill => (
                                    <Badge key={skill} variant="outline" className="text-xs">
                                      {skill}
                                    </Badge>
                                  ))}
                                  {teamMember.teams.skills_needed.length > 3 && (
                                    <Badge variant="outline" className="text-xs">
                                      +{teamMember.teams.skills_needed.length - 3}
                                    </Badge>
                                  )}
                                </div>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </div>
                )}

                {/* Available Teams */}
                <div>
                  <h3 className="text-lg font-semibold mb-4">Looking for Teams</h3>
                  {loadingTeams ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {[...Array(6)].map((_, i) => (
                        <Card key={i} className="animate-pulse">
                          <CardContent className="p-4">
                            <div className="space-y-3">
                              <div className="h-4 bg-muted rounded w-3/4" />
                              <div className="h-3 bg-muted rounded w-full" />
                              <div className="h-3 bg-muted rounded w-1/2" />
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  ) : teams.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {teams.map((team) => (
                        <Card key={team.id} className="hover:shadow-elegant transition-shadow">
                          <CardHeader className="pb-3">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <CardTitle className="text-base">{team.name}</CardTitle>
                                <CardDescription className="text-sm mt-1">
                                  {team.description}
                                </CardDescription>
                              </div>
                              <Avatar className="h-8 w-8 ml-2">
                                <AvatarImage src={team.profiles?.avatar_url} />
                                <AvatarFallback>
                                  {team.profiles?.full_name?.[0] || team.profiles?.username?.[0] || 'T'}
                                </AvatarFallback>
                              </Avatar>
                            </div>
                          </CardHeader>
                          <CardContent className="pt-0">
                            <div className="space-y-3">
                              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                <div className="flex items-center gap-1">
                                  <Trophy className="h-3 w-3" />
                                  {team.project_type}
                                </div>
                                <div className="flex items-center gap-1">
                                  <Users className="h-3 w-3" />
                                  {team.current_members}/{team.max_members}
                                </div>
                              </div>
                              
                              {team.skills_needed.length > 0 && (
                                <div>
                                  <p className="text-sm font-medium mb-2">Skills Needed:</p>
                                  <div className="flex flex-wrap gap-1">
                                    {team.skills_needed.slice(0, 3).map(skill => (
                                      <Badge key={skill} variant="secondary" className="text-xs">
                                        {skill}
                                      </Badge>
                                    ))}
                                    {team.skills_needed.length > 3 && (
                                      <Badge variant="secondary" className="text-xs">
                                        +{team.skills_needed.length - 3} more
                                      </Badge>
                                    )}
                                  </div>
                                </div>
                              )}
                              
                              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                <Clock className="h-3 w-3" />
                                Created {new Date(team.created_at).toLocaleDateString()}
                              </div>
                              
                              {team.current_members < team.max_members && team.created_by !== user?.id && (
                                <Button 
                                  size="sm" 
                                  className="w-full"
                                  onClick={() => {
                                    // Simple application for now
                                    applyToTeam(team.id, `I'd like to join ${team.name}`, []);
                                  }}
                                >
                                  Apply to Join
                                </Button>
                              )}
                              
                              {team.current_members >= team.max_members && (
                                <Button size="sm" disabled className="w-full">
                                  Team Full
                                </Button>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <Card className="border-dashed border-2">
                      <CardContent className="p-8 text-center">
                        <div className="bg-gradient-primary w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                          <Trophy className="h-8 w-8 text-primary-foreground" />
                        </div>
                        <h3 className="text-xl font-semibold mb-2">No Teams Available</h3>
                        <p className="text-muted-foreground max-w-md mx-auto mb-6">
                          Be the first to create a team! Start building amazing projects and find talented collaborators.
                        </p>
                        <Button 
                          onClick={() => setShowCreateTeam(true)}
                          className="gap-2 bg-gradient-primary hover:shadow-glow transition-all"
                        >
                          <Plus className="h-4 w-4" />
                          Create First Team
                        </Button>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </TabsContent>
                </Tabs>
              </main>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};