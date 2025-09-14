import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Users, Search, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface Profile {
  id: string;
  username: string;
  full_name: string;
  avatar_url?: string;
}

interface GroupChatDialogProps {
  open: boolean;
  onClose: () => void;
  userId: string;
  onGroupCreated: () => void;
}

export const GroupChatDialog: React.FC<GroupChatDialogProps> = ({
  open,
  onClose,
  userId,
  onGroupCreated
}) => {
  const [groupName, setGroupName] = useState('');
  const [description, setDescription] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [users, setUsers] = useState<Profile[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<Profile[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);

  useEffect(() => {
    if (open) {
      fetchConnectedUsers();
    } else {
      // Reset form
      setGroupName('');
      setDescription('');
      setSearchQuery('');
      setSelectedUsers([]);
      setUsers([]);
      setFilteredUsers([]);
    }
  }, [open]);

  // Handle search with real-time filtering
  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredUsers(users);
      return;
    }

    setSearchLoading(true);
    const timeoutId = setTimeout(() => {
      const filtered = users.filter(user =>
        user.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.full_name.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredUsers(filtered);
      setSearchLoading(false);
    }, 300);

    return () => {
      clearTimeout(timeoutId);
      setSearchLoading(false);
    };
  }, [searchQuery, users]);

  const fetchConnectedUsers = async () => {
    setLoading(true);
    try {
      // Get users who are connected (followers and following)
      const { data: connections, error } = await supabase
        .from('followers')
        .select('following_id, follower_id')
        .or(`follower_id.eq.${userId},following_id.eq.${userId}`);

      if (error) throw error;

      // Extract unique user IDs that are connected to current user
      const connectedUserIds = new Set<string>();
      connections?.forEach(conn => {
        if (conn.follower_id === userId) {
          connectedUserIds.add(conn.following_id);
        } else if (conn.following_id === userId) {
          connectedUserIds.add(conn.follower_id);
        }
      });

      if (connectedUserIds.size === 0) {
        setUsers([]);
        setFilteredUsers([]);
        toast.info('Connect with users first to create group chats');
        return;
      }

      // Fetch profiles for connected users
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, username, full_name, avatar_url')
        .in('id', Array.from(connectedUserIds));

      if (profilesError) throw profilesError;

      const connectedUsers = profiles || [];
      setUsers(connectedUsers);
      setFilteredUsers(connectedUsers);
      
      if (connectedUsers.length === 0) {
        toast.info('No connections found to add to groups');
      }
    } catch (error) {
      console.error('Error fetching connected users:', error);
      toast.error('Failed to load your connections');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateGroup = async () => {
    console.log('🚀 Starting group creation...', { groupName, selectedUsers: selectedUsers.length, userId });
    
    // Debug auth state
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    console.log('📱 Current session:', session?.user?.id, session?.access_token ? 'Token exists' : 'No token');
    console.log('📱 Session error:', sessionError);
    
    if (!groupName.trim()) {
      toast.error('Please enter a group name');
      return;
    }

    if (selectedUsers.length < 1) {
      toast.error('Please select at least one member');
      return;
    }

    if (selectedUsers.length > 1023) {
      toast.error('Maximum 1023 members allowed (plus you as admin)');
      return;
    }

    setLoading(true);
    try {
      // Check if all selected users are still valid (they might have been deleted)
      const { data: validUsers, error: validationError } = await supabase
        .from('profiles')
        .select('id')
        .in('id', selectedUsers);

      if (validationError) throw validationError;

      const validUserIds = validUsers?.map(u => u.id) || [];
      const invalidUsers = selectedUsers.filter(id => !validUserIds.includes(id));
      
      if (invalidUsers.length > 0) {
        toast.error(`Some selected users are no longer available`);
        return;
      }

      // Ensure we have a valid session before proceeding
      if (!session?.access_token) {
        throw new Error('No valid auth session found. Please sign in again.');
      }

      // Create group
      console.log('📝 Creating group chat...');
      console.log('📝 Using session token:', session.access_token.substring(0, 20) + '...');
      
      const { data: group, error: groupError } = await supabase
        .from('group_chats')
        .insert({
          name: groupName.trim(),
          description: description.trim() || null,
          created_by: userId,
          max_members: 1024 // Set reasonable default
        })
        .select()
        .single();

      if (groupError) {
        console.error('❌ Group creation error:', groupError);
        throw groupError;
      }

      if (!group) {
        throw new Error('No group returned from insert');
      }
      
      console.log('✅ Group created successfully:', group.id);

      // Add creator as admin
      console.log('👑 Adding creator as admin...', { groupId: group.id, userId });
      const { error: creatorError } = await supabase
        .from('group_chat_members')
        .insert({
          group_id: group.id,
          user_id: userId,
          role: 'admin'
        });

      if (creatorError) {
        console.error('❌ Creator member error:', creatorError);
        throw creatorError;
      }
      
      console.log('✅ Creator added as admin');

      // Add selected members in batches
      if (validUserIds.length > 0) {
        console.log('👥 Adding members...', { count: validUserIds.length, memberIds: validUserIds });
        const memberInserts = validUserIds.map(memberId => ({
          group_id: group.id,
          user_id: memberId,
          role: 'member'
        }));

        const { error: membersError } = await supabase
          .from('group_chat_members')
          .insert(memberInserts);

        if (membersError) {
          console.error('❌ Members insert error:', membersError);
          throw membersError;
        }
        
        console.log('✅ All members added successfully');
      }

      toast.success(`Group "${groupName.trim()}" created with ${validUserIds.length + 1} members!`);
      onGroupCreated();
      onClose();
    } catch (error: any) {
      console.error('Error creating group:', error);
      
      // Provide more specific error messages
      if (error.code === '23505') {
        toast.error('A group with this name already exists');
      } else if (error.code === '23503') {
        toast.error('Some selected users are no longer valid');
      } else {
        toast.error(error.message || 'Failed to create group');
      }
    } finally {
      setLoading(false);
    }
  };

  const toggleUserSelection = (userId: string) => {
    setSelectedUsers(prev =>
      prev.includes(userId)
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  // Remove this as we're now using the filteredUsers state

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Create Group Chat
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label htmlFor="group-name">Group Name</Label>
            <Input
              id="group-name"
              placeholder="Enter group name..."
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              maxLength={100}
            />
          </div>

          <div>
            <Label htmlFor="description">Description (Optional)</Label>
            <Textarea
              id="description"
              placeholder="What's this group about?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={500}
              rows={3}
            />
          </div>

          <div>
            <Label>Select Members</Label>
            <div className="mt-2 space-y-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search your connections..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                  disabled={loading}
                />
              </div>

              {selectedUsers.length > 0 && (
                <div className="flex flex-wrap gap-1 p-2 bg-muted rounded-md">
                  {selectedUsers.map(id => {
                    const user = users.find(u => u.id === id);
                    if (!user) return null;
                    return (
                      <Badge
                        key={id}
                        variant="secondary"
                        className="flex items-center gap-1"
                      >
                        {user.username}
                        <button
                          onClick={() => toggleUserSelection(id)}
                          className="ml-1 hover:text-destructive"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    );
                  })}
                </div>
              )}

              <ScrollArea className="h-[200px] border rounded-md p-2">
                {loading ? (
                  <div className="flex items-center justify-center h-full">
                    <div className="text-sm text-muted-foreground">Loading your connections...</div>
                  </div>
                ) : filteredUsers.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-center p-4">
                    <Users className="h-8 w-8 text-muted-foreground mb-2" />
                    <p className="text-sm text-muted-foreground">
                      {searchQuery ? 'No connections match your search' : 'No connections found'}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {!searchQuery && 'Follow users to add them to groups'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {searchLoading && (
                      <div className="text-xs text-muted-foreground p-2">Searching...</div>
                    )}
                    {filteredUsers.map(user => (
                      <div
                        key={user.id}
                        className="flex items-center space-x-3 p-2 rounded-md hover:bg-muted cursor-pointer transition-colors"
                        onClick={() => toggleUserSelection(user.id)}
                      >
                        <Checkbox
                          checked={selectedUsers.includes(user.id)}
                          onCheckedChange={() => toggleUserSelection(user.id)}
                        />
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={user.avatar_url} />
                          <AvatarFallback>
                            {user.full_name?.[0]?.toUpperCase() || user.username?.[0]?.toUpperCase() || 'U'}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{user.full_name || user.username}</p>
                          <p className="text-xs text-muted-foreground truncate">@{user.username}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </div>
          </div>
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          {selectedUsers.length > 0 && (
            <p className="text-xs text-muted-foreground">
              {selectedUsers.length} member{selectedUsers.length === 1 ? '' : 's'} selected
            </p>
          )}
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
            <Button 
              onClick={handleCreateGroup} 
              disabled={loading || !groupName.trim() || selectedUsers.length === 0}
            >
              {loading ? 'Creating...' : 'Create Group'}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};