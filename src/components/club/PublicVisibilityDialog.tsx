import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface PublicVisibilityDialogProps {
  clubId: string;
  currentVisibility: boolean;
  onSuccess: () => void;
}

export function PublicVisibilityDialog({ clubId, currentVisibility, onSuccess }: PublicVisibilityDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isPublic, setIsPublic] = useState(currentVisibility);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase
        .from('clubs')
        .update({ public_profile: isPublic })
        .eq('id', clubId);

      if (error) throw error;

      toast({
        title: "Visibility updated",
        description: `Club is now ${isPublic ? 'publicly visible' : 'private'}.`,
      });

      setOpen(false);
      onSuccess();
    } catch (error) {
      console.error('Error updating visibility:', error);
      toast({
        title: "Error",
        description: "Failed to update visibility. Please try again.",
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
          {currentVisibility ? <Eye className="w-4 h-4 mr-2" /> : <EyeOff className="w-4 h-4 mr-2" />}
          Configure
        </Button>
      </DialogTrigger>
      
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Public Visibility</DialogTitle>
          <DialogDescription>
            Control who can see your club in the directory and search results.
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <Label htmlFor="public-switch">Public Profile</Label>
                <p className="text-sm text-muted-foreground">
                  Make your club visible to everyone on the platform
                </p>
              </div>
              <Switch
                id="public-switch"
                checked={isPublic}
                onCheckedChange={setIsPublic}
              />
            </div>

            <div className="bg-muted p-4 rounded-lg space-y-2">
              <h4 className="font-medium">
                {isPublic ? 'Public Club' : 'Private Club'}
              </h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                {isPublic ? (
                  <>
                    <li>• Visible in club directory and search</li>
                    <li>• Anyone can view basic club information</li>
                    <li>• Public posts and events are visible to all</li>
                    <li>• Follows your join policy for membership</li>
                  </>
                ) : (
                  <>
                    <li>• Only visible to current members</li>
                    <li>• Not shown in directory or search</li>
                    <li>• All content is private to members</li>
                    <li>• New members need direct invitations</li>
                  </>
                )}
              </ul>
            </div>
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
              {loading ? "Updating..." : "Update Visibility"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}