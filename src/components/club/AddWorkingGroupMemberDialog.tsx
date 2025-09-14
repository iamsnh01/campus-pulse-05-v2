import { useState, useEffect } from 'react';
import { Plus, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

interface ClubMember {
  id: string;
  user_id: string;
  profiles: {
    full_name: string | null;
    username: string | null;
  } | null;
}

interface AddWorkingGroupMemberDialogProps {
  workingGroupId: string;
  clubId: string;
  onSuccess: () => void;
}

export function AddWorkingGroupMemberDialog({ workingGroupId, clubId, onSuccess }: AddWorkingGroupMemberDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [clubMembers, setClubMembers] = useState<ClubMember[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMember, setSelectedMember] = useState('');
  const [role, setRole] = useState('member');
  const { toast } = useToast();
  const { user } = useAuth();

  useEffect(() => {
    if (open) {
      fetchClubMembers();
    }
  }, [open, clubId]);

  const fetchClubMembers = async () => {
    try {
      // Get club members who aren't already in this working group
      const { data: clubMembersData, error: clubError } = await supabase
        .from('club_members')
        .select('id, user_id')
        .eq('club_id', clubId);

      if (clubError) throw clubError;

      // Get profiles for these members
      const userIds = clubMembersData?.map(m => m.user_id) || [];
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('id, full_name, username')
        .in('id', userIds);

      if (profilesError) throw profilesError;

      // Get existing working group members
      const { data: wgMembers, error: wgError } = await supabase
        .from('working_group_members')
        .select('user_id')
        .eq('working_group_id', workingGroupId);

      if (wgError) throw wgError;

      const existingMemberIds = new Set(wgMembers?.map(m => m.user_id) || []);
      
      // Combine club members with their profiles and filter out existing WG members
      const availableMembers = (clubMembersData || [])
        .filter(member => !existingMemberIds.has(member.user_id))
        .map(member => ({
          ...member,
          profiles: profilesData?.find(p => p.id === member.user_id) || null
        }));

      setClubMembers(availableMembers);
    } catch (error) {
      console.error('Error fetching club members:', error);
      toast({
        title: "Error",
        description: "Failed to load club members.",
        variant: "destructive"
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMember || !user) return;

    setLoading(true);
    try {
      const { error } = await supabase
        .from('working_group_members')
        .insert({
          working_group_id: workingGroupId,
          user_id: selectedMember,
          role: role
        });

      if (error) throw error;

      const selectedMemberData = clubMembers.find(m => m.user_id === selectedMember);
      const memberName = selectedMemberData?.profiles?.full_name || 
                        selectedMemberData?.profiles?.username || 
                        'Member';

      toast({
        title: "Member added",
        description: `${memberName} has been added to the working group.`,
      });

      setSelectedMember('');
      setRole('member');
      setOpen(false);
      onSuccess();
    } catch (error) {
      console.error('Error adding member:', error);
      toast({
        title: "Error",
        description: "Failed to add member. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const filteredMembers = clubMembers.filter(member => {
    const name = member.profiles?.full_name || member.profiles?.username || '';
    return name.toLowerCase().includes(searchTerm.toLowerCase());
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="w-4 h-4 mr-2" />
          Add Member
        </Button>
      </DialogTrigger>
      
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Working Group Member</DialogTitle>
          <DialogDescription>
            Add a club member to this working group.
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="search">Search Members</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                id="search"
                placeholder="Search club members..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="member">Select Member *</Label>
            <Select value={selectedMember} onValueChange={setSelectedMember}>
              <SelectTrigger>
                <SelectValue placeholder="Choose a member to add" />
              </SelectTrigger>
              <SelectContent>
                {filteredMembers.length > 0 ? (
                  filteredMembers.map((member) => (
                    <SelectItem key={member.user_id} value={member.user_id}>
                      {member.profiles?.full_name || member.profiles?.username || 'Unknown Member'}
                    </SelectItem>
                  ))
                ) : (
                  <div className="p-2 text-sm text-muted-foreground">
                    {clubMembers.length === 0 ? 'No available members' : 'No members found'}
                  </div>
                )}
              </SelectContent>
            </Select>
          </div>
          
          <div>
            <Label htmlFor="role">Role</Label>
            <Select value={role} onValueChange={setRole}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="member">Member</SelectItem>
                <SelectItem value="lead">Lead</SelectItem>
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
            <Button type="submit" disabled={loading || !selectedMember}>
              {loading ? "Adding..." : "Add Member"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}