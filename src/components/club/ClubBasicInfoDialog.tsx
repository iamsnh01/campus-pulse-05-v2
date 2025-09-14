import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface Props {
  clubId: string;
  initial?: Partial<{ name: string; tagline: string; description: string; college: string; department: string; faculty_advisor: string; type: string }>;
  onSuccess?: () => void;
}

export function ClubBasicInfoDialog({ clubId, initial, onSuccess }: Props) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: initial?.name || '',
    tagline: initial?.tagline || '',
    description: initial?.description || '',
    college: initial?.college || '',
    department: initial?.department || '',
    faculty_advisor: initial?.faculty_advisor || '',
    type: initial?.type || 'Other',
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
      toast({ title: 'Saved', description: 'Basic info updated' });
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
        <Button variant="outline">Edit Basic Info</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Club Info</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Name</Label>
            <Input value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/>
          </div>
          <div>
            <Label>Tagline</Label>
            <Input value={form.tagline} onChange={e=>setForm({...form,tagline:e.target.value})} placeholder="One-line pitch about your club"/>
          </div>
          <div>
            <Label>Description</Label>
            <Textarea value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/>
          </div>
          <div>
            <Label>Category</Label>
            <select value={form.type} onChange={e=>setForm({...form,type:e.target.value})} className="w-full px-3 py-2 border rounded-md">
              <option value="Tech">Tech</option>
              <option value="Cultural">Cultural</option>
              <option value="Arts">Arts</option>
              <option value="Sports">Sports</option>
              <option value="Social">Social</option>
              <option value="Academic">Academic</option>
              <option value="Research">Research</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div>
            <Label>College</Label>
            <Input value={form.college} onChange={e=>setForm({...form,college:e.target.value})}/>
          </div>
          <div>
            <Label>Department</Label>
            <Input value={form.department} onChange={e=>setForm({...form,department:e.target.value})}/>
          </div>
          <div>
            <Label>Faculty Advisor</Label>
            <Input value={form.faculty_advisor} onChange={e=>setForm({...form,faculty_advisor:e.target.value})} placeholder="Faculty member's name or email"/>
          </div>
          <div className="flex justify-end">
            <Button onClick={save} disabled={saving}>{saving ? 'Saving...' : 'Save'}</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}


