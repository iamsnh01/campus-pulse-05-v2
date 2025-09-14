import { useVerification } from '@/hooks/useVerification';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useNavigate } from 'react-router-dom';
import { 
  Shield, 
  Clock, 
  AlertCircle, 
  UserCheck, 
  FileText, 
  MessageSquare,
  Users,
  Send
} from 'lucide-react';

interface VerificationStatusProps {
  showFullCard?: boolean;
  context?: 'posting' | 'messaging' | 'general';
}

export const VerificationStatus = ({ showFullCard = false, context = 'general' }: VerificationStatusProps) => {
  const verification = useVerification();
  const navigate = useNavigate();

  if (verification.loading) {
    return null;
  }

  if (verification.verified || verification.status === 'approved') {
    return null; // User is verified, no need to show anything
  }

  const getIcon = () => {
    switch (verification.status) {
      case 'pending': return <Clock className="h-5 w-5 text-yellow-500" />;
      case 'rejected': return <AlertCircle className="h-5 w-5 text-red-500" />;
      default: return <Shield className="h-5 w-5 text-blue-500" />;
    }
  };

  const getStatusText = () => {
    switch (verification.status) {
      case 'pending': return 'Verification Pending';
      case 'rejected': return 'Verification Rejected';
      default: return 'Verification Required';
    }
  };

  const getStatusColor = () => {
    switch (verification.status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-300';
      case 'rejected': return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-300';
      default: return 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-300';
    }
  };

  const getContextMessage = () => {
    switch (context) {
      case 'posting':
        return 'You need to verify your student status before you can create posts.';
      case 'messaging':
        return 'You need to verify your student status before you can send messages.';
      default:
        return 'Complete student verification to access all features.';
    }
  };

  const getActionText = () => {
    if (verification.status === 'rejected') {
      return 'Resubmit Documents';
    }
    if (verification.hasSubmitted) {
      return 'Check Status';
    }
    return 'Start Verification';
  };

  if (!showFullCard) {
    // Compact badge version
    return (
      <Badge 
        variant="outline" 
        className={`${getStatusColor()} cursor-pointer hover:opacity-80`}
        onClick={() => navigate('/student-verification')}
      >
        {getIcon()}
        <span className="ml-1">{getStatusText()}</span>
      </Badge>
    );
  }

  // Full card version for restrictions
  return (
    <Alert className="mb-6">
      <Shield className="h-4 w-4" />
      <AlertDescription className="flex items-center justify-between">
        <div>
          <p className="font-medium mb-1">{getStatusText()}</p>
          <p className="text-sm text-muted-foreground">{getContextMessage()}</p>
        </div>
        <Button 
          size="sm" 
          onClick={() => navigate('/student-verification')}
          variant={verification.status === 'rejected' ? 'destructive' : 'default'}
        >
          {getActionText()}
        </Button>
      </AlertDescription>
    </Alert>
  );
};

// Component for showing what features are restricted
export const VerificationRestrictions = () => {
  const verification = useVerification();
  const navigate = useNavigate();

  if (verification.loading || verification.verified || verification.status === 'approved') {
    return null;
  }

  return (
    <Card className="mb-6 border-yellow-200 bg-yellow-50/50 dark:border-yellow-800 dark:bg-yellow-900/20">
      <CardContent className="p-6">
        <div className="flex items-start space-x-4">
          <div className="flex-shrink-0">
            <Shield className="h-8 w-8 text-yellow-600" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-yellow-800 dark:text-yellow-200 mb-2">
              Student Verification Required
            </h3>
            
            <div className="space-y-3 mb-4">
              <div className="text-sm">
                <p className="text-yellow-700 dark:text-yellow-300 mb-3">
                  {verification.status === 'pending' 
                    ? 'Your verification is under review. While you wait:'
                    : 'Complete your student verification to unlock all features:'
                  }
                </p>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  <div className="flex items-center space-x-2 text-red-600 dark:text-red-400">
                    <Send className="h-4 w-4" />
                    <span>❌ No posting or sharing</span>
                  </div>
                  <div className="flex items-center space-x-2 text-red-600 dark:text-red-400">
                    <MessageSquare className="h-4 w-4" />
                    <span>❌ No direct messaging</span>
                  </div>
                  <div className="flex items-center space-x-2 text-red-600 dark:text-red-400">
                    <Users className="h-4 w-4" />
                    <span>❌ No club joining</span>
                  </div>
                  <div className="flex items-center space-x-2 text-green-600 dark:text-green-400">
                    <FileText className="h-4 w-4" />
                    <span>✅ Browse discussions (read-only)</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              {verification.status === 'pending' ? (
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => navigate('/student-verification')}
                >
                  <Clock className="h-4 w-4 mr-2" />
                  Check Status
                </Button>
              ) : (
                <Button 
                  size="sm"
                  onClick={() => navigate('/student-verification')}
                >
                  <UserCheck className="h-4 w-4 mr-2" />
                  {verification.status === 'rejected' ? 'Resubmit Documents' : 'Complete Verification'}
                </Button>
              )}
              
              {verification.status !== 'pending' && (
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => navigate('/campus-wall')}
                >
                  <MessageSquare className="h-4 w-4 mr-2" />
                  Browse Connect X Forum
                </Button>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};