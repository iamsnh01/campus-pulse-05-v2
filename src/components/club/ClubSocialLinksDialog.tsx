import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface Props {
  clubId: string;
  initial?: Partial<{ website_url: string | null; instagram_url: string | null; linkedin_url: string | null }>;
  onSuccess?: () => void;
}

export function ClubSocialLinksDialog({ clubId, initial, onSuccess }: Props) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    website_url: initial?.website_url || '',
    instagram_url: initial?.instagram_url || '',
    linkedin_url: initial?.linkedin_url || '',
  });
  const { toast } = useToast();

  const save = async () => {
    setSaving(true);
    try {
      const { error } = await supabase
        .from('clubs')
        .update(form as any)
        .eq('id', clubId);
      if (error) throw error;
      toast({ title: 'Saved', description: 'Social links updated' });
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
        <Button variant="outline">Edit Social Links</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Social Links</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Website</Label>
            <Input value={form.website_url} onChange={e=>setForm({...form,website_url:e.target.value})}/>
          </div>
          <div>
            <Label>Instagram</Label>
            <Input value={form.instagram_url} onChange={e=>setForm({...form,instagram_url:e.target.value})}/>
          </div>
          <div>
            <Label>LinkedIn</Label>
            <Input value={form.linkedin_url} onChange={e=>setForm({...form,linkedin_url:e.target.value})}/>
          </div>
          <div className="flex justify-end">
            <Button onClick={save} disabled={saving}>{saving ? 'Saving...' : 'Save'}</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}


