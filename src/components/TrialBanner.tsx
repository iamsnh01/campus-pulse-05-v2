import React from 'react';
import { useTrialStatus } from '@/hooks/useTrialStatus';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Clock, CheckCircle, AlertTriangle } from 'lucide-react';

export const TrialBanner: React.FC = () => {
  const { isTrialActive, daysRemaining, isVerified, needsVerification, loading } = useTrialStatus();

  if (loading) {
    return null;
  }

  // Don't show banner if user is verified
  if (isVerified) {
    return null;
  }

  // Show trial active banner
  if (isTrialActive) {
    return (
      <Alert className="mb-4 border-blue-200 bg-blue-50">
        <Clock className="h-4 w-4 text-blue-600" />
        <AlertDescription className="text-blue-800">
          <strong>30-Day Trial Active!</strong> You have {daysRemaining} days left to explore all features. 
          Complete student verification to continue after your trial ends.
        </AlertDescription>
      </Alert>
    );
  }

  // Show trial expired banner
  if (needsVerification) {
    return (
      <Alert className="mb-4 border-orange-200 bg-orange-50">
        <AlertTriangle className="h-4 w-4 text-orange-600" />
        <AlertDescription className="text-orange-800">
          <strong>Trial Expired!</strong> Please complete student verification to continue using the platform.
        </AlertDescription>
      </Alert>
    );
  }

  return null;
};
