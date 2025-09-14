import React from 'react';
import { useTrialStatus } from '@/hooks/useTrialStatus';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export const TrialDebug = () => {
  const trialStatus = useTrialStatus();

  return (
    <Card className="border-2 border-yellow-400 bg-yellow-50">
      <CardHeader>
        <CardTitle className="text-yellow-800">🐛 Trial Debug Info</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <strong>Loading:</strong> {trialStatus.loading ? 'Yes' : 'No'}
          </div>
          <div>
            <strong>Is Trial Active:</strong> {trialStatus.isTrialActive ? 'Yes' : 'No'}
          </div>
          <div>
            <strong>Days Remaining:</strong> {trialStatus.daysRemaining}
          </div>
          <div>
            <strong>Is Verified:</strong> {trialStatus.isVerified ? 'Yes' : 'No'}
          </div>
          <div>
            <strong>Needs Verification:</strong> {trialStatus.needsVerification ? 'Yes' : 'No'}
          </div>
          <div>
            <strong>Trial Expires:</strong> {trialStatus.trialExpiresAt ? new Date(trialStatus.trialExpiresAt).toLocaleString() : 'Not set'}
          </div>
        </div>
        
        <div className="mt-4">
          <strong>Status Summary:</strong>
          <div className="mt-2 space-y-1">
            {trialStatus.isVerified && <Badge className="bg-green-500">✅ Verified User</Badge>}
            {!trialStatus.isVerified && trialStatus.isTrialActive && <Badge className="bg-blue-500">⏰ Trial Active</Badge>}
            {!trialStatus.isVerified && !trialStatus.isTrialActive && <Badge className="bg-red-500">❌ Trial Expired</Badge>}
            {trialStatus.needsVerification && <Badge className="bg-orange-500">⚠️ Needs Verification</Badge>}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
