import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
// import { ColorPicker } from '@/components/ui/color-picker';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Slider } from '@/components/ui/slider';
import { Palette, Image, Type, MessageSquare } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

const PRESET_THEMES = [
  { name: 'Ocean', primary: '#3b82f6', secondary: '#60a5fa', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' },
  { name: 'Sunset', primary: '#f97316', secondary: '#fb923c', background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)' },
  { name: 'Forest', primary: '#10b981', secondary: '#34d399', background: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)' },
  { name: 'Midnight', primary: '#6366f1', secondary: '#818cf8', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' },
  { name: 'Rose Gold', primary: '#e11d48', secondary: '#f43f5e', background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)' }
];

interface ChatTheme {
  id?: string;
  conversation_id?: string;
  theme_name?: string;
  primary_color: string;
  secondary_color: string;
  background_type: 'solid' | 'gradient' | 'image';
  background_value: string;
  bubble_style: 'rounded' | 'square' | 'bubble';
  font_size: 'small' | 'medium' | 'large';
}

interface ChatThemeDialogProps {
  open: boolean;
  onClose: () => void;
  otherUserId?: string;
  userId: string;
  currentTheme?: ChatTheme;
  onThemeUpdate: (theme: ChatTheme) => void;
}

export const ChatThemeDialog: React.FC<ChatThemeDialogProps> = ({
  open,
  onClose,
  otherUserId,
  userId,
  currentTheme,
  onThemeUpdate
}) => {
  const [theme, setTheme] = useState<ChatTheme>(currentTheme || {
    primary_color: '#3b82f6',
    secondary_color: '#60a5fa',
    background_type: 'solid',
    background_value: '#ffffff',
    bubble_style: 'rounded',
    font_size: 'medium'
  });
  const [loading, setLoading] = useState(false);

  const handleSaveTheme = async () => {
    setLoading(true);
    try {
      if (!otherUserId) {
        toast.error('Cannot save theme: no conversation selected');
        return;
      }

      // Generate conversation_id as "smaller_user_id:larger_user_id"
      const conversationKey = [userId, otherUserId].sort().join(':');
      
      const themeData = {
        conversation_id: conversationKey,
        ...theme,
        created_by: userId,
        updated_at: new Date().toISOString()
      };

      const { data, error } = await supabase
        .from('conversation_themes')
        .upsert(themeData, {
          onConflict: 'conversation_id'
        })
        .select()
        .single();

      if (error) throw error;

      onThemeUpdate(data as ChatTheme);
      toast.success('Theme updated for both users!');
      onClose();
    } catch (error) {
      console.error('Error saving theme:', error);
      toast.error('Failed to save theme');
    } finally {
      setLoading(false);
    }
  };

  const applyPresetTheme = (preset: typeof PRESET_THEMES[0]) => {
    setTheme({
      ...theme,
      theme_name: preset.name,
      primary_color: preset.primary,
      secondary_color: preset.secondary,
      background_type: 'gradient',
      background_value: preset.background
    });
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Palette className="h-5 w-5" />
              {otherUserId ? 'Customize Chat Theme' : 'Select a conversation to customize theme'}
            </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="colors" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="colors">Colors</TabsTrigger>
            <TabsTrigger value="background">Background</TabsTrigger>
            <TabsTrigger value="style">Style</TabsTrigger>
          </TabsList>

          <TabsContent value="colors" className="space-y-4">
            <div>
              <Label>Preset Themes</Label>
              <div className="grid grid-cols-3 gap-2 mt-2">
                {PRESET_THEMES.map((preset) => (
                  <Button
                    key={preset.name}
                    variant="outline"
                    size="sm"
                    onClick={() => applyPresetTheme(preset)}
                    className="justify-start"
                    style={{
                      background: preset.background,
                      color: 'white'
                    }}
                  >
                    {preset.name}
                  </Button>
                ))}
              </div>
            </div>

            <div>
              <Label htmlFor="primary-color">Primary Color</Label>
              <Input
                id="primary-color"
                type="color"
                value={theme.primary_color}
                onChange={(e) => setTheme({ ...theme, primary_color: e.target.value })}
                className="h-10 cursor-pointer"
              />
            </div>

            <div>
              <Label htmlFor="secondary-color">Secondary Color</Label>
              <Input
                id="secondary-color"
                type="color"
                value={theme.secondary_color}
                onChange={(e) => setTheme({ ...theme, secondary_color: e.target.value })}
                className="h-10 cursor-pointer"
              />
            </div>
          </TabsContent>

          <TabsContent value="background" className="space-y-4">
            <div>
              <Label>Background Type</Label>
              <RadioGroup
                value={theme.background_type}
                onValueChange={(value) => setTheme({ ...theme, background_type: value as any })}
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="solid" id="solid" />
                  <Label htmlFor="solid">Solid Color</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="gradient" id="gradient" />
                  <Label htmlFor="gradient">Gradient</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="image" id="image" />
                  <Label htmlFor="image">Image</Label>
                </div>
              </RadioGroup>
            </div>

            {theme.background_type === 'solid' && (
              <div>
                <Label htmlFor="bg-color">Background Color</Label>
                <Input
                  id="bg-color"
                  type="color"
                  value={theme.background_value}
                  onChange={(e) => setTheme({ ...theme, background_value: e.target.value })}
                  className="h-10 cursor-pointer"
                />
              </div>
            )}

            {theme.background_type === 'gradient' && (
              <div>
                <Label htmlFor="gradient">Gradient CSS</Label>
                <Input
                  id="gradient"
                  placeholder="linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
                  value={theme.background_value}
                  onChange={(e) => setTheme({ ...theme, background_value: e.target.value })}
                />
              </div>
            )}

            {theme.background_type === 'image' && (
              <div>
                <Label htmlFor="image-url">Image URL</Label>
                <Input
                  id="image-url"
                  placeholder="https://example.com/background.jpg"
                  value={theme.background_value}
                  onChange={(e) => setTheme({ ...theme, background_value: e.target.value })}
                />
              </div>
            )}
          </TabsContent>

          <TabsContent value="style" className="space-y-4">
            <div>
              <Label>Message Bubble Style</Label>
              <RadioGroup
                value={theme.bubble_style}
                onValueChange={(value) => setTheme({ ...theme, bubble_style: value as any })}
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="rounded" id="rounded" />
                  <Label htmlFor="rounded">Rounded</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="square" id="square" />
                  <Label htmlFor="square">Square</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="bubble" id="bubble" />
                  <Label htmlFor="bubble">Bubble</Label>
                </div>
              </RadioGroup>
            </div>

            <div>
              <Label>Font Size</Label>
              <RadioGroup
                value={theme.font_size}
                onValueChange={(value) => setTheme({ ...theme, font_size: value as any })}
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="small" id="small" />
                  <Label htmlFor="small">Small</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="medium" id="medium" />
                  <Label htmlFor="medium">Medium</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="large" id="large" />
                  <Label htmlFor="large">Large</Label>
                </div>
              </RadioGroup>
            </div>
          </TabsContent>
        </Tabs>

        <div className="flex justify-end space-x-2 mt-4">
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button 
            onClick={handleSaveTheme} 
            disabled={loading || !otherUserId}
          >
            {loading ? 'Saving...' : 'Save Theme'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};