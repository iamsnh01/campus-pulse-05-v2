import React, { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { BarChart3, Users, Clock, CheckCircle2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';

interface PollOption {
  id: number;
  text: string;
  votes: number;
}

interface GroupPoll {
  id: string;
  question: string;
  options: PollOption[];
  allow_multiple: boolean;
  anonymous_voting: boolean;
  expires_at?: string;
  created_at: string;
  created_by: string;
  total_votes?: number;
}

interface GroupPollViewProps {
  poll: GroupPoll;
  userId: string;
  onVote?: () => void;
}

export const GroupPollView: React.FC<GroupPollViewProps> = ({
  poll,
  userId,
  onVote
}) => {
  const [selectedOptions, setSelectedOptions] = useState<number[]>([]);
  const [hasVoted, setHasVoted] = useState(false);
  const [voting, setVoting] = useState(false);
  const [userVote, setUserVote] = useState<number[]>([]);
  const [totalVotes, setTotalVotes] = useState(0);

  useEffect(() => {
    checkUserVote();
    calculateTotalVotes();
  }, [poll.id]);

  const checkUserVote = async () => {
    try {
      const { data, error } = await supabase
        .from('poll_votes')
        .select('option_ids')
        .eq('poll_id', poll.id)
        .eq('user_id', userId)
        .single();

      if (data) {
        setUserVote(data.option_ids);
        setHasVoted(true);
      }
    } catch (error) {
      console.error('Error checking vote:', error);
    }
  };

  const calculateTotalVotes = () => {
    const total = poll.options.reduce((sum, opt) => sum + opt.votes, 0);
    setTotalVotes(total);
  };

  const handleVote = async () => {
    if (selectedOptions.length === 0) return;

    setVoting(true);
    try {
      const { error } = await supabase
        .from('poll_votes')
        .insert({
          poll_id: poll.id,
          user_id: userId,
          option_ids: selectedOptions
        });

      if (error) throw error;

      setHasVoted(true);
      setUserVote(selectedOptions);
      onVote?.();
    } catch (error) {
      console.error('Error voting:', error);
    } finally {
      setVoting(false);
    }
  };

  const handleOptionToggle = (optionId: number) => {
    if (hasVoted) return;

    if (poll.allow_multiple) {
      setSelectedOptions(prev =>
        prev.includes(optionId)
          ? prev.filter(id => id !== optionId)
          : [...prev, optionId]
      );
    } else {
      setSelectedOptions([optionId]);
    }
  };

  const isExpired = poll.expires_at && new Date(poll.expires_at) < new Date();
  const getOptionPercentage = (votes: number) => {
    return totalVotes > 0 ? (votes / totalVotes) * 100 : 0;
  };

  return (
    <Card className="p-4">
      <div className="space-y-4">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h3 className="font-semibold text-lg">{poll.question}</h3>
            <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                <Users className="h-3 w-3" />
                {totalVotes} vote{totalVotes !== 1 ? 's' : ''}
              </span>
              {poll.expires_at && (
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {isExpired ? 'Ended' : `Ends ${formatDistanceToNow(new Date(poll.expires_at), { addSuffix: true })}`}
                </span>
              )}
              {poll.anonymous_voting && (
                <Badge variant="secondary" className="text-xs">
                  Anonymous
                </Badge>
              )}
            </div>
          </div>
          <BarChart3 className="h-5 w-5 text-muted-foreground" />
        </div>

        <div className="space-y-2">
          {poll.options.map((option) => {
            const percentage = getOptionPercentage(option.votes);
            const isSelected = selectedOptions.includes(option.id);
            const isUserVote = userVote.includes(option.id);

            return (
              <div
                key={option.id}
                className={cn(
                  'relative rounded-lg border p-3 cursor-pointer transition-colors',
                  !hasVoted && 'hover:bg-muted/50',
                  isSelected && !hasVoted && 'border-primary bg-primary/5',
                  isUserVote && 'bg-primary/10'
                )}
                onClick={() => !isExpired && handleOptionToggle(option.id)}
              >
                {hasVoted || isExpired ? (
                  <>
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium">{option.text}</span>
                      <div className="flex items-center gap-2">
                        {isUserVote && (
                          <CheckCircle2 className="h-4 w-4 text-primary" />
                        )}
                        <span className="text-sm font-medium">
                          {percentage.toFixed(0)}%
                        </span>
                      </div>
                    </div>
                    <Progress value={percentage} className="h-2" />
                    <span className="text-xs text-muted-foreground mt-1">
                      {option.votes} vote{option.votes !== 1 ? 's' : ''}
                    </span>
                  </>
                ) : (
                  <div className="flex items-center justify-between">
                    <span>{option.text}</span>
                    {isSelected && (
                      <CheckCircle2 className="h-4 w-4 text-primary" />
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {!hasVoted && !isExpired && (
          <Button
            onClick={handleVote}
            disabled={voting || selectedOptions.length === 0}
            className="w-full"
          >
            {voting ? 'Voting...' : 'Vote'}
          </Button>
        )}

        {poll.allow_multiple && !hasVoted && !isExpired && (
          <p className="text-xs text-muted-foreground text-center">
            You can select multiple options
          </p>
        )}
      </div>
    </Card>
  );
};