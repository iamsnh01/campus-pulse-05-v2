import { useState, useEffect } from 'react';
import { Link, Instagram, Linkedin, Globe, Github, Youtube } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface Club {
  website_url: string | null;
  instagram_url: string | null;
  linkedin_url: string | null;
  external_links: any;
}

interface ExternalIntegrationsDialogProps {
  clubId: string;
  onSuccess: () => void;
}

export function ExternalIntegrationsDialog({ clubId, onSuccess }: ExternalIntegrationsDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    website_url: '',
    instagram_url: '',
    linkedin_url: '',
    github_url: '',
    youtube_url: '',
    discord_url: ''
  });
  const { toast } = useToast();

  useEffect(() => {
    if (open) {
      fetchClubData();
    }
  }, [open, clubId]);

  const fetchClubData = async () => {
    try {
      const { data: club, error } = await supabase
        .from('clubs')
        .select('website_url, instagram_url, linkedin_url, external_links')
        .eq('id', clubId)
        .single();

      if (error) throw error;

      if (club) {
        const external_links = club.external_links as any || {};
        setFormData({
          website_url: club.website_url || '',
          instagram_url: club.instagram_url || '',
          linkedin_url: club.linkedin_url || '',
          github_url: external_links.github || '',
          youtube_url: external_links.youtube || '',
          discord_url: external_links.discord || ''
        });
      }
    } catch (error) {
      console.error('Error fetching club data:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const external_links = {
        github: formData.github_url || null,
        youtube: formData.youtube_url || null,
        discord: formData.discord_url || null
      };

      const { error } = await supabase
        .from('clubs')
        .update({
          website_url: formData.website_url || null,
          instagram_url: formData.instagram_url || null,
          linkedin_url: formData.linkedin_url || null,
          external_links
        })
        .eq('id', clubId);

      if (error) throw error;

      toast({
        title: "Integrations updated",
        description: "External links and integrations have been updated.",
      });

      setOpen(false);
      onSuccess();
    } catch (error) {
      console.error('Error updating integrations:', error);
      toast({
        title: "Error",
        description: "Failed to update integrations. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const integrations = [
    { key: 'website_url', label: 'Website', icon: Globe, placeholder: 'https://yourwebsite.com' },
    { key: 'instagram_url', label: 'Instagram', icon: Instagram, placeholder: 'https://instagram.com/yourclub' },
    { key: 'linkedin_url', label: 'LinkedIn', icon: Linkedin, placeholder: 'https://linkedin.com/company/yourclub' },
    { key: 'github_url', label: 'GitHub', icon: Github, placeholder: 'https://github.com/yourclub' },
    { key: 'youtube_url', label: 'YouTube', icon: Youtube, placeholder: 'https://youtube.com/@yourclub' },
    { key: 'discord_url', label: 'Discord', icon: Link, placeholder: 'https://discord.gg/yourserver' }
  ];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Link className="w-4 h-4 mr-2" />
          Manage
        </Button>
      </DialogTrigger>
      
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>External Integrations</DialogTitle>
          <DialogDescription>
            Connect your club's social media accounts and external platforms.
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4 max-h-96 overflow-y-auto">
          {integrations.map(({ key, label, icon: Icon, placeholder }) => (
            <div key={key}>
              <Label htmlFor={key} className="flex items-center gap-2">
                <Icon className="w-4 h-4" />
                {label}
              </Label>
              <Input
                id={key}
                type="url"
                placeholder={placeholder}
                value={formData[key as keyof typeof formData]}
                onChange={(e) => setFormData(prev => ({ ...prev, [key]: e.target.value }))}
              />
            </div>
          ))}
          
          <div className="bg-muted p-4 rounded-lg">
            <h4 className="font-medium mb-2">Integration Benefits</h4>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>• Social media links appear on your club profile</li>
              <li>• Members can easily find your other platforms</li>
              <li>• Improves club discoverability</li>
              <li>• Professional appearance for external visitors</li>
            </ul>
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
              {loading ? "Updating..." : "Save Integrations"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}