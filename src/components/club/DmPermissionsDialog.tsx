import { useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface DmPermissionsDialogProps {
  clubId: string;
  currentPermissions: string;
  onSuccess: () => void;
}

export function DmPermissionsDialog({ clubId, currentPermissions, onSuccess }: DmPermissionsDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [dmPermissions, setDmPermissions] = useState(currentPermissions);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase
        .from('clubs')
        .update({ dm_permissions: dmPermissions })
        .eq('id', clubId);

      if (error) throw error;

      toast({
        title: "DM permissions updated",
        description: `Direct messaging policy updated to ${dmPermissions}.`,
      });

      setOpen(false);
      onSuccess();
    } catch (error) {
      console.error('Error updating DM permissions:', error);
      toast({
        title: "Error",
        description: "Failed to update DM permissions. Please try again.",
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
          <MessageCircle className="w-4 h-4 mr-2" />
          Configure
        </Button>
      </DialogTrigger>
      
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Direct Message Permissions</DialogTitle>
          <DialogDescription>
            Control how members can send direct messages within your club.
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="dm-policy">DM Policy</Label>
            <Select value={dmPermissions} onValueChange={setDmPermissions}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="open">
                  <div>
                    <div className="font-medium">Open</div>
                    <div className="text-xs text-muted-foreground">All members can DM each other</div>
                  </div>
                </SelectItem>
                <SelectItem value="admins_only">
                  <div>
                    <div className="font-medium">Admins Only</div>
                    <div className="text-xs text-muted-foreground">Only admins can send DMs</div>
                  </div>
                </SelectItem>
                <SelectItem value="disabled">
                  <div>
                    <div className="font-medium">Disabled</div>
                    <div className="text-xs text-muted-foreground">No direct messaging allowed</div>
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="bg-muted p-4 rounded-lg">
            <h4 className="font-medium mb-2">Current Policy: {dmPermissions.replace('_', ' ')}</h4>
            <p className="text-sm text-muted-foreground">
              {dmPermissions === 'open' && 'Members can freely send direct messages to each other within the club.'}
              {dmPermissions === 'admins_only' && 'Only club admins and moderators can send direct messages.'}
              {dmPermissions === 'disabled' && 'Direct messaging is completely disabled for this club.'}
            </p>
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