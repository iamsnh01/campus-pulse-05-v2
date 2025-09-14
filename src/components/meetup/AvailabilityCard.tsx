import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Coffee, BookOpen, Utensils, Activity, Users, Clock, MapPin, Zap } from 'lucide-react';

interface AvailabilityCardProps {
  onGoLive: (availability: any) => void;
  campusLocations: any[];
}

const intents = [
  { id: 'eat', label: 'Eat', icon: Utensils, color: 'bg-orange-100 text-orange-700' },
  { id: 'study', label: 'Study', icon: BookOpen, color: 'bg-blue-100 text-blue-700' },
  { id: 'coffee', label: 'Coffee', icon: Coffee, color: 'bg-amber-100 text-amber-700' },
  { id: 'activity', label: 'Activity', icon: Activity, color: 'bg-green-100 text-green-700' },
];

const durations = [
  { value: 15, label: '15 min' },
  { value: 30, label: '30 min' },
  { value: 45, label: '45 min' },
  { value: 60, label: '1 hour' },
  { value: 90, label: '1.5 hours' },
  { value: 120, label: '2 hours' },
];

const startTimes = [
  { value: 'now', label: 'Now' },
  { value: 10, label: 'In 10 min' },
  { value: 20, label: 'In 20 min' },
  { value: 30, label: 'In 30 min' },
  { value: 45, label: 'In 45 min' },
  { value: 60, label: 'In 1 hour' },
];

export const AvailabilityCard = ({ onGoLive, campusLocations }: AvailabilityCardProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    intent: '',
    startTime: 'now',
    duration: 30,
    locationId: '',
    groupMode: false,
    visibility: 'everyone'
  });

  const handleSubmit = async () => {
    if (!formData.intent || !formData.locationId) {
      toast({
        title: 'Missing Information',
        description: 'Please select an intent and location.',
        variant: 'destructive'
      });
      return;
    }

    setLoading(true);
    try {
      const startsAt = formData.startTime === 'now' 
        ? new Date()
        : new Date(Date.now() + parseInt(formData.startTime.toString()) * 60 * 1000);
      
      const expiresAt = new Date(startsAt.getTime() + formData.duration * 60 * 1000);

      const { data, error } = await (supabase as any)
        .from('availability_cards')
        .insert({
          user_id: user?.id,
          intent: formData.intent,
          starts_at: startsAt.toISOString(),
          expires_at: expiresAt.toISOString(),
          location_id: formData.locationId,
          group_mode: formData.groupMode,
          visibility: formData.visibility,
          status: 'active'
        })
        .select()
        .single();

      if (error) throw error;

      toast({
        title: 'You\'re Live!',
        description: `Looking for ${formData.intent} buddies for ${formData.duration} minutes.`
      });

      onGoLive(data);
    } catch (error) {
      console.error('Error creating availability card:', error);
      toast({
        title: 'Error',
        description: 'Failed to go live. Please try again.',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Zap className="h-5 w-5 text-primary" />
          Create Availability
        </CardTitle>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* Intent Selection */}
        <div className="space-y-3">
          <Label className="text-sm font-medium">What do you want to do?</Label>
          <div className="grid grid-cols-2 gap-2">
            {intents.map((intent) => {
              const Icon = intent.icon;
              return (
                <Button
                  key={intent.id}
                  variant={formData.intent === intent.id ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setFormData({ ...formData, intent: intent.id })}
                  className="flex items-center gap-2 h-12"
                >
                  <Icon className="h-4 w-4" />
                  {intent.label}
                </Button>
              );
            })}
          </div>
        </div>

        {/* Time & Duration */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label className="text-sm font-medium">Start</Label>
            <Select value={formData.startTime} onValueChange={(value) => 
              setFormData({ ...formData, startTime: value })
            }>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {startTimes.map((time) => (
                  <SelectItem key={time.value} value={time.value.toString()}>
                    {time.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="text-sm font-medium">Duration</Label>
            <Select value={formData.duration.toString()} onValueChange={(value) => 
              setFormData({ ...formData, duration: parseInt(value) })
            }>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {durations.map((duration) => (
                  <SelectItem key={duration.value} value={duration.value.toString()}>
                    {duration.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Location */}
        <div className="space-y-2">
          <Label className="text-sm font-medium flex items-center gap-2">
            <MapPin className="h-4 w-4" />
            Location
          </Label>
          <Select value={formData.locationId} onValueChange={(value) => 
            setFormData({ ...formData, locationId: value })
          }>
            <SelectTrigger>
              <SelectValue placeholder="Select a location" />
            </SelectTrigger>
            <SelectContent>
              {campusLocations.map((location) => (
                <SelectItem key={location.id} value={location.id}>
                  {location.name} - {location.location_type}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Group Mode Toggle */}
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label className="text-sm font-medium flex items-center gap-2">
              <Users className="h-4 w-4" />
              Group Mode
            </Label>
            <p className="text-xs text-muted-foreground">
              Match with other groups (2-3 people)
            </p>
          </div>
          <Switch
            checked={formData.groupMode}
            onCheckedChange={(checked) => 
              setFormData({ ...formData, groupMode: checked })
            }
          />
        </div>

        {/* Visibility */}
        <div className="space-y-2">
          <Label className="text-sm font-medium">Visible to</Label>
          <Select value={formData.visibility} onValueChange={(value) => 
            setFormData({ ...formData, visibility: value })
          }>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="everyone">Everyone at campus</SelectItem>
              <SelectItem value="same_department">Same department</SelectItem>
              <SelectItem value="same_year">Same year</SelectItem>
              <SelectItem value="friends">Friends only</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Go Live Button */}
        <Button 
          onClick={handleSubmit} 
          disabled={loading || !formData.intent || !formData.locationId}
          className="w-full"
          size="lg"
        >
          {loading ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
              Going Live...
            </>
          ) : (
            <>
              <Zap className="h-4 w-4 mr-2" />
              Go Live
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
};