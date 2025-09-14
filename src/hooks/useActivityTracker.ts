import { useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useBadges } from '@/hooks/useBadges';

export const useActivityTracker = () => {
  const { user } = useAuth();
  const { checkAndAwardBadges } = useBadges();

  useEffect(() => {
    if (!user) return;

    // Update last_active_at when the user interacts with the app
    const updateActivity = async () => {
      try {
        await supabase
          .from('profiles')
          .update({ last_active_at: new Date().toISOString() })
          .eq('id', user.id);
      } catch (error) {
        // Silent error - don't spam console
      }
    };

    // Update activity on mount
    updateActivity();
    
    // Check for new badges on activity (delayed to prevent immediate spam)
    setTimeout(checkAndAwardBadges, 5000);

    // Reduced activity tracking - only on meaningful interactions
    const events = ['click', 'keydown'];
    let lastUpdate = Date.now();
    
    const handleActivity = () => {
      const now = Date.now();
      // Only update every 15 minutes to avoid database spam
      if (now - lastUpdate > 15 * 60 * 1000) {
        updateActivity();
        lastUpdate = now;
      }
    };

    events.forEach(event => {
      window.addEventListener(event, handleActivity, { passive: true });
    });

    // Clean up
    return () => {
      events.forEach(event => {
        window.removeEventListener(event, handleActivity);
      });
    };
  }, [user]);

  // Function to manually update profile views
  const incrementProfileView = async (profileId: string) => {
    if (!user || profileId === user.id) return; // Don't count own profile views

    try {
      await supabase.rpc('increment_profile_views', { profile_id: profileId });
      // Check for badge updates after profile view
      setTimeout(checkAndAwardBadges, 2000);
    } catch (error) {
      // Silent error - don't spam console
    }
  };

  // Function to award a badge
  const awardBadge = async (badgeName: string) => {
    if (!user) return;

    try {
      await supabase.rpc('award_badge', { 
        user_id: user.id, 
        badge_name: badgeName 
      });
    } catch (error) {
      // Silent error - don't spam console
    }
  };

  return {
    incrementProfileView,
    awardBadge
  };
};