import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

interface CreateEventDialogProps {
  clubId: string;
  onSuccess: () => void;
}

export function CreateEventDialog({ clubId, onSuccess }: CreateEventDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    venue: '',
    eventDate: '',
    eventTime: '',
    maxAttendees: '',
    isPublic: false,
    registrationRequired: true
  });
  const { toast } = useToast();
  const { user } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.eventDate || !formData.eventTime || !user) return;

    setLoading(true);
    try {
      // Combine date and time
      const eventDateTime = new Date(`${formData.eventDate}T${formData.eventTime}`);

      const { error } = await supabase
        .from('club_events')
        .insert({
          club_id: clubId,
          title: formData.title.trim(),
          description: formData.description.trim() || null,
          venue: formData.venue.trim() || null,
          event_date: eventDateTime.toISOString(),
          max_attendees: formData.maxAttendees ? parseInt(formData.maxAttendees) : null,
          is_public: formData.isPublic,
          registration_required: formData.registrationRequired,
          status: 'published',
          created_by: user.id
        });

      if (error) throw error;

      // Create notification for club members about new event
      try {
        const { data: currentUserProfile } = await supabase
          .from('profiles')
          .select('full_name, username')
          .eq('id', user.id)
          .single();

        const creatorName = currentUserProfile?.full_name || currentUserProfile?.username || 'Someone';

        // Get club members (excluding the creator)
        const { data: clubMembers } = await supabase
          .from('club_members')
          .select('user_id')
          .eq('club_id', clubId)
          .neq('user_id', user.id);

        if (clubMembers && clubMembers.length > 0) {
          const memberIds = clubMembers.map(member => member.user_id);
          
          // Create notifications for each member
          const notificationPromises = memberIds.map(async (memberId) => {
            try {
              const { error: notificationError } = await supabase
                .rpc('create_notification', {
                  p_user_id: memberId,
                  p_type: 'post',
                  p_title: 'New Event Created',
                  p_message: `${creatorName} created a new event: ${formData.title}`,
                  p_related_user_id: user.id
                });

              if (notificationError) {
                // Try direct insert
                await supabase
                  .from('notifications')
                  .insert({
                    user_id: memberId,
                    type: 'post',
                    title: 'New Event Created',
                    message: `${creatorName} created a new event: ${formData.title}`,
                    related_user_id: user.id
                  });
              }
            } catch (notificationErr) {
              console.error('Event creation notification error for member:', memberId, notificationErr);
            }
          });

          // Wait for all notifications to be created
          await Promise.all(notificationPromises);
          console.log(`Created notifications for ${memberIds.length} club members about new event`);
        }
      } catch (notificationErr) {
        console.error('Event creation notification error:', notificationErr);
      }

      toast({
        title: "Event created",
        description: `${formData.title} has been created successfully!`,
      });

      setFormData({
        title: '',
        description: '',
        venue: '',
        eventDate: '',
        eventTime: '',
        maxAttendees: '',
        isPublic: false,
        registrationRequired: true
      });
      setOpen(false);
      onSuccess();
    } catch (error) {
      console.error('Error creating event:', error);
      toast({
        title: "Error",
        description: "Failed to create event. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="w-4 h-4 mr-2" />
          Create Event
        </Button>
      </DialogTrigger>
      
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Create New Event</DialogTitle>
          <DialogDescription>
            Organize meetings, workshops, social events, and more for your club.
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="title">Event Title *</Label>
            <Input
              id="title"
              placeholder="Enter event title..."
              value={formData.title}
              onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
              required
            />
          </div>
          
          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              placeholder="Describe your event, agenda, what to expect..."
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              rows={4}
            />
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="date">Date *</Label>
              <Input
                id="date"
                type="date"
                value={formData.eventDate}
                onChange={(e) => setFormData(prev => ({ ...prev, eventDate: e.target.value }))}
                required
              />
            </div>
            
            <div>
              <Label htmlFor="time">Time *</Label>
              <Input
                id="time"
                type="time"
                value={formData.eventTime}
                onChange={(e) => setFormData(prev => ({ ...prev, eventTime: e.target.value }))}
                required
              />
            </div>
          </div>
          
          <div>
            <Label htmlFor="venue">Venue</Label>
            <Input
              id="venue"
              placeholder="Where will this event take place?"
              value={formData.venue}
              onChange={(e) => setFormData(prev => ({ ...prev, venue: e.target.value }))}
            />
          </div>
          
          <div>
            <Label htmlFor="maxAttendees">Max Attendees (Optional)</Label>
            <Input
              id="maxAttendees"
              type="number"
              placeholder="Leave empty for unlimited"
              value={formData.maxAttendees}
              onChange={(e) => setFormData(prev => ({ ...prev, maxAttendees: e.target.value }))}
              min="1"
            />
          </div>
          
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <Switch
                id="registration"
                checked={formData.registrationRequired}
                onCheckedChange={(checked) => setFormData(prev => ({ ...prev, registrationRequired: checked }))}
              />
              <Label htmlFor="registration">Require RSVP/Registration</Label>
            </div>
            
            <div className="flex items-center space-x-2">
              <Switch
                id="public"
                checked={formData.isPublic}
                onCheckedChange={(checked) => setFormData(prev => ({ ...prev, isPublic: checked }))}
              />
              <Label htmlFor="public">Make public (visible to non-members)</Label>
            </div>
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
            <Button type="submit" disabled={loading || !formData.title.trim() || !formData.eventDate || !formData.eventTime}>
              {loading ? "Creating..." : "Create Event"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}