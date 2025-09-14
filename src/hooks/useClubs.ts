import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export interface Club {
  id: string;
  name: string;
  description: string | null;
  college: string;
  type: 'Technical' | 'Cultural' | 'Sports' | 'Academic' | 'Social' | 'Professional' | 'Other';
  tags: string[] | null;
  logo_url: string | null;
  banner_url: string | null;
  website_url: string | null;
  instagram_url: string | null;
  linkedin_url: string | null;
  public_profile: boolean;
  join_policy: 'open' | 'approval' | 'invite_only';
  status: 'pending' | 'approved' | 'rejected';
  owner_id: string;
  approved_by: string | null;
  approved_at: string | null;
  rejection_reason: string | null;
  member_count: number;
  created_at: string;
  updated_at: string;
  allow_member_posts: boolean;
  allow_member_events: boolean;
  dm_permissions: string;
  theme_color: string | null;
  external_links: any;
}

export interface ClubMember {
  id: string;
  club_id: string;
  user_id: string;
  role: 'owner' | 'admin' | 'team_lead' | 'team_member' | 'general_member' | 'follower';
  joined_at: string;
  invited_by: string | null;
}

export interface ClubWithMembership extends Club {
  membership?: ClubMember;
}

export function useClubs() {
  const { user } = useAuth();
  const [clubs, setClubs] = useState<Club[]>([]);
  const [userClubs, setUserClubs] = useState<ClubMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch public clubs
  const fetchClubs = async () => {
    try {
      const { data, error } = await supabase
        .from('clubs')
        .select('*')
        .eq('status', 'approved')
        .eq('public_profile', true)
        .order('member_count', { ascending: false });

      if (error) throw error;
      setClubs(data || []);
    } catch (err) {
      console.error('Error fetching clubs:', err);
      setError('Failed to load clubs');
    }
  };

  // Fetch user's club memberships
  const fetchUserClubs = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('club_members')
        .select('*')
        .eq('user_id', user.id)
        .order('joined_at', { ascending: false });

      if (error) throw error;
      setUserClubs(data || []);
    } catch (err) {
      console.error('Error fetching user clubs:', err);
      setError('Failed to load your clubs');
    }
  };

  // Join a club
  const joinClub = async (clubId: string) => {
    if (!user) throw new Error('User not authenticated');

    try {
      const { data, error } = await supabase
        .from('club_members')
        .insert({
          club_id: clubId,
          user_id: user.id,
          role: 'general_member'
        })
        .select()
        .single();

      if (error) throw error;

      // Refresh user clubs
      await fetchUserClubs();
      
      return data;
    } catch (err) {
      console.error('Error joining club:', err);
      throw err;
    }
  };

  // Leave a club
  const leaveClub = async (clubId: string) => {
    if (!user) throw new Error('User not authenticated');

    try {
      const { error } = await supabase
        .from('club_members')
        .delete()
        .eq('club_id', clubId)
        .eq('user_id', user.id);

      if (error) throw error;

      // Refresh user clubs
      await fetchUserClubs();
    } catch (err) {
      console.error('Error leaving club:', err);
      throw err;
    }
  };

  // Get club by ID with membership info
  const getClubById = async (clubId: string): Promise<ClubWithMembership | null> => {
    try {
      const { data, error } = await supabase
        .from('clubs')
        .select('*')
        .eq('id', clubId)
        .single();

      if (error) throw error;

      let membership = null;
      if (user) {
        const { data: membershipData } = await supabase
          .from('club_members')
          .select('*')
          .eq('club_id', clubId)
          .eq('user_id', user.id)
          .single();

        membership = membershipData;
      }

      return { ...data, membership };
    } catch (err) {
      console.error('Error fetching club:', err);
      return null;
    }
  };

  // Check if user can access club
  const canAccessClub = (club: Club, membership?: ClubMember): boolean => {
    // Club owners can always access their clubs regardless of status
    if (user && club.owner_id === user.id) {
      return true;
    }

    // Public clubs are accessible to everyone when approved
    if (club.public_profile && club.status === 'approved') {
      return true;
    }

    // Private clubs require membership
    return !!membership;
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([
        fetchClubs(),
        fetchUserClubs()
      ]);
      setLoading(false);
    };

    loadData();
  }, [user]);

  return {
    clubs,
    userClubs,
    loading,
    error,
    joinClub,
    leaveClub,
    getClubById,
    canAccessClub,
    refetch: () => {
      fetchClubs();
      fetchUserClubs();
    }
  };
}