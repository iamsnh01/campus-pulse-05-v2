import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { UserPlus, Copy, Share2 } from 'lucide-react';

interface SimpleClubInviteDialogProps {
  clubId: string;
  clubName: string;
}

export function SimpleClubInviteDialog({ clubId, clubName }: SimpleClubInviteDialogProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  // Generate invite link
  const inviteLink = `${window.location.origin}/clubs/${clubId}`;

  const copyInviteLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast({
        title: "Link copied!",
        description: "Invite link has been copied to clipboard.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to copy link. Please try again.",
        variant: "destructive"
      });
    }
  };

  const shareInvite = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Join ${clubName}`,
          text: `You're invited to join ${clubName} on ConnectX!`,
          url: inviteLink,
        });
      } catch (error) {
        console.log('Share cancelled or failed');
      }
    } else {
      copyInviteLink();
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <UserPlus className="w-4 h-4 mr-2" />
          Invite Members
        </Button>
      </DialogTrigger>
      
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Invite Members to {clubName}</DialogTitle>
          <DialogDescription>
            Share this link with potential members to invite them to join your club.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          <div>
            <Label htmlFor="invite-link">Invite Link</Label>
            <div className="flex gap-2 mt-1">
              <Input
                id="invite-link"
                value={inviteLink}
                readOnly
                className="flex-1"
              />
              <Button
                variant="outline"
                size="icon"
                onClick={copyInviteLink}
                title={copied ? "Copied!" : "Copy link"}
              >
                <Copy className={`w-4 h-4 ${copied ? 'text-green-600' : ''}`} />
              </Button>
            </div>
          </div>
          
          <div className="flex gap-2">
            <Button onClick={shareInvite} className="flex-1">
              <Share2 className="w-4 h-4 mr-2" />
              Share Invite
            </Button>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Done
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}