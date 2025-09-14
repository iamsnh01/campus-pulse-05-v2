import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ThumbsUp, ThumbsDown, MessageCircle, X, Heart, UserCheck, Ban } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';

interface MatchFeedbackProps {
  matchId: string;
  matchedUserId: string;
  matchReason: string;
  onFeedbackSubmitted?: () => void;
}

export const MatchFeedback = ({ matchId, matchedUserId, matchReason, onFeedbackSubmitted }: MatchFeedbackProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [showFeedbackDialog, setShowFeedbackDialog] = useState(false);
  const [feedbackReason, setFeedbackReason] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [feedbackGiven, setFeedbackGiven] = useState(false);

  const submitFeedback = async (feedbackType: 'helpful' | 'not_helpful' | 'connected' | 'blocked') => {
    if (!user) return;

    setSubmittingFeedback(true);
    
    try {
      const { error } = await supabase
        .from('match_feedback')
        .insert({
          match_id: matchId,
          user_id: user.id,
          feedback_type: feedbackType,
          feedback_reason: feedbackReason.trim() || null
        });

      if (error) throw error;

      setFeedbackGiven(true);
      setShowFeedbackDialog(false);
      setFeedbackReason('');
      
      toast({
        title: "Feedback Submitted",
        description: "Thanks for helping us improve our matching algorithm!"
      });

      onFeedbackSubmitted?.();
    } catch (error) {
      console.error('Feedback submission error:', error);
      toast({
        title: "Error",
        description: "Failed to submit feedback. Please try again.",
        variant: "destructive"
      });
    } finally {
      setSubmittingFeedback(false);
    }
  };

  const quickFeedback = async (type: 'helpful' | 'not_helpful') => {
    await submitFeedback(type);
  };

  if (feedbackGiven) {
    return (
      <Card className="bg-muted/50">
        <CardContent className="p-3">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <UserCheck className="h-4 w-4 text-green-600" />
            Feedback submitted - Thanks for helping us improve!
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-dashed">
      <CardContent className="p-4 space-y-3">
        <div className="text-sm text-muted-foreground">
          <span className="font-medium">Match Reason:</span> {matchReason}
        </div>
        
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => quickFeedback('helpful')}
            disabled={submittingFeedback}
            className="flex items-center gap-1"
          >
            <ThumbsUp className="h-3 w-3" />
            Helpful
          </Button>
          
          <Button
            size="sm"
            variant="outline"
            onClick={() => quickFeedback('not_helpful')}
            disabled={submittingFeedback}
            className="flex items-center gap-1"
          >
            <ThumbsDown className="h-3 w-3" />
            Not Helpful
          </Button>

          <Dialog open={showFeedbackDialog} onOpenChange={setShowFeedbackDialog}>
            <DialogTrigger asChild>
              <Button size="sm" variant="outline" className="flex items-center gap-1">
                <MessageCircle className="h-3 w-3" />
                Detailed Feedback
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Provide Detailed Feedback</DialogTitle>
              </DialogHeader>
              
              <div className="space-y-4">
                <div className="text-sm text-muted-foreground">
                  Help us improve our matching algorithm by sharing your thoughts on this match suggestion.
                </div>
                
                <Textarea
                  placeholder="What did you think about this match? Was it relevant? What could be improved?"
                  value={feedbackReason}
                  onChange={(e) => setFeedbackReason(e.target.value)}
                  rows={3}
                />
                
                <div className="space-y-2">
                  <div className="text-sm font-medium">Quick Actions:</div>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => submitFeedback('helpful')}
                      disabled={submittingFeedback}
                      className="flex items-center gap-1"
                    >
                      <Heart className="h-3 w-3" />
                      Great Match
                    </Button>
                    
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => submitFeedback('connected')}
                      disabled={submittingFeedback}
                      className="flex items-center gap-1"
                    >
                      <UserCheck className="h-3 w-3" />
                      Connected
                    </Button>
                    
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => submitFeedback('not_helpful')}
                      disabled={submittingFeedback}
                      className="flex items-center gap-1"
                    >
                      <X className="h-3 w-3" />
                      Not Relevant
                    </Button>
                    
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => submitFeedback('blocked')}
                      disabled={submittingFeedback}
                      className="flex items-center gap-1"
                    >
                      <Ban className="h-3 w-3" />
                      Block User
                    </Button>
                  </div>
                </div>
                
                <div className="flex justify-end gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setShowFeedbackDialog(false)}
                    disabled={submittingFeedback}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={() => submitFeedback('helpful')}
                    disabled={submittingFeedback}
                  >
                    {submittingFeedback ? 'Submitting...' : 'Submit Feedback'}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
        
        <div className="text-xs text-muted-foreground">
          Your feedback helps us improve match quality for everyone
        </div>
      </CardContent>
    </Card>
  );
};