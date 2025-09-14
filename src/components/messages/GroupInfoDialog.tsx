import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  Users, 
  Calendar, 
  Crown, 
  Settings, 
  UserPlus, 
  Star,
  Edit,
  Camera,
  Save,
  X
} from 'lucide-react';
import { GroupChat } from '@/hooks/useEnhancedMessages';
import { format } from 'date-fns';

interface GroupInfoDialogProps {
  open: boolean;
  onClose: () => void;
  group: GroupChat;
  isAdmin: boolean;
  currentUserId: string;
  onShowMembers?: () => void;
  onAddMembers?: () => void;
  onShowStarredMessages?: () => void;
  onManageGroup?: () => void;
}

export const GroupInfoDialog: React.FC<GroupInfoDialogProps> = ({
  open,
  onClose,
  group,
  isAdmin,
  currentUserId,
  onShowMembers,
  onAddMembers,
  onShowStarredMessages,
  onManageGroup,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editedName, setEditedName] = useState(group.name);
  const [editedDescription, setEditedDescription] = useState(group.description || '');

  const handleSaveChanges = () => {
    // TODO: Implement group update
    console.log('Update group:', { name: editedName, description: editedDescription });
    setIsEditing(false);
  };

  const handleCancelEdit = () => {
    setEditedName(group.name);
    setEditedDescription(group.description || '');
    setIsEditing(false);
  };

  const adminMembers: any[] = [];
  const regularMembers: any[] = [];

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Group Info</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Group Avatar and Name */}
          <div className="text-center space-y-4">
            <div className="relative inline-block">
              <Avatar className="h-24 w-24">
                <AvatarImage src={group.avatar_url} />
                <AvatarFallback className="text-2xl">
                  {group.name.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              {isAdmin && (
                <Button
                  size="sm"
                  variant="secondary"
                  className="absolute -bottom-2 -right-2 rounded-full h-8 w-8 p-0"
                >
                  <Camera className="h-4 w-4" />
                </Button>
              )}
            </div>
            
            {isEditing ? (
              <div className="space-y-3">
                <Input
                  value={editedName}
                  onChange={(e) => setEditedName(e.target.value)}
                  placeholder="Group name"
                  className="text-center font-semibold"
                />
                <Textarea
                  value={editedDescription}
                  onChange={(e) => setEditedDescription(e.target.value)}
                  placeholder="Group description (optional)"
                  className="text-center resize-none"
                  rows={2}
                />
                <div className="flex justify-center space-x-2">
                  <Button size="sm" onClick={handleSaveChanges}>
                    <Save className="h-4 w-4 mr-1" />
                    Save
                  </Button>
                  <Button size="sm" variant="outline" onClick={handleCancelEdit}>
                    <X className="h-4 w-4 mr-1" />
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-center space-x-2">
                  <h3 className="text-xl font-semibold">{group.name}</h3>
                  {isAdmin && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setIsEditing(true)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                  )}
                </div>
                {group.description && (
                  <p className="text-muted-foreground text-sm">{group.description}</p>
                )}
              </div>
            )}
          </div>

          <Separator />

          {/* Group Stats */}
          <div className="grid grid-cols-2 gap-4 text-center">
            <div className="space-y-1">
              <div className="text-2xl font-bold text-primary">{group.member_count}</div>
              <div className="text-sm text-muted-foreground">Members</div>
            </div>
            <div className="space-y-1">
              <div className="text-2xl font-bold text-primary">
                {format(new Date(group.created_at), 'MMM yyyy')}
              </div>
              <div className="text-sm text-muted-foreground">Created</div>
            </div>
          </div>

          <Separator />

          {/* Quick Actions */}
          <div className="space-y-2">
            <Button
              variant="outline"
              className="w-full justify-start"
              onClick={onShowMembers}
            >
              <Users className="h-4 w-4 mr-3" />
              View Members ({group.member_count})
            </Button>
            
            {isAdmin && (
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={onAddMembers}
              >
                <UserPlus className="h-4 w-4 mr-3" />
                Add Members
              </Button>
            )}
            
            <Button
              variant="outline"
              className="w-full justify-start"
              onClick={onShowStarredMessages}
            >
              <Star className="h-4 w-4 mr-3" />
              Starred Messages
            </Button>
            
            {isAdmin && (
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={onManageGroup}
              >
                <Settings className="h-4 w-4 mr-3" />
                Group Settings
              </Button>
            )}
          </div>

          <Separator />

          {/* Admins Preview */}
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <Crown className="h-4 w-4 text-yellow-500" />
              <span className="font-medium">Admins ({adminMembers.length})</span>
            </div>
            
            <div className="space-y-2">
              {adminMembers.slice(0, 3).map((member) => (
                <div key={member.id} className="flex items-center space-x-3">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={member.user?.avatar_url} />
                    <AvatarFallback>
                      {member.user?.full_name?.slice(0, 2).toUpperCase() || 'U'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <p className="font-medium text-sm">{member.user?.full_name || 'Unknown User'}</p>
                  </div>
                  <Badge variant="secondary" className="text-xs">
                    <Crown className="w-3 h-3 mr-1" />
                    Admin
                  </Badge>
                </div>
              ))}
              
              {adminMembers.length > 3 && (
                <p className="text-sm text-muted-foreground">
                  and {adminMembers.length - 3} more admins...
                </p>
              )}
            </div>
          </div>

          {/* Group Created Info */}
          <div className="text-center text-sm text-muted-foreground">
            <div className="flex items-center justify-center space-x-1">
              <Calendar className="h-4 w-4" />
              <span>Created {format(new Date(group.created_at), 'MMMM d, yyyy')}</span>
            </div>
            {group.created_by && (
              <div className="mt-1">
                by Unknown User
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};