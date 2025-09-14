import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { BarChart3, Clock, Users } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface PollOption {
  id: number;
  text: string;
  votes: number;
}

interface GroupPollDialogProps {
  open: boolean;
  onClose: () => void;
  groupId: string;
  userId: string;
  onPollCreated?: () => void;
}

export const GroupPollDialog: React.FC<GroupPollDialogProps> = ({
  open,
  onClose,
  groupId,
  userId,
  onPollCreated
}) => {
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState<string[]>(['', '']);
  const [allowMultiple, setAllowMultiple] = useState(false);
  const [anonymousVoting, setAnonymousVoting] = useState(false);
  const [expiresIn, setExpiresIn] = useState('24'); // hours
  const [loading, setLoading] = useState(false);

  const handleAddOption = () => {
    if (options.length < 10) {
      setOptions([...options, '']);
    }
  };

  const handleRemoveOption = (index: number) => {
    if (options.length > 2) {
      setOptions(options.filter((_, i) => i !== index));
    }
  };

  const handleOptionChange = (index: number, value: string) => {
    const newOptions = [...options];
    newOptions[index] = value;
    setOptions(newOptions);
  };

  const handleCreatePoll = async () => {
    console.log('📊 Creating poll with data:', {
      groupId,
      userId,
      question,
      options: options.filter(opt => opt.trim()),
      allowMultiple,
      anonymousVoting,
      expiresIn
    });

    if (!question.trim()) {
      toast.error('Please enter a question');
      return;
    }

    const validOptions = options.filter(opt => opt.trim());
    if (validOptions.length < 2) {
      toast.error('Please provide at least 2 options');
      return;
    }

    if (!groupId || !userId) {
      console.error('❌ Missing groupId or userId:', { groupId, userId });
      toast.error('Missing group or user information');
      return;
    }

    setLoading(true);
    try {
      const expiresAt = expiresIn !== '0' 
        ? new Date(Date.now() + parseInt(expiresIn) * 60 * 60 * 1000).toISOString()
        : null;

      const pollOptions = validOptions.map((text, index) => ({
        id: index,
        text,
        votes: 0
      }));

      console.log('📊 Inserting poll into database:', {
        group_id: groupId,
        created_by: userId,
        question,
        options: pollOptions,
        allow_multiple: allowMultiple,
        anonymous_voting: anonymousVoting,
        expires_at: expiresAt
      });

      const { data, error } = await supabase
        .from('group_polls')
        .insert({
          group_id: groupId,
          created_by: userId,  // Use created_by instead of user_id
          question,
          options: pollOptions,
          allow_multiple: allowMultiple,
          anonymous_voting: anonymousVoting,
          expires_at: expiresAt
        })
        .select()
        .single();

      if (error) {
        console.error('❌ Database error creating poll:', error);
        throw error;
      }

      console.log('✅ Poll created successfully:', data);
      toast.success('Poll created successfully!');
      onPollCreated?.();
      onClose();
      
      // Reset form
      setQuestion('');
      setOptions(['', '']);
      setAllowMultiple(false);
      setAnonymousVoting(false);
      setExpiresIn('24');
    } catch (error) {
      console.error('❌ Error creating poll:', error);
      toast.error(`Failed to create poll: ${error.message || 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Create Poll
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label htmlFor="question">Question</Label>
            <Textarea
              id="question"
              placeholder="What would you like to ask?"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              rows={2}
            />
          </div>

          <div>
            <Label>Options</Label>
            <div className="space-y-2">
              {options.map((option, index) => (
                <div key={index} className="flex gap-2">
                  <Input
                    placeholder={`Option ${index + 1}`}
                    value={option}
                    onChange={(e) => handleOptionChange(index, e.target.value)}
                  />
                  {options.length > 2 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveOption(index)}
                    >
                      Remove
                    </Button>
                  )}
                </div>
              ))}
            </div>
            {options.length < 10 && (
              <Button
                variant="outline"
                size="sm"
                className="mt-2"
                onClick={handleAddOption}
              >
                Add Option
              </Button>
            )}
          </div>

          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="multiple"
                checked={allowMultiple}
                onCheckedChange={(checked) => setAllowMultiple(checked as boolean)}
              />
              <Label htmlFor="multiple">Allow multiple selections</Label>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="anonymous"
                checked={anonymousVoting}
                onCheckedChange={(checked) => setAnonymousVoting(checked as boolean)}
              />
              <Label htmlFor="anonymous">Anonymous voting</Label>
            </div>
          </div>

          <div>
            <Label htmlFor="expires">Poll Duration</Label>
            <RadioGroup value={expiresIn} onValueChange={setExpiresIn}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="1" id="1h" />
                <Label htmlFor="1h">1 hour</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="24" id="24h" />
                <Label htmlFor="24h">24 hours</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="168" id="7d" />
                <Label htmlFor="7d">7 days</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="0" id="never" />
                <Label htmlFor="never">Never expires</Label>
              </div>
            </RadioGroup>
          </div>
        </div>

        <div className="flex justify-end space-x-2 mt-4">
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={handleCreatePoll} disabled={loading}>
            {loading ? 'Creating...' : 'Create Poll'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};