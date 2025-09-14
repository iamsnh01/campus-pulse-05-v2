import { useState, useEffect } from 'react';
import { useAuth } from './useAuth';
import { supabase } from '@/integrations/supabase/client';

interface TrialStatus {
  isTrialActive: boolean;
  trialExpiresAt: Date | null;
  daysRemaining: number;
  isVerified: boolean;
  needsVerification: boolean;
  loading: boolean;
}

export const useTrialStatus = () => {
  const { user } = useAuth();
  const [trialStatus, setTrialStatus] = useState<TrialStatus>({
    isTrialActive: true,
    trialExpiresAt: null,
    daysRemaining: 0,
    isVerified: false,
    needsVerification: false,
    loading: true
  });

  useEffect(() => {
    if (user) {
      checkTrialStatus();
    } else {
      setTrialStatus({
        isTrialActive: false,
        trialExpiresAt: null,
        daysRemaining: 0,
        isVerified: false,
        needsVerification: false,
        loading: false
      });
    }
  }, [user]);

  const checkTrialStatus = async () => {
    try {
      console.log('🔍 Checking trial status for user:', user?.id);
      
      // Get user profile with trial and verification info
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('verified, trial_expires_at, created_at')
        .eq('id', user?.id)
        .single();

      if (profileError) {
        console.error('❌ Profile error:', profileError);
        throw profileError;
      }

      console.log('📋 Profile data:', profile);

      // Check verification status from student_verifications table
      const { data: verification } = await supabase
        .from('student_verifications')
        .select('status, verified')
        .eq('user_id', user?.id)
        .single();

      console.log('🔐 Verification data:', verification);

      const isVerified = profile?.verified || verification?.verified || verification?.status === 'approved';
      
      let isTrialActive = true;
      let daysRemaining = 30;
      let needsVerification = false;
      
      // Check if user is within 30-day trial period
      if (profile?.trial_expires_at) {
        const trialExpiry = new Date(profile.trial_expires_at);
        const now = new Date();
        const timeDiff = trialExpiry.getTime() - now.getTime();
        daysRemaining = Math.max(0, Math.ceil(timeDiff / (1000 * 60 * 60 * 24)));
        
        if (trialExpiry > now) {
          // Trial is active - give full access
          isTrialActive = true;
          needsVerification = false;
        } else {
          // Trial expired - require verification
          isTrialActive = false;
          needsVerification = !isVerified;
        }
      } else {
        // No trial set - give 30 days from now
        isTrialActive = true;
        needsVerification = false;
        daysRemaining = 30;
      }
      
      console.log('✅ Simplified trial status - allowing access:', {
        isTrialActive,
        daysRemaining,
        isVerified,
        needsVerification
      });
      
      setTrialStatus({
        isTrialActive,
        trialExpiresAt: profile?.trial_expires_at ? new Date(profile.trial_expires_at) : null,
        daysRemaining,
        isVerified,
        needsVerification,
        loading: false
      });
    } catch (error) {
      console.error('❌ Error checking trial status:', error);
      // On error, assume trial is active to prevent blocking access
      setTrialStatus({
        isTrialActive: true,
        trialExpiresAt: null,
        daysRemaining: 30,
        isVerified: false,
        needsVerification: false,
        loading: false
      });
    }
  };

  const refreshTrialStatus = () => {
    if (user) {
      checkTrialStatus();
    }
  };

  return {
    ...trialStatus,
    refreshTrialStatus
  };
};
