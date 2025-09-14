import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface Props {
  clubId: string;
  onSuccess?: () => void;
}

export function ClubBrandingDialog({ clubId, onSuccess }: Props) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [logo, setLogo] = useState<File | null>(null);
  const [banner, setBanner] = useState<File | null>(null);
  const { toast } = useToast();

  const upload = async (file: File, pathPrefix: string) => {
    const filePath = `${pathPrefix}/${clubId}/${Date.now()}_${file.name}`;
    const { data, error } = await supabase.storage.from('club-assets').upload(filePath, file);
    if (error) throw error;
    const { data: urlData } = supabase.storage.from('club-assets').getPublicUrl(filePath);
    return urlData.publicUrl;
  };

  const save = async () => {
    setSaving(true);
    try {
      const updates: any = {};
      if (logo) updates.logo_url = await upload(logo, 'logos');
      if (banner) updates.banner_url = await upload(banner, 'banners');
      if (Object.keys(updates).length > 0) {
        const { error } = await supabase.from('clubs').update(updates).eq('id', clubId);
        if (error) throw error;
      }
      toast({ title: 'Saved', description: 'Branding updated' });
      setOpen(false);
      onSuccess?.();
    } catch (e:any) {
      toast({ title: 'Error', description: e.message || 'Failed to save', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">Branding</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Branding</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Logo</Label>
            <Input type="file" accept="image/*" onChange={e=>setLogo((e.target.files?.[0] as File) || null)}/>
          </div>
          <div>
            <Label>Banner</Label>
            <Input type="file" accept="image/*" onChange={e=>setBanner((e.target.files?.[0] as File) || null)}/>
          </div>
          <div className="flex justify-end">
            <Button onClick={save} disabled={saving}>{saving ? 'Saving...' : 'Save'}</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}


