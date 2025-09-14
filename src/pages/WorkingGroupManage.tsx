import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Users, MessageSquare, CheckSquare, FolderOpen, Settings, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { CreateTaskDialog } from '@/components/club/CreateTaskDialog';
import { UploadFileDialog } from '@/components/club/UploadFileDialog';
import { AddWorkingGroupMemberDialog } from '@/components/club/AddWorkingGroupMemberDialog';

interface WorkingGroup {
  id: string;
  name: string;
  description: string | null;
  lead_id: string | null;
  member_count: number;
  club_id: string;
  created_at: string;
}

interface Task {
  id: string;
  title: string;
  description: string | null;
  status: 'todo' | 'in_progress' | 'done';
  priority: number;
  due_date: string | null;
  assigned_to: string | null;
  assigned_by: string;
  created_at: string;
}

interface Message {
  id: string;
  content: string;
  user_id: string;
  created_at: string;
  profiles?: {
    full_name: string | null;
    username: string | null;
  } | null;
}

interface Resource {
  id: string;
  title: string;
  description: string | null;
  file_url: string;
  file_type: string;
  uploaded_by: string;
  created_at: string;
}

interface Member {
  id: string;
  user_id: string;
  role: string;
  joined_at: string;
  profiles: {
    full_name: string | null;
    username: string | null;
  } | null;
}

export function WorkingGroupManage() {
  const { clubId, groupId } = useParams<{ clubId: string; groupId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [workingGroup, setWorkingGroup] = useState<WorkingGroup | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [newMessage, setNewMessage] = useState('');

  const handleRefreshData = async () => {
    if (!groupId) return;
    
    try {
      // Refetch tasks
      const { data: tasksData } = await supabase
        .from('club_tasks')
        .select('*')
        .eq('working_group_id', groupId)
        .order('created_at', { ascending: false });

      setTasks(tasksData || []);

      // Refetch resources
      const { data: resourcesData } = await supabase
        .from('club_resources')
        .select('*')
        .eq('working_group_id', groupId)
        .order('created_at', { ascending: false });

      setResources(resourcesData || []);

      // Refetch members
      const { data: membersData } = await supabase
        .from('working_group_members')
        .select('id, user_id, role, joined_at')
        .eq('working_group_id', groupId)
        .order('joined_at', { ascending: true });

      if (membersData) {
        // Get profiles for these members
        const userIds = membersData.map(m => m.user_id);
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('id, full_name, username')
          .in('id', userIds);

        const membersWithProfiles = membersData.map(member => ({
          ...member,
          profiles: profilesData?.find(p => p.id === member.user_id) || null
        }));

        setMembers(membersWithProfiles);
      }
    } catch (error) {
      console.error('Error refreshing data:', error);
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      if (!groupId || !user) return;
      
      setLoading(true);
      try {
        // Fetch working group details
        const { data: group, error: groupError } = await supabase
          .from('club_working_groups')
          .select('*')
          .eq('id', groupId)
          .single();

        if (groupError) throw groupError;
        setWorkingGroup(group);

        // Check if user is member of this working group or club owner
        const { data: membership } = await supabase
          .from('working_group_members')
          .select('*')
          .eq('working_group_id', groupId)
          .eq('user_id', user.id)
          .single();

        const { data: club } = await supabase
          .from('clubs')
          .select('owner_id')
          .eq('id', group.club_id)
          .single();

        if (!membership && club?.owner_id !== user.id) {
          navigate(`/clubs/${clubId}/manage`);
          toast({
            title: "Access denied",
            description: "You're not a member of this working group.",
            variant: "destructive"
          });
          return;
        }

        // Fetch tasks
        const { data: tasksData } = await supabase
          .from('club_tasks')
          .select('*')
          .eq('working_group_id', groupId)
          .order('created_at', { ascending: false });

        setTasks(tasksData || []);

        // Fetch private channel and messages
        const { data: channel } = await supabase
          .from('club_channels')
          .select('id')
          .eq('working_group_id', groupId)
          .eq('is_public', false)
          .single();

        if (channel) {
          const { data: messagesData } = await supabase
            .from('club_channel_messages')
            .select('id, content, user_id, created_at')
            .eq('channel_id', channel.id)
            .order('created_at', { ascending: true })
            .limit(50);

          // Get user profiles separately
          const userIds = [...new Set(messagesData?.map(m => m.user_id) || [])];
          const { data: profiles } = await supabase
            .from('profiles')
            .select('id, full_name, username')
            .in('id', userIds);

          const messagesWithProfiles = (messagesData || []).map(msg => ({
            ...msg,
            profiles: profiles?.find(p => p.id === msg.user_id) || null
          }));

          setMessages(messagesWithProfiles);
        }

        // Fetch resources
        const { data: resourcesData } = await supabase
          .from('club_resources')
          .select('*')
          .eq('working_group_id', groupId)
          .order('created_at', { ascending: false });

        setResources(resourcesData || []);

        // Fetch members
        await handleRefreshData();

      } catch (error) {
        console.error('Error fetching working group data:', error);
        toast({
          title: "Error",
          description: "Failed to load working group data.",
          variant: "destructive"
        });
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [groupId, user, navigate, clubId, toast]);

  const sendMessage = async () => {
    if (!newMessage.trim() || !user || !workingGroup) return;

    try {
      // Get or create private channel
      let { data: channel } = await supabase
        .from('club_channels')
        .select('id')
        .eq('working_group_id', groupId)
        .eq('is_public', false)
        .single();

      if (!channel) {
        const { data: newChannel, error } = await supabase
          .from('club_channels')
          .insert({
            club_id: workingGroup.club_id,
            name: `${workingGroup.name} Private`,
            description: `Private channel for ${workingGroup.name}`,
            is_public: false,
            working_group_id: groupId,
            created_by: user.id
          })
          .select()
          .single();

        if (error) throw error;
        channel = newChannel;
      }

      // Send message
      const { data: message, error } = await supabase
        .from('club_channel_messages')
        .insert({
          channel_id: channel.id,
          user_id: user.id,
          content: newMessage.trim()
        })
        .select('id, content, user_id, created_at')
        .single();

      if (error) throw error;

      // Get user profile for the message
      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name, username')
        .eq('id', user.id)
        .single();

      setMessages(prev => [...prev, { ...message, profiles: profile }]);
      setNewMessage('');
    } catch (error) {
      console.error('Error sending message:', error);
      toast({
        title: "Error",
        description: "Failed to send message.",
        variant: "destructive"
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto p-4">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-muted rounded w-1/3"></div>
            <div className="h-4 bg-muted rounded w-2/3"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!workingGroup) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto p-4 max-w-6xl">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <Button variant="ghost" size="sm" onClick={() => navigate(`/clubs/${clubId}/manage`)}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Club Management
          </Button>
        </div>

        {/* Working Group Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold">{workingGroup.name}</h1>
            <p className="text-muted-foreground">{workingGroup.description}</p>
            <div className="flex items-center gap-2 mt-2">
              <Badge variant="secondary">
                <Users className="w-3 h-3 mr-1" />
                {workingGroup.member_count} members
              </Badge>
            </div>
          </div>
        </div>

        {/* Working Group Tabs */}
        <Tabs defaultValue="communication" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="communication">Communication</TabsTrigger>
            <TabsTrigger value="tasks">Task Board</TabsTrigger>
            <TabsTrigger value="files">File Storage</TabsTrigger>
            <TabsTrigger value="members">Members</TabsTrigger>
          </TabsList>

          <TabsContent value="communication" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <MessageSquare className="w-5 h-5 mr-2" />
                  Private Team Chat
                </CardTitle>
                <CardDescription>
                  Internal communication for {workingGroup.name} members only
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Messages */}
                  <div className="h-96 overflow-y-auto border rounded-lg p-4 space-y-3">
                    {messages.length > 0 ? (
                      messages.map((message) => (
                        <div key={message.id} className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-sm">
                              {message.profiles?.full_name || message.profiles?.username || 'Anonymous'}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {new Date(message.created_at).toLocaleTimeString()}
                            </span>
                          </div>
                          <p className="text-sm">{message.content}</p>
                        </div>
                      ))
                    ) : (
                      <p className="text-muted-foreground text-center">
                        No messages yet. Start the conversation!
                      </p>
                    )}
                  </div>

                  {/* Message Input */}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Type your message..."
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                      className="flex-1 px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                    <Button onClick={sendMessage} disabled={!newMessage.trim()}>
                      Send
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="tasks" className="mt-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center">
                      <CheckSquare className="w-5 h-5 mr-2" />
                      Task Board
                    </CardTitle>
                    <CardDescription>
                      Manage internal work and assignments for {workingGroup.name}
                    </CardDescription>
                  </div>
                  <CreateTaskDialog 
                    workingGroupId={groupId!}
                    clubId={clubId!}
                    onSuccess={handleRefreshData}
                  />
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* To Do */}
                  <div>
                    <h3 className="font-semibold mb-3 text-destructive">To Do</h3>
                    <div className="space-y-2">
                      {tasks.filter(t => t.status === 'todo').map(task => (
                        <Card key={task.id} className="p-3">
                          <h4 className="font-medium text-sm">{task.title}</h4>
                          {task.description && (
                            <p className="text-xs text-muted-foreground mt-1">{task.description}</p>
                          )}
                          {task.due_date && (
                            <p className="text-xs text-warning mt-1">
                              Due: {new Date(task.due_date).toLocaleDateString()}
                            </p>
                          )}
                        </Card>
                      ))}
                      {tasks.filter(t => t.status === 'todo').length === 0 && (
                        <p className="text-muted-foreground text-sm">No tasks</p>
                      )}
                    </div>
                  </div>

                  {/* In Progress */}
                  <div>
                    <h3 className="font-semibold mb-3 text-warning">In Progress</h3>
                    <div className="space-y-2">
                      {tasks.filter(t => t.status === 'in_progress').map(task => (
                        <Card key={task.id} className="p-3">
                          <h4 className="font-medium text-sm">{task.title}</h4>
                          {task.description && (
                            <p className="text-xs text-muted-foreground mt-1">{task.description}</p>
                          )}
                          {task.due_date && (
                            <p className="text-xs text-warning mt-1">
                              Due: {new Date(task.due_date).toLocaleDateString()}
                            </p>
                          )}
                        </Card>
                      ))}
                      {tasks.filter(t => t.status === 'in_progress').length === 0 && (
                        <p className="text-muted-foreground text-sm">No tasks</p>
                      )}
                    </div>
                  </div>

                  {/* Done */}
                  <div>
                    <h3 className="font-semibold mb-3 text-success">Done</h3>
                    <div className="space-y-2">
                      {tasks.filter(t => t.status === 'done').map(task => (
                        <Card key={task.id} className="p-3 opacity-75">
                          <h4 className="font-medium text-sm">{task.title}</h4>
                          {task.description && (
                            <p className="text-xs text-muted-foreground mt-1">{task.description}</p>
                          )}
                        </Card>
                      ))}
                      {tasks.filter(t => t.status === 'done').length === 0 && (
                        <p className="text-muted-foreground text-sm">No completed tasks</p>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="files" className="mt-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center">
                      <FolderOpen className="w-5 h-5 mr-2" />
                      Team File Storage
                    </CardTitle>
                    <CardDescription>
                      Design files, documents, and resources for {workingGroup.name}
                    </CardDescription>
                  </div>
                  <UploadFileDialog 
                    clubId={clubId!}
                    workingGroupId={groupId!}
                    onSuccess={handleRefreshData}
                  />
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {resources.length > 0 ? (
                    resources.map((resource) => (
                      <div key={resource.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div>
                          <h4 className="font-medium">{resource.title}</h4>
                          {resource.description && (
                            <p className="text-sm text-muted-foreground">{resource.description}</p>
                          )}
                          <p className="text-xs text-muted-foreground">
                            Uploaded {new Date(resource.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        <Button variant="outline" size="sm" asChild>
                          <a href={resource.file_url} target="_blank" rel="noopener noreferrer">
                            Download
                          </a>
                        </Button>
                      </div>
                    ))
                  ) : (
                    <p className="text-muted-foreground text-center py-8">
                      No files uploaded yet. Upload design files, documents, and resources for your team.
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="members" className="mt-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center">
                      <Users className="w-5 h-5 mr-2" />
                      Team Members
                    </CardTitle>
                    <CardDescription>
                      Manage members and roles for {workingGroup.name}
                    </CardDescription>
                  </div>
                  <AddWorkingGroupMemberDialog 
                    workingGroupId={groupId!}
                    clubId={clubId!}
                    onSuccess={handleRefreshData}
                  />
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {members.length > 0 ? (
                    members.map((member) => (
                      <div key={member.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                            <Users className="w-4 h-4" />
                          </div>
                          <div>
                            <h4 className="font-medium">
                              {member.profiles?.full_name || member.profiles?.username || 'Unknown Member'}
                            </h4>
                            <p className="text-sm text-muted-foreground capitalize">{member.role}</p>
                          </div>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Joined {new Date(member.joined_at).toLocaleDateString()}
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-muted-foreground text-center py-8">
                      No members in this working group yet. Add some members to get started!
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}