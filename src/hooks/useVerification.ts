import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { useTrialStatus } from './useTrialStatus';

interface VerificationStatus {
  status: 'pending' | 'approved' | 'rejected' | null;
  verified: boolean;
  hasSubmitted: boolean;
  loading: boolean;
}

export const useVerification = () => {
  const { user } = useAuth();
  const { isTrialActive, needsVerification: trialNeedsVerification } = useTrialStatus();
  const [verification, setVerification] = useState<VerificationStatus>({
    status: null,
    verified: false,
    hasSubmitted: false,
    loading: true
  });

  useEffect(() => {
    if (user) {
      checkVerificationStatus();
    } else {
      setVerification({
        status: null,
        verified: false,
        hasSubmitted: false,
        loading: false
      });
    }
  }, [user]);

  const checkVerificationStatus = async () => {
    try {
      const { data, error } = await supabase
        .from('student_verifications')
        .select('status, verified, student_id_url')
        .eq('user_id', user?.id)
        .single();

      if (data) {
        setVerification({
          status: data.status,
          verified: data.verified,
          hasSubmitted: !!data.student_id_url,
          loading: false
        });
      } else if (error && error.code === 'PGRST116') {
        // No verification record found
        setVerification({
          status: null,
          verified: false,
          hasSubmitted: false,
          loading: false
        });
      } else {
        throw error;
      }
    } catch (error) {
      console.error('Error checking verification status:', error);
      setVerification({
        status: null,
        verified: false,
        hasSubmitted: false,
        loading: false
      });
    }
  };

  const isRestricted = () => {
    // If trial is active, allow full access
    if (isTrialActive) {
      return false;
    }
    // If trial expired, check verification
    return !verification.verified && verification.status !== 'approved';
  };

  const canPost = () => {
    // If trial is active, allow posting
    if (isTrialActive) {
      return true;
    }
    // If trial expired, check verification
    return verification.verified || verification.status === 'approved';
  };

  const canMessage = () => {
    // If trial is active, allow messaging
    if (isTrialActive) {
      return true;
    }
    // If trial expired, check verification
    return verification.verified || verification.status === 'approved';
  };

  const canJoinClubs = () => {
    // If trial is active, allow joining clubs
    if (isTrialActive) {
      return true;
    }
    // If trial expired, check verification
    return verification.verified || verification.status === 'approved';
  };

  const needsVerification = () => {
    // If trial is active, no verification needed
    if (isTrialActive) {
      return false;
    }
    // If trial expired, check if verification is needed
    return trialNeedsVerification && !verification.hasSubmitted && !verification.verified;
  };

  return {
    ...verification,
    isRestricted,
    canPost,
    canMessage,
    canJoinClubs,
    needsVerification,
    refresh: checkVerificationStatus
  };
};