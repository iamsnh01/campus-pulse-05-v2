import { useState, useEffect } from 'react';
import { Palette } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface ClubThemeDialogProps {
  clubId: string;
  onSuccess: () => void;
}

export function ClubThemeDialog({ clubId, onSuccess }: ClubThemeDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [themeColor, setThemeColor] = useState('#3b82f6');
  const { toast } = useToast();

  useEffect(() => {
    if (open) {
      fetchClubTheme();
    }
  }, [open, clubId]);

  const fetchClubTheme = async () => {
    try {
      const { data: club, error } = await supabase
        .from('clubs')
        .select('theme_color')
        .eq('id', clubId)
        .single();

      if (error) throw error;

      if (club?.theme_color) {
        setThemeColor(club.theme_color);
      }
    } catch (error) {
      console.error('Error fetching club theme:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase
        .from('clubs')
        .update({ theme_color: themeColor })
        .eq('id', clubId);

      if (error) throw error;

      toast({
        title: "Theme updated",
        description: "Club theme color has been updated.",
      });

      setOpen(false);
      onSuccess();
    } catch (error) {
      console.error('Error updating theme:', error);
      toast({
        title: "Error",
        description: "Failed to update theme. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const presetColors = [
    '#3b82f6', // Blue
    '#ef4444', // Red
    '#10b981', // Green
    '#f59e0b', // Yellow
    '#8b5cf6', // Purple
    '#ec4899', // Pink
    '#06b6d4', // Cyan
    '#84cc16', // Lime
  ];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Palette className="w-4 h-4 mr-2" />
          Customize
        </Button>
      </DialogTrigger>
      
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Club Theme</DialogTitle>
          <DialogDescription>
            Customize your club's theme color and branding.
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <Label htmlFor="theme-color">Primary Theme Color</Label>
            <div className="space-y-3">
              <Input
                id="theme-color"
                type="color"
                value={themeColor}
                onChange={(e) => setThemeColor(e.target.value)}
                className="w-full h-12"
              />
              
              <div className="grid grid-cols-4 gap-2">
                {presetColors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className="w-12 h-12 rounded-lg border-2 border-muted hover:scale-105 transition-transform"
                    style={{ backgroundColor: color }}
                    onClick={() => setThemeColor(color)}
                    title={`Use ${color}`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="bg-muted p-4 rounded-lg space-y-2">
            <h4 className="font-medium">Theme Preview</h4>
            <div className="flex items-center gap-2">
              <div 
                className="w-6 h-6 rounded"
                style={{ backgroundColor: themeColor }}
              />
              <span className="text-sm text-muted-foreground">
                Selected color: {themeColor}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              This color will be used for buttons, links, and accent elements throughout your club's interface.
            </p>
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
            <Button type="submit" disabled={loading}>
              {loading ? "Updating..." : "Save Theme"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}