import { useState, useEffect } from 'react';
import { MessageSquare, Plus, Edit, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

interface Channel {
  id: string;
  name: string;
  description: string | null;
  club_id: string;
  created_by: string;
  is_public: boolean;
  working_group_id: string | null;
  created_at: string;
  updated_at: string;
}

interface Props {
  clubId: string;
}

export function ChannelManagement({ clubId }: Props) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [showCreateChannel, setShowCreateChannel] = useState(false);
  const [editingChannel, setEditingChannel] = useState<Channel | null>(null);
  const { toast } = useToast();
  const { user } = useAuth();

  const [newChannel, setNewChannel] = useState({
    name: '',
    description: '',
    is_public: true
  });

  useEffect(() => {
    if (open) {
      fetchChannels();
    }
  }, [open, clubId]);

  const fetchChannels = async () => {
    try {
      const { data, error } = await supabase
        .from('club_channels')
        .select('*')
        .eq('club_id', clubId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setChannels(data || []);
    } catch (error: any) {
      console.error('Error fetching channels:', error);
      toast({ title: 'Error', description: 'Failed to load channels', variant: 'destructive' });
    }
  };

  const createChannel = async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      const { error } = await supabase
        .from('club_channels')
        .insert({
          ...newChannel,
          club_id: clubId,
          created_by: user.id
        });

      if (error) throw error;
      
      toast({ title: 'Channel Created', description: `"#${newChannel.name}" created successfully` });
      setShowCreateChannel(false);
      setNewChannel({ name: '', description: '', is_public: true });
      await fetchChannels();
    } catch (e: any) {
      toast({ title: 'Error', description: e.message || 'Failed to create channel', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const updateChannel = async (channelId: string, updates: Partial<Channel>) => {
    try {
      const { error } = await supabase
        .from('club_channels')
        .update(updates)
        .eq('id', channelId);

      if (error) throw error;
      toast({ title: 'Updated', description: 'Channel updated successfully' });
      setEditingChannel(null);
      await fetchChannels();
    } catch (e: any) {
      toast({ title: 'Error', description: e.message || 'Failed to update channel', variant: 'destructive' });
    }
  };

  const deleteChannel = async (channelId: string) => {
    if (!confirm('Are you sure you want to delete this channel? All messages will be lost.')) return;
    
    try {
      const { error } = await supabase
        .from('club_channels')
        .delete()
        .eq('id', channelId);

      if (error) throw error;
      toast({ title: 'Deleted', description: 'Channel deleted successfully' });
      await fetchChannels();
    } catch (e: any) {
      toast({ title: 'Error', description: e.message || 'Failed to delete channel', variant: 'destructive' });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <MessageSquare className="w-4 h-4 mr-2" />
          Channel Management
        </Button>
      </DialogTrigger>
      
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Channel Management</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Quick Actions */}
          <div className="flex gap-2">
            <Button onClick={() => setShowCreateChannel(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Create New Channel
            </Button>
          </div>

          {/* Channels List */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5" />
                Channels
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {channels.map(channel => (
                  <div key={channel.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <MessageSquare className="w-4 h-4 text-primary" />
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-medium">#{channel.name}</h4>
                          <span className={`px-2 py-1 text-xs rounded ${
                            channel.is_public ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
                          }`}>
                            {channel.is_public ? 'Public' : 'Private'}
                          </span>
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {channel.description || 'No description'}
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setEditingChannel(channel)}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => deleteChannel(channel.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}

                {channels.length === 0 && (
                  <div className="text-center text-muted-foreground py-8">
                    No channels created yet. Create your first channel to get started.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Create Channel Dialog */}
          {showCreateChannel && (
            <Card>
              <CardHeader>
                <CardTitle>Create New Channel</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <Label>Channel Name</Label>
                    <Input 
                      value={newChannel.name} 
                      onChange={e => setNewChannel({...newChannel, name: e.target.value})}
                      placeholder="e.g., general, announcements, events"
                    />
                  </div>
                  
                  <div>
                    <Label>Description</Label>
                    <Textarea 
                      value={newChannel.description} 
                      onChange={e => setNewChannel({...newChannel, description: e.target.value})}
                      placeholder="What is this channel for?"
                    />
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="is_public"
                      checked={newChannel.is_public}
                      onCheckedChange={(checked) => setNewChannel({...newChannel, is_public: checked})}
                    />
                    <Label htmlFor="is_public">Public channel (visible to all members)</Label>
                  </div>
                  
                  <div className="flex gap-2">
                    <Button onClick={createChannel} disabled={loading || !newChannel.name.trim()}>
                      {loading ? 'Creating...' : 'Create Channel'}
                    </Button>
                    <Button variant="outline" onClick={() => setShowCreateChannel(false)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Edit Channel Dialog */}
          {editingChannel && (
            <Card>
              <CardHeader>
                <CardTitle>Edit Channel: #{editingChannel.name}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <Label>Channel Name</Label>
                    <Input 
                      value={editingChannel.name} 
                      onChange={e => setEditingChannel({...editingChannel, name: e.target.value})}
                    />
                  </div>
                  
                  <div>
                    <Label>Description</Label>
                    <Textarea 
                      value={editingChannel.description || ''} 
                      onChange={e => setEditingChannel({...editingChannel, description: e.target.value})}
                    />
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="edit_is_public"
                      checked={editingChannel.is_public}
                      onCheckedChange={(checked) => setEditingChannel({...editingChannel, is_public: checked})}
                    />
                    <Label htmlFor="edit_is_public">Public channel (visible to all members)</Label>
                  </div>
                  
                  <div className="flex gap-2">
                    <Button 
                      onClick={() => updateChannel(editingChannel.id, { 
                        name: editingChannel.name, 
                        description: editingChannel.description,
                        is_public: editingChannel.is_public
                      })}
                      disabled={loading}
                    >
                      {loading ? 'Updating...' : 'Update Channel'}
                    </Button>
                    <Button variant="outline" onClick={() => setEditingChannel(null)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}