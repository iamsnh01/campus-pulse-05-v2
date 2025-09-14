import { useState } from 'react';
import { Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface JoinPolicyDialogProps {
  clubId: string;
  currentPolicy: string;
  onSuccess: () => void;
}

export function JoinPolicyDialog({ clubId, currentPolicy, onSuccess }: JoinPolicyDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [joinPolicy, setJoinPolicy] = useState(currentPolicy);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase
        .from('clubs')
        .update({ join_policy: joinPolicy as any })
        .eq('id', clubId);

      if (error) throw error;

      toast({
        title: "Join policy updated",
        description: `Club join policy changed to ${joinPolicy.replace('_', ' ')}.`,
      });

      setOpen(false);
      onSuccess();
    } catch (error) {
      console.error('Error updating join policy:', error);
      toast({
        title: "Error",
        description: "Failed to update join policy. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Settings className="w-4 h-4 mr-2" />
          Configure
        </Button>
      </DialogTrigger>
      
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Configure Join Policy</DialogTitle>
          <DialogDescription>
            Control how users can join your club.
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="policy">Join Policy</Label>
            <Select value={joinPolicy} onValueChange={setJoinPolicy}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="open">
                  <div>
                    <div className="font-medium">Open</div>
                    <div className="text-xs text-muted-foreground">Anyone can join instantly</div>
                  </div>
                </SelectItem>
                <SelectItem value="approval">
                  <div>
                    <div className="font-medium">Approval Required</div>
                    <div className="text-xs text-muted-foreground">Users must request to join</div>
                  </div>
                </SelectItem>
                <SelectItem value="invite_only">
                  <div>
                    <div className="font-medium">Invite Only</div>
                    <div className="text-xs text-muted-foreground">Only invited users can join</div>
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="flex justify-end space-x-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Updating..." : "Update Policy"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}