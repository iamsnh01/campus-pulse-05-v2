import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Search, MoreVertical, Crown, Shield } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

interface GroupMember {
  id: string;
  user_id: string;
  role: 'admin' | 'member';
  joined_at: string;
  user?: {
    full_name: string;
    username: string;
    avatar_url?: string;
  };
}

interface GroupMembersListProps {
  open: boolean;
  onClose: () => void;
  members: GroupMember[];
  isAdmin: boolean;
  currentUserId: string;
  onPromoteToAdmin?: (userId: string) => void;
  onRemoveMember?: (userId: string) => void;
}

export const GroupMembersList: React.FC<GroupMembersListProps> = ({
  open,
  onClose,
  members,
  isAdmin,
  currentUserId,
  onPromoteToAdmin,
  onRemoveMember,
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  console.log('👥 GroupMembersList rendered:', {
    open,
    membersCount: members?.length || 0,
    members,
    isAdmin,
    currentUserId
  });

  if (!members) {
    console.log('⚠️ No members provided to GroupMembersList');
    return null;
  }

  const filteredMembers = members.filter(member => {
    const fullName = member.user?.full_name?.toLowerCase() || '';
    const username = member.user?.username?.toLowerCase() || '';
    const searchLower = searchTerm.toLowerCase();
    return fullName.includes(searchLower) || username.includes(searchLower);
  });

  const handlePromoteToAdmin = (userId: string) => {
    onPromoteToAdmin?.(userId);
  };

  const handleRemoveMember = (userId: string) => {
    onRemoveMember?.(userId);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Group Members ({members.length})</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search members..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          <div className="max-h-96 overflow-y-auto space-y-2">
            {filteredMembers.map((member) => (
              <div key={member.id} className="flex items-center justify-between p-3 rounded-lg border">
                <div className="flex items-center space-x-3">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={member.user?.avatar_url} />
                    <AvatarFallback>
                      {member.user?.full_name?.slice(0, 2).toUpperCase() || 'U'}
                    </AvatarFallback>
                  </Avatar>
                  
                  <div>
                    <div className="flex items-center space-x-2">
                      <p className="font-medium">{member.user?.full_name || 'Unknown User'}</p>
                      {member.role === 'admin' && (
                        <Badge variant="secondary" className="text-xs">
                          <Crown className="w-3 h-3 mr-1" />
                          Admin
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">@{member.user?.username || 'unknown'}</p>
                  </div>
                </div>

                {isAdmin && member.user_id !== currentUserId && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {member.role !== 'admin' && (
                        <DropdownMenuItem onClick={() => handlePromoteToAdmin(member.user_id)}>
                          <Shield className="w-4 h-4 mr-2" />
                          Make Admin
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem 
                        onClick={() => handleRemoveMember(member.user_id)}
                        className="text-destructive"
                      >
                        Remove Member
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};