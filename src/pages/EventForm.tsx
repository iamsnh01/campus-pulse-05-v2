import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface FormSchemaField {
  name: string;
  label: string;
  type: string;
  required?: boolean;
}

interface EventFormModel {
  id: string;
  title: string;
  description: string | null;
  schema: { fields: FormSchemaField[] };
}

export default function EventForm() {
  const { eventId } = useParams();
  const { toast } = useToast();
  const [formModel, setFormModel] = useState<EventFormModel | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const { data, error } = await supabase
          .from('event_forms')
          .select('*')
          .eq('event_id', eventId)
          .limit(1)
          .single();
        if (error) throw error;
        setFormModel(data as any);
        const initial: Record<string, string> = {};
        (data as any).schema?.fields?.forEach((f: FormSchemaField) => (initial[f.name] = ''));
        setValues(initial);
      } catch (e: any) {
        console.error(e);
        toast({ title: 'Error', description: e.message || 'Failed to load form', variant: 'destructive' });
      } finally {
        setLoading(false);
      }
    };
    if (eventId) load();
  }, [eventId]);

  const handleSubmit = async () => {
    if (!formModel) return;
    try {
      setSubmitting(true);
      const { error } = await supabase
        .from('event_form_submissions')
        .insert({ form_id: formModel.id, answers: values });
      if (error) throw error;
      toast({ title: 'Submitted', description: 'Your registration has been recorded.' });
    } catch (e: any) {
      toast({ title: 'Error', description: e.message || 'Failed to submit', variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="p-6">Loading...</div>;
  if (!formModel) return <div className="p-6">No form available for this event.</div>;

  return (
    <div className="max-w-2xl mx-auto p-6">
      <Card>
        <CardHeader>
          <CardTitle>{formModel.title}</CardTitle>
        </CardHeader>
        <CardContent>
          {formModel.description && <p className="text-sm text-muted-foreground mb-4">{formModel.description}</p>}
          <div className="space-y-4">
            {formModel.schema.fields.map((field) => (
              <div key={field.name}>
                <Label>{field.label}{field.required ? ' *' : ''}</Label>
                {field.type === 'textarea' ? (
                  <Textarea
                    value={values[field.name] || ''}
                    onChange={(e) => setValues({ ...values, [field.name]: e.target.value })}
                  />
                ) : (
                  <Input
                    type={field.type}
                    value={values[field.name] || ''}
                    onChange={(e) => setValues({ ...values, [field.name]: e.target.value })}
                  />
                )}
              </div>
            ))}
            <Button onClick={handleSubmit} disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
