import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Shield, Users, Crown, UserCheck, User } from 'lucide-react';

interface Member {
  id: string;
  user_id: string;
  role: string;
  joined_at: string;
  profiles: {
    full_name: string;
    username: string;
    avatar_url?: string;
  } | null;
}

interface SimpleRoleManagementProps {
  clubId: string;
}

export function SimpleRoleManagement({ clubId }: SimpleRoleManagementProps) {
  const [open, setOpen] = useState(false);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (open) {
      fetchMembers();
    }
  }, [open, clubId]);

  const fetchMembers = async () => {
    try {
      setLoading(true);
      const { data: membersData, error } = await supabase
        .from('club_members')
        .select(`
          id,
          club_id,
          user_id,
          role,
          joined_at,
          invited_by
        `)
        .eq('club_id', clubId)
        .order('joined_at', { ascending: true });

      if (error) throw error;

      // Fetch profile data separately
      if (membersData && membersData.length > 0) {
        const userIds = membersData.map(m => m.user_id);
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('id, full_name, username, avatar_url')
          .in('id', userIds);

        const enrichedMembers = membersData.map(member => ({
          ...member,
          profiles: profilesData?.find(p => p.id === member.user_id) || {
            full_name: 'Unknown User',
            username: 'unknown',
            avatar_url: null
          }
        }));

        setMembers(enrichedMembers);
      }
    } catch (error: any) {
      console.error('Error fetching members:', error);
      toast({ 
        title: 'Error', 
        description: 'Failed to load members', 
        variant: 'destructive' 
      });
    } finally {
      setLoading(false);
    }
  };

  const updateMemberRole = async (memberId: string, newRole: string) => {
    try {
      const { error } = await supabase
        .from('club_members')
        .update({ role: newRole as "owner" | "admin" | "team_lead" | "team_member" | "general_member" | "follower" })
        .eq('id', memberId);

      if (error) throw error;

      toast({
        title: "Role updated",
        description: `Member role updated to ${newRole.replace('_', ' ')}`,
      });

      await fetchMembers();
    } catch (error: any) {
      console.error('Error updating role:', error);
      toast({ 
        title: 'Error', 
        description: 'Failed to update member role', 
        variant: 'destructive' 
      });
    }
  };

  const removeMember = async (memberId: string) => {
    if (!confirm('Are you sure you want to remove this member from the club?')) return;

    try {
      const { error } = await supabase
        .from('club_members')
        .delete()
        .eq('id', memberId);

      if (error) throw error;

      toast({
        title: "Member removed",
        description: "Member has been removed from the club",
      });

      await fetchMembers();
    } catch (error: any) {
      console.error('Error removing member:', error);
      toast({ 
        title: 'Error', 
        description: 'Failed to remove member', 
        variant: 'destructive' 
      });
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'owner': return <Crown className="w-4 h-4 text-purple-600" />;
      case 'admin': return <Shield className="w-4 h-4 text-red-600" />;
      case 'team_lead': return <UserCheck className="w-4 h-4 text-blue-600" />;
      case 'team_member': return <Users className="w-4 h-4 text-green-600" />;
      default: return <User className="w-4 h-4 text-gray-600" />;
    }
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'owner': return 'bg-purple-100 text-purple-800';
      case 'admin': return 'bg-red-100 text-red-800';
      case 'team_lead': return 'bg-blue-100 text-blue-800';
      case 'team_member': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const roles = [
    { value: 'general_member', label: 'General Member' },
    { value: 'team_member', label: 'Team Member' },
    { value: 'team_lead', label: 'Team Lead' },
    { value: 'admin', label: 'Admin' },
  ];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Shield className="w-4 h-4 mr-2" />
          Manage Members
        </Button>
      </DialogTrigger>
      
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Member Management</DialogTitle>
        </DialogHeader>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              Club Members ({members.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map(i => (
                  <div key={i} className="flex items-center gap-3 p-3 border rounded-lg animate-pulse">
                    <div className="w-10 h-10 bg-muted rounded-full"></div>
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-muted rounded w-1/3"></div>
                      <div className="h-3 bg-muted rounded w-1/4"></div>
                    </div>
                    <div className="w-20 h-8 bg-muted rounded"></div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {members.map(member => (
                  <div key={member.id} className="flex items-center gap-3 p-3 border rounded-lg">
                    <Avatar>
                      <AvatarImage src={member.profiles?.avatar_url} />
                      <AvatarFallback>
                        {member.profiles?.full_name?.[0] || member.profiles?.username?.[0] || 'U'}
                      </AvatarFallback>
                    </Avatar>
                    
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">
                          {member.profiles?.full_name || member.profiles?.username || 'Unknown User'}
                        </span>
                        {getRoleIcon(member.role)}
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className={getRoleBadgeColor(member.role)}>
                          {member.role.replace('_', ' ')}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          Joined {new Date(member.joined_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {member.role !== 'owner' && (
                        <>
                          <Select
                            value={member.role}
                            onValueChange={(newRole) => updateMemberRole(member.id, newRole)}
                          >
                            <SelectTrigger className="w-32">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {roles.map(role => (
                                <SelectItem key={role.value} value={role.value}>
                                  {role.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => removeMember(member.id)}
                            className="text-red-600 hover:text-red-700"
                          >
                            Remove
                          </Button>
                        </>
                      )}
                      {member.role === 'owner' && (
                        <Badge className="bg-purple-100 text-purple-800">
                          Owner
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}

                {members.length === 0 && (
                  <div className="text-center text-muted-foreground py-8">
                    No members found.
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </DialogContent>
    </Dialog>
  );
}