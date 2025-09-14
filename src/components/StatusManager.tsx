import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { usePresence } from '@/hooks/usePresence';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { 
  Settings, 
  Circle,
  Heart,
  Coffee,
  Book,
  Gamepad2,
  Music,
  Code,
  Palette,
  Zap,
  Moon,
  Sun,
  Headphones,
  Users,
  Calendar,
  MessageSquare
} from 'lucide-react';

interface StatusManagerProps {
  className?: string;
  onStatusUpdate?: () => void;
}

const statusOptions = [
  { value: 'available', label: 'Available', color: 'bg-green-500', icon: Circle },
  { value: 'vibing', label: 'Vibing', color: 'bg-blue-500', icon: Circle },
  { value: 'studying', label: 'Studying', color: 'bg-yellow-500', icon: Circle },
  { value: 'offline', label: 'Offline', color: 'bg-gray-400', icon: Circle },
];



const relationshipOptions = [
  { value: 'single', label: 'Single' },
  { value: 'taken', label: 'In a relationship' },
  { value: 'complicated', label: "It's complicated" },
  { value: 'prefer_not_to_say', label: 'Prefer not to say' },
];

export const StatusManager = ({ className = "", onStatusUpdate }: StatusManagerProps) => {
  const { updateStatus, getUserPresence } = usePresence();
  const { toast } = useToast();
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [currentStatus, setCurrentStatus] = useState('available');
  const [relationshipStatus, setRelationshipStatus] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  // Reset relationship status when dialog opens to ensure clean state
  const handleDialogOpen = (open: boolean) => {
    if (open) {
      // Reset to empty state when opening
      setRelationshipStatus('');
      console.log('🔄 Dialog opened, reset relationship status to empty');
    }
    setIsOpen(open);
  };

  // Initialize status and relationship status with current user's data from database
  useEffect(() => {
    const fetchCurrentProfile = async () => {
      if (!user) return;
      
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('status, relationship_status')
          .eq('id', user.id)
          .single();
        
        if (error) {
          console.error('Error fetching current profile:', error);
          return;
        }
        
        if (data?.status) {
          setCurrentStatus(data.status);
          console.log('Initialized status with:', data.status);
        }
        
        if (data?.relationship_status) {
          // Validate the relationship status from database
          const validStatuses = ['single', 'taken', 'complicated', 'prefer_not_to_say'];
          console.log('Raw relationship_status from database:', data.relationship_status);
          console.log('Valid statuses:', validStatuses);
          
          if (validStatuses.includes(data.relationship_status)) {
            setRelationshipStatus(data.relationship_status);
            console.log('✅ Initialized relationship status with valid value:', data.relationship_status);
          } else {
            console.warn('❌ Invalid relationship status from database, resetting:', data.relationship_status);
            setRelationshipStatus('');
            
            // Fix the database value automatically
            try {
              const { error: fixError } = await supabase
                .from('profiles')
                .update({
                  relationship_status: null,
                  updated_at: new Date().toISOString(),
                })
                .eq('id', user.id);
              
              if (fixError) {
                console.error('Failed to fix invalid relationship_status in database:', fixError);
              } else {
                console.log('✅ Fixed invalid relationship_status in database');
              }
            } catch (fixError) {
              console.error('Error fixing database:', fixError);
            }
          }
        }
      } catch (error) {
        console.error('Error fetching current profile:', error);
      }
    };

    fetchCurrentProfile();
  }, [user]);

  const handleStatusUpdate = async () => {
    if (isUpdating) return;
    
    setIsUpdating(true);
    try {
      console.log('Updating status to:', currentStatus);
      console.log('Updating relationship status to:', relationshipStatus);
      
      // Update both status and relationship status
      await updateStatus({
        status: currentStatus as any,
      });

      // Update relationship status separately since it's not part of the presence system
      if (user && relationshipStatus) {
        // Validate relationship status before sending
        const validRelationshipStatuses = ['single', 'taken', 'complicated', 'prefer_not_to_say'];
        console.log('🔍 Validating relationship status before sending:', relationshipStatus);
        console.log('🔍 Valid options:', validRelationshipStatuses);
        
        if (!validRelationshipStatuses.includes(relationshipStatus)) {
          console.error('❌ CRITICAL: Invalid relationship status detected, skipping update:', relationshipStatus);
          toast({
            title: "Error",
            description: `Invalid relationship status: ${relationshipStatus}. Please select a valid option.`,
            variant: "destructive"
          });
          return;
        }
        
        console.log('✅ Sending valid relationship status:', relationshipStatus);
        
        const { error } = await supabase
          .from('profiles')
          .update({
            relationship_status: relationshipStatus as "prefer_not_to_say" | "single" | "taken" | "complicated",
            updated_at: new Date().toISOString(),
          })
          .eq('id', user.id);

        if (error) {
          console.error('Error updating relationship status:', error);
          throw new Error(`Failed to update relationship status: ${error.message}`);
        }
      }

      toast({
        title: "Profile Updated",
        description: "Your status and relationship status have been updated successfully!"
      });

      // Call the callback to refresh profile data
      if (onStatusUpdate) {
        onStatusUpdate();
      }

      setIsOpen(false);
    } catch (error) {
      console.error('Profile update failed:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update profile. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const selectedStatusOption = statusOptions.find(option => option.value === currentStatus);

  return (
    <Dialog open={isOpen} onOpenChange={handleDialogOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className={`gap-2 ${className}`}>
          <Settings className="h-4 w-4" />
          Status
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Circle className="h-5 w-5 text-primary" />
            Update Your Status
          </DialogTitle>
          <DialogDescription>
            Let others know what you're up to and how you're feeling
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Current Status Display */}
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                {selectedStatusOption && (
                  <div className={`w-3 h-3 rounded-full ${selectedStatusOption.color}`} />
                )}
                <div className="flex-1">
                  <p className="font-medium">{selectedStatusOption?.label || 'Available'}</p>

                </div>
              </div>
            </CardContent>
          </Card>

          {/* Status Selection */}
          <div className="space-y-2">
            <Label>Activity Status</Label>
            <Select value={currentStatus} onValueChange={setCurrentStatus}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {statusOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${option.color}`} />
                      {option.label}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>





          {/* Relationship Status */}
          <div className="space-y-2">
            <Label>Relationship Status (Optional)</Label>
            <div className="text-xs text-gray-500 mb-2">
              Current value: <code>{relationshipStatus || 'none'}</code>
            </div>
            <Select 
              value={relationshipStatus} 
              onValueChange={(value) => {
                console.log('🔄 Relationship status changed from:', relationshipStatus, 'to:', value);
                setRelationshipStatus(value);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select relationship status" />
              </SelectTrigger>
              <SelectContent>
                {relationshipOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Quick Status Presets */}
          <div className="space-y-2">
            <Label>Quick Presets</Label>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentStatus('studying')}
                className="gap-2 text-left justify-start"
              >
                <Book className="h-4 w-4" />
                Studying
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentStatus('vibing')}
                className="gap-2 text-left justify-start"
              >
                <Code className="h-4 w-4" />
                Vibing
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentStatus('available')}
                className="gap-2 text-left justify-start"
              >
                <Gamepad2 className="h-4 w-4" />
                Available
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentStatus('vibing')}
                className="gap-2 text-left justify-start"
              >
                <Music className="h-4 w-4" />
                Vibing
              </Button>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4">
            <Button 
              onClick={handleStatusUpdate} 
              disabled={isUpdating}
              className="flex-1"
            >
              {isUpdating ? (
                <>
                  <div className="animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full mr-2" />
                  Updating...
                </>
              ) : (
                'Update Profile'
              )}
            </Button>
            <Button variant="outline" onClick={() => setIsOpen(false)}>
              Cancel
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};