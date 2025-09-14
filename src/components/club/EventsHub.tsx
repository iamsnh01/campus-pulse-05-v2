import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { SimpleEventManagement } from './SimpleEventManagement';
import { CreateEventFormDialog } from './CreateEventFormDialog';
import { 
  Calendar, 
  Clock, 
  MapPin, 
  Users, 
  Plus, 
  CheckCircle, 
  XCircle,
  Video,
  Phone,
  ExternalLink,
  Star,
  TrendingUp,
  FileText,
  Image,
  Mic,
  Bell,
  Globe,
  Search,
  Filter,
  SortAsc,
  SortDesc,
  CalendarDays
} from 'lucide-react';

interface EventsHubProps {
  clubId: string;
  membership?: any;
}

interface Event {
  id: string;
  title: string;
  description: string;
  banner_url?: string;
  event_date: string;
  venue: string;
  max_attendees: number;
  is_public: boolean;
  registration_required: boolean;
  status: 'draft' | 'published' | 'cancelled' | 'completed';
  created_by: string;
  attendee_count: number;
  created_at: string;
  profiles?: {
    full_name: string;
    username: string;
    avatar_url?: string;
    profile_pic_url?: string | null;
  };
}

export const EventsHub = ({ clubId, membership }: EventsHubProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'date' | 'title' | 'attendees'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [clubOwnerId, setClubOwnerId] = useState<string | null>(null);
  const [newEvent, setNewEvent] = useState({
    title: '',
    description: '',
    date: '',
    time: '',
    venue: '',
    max_attendees: 50,
    is_public: false,
    registration_required: true
  });

  useEffect(() => {
    fetchEvents();
    fetchClubOwner();
  }, [clubId]);

  const fetchClubOwner = async () => {
    try {
      const { data, error } = await supabase
        .from('clubs')
        .select('owner_id')
        .eq('id', clubId)
        .single();
      
      if (!error && data) {
        setClubOwnerId(data.owner_id);
      }
    } catch (error) {
      console.error('Error fetching club owner:', error);
    }
  };

  const fetchEvents = async () => {
    try {
      const { data, error } = await supabase
        .from('club_events')
        .select('id, title, description, banner_url, event_date, venue, max_attendees, is_public, registration_required, status, created_by, created_at')
        .eq('club_id', clubId)
        .order('event_date', { ascending: true });

      if (error) throw error;

      if (data && data.length > 0) {
        // Fetch profile data for event creators
        const creatorIds = [...new Set(data.map(event => event.created_by))];
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, full_name, username, profile_pic_url, avatar_url')
          .in('id', creatorIds);

        const profilesMap = profiles?.reduce((acc, profile) => {
          acc[profile.id] = profile;
          return acc;
        }, {} as Record<string, any>) || {};

        // Fetch registration counts
        const eventIds = data.map(e => e.id);
        const { data: regs } = await supabase
          .from('club_event_registrations')
          .select('event_id')
          .in('event_id', eventIds);

        const counts: Record<string, number> = {};
        (regs || []).forEach(r => {
          counts[r.event_id] = (counts[r.event_id] || 0) + 1;
        });

        const eventsWithExtras: Event[] = data.map(event => ({
          ...event,
          attendee_count: counts[event.id] || 0,
          profiles: profilesMap[event.created_by] || null
        }));

        setEvents(eventsWithExtras);
      } else {
        setEvents([]);
      }
    } catch (error) {
      console.error('Error fetching events:', error);
      toast({
        title: "Error",
        description: "Failed to load events.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  // Filter and sort events
  const filteredAndSortedEvents = events
    .filter(event => {
      const matchesSearch = event.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           event.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           event.venue.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = statusFilter === 'all' || event.status === statusFilter;
      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      let comparison = 0;
      switch (sortBy) {
        case 'date':
          comparison = new Date(a.event_date).getTime() - new Date(b.event_date).getTime();
          break;
        case 'title':
          comparison = a.title.localeCompare(b.title);
          break;
        case 'attendees':
          comparison = a.attendee_count - b.attendee_count;
          break;
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });

  const registerForEvent = async (eventId: string) => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('club_event_registrations')
        .insert({
          event_id: eventId,
          user_id: user.id
        });

      if (error) throw error;

      // Create notification for event creator about new registration
      try {
        const { data: currentUserProfile } = await supabase
          .from('profiles')
          .select('full_name, username')
          .eq('id', user.id)
          .single();

        const registrantName = currentUserProfile?.full_name || currentUserProfile?.username || 'Someone';

        // Get event details to find the creator
        const { data: eventData } = await supabase
          .from('club_events')
          .select('created_by, title')
          .eq('id', eventId)
          .single();

        if (eventData && eventData.created_by !== user.id) {
          // Try RPC first, then direct insert
          const { error: notificationError } = await supabase
            .rpc('create_notification', {
              p_user_id: eventData.created_by,
              p_type: 'post',
              p_title: 'New Event Registration',
              p_message: `${registrantName} registered for your event: ${eventData.title}`,
              p_related_user_id: user.id
            });

          if (notificationError) {
            console.error('Failed to create event registration notification:', notificationError);
            // Try direct insert
            await supabase
              .from('notifications')
              .insert({
                user_id: eventData.created_by,
                type: 'post',
                title: 'New Event Registration',
                message: `${registrantName} registered for your event: ${eventData.title}`,
                related_user_id: user.id
              });
          }
        }
      } catch (notificationErr) {
        console.error('Event registration notification creation error:', notificationErr);
      }

      toast({
        title: "Success",
        description: "Successfully registered for the event!",
      });

      fetchEvents();
    } catch (error) {
      console.error('Error registering for event:', error);
      toast({
        title: "Error",
        description: "Failed to register for event. You may already be registered.",
        variant: "destructive"
      });
    }
  };

  const canCreateEvent = () => {
    console.log('canCreateEvent - membership:', membership);
    console.log('canCreateEvent - user:', user);
    console.log('canCreateEvent - clubOwnerId:', clubOwnerId);
    
    // Check if user is the club owner (highest priority)
    if (clubOwnerId === user?.id) {
      console.log('canCreateEvent - user is club owner');
      return true;
    }
    
    // Check if user has a membership with appropriate role
    if (membership && membership.role && ['owner', 'admin', 'team_lead'].includes(membership.role)) {
      console.log('canCreateEvent - user has role:', membership.role);
      return true;
    }
    
    console.log('canCreateEvent - no permissions found, returning false');
    return false;
  };

  const getEventStatus = (event: Event) => {
    const now = new Date();
    const eventDate = new Date(event.event_date);
    
    if (event.status === 'cancelled') return 'cancelled';
    if (event.status === 'completed') return 'completed';
    if (eventDate < now) return 'past';
    if (eventDate.getTime() - now.getTime() < 24 * 60 * 60 * 1000) return 'upcoming';
    return 'future';
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'upcoming': return <Badge className="bg-green-500 text-white">Upcoming</Badge>;
      case 'future': return <Badge variant="outline">Future</Badge>;
      case 'past': return <Badge variant="secondary">Past</Badge>;
      case 'cancelled': return <Badge className="bg-red-500 text-white">Cancelled</Badge>;
      case 'completed': return <Badge className="bg-blue-500 text-white">Completed</Badge>;
      default: return <Badge variant="outline">Unknown</Badge>;
    }
  };

  const formatEventDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatEventTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const createEvent = async () => {
    if (!user || !newEvent.title.trim() || !newEvent.date) return;

    try {
      const eventDateTime = new Date(`${newEvent.date}T${newEvent.time || '00:00'}`);
      
      const { error } = await supabase
        .from('club_events')
        .insert({
          club_id: clubId,
          title: newEvent.title.trim(),
          description: newEvent.description.trim(),
          event_date: eventDateTime.toISOString(),
          venue: newEvent.venue.trim(),
          max_attendees: newEvent.max_attendees,
          is_public: newEvent.is_public,
          registration_required: newEvent.registration_required,
          status: 'published',
          created_by: user.id
        });

      if (error) throw error;

      toast({
        title: "Success",
        description: "Event created successfully!",
      });

      setNewEvent({
        title: '',
        description: '',
        date: '',
        time: '',
        venue: '',
        max_attendees: 50,
        is_public: false,
        registration_required: true
      });
      setShowCreateDialog(false);
      fetchEvents();
    } catch (error) {
      console.error('Error creating event:', error);
      toast({
        title: "Error",
        description: "Failed to create event. Please try again.",
        variant: "destructive"
      });
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map(i => (
          <Card key={i}>
            <CardContent className="p-6">
              <div className="animate-pulse space-y-4">
                <div className="h-6 bg-muted rounded w-3/4"></div>
                <div className="h-4 bg-muted rounded w-1/2"></div>
                <div className="space-y-2">
                  <div className="h-4 bg-muted rounded"></div>
                  <div className="h-4 bg-muted rounded w-2/3"></div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Enhanced Header */}
      <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl p-6 border border-blue-100">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h2 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
              <CalendarDays className="w-8 h-8 text-blue-600" />
              Events Hub
            </h2>
            <p className="text-gray-600 mt-2">Create, manage, and discover amazing club events</p>
          </div>
          

          
          {/* Always show create button for now */}
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button 
                className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg hover:shadow-xl transition-all duration-200"
              >
                <Plus className="h-4 w-4 mr-2" />
                Create Event
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Create New Event</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="title">Event Title</Label>
                  <Input
                    id="title"
                    value={newEvent.title}
                    onChange={(e) => setNewEvent({...newEvent, title: e.target.value})}
                    placeholder="Enter event title"
                  />
                </div>
                
                <div>
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={newEvent.description}
                    onChange={(e) => setNewEvent({...newEvent, description: e.target.value})}
                    placeholder="Describe your event..."
                    rows={4}
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="date">Date</Label>
                    <Input
                      id="date"
                      type="date"
                      value={newEvent.date}
                      onChange={(e) => setNewEvent({...newEvent, date: e.target.value})}
                    />
                  </div>
                  <div>
                    <Label htmlFor="time">Time</Label>
                    <Input
                      id="time"
                      type="time"
                      value={newEvent.time}
                      onChange={(e) => setNewEvent({...newEvent, time: e.target.value})}
                    />
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="venue">Venue</Label>
                  <Input
                    id="venue"
                    value={newEvent.venue}
                    onChange={(e) => setNewEvent({...newEvent, venue: e.target.value})}
                    placeholder="Event location or venue"
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="max_attendees">Max Attendees</Label>
                    <Input
                      id="max_attendees"
                      type="number"
                      value={newEvent.max_attendees}
                      onChange={(e) => setNewEvent({...newEvent, max_attendees: parseInt(e.target.value)})}
                      min="1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="registration">Registration Required</Label>
                    <Select 
                      value={newEvent.registration_required ? 'yes' : 'no'}
                      onValueChange={(value) => setNewEvent({...newEvent, registration_required: value === 'yes'})}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="yes">Yes</SelectItem>
                        <SelectItem value="no">No</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="is_public"
                    checked={newEvent.is_public}
                    onChange={(e) => setNewEvent({...newEvent, is_public: e.target.checked})}
                  />
                  <Label htmlFor="is_public">Make this event public</Label>
                </div>
                
                <div className="flex justify-end space-x-2">
                  <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                    Cancel
                  </Button>
                  <Button onClick={createEvent} disabled={!newEvent.title.trim() || !newEvent.date}>
                    <Calendar className="h-4 w-4 mr-2" />
                    Create Event
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
        
        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-6">
          <div className="bg-white rounded-lg p-4 border border-blue-200 shadow-sm">
            <div className="flex items-center gap-3">
              <Calendar className="w-6 h-6 text-blue-600" />
              <div>
                <p className="text-2xl font-bold text-gray-900">{events.length}</p>
                <p className="text-sm text-gray-600">Total Events</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg p-4 border border-green-200 shadow-sm">
            <div className="flex items-center gap-3">
              <Users className="w-6 h-6 text-green-600" />
              <div>
                <p className="text-2xl font-bold text-gray-900">
                  {events.reduce((sum, e) => sum + e.attendee_count, 0)}
                </p>
                <p className="text-sm text-gray-600">Total Attendees</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg p-4 border border-purple-200 shadow-sm">
            <div className="flex items-center gap-3">
              <Star className="w-6 h-6 text-purple-600" />
              <div>
                <p className="text-2xl font-bold text-gray-900">
                  {events.filter(e => e.status === 'published').length}
                </p>
                <p className="text-sm text-gray-600">Active Events</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg p-4 border border-orange-200 shadow-sm">
            <div className="flex items-center gap-3">
              <TrendingUp className="w-6 h-6 text-orange-600" />
              <div>
                <p className="text-2xl font-bold text-gray-900">
                  {events.filter(e => e.is_public).length}
                </p>
                <p className="text-sm text-gray-600">Public Events</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Search and Filter Controls */}
      <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="flex-1 max-w-md">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search events..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-32">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="published">Published</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
              </SelectContent>
            </Select>
            
            <Select value={sortBy} onValueChange={(value: string) => setSortBy(value as 'date' | 'title' | 'attendees')}>
              <SelectTrigger className="w-32">
                <SortAsc className="w-4 h-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="date">Date</SelectItem>
                <SelectItem value="title">Title</SelectItem>
                <SelectItem value="attendees">Attendees</SelectItem>
              </SelectContent>
            </Select>
            
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
            >
              {sortOrder === 'asc' ? <SortAsc className="w-4 h-4" /> : <SortDesc className="w-4 h-4" />}
            </Button>
          </div>
        </div>
      </div>

      {/* Events List */}
      <div className="space-y-4">
        {events.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <Calendar className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-semibold mb-2">No events yet</h3>
              <p className="text-muted-foreground mb-4">
                No events have been created for this club yet.
              </p>
              {canCreateEvent() && (
                <Button onClick={() => setShowCreateDialog(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Create First Event
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          filteredAndSortedEvents.map((event) => {
            const eventStatus = getEventStatus(event);
            const isUpcoming = eventStatus === 'upcoming';
            const isPast = eventStatus === 'past';
            
            return (
              <Card key={event.id} className={`${isUpcoming ? 'border-green-200 bg-green-50/30' : ''} ${isPast ? 'opacity-75' : ''}`}>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="text-xl font-semibold">{event.title}</h3>
                        {getStatusBadge(eventStatus)}
                        {event.is_public && (
                          <Badge variant="outline" className="text-xs">
                            <Globe className="h-3 w-3 mr-1" />
                            Public
                          </Badge>
                        )}
                      </div>
                      
                      <p className="text-muted-foreground mb-3">
                        {event.description}
                      </p>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                        <div className="flex items-center space-x-2">
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                          <span>{formatEventDate(event.event_date)}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Clock className="h-4 w-4 text-muted-foreground" />
                          <span>{formatEventTime(event.event_date)}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <MapPin className="h-4 w-4 text-muted-foreground" />
                          <span>{event.venue}</span>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-4 mt-4 text-sm text-muted-foreground">
                        <div className="flex items-center space-x-1">
                          <Users className="h-4 w-4" />
                          <span>{event.attendee_count}/{event.max_attendees} registered</span>
                        </div>
                        {event.profiles && (
                          <div className="flex items-center space-x-1">
                            <span>by {event.profiles.full_name || event.profiles.username}</span>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    {event.banner_url && (
                      <img 
                        src={event.banner_url} 
                        alt={event.title}
                        className="w-24 h-24 object-cover rounded-lg ml-4"
                      />
                    )}
                  </div>
                  
                  {/* Event Actions */}
                  <div className="flex items-center justify-between pt-4 border-t">
                    <div className="flex items-center space-x-2">
                      {event.registration_required && eventStatus !== 'past' && eventStatus !== 'cancelled' && (
                        <Button 
                          size="sm" 
                          onClick={() => registerForEvent(event.id)}
                          disabled={event.attendee_count >= event.max_attendees}
                        >
                          {event.attendee_count >= event.max_attendees ? 'Full' : 'RSVP'}
                        </Button>
                      )}
                      
                      {eventStatus === 'upcoming' && (
                        <Button variant="outline" size="sm">
                          <Bell className="h-4 w-4 mr-2" />
                          Remind Me
                        </Button>
                      )}
                      
                      <Button variant="outline" size="sm">
                        <ExternalLink className="h-4 w-4 mr-2" />
                        Details
                      </Button>
                      
                      {canCreateEvent() && (
                        <CreateEventFormDialog eventId={event.id} />
                      )}
                    </div>
                    
                    {eventStatus === 'upcoming' && (
                      <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                        <TrendingUp className="h-4 w-4" />
                        <span>Event starts soon!</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

    </div>
  );
};
