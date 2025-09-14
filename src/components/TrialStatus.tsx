import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useTrialStatus } from '@/hooks/useTrialStatus';
import { 
  Clock, 
  Shield, 
  AlertTriangle, 
  CheckCircle, 
  Calendar,
  Zap,
  Crown
} from 'lucide-react';

interface TrialStatusProps {
  showFullCard?: boolean;
  context?: 'banner' | 'card' | 'modal';
}

export const TrialStatus = ({ showFullCard = false, context = 'banner' }: TrialStatusProps) => {
  const trialStatus = useTrialStatus();
  const navigate = useNavigate();

  if (trialStatus.loading) {
    return null;
  }

  // Don't show anything if user is verified
  if (trialStatus.isVerified) {
    return null;
  }

  const getTrialProgress = () => {
    const totalDays = 30;
    const remainingDays = trialStatus.daysRemaining;
    return ((totalDays - remainingDays) / totalDays) * 100;
  };

  const getTrialColor = () => {
    if (trialStatus.daysRemaining <= 0) return 'destructive';
    if (trialStatus.daysRemaining <= 3) return 'warning';
    if (trialStatus.daysRemaining <= 7) return 'yellow';
    return 'primary';
  };

  const getTrialMessage = () => {
    if (trialStatus.daysRemaining <= 0) {
      return 'Your trial has expired. Please verify your student status to continue using the app.';
    }
    if (trialStatus.daysRemaining === 1) {
      return 'Your trial expires tomorrow! Verify your student status to continue access.';
    }
    if (trialStatus.daysRemaining <= 3) {
      return `Your trial expires in ${trialStatus.daysRemaining} days. Verify soon to maintain access.`;
    }
    if (trialStatus.daysRemaining <= 7) {
      return `${trialStatus.daysRemaining} days remaining in your trial. Consider verifying your student status.`;
    }
    return `Welcome! You have ${trialStatus.daysRemaining} days remaining in your trial.`;
  };

  const getTrialIcon = () => {
    if (trialStatus.daysRemaining <= 0) return <AlertTriangle className="h-5 w-5" />;
    if (trialStatus.daysRemaining <= 3) return <Clock className="h-5 w-5" />;
    return <Calendar className="h-5 w-5" />;
  };

  // Trial expired - show blocking message
  if (trialStatus.needsVerification) {
    console.log('🚨 TrialStatus: needsVerification is true, showing expired message');
    console.log('🔍 Trial status details:', {
      isTrialActive: trialStatus.isTrialActive,
      daysRemaining: trialStatus.daysRemaining,
      isVerified: trialStatus.isVerified,
      needsVerification: trialStatus.needsVerification
    });
    
    return (
      <Card className="border-destructive bg-destructive/10">
        <CardContent className="p-6">
          <div className="flex items-start space-x-4">
            <div className="flex-shrink-0">
              <div className="w-10 h-10 rounded-full bg-destructive/20 flex items-center justify-center">
                <AlertTriangle className="h-5 w-5 text-destructive" />
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-lg font-semibold text-destructive mb-2">
                Trial Expired - Verification Required
              </h3>
              <p className="text-sm text-muted-foreground mb-4">
                Your 30-day trial period has ended. To continue using Campus Pulse, please verify your student status.
              </p>
              <div className="flex flex-col sm:flex-row gap-3">
                <Button 
                  onClick={() => navigate('/student-verification')}
                  className="bg-primary hover:bg-primary/90"
                >
                  <Shield className="h-4 w-4 mr-2" />
                  Verify Student Status
                </Button>
                <Button 
                  variant="outline"
                  onClick={() => navigate('/auth')}
                  className="border-muted"
                >
                  Sign Out
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Compact banner for navigation
  if (context === 'banner' && !showFullCard) {
    return (
      <Alert 
        className={`mb-4 ${
          getTrialColor() === 'warning' ? 'border-warning bg-warning/10' :
          getTrialColor() === 'yellow' ? 'border-yellow-500 bg-yellow-500/10' :
          'border-primary bg-primary/10'
        }`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            {getTrialIcon()}
            <div>
              <p className="text-sm font-medium">
                {trialStatus.daysRemaining} days remaining in trial
              </p>
              <p className="text-xs text-muted-foreground">
                {getTrialMessage()}
              </p>
            </div>
          </div>
          <Button 
            size="sm" 
            onClick={() => navigate('/student-verification')}
            className="ml-4"
          >
            <Shield className="h-3 w-3 mr-1" />
            Verify Now
          </Button>
        </div>
      </Alert>
    );
  }

  // Full card for detailed view
  return (
    <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-primary/10">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
              <Crown className="h-5 w-5 text-primary" />
            </div>
            <div>
              <CardTitle className="text-lg">Trial Period Active</CardTitle>
              <CardDescription>
                Enjoying Campus Pulse? Verify to unlock full access.
              </CardDescription>
            </div>
          </div>
          <Badge 
            variant={getTrialColor() === 'warning' ? 'destructive' : 'default'}
            className="px-3 py-1"
          >
            {trialStatus.daysRemaining} days left
          </Badge>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span>Trial Progress</span>
            <span className="text-muted-foreground">
              {30 - trialStatus.daysRemaining}/30 days used
            </span>
          </div>
          <Progress 
            value={getTrialProgress()} 
            className="h-2"
          />
        </div>

        <div className="text-sm text-muted-foreground">
          {getTrialMessage()}
        </div>

        {trialStatus.trialExpiresAt && (
          <div className="text-xs text-muted-foreground">
            Trial expires on: {trialStatus.trialExpiresAt.toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            })}
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <Button 
            onClick={() => navigate('/student-verification')}
            className="flex-1 bg-primary hover:bg-primary/90"
          >
            <Shield className="h-4 w-4 mr-2" />
            Verify Student Status
          </Button>
          <Button 
            variant="outline"
            onClick={() => navigate('/profile')}
            className="flex-1"
          >
            <Zap className="h-4 w-4 mr-2" />
            Complete Profile
          </Button>
        </div>

        <div className="bg-primary/10 rounded-lg p-3 mt-4">
          <div className="flex items-start space-x-2">
            <CheckCircle className="h-4 w-4 text-primary mt-0.5" />
            <div className="text-xs text-muted-foreground">
              <strong className="text-foreground">What you get after verification:</strong>
              <ul className="mt-1 space-y-1 ml-4 list-disc">
                <li>Unlimited access to all features</li>
                <li>Join and create clubs</li>
                <li>Send messages to other students</li>
                <li>Access to exclusive campus events</li>
                <li>Priority in match recommendations</li>
              </ul>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
