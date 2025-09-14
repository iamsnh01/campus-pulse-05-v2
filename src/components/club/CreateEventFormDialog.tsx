import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { FileText, Plus, Settings, Share2, QrCode, Users, Calendar, Clock, MapPin, Globe, Lock, Bell, Zap } from 'lucide-react';

interface Props {
  eventId: string;
}

export function CreateEventFormDialog({ eventId }: Props) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('Event Registration');
  const [description, setDescription] = useState('Fill this form to register for the event.');
  const [formType, setFormType] = useState<'simple' | 'detailed' | 'custom'>('simple');
  const [notifyAll, setNotifyAll] = useState(true);
  const [creating, setCreating] = useState(false);
  const [customFields, setCustomFields] = useState<Array<{name: string, label: string, type: string, required: boolean}>>([]);
  const { toast } = useToast();

  const createForm = async () => {
    if (!user) {
      toast({ title: 'Error', description: 'You must be logged in to create forms', variant: 'destructive' });
      return;
    }

    if (!eventId.trim()) {
      toast({ title: 'Error', description: 'Please select an event first', variant: 'destructive' });
      return;
    }

    try {
      setCreating(true);
      
      // Dynamic form schema based on type
      let formSchema;
      switch (formType) {
        case 'simple':
          formSchema = {
            fields: [
              { name: "full_name", label: "Full Name", type: "text", required: true },
              { name: "email", label: "Email", type: "email", required: true }
            ]
          };
          break;
        case 'detailed':
          formSchema = {
            fields: [
              { name: "full_name", label: "Full Name", type: "text", required: true },
              { name: "email", label: "Email", type: "email", required: true },
              { name: "phone", label: "Phone", type: "tel", required: false },
              { name: "college", label: "College/University", type: "text", required: false },
              { name: "department", label: "Department", type: "text", required: false },
              { name: "year", label: "Year of Study", type: "text", required: false }
            ]
          };
          break;
        case 'custom':
          formSchema = {
            fields: customFields
          };
          break;
        default:
          formSchema = { fields: [] };
      }

      const { error } = await supabase
        .from('event_forms')
        .insert({ 
          event_id: eventId, 
          title, 
          description, 
          schema: formSchema,
          notify_all: notifyAll,
          created_by: user.id,
          is_public: true
        });
        
      if (error) throw error;
      
      toast({ title: 'Form Created', description: 'Registration form created and shared.' });
      setOpen(false);
    } catch (e: any) {
      console.error('Form creation error:', e);
      toast({ title: 'Error', description: e.message || 'Failed to create form', variant: 'destructive' });
    } finally {
      setCreating(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" disabled={!eventId.trim()}>
          <FileText className="w-4 h-4 mr-2" />
          {eventId.trim() ? 'Create Registration Form' : 'Select Event First'}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create Event Registration Form</DialogTitle>
        </DialogHeader>
        <div className="space-y-6">
          {!eventId.trim() && (
            <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <div className="flex items-center gap-2">
                <Bell className="w-5 h-5 text-yellow-600" />
                <p className="text-sm text-yellow-800 font-medium">
                  Please select an event first to create a registration form.
                </p>
              </div>
            </div>
          )}
          
          {/* Form Type Selection */}
          <div className="space-y-3">
            <Label className="text-base font-semibold">Form Type</Label>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div 
                className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                  formType === 'simple' 
                    ? 'border-blue-500 bg-blue-50' 
                    : 'border-gray-200 hover:border-gray-300'
                }`}
                onClick={() => setFormType('simple')}
              >
                <div className="flex items-center gap-2 mb-2">
                  <Users className="w-5 h-5 text-blue-600" />
                  <span className="font-medium">Simple</span>
                </div>
                <p className="text-sm text-gray-600">Basic info: Name & Email</p>
              </div>
              
              <div 
                className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                  formType === 'detailed' 
                    ? 'border-blue-500 bg-blue-50' 
                    : 'border-gray-200 hover:border-gray-300'
                }`}
                onClick={() => setFormType('detailed')}
              >
                <div className="flex items-center gap-2 mb-2">
                  <FileText className="w-5 h-5 text-blue-600" />
                  <span className="font-medium">Detailed</span>
                </div>
                <p className="text-sm text-gray-600">Extended info: Contact & Academic</p>
              </div>
              
              <div 
                className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                  formType === 'custom' 
                    ? 'border-blue-500 bg-blue-50' 
                    : 'border-gray-200 hover:border-gray-300'
                }`}
                onClick={() => setFormType('custom')}
              >
                <div className="flex items-center gap-2 mb-2">
                  <Settings className="w-5 h-5 text-blue-600" />
                  <span className="font-medium">Custom</span>
                </div>
                <p className="text-sm text-gray-600">Build your own form fields</p>
              </div>
            </div>
          </div>
          
          {/* Form Details */}
          <div className="space-y-4">
            <div>
              <Label className="text-base font-semibold">Form Details</Label>
              <Input 
                value={title} 
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Form title"
                className="mt-2"
              />
            </div>
            
            <div>
              <Label>Description</Label>
              <Textarea 
                value={description} 
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Form description"
                rows={3}
              />
            </div>
          </div>
          
          {/* Custom Fields for Custom Form Type */}
          {formType === 'custom' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="text-base font-semibold">Custom Fields</Label>
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm"
                  onClick={() => setCustomFields([...customFields, { name: '', label: '', type: 'text', required: false }])}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Field
                </Button>
              </div>
              
              <div className="space-y-3">
                {customFields.map((field, index) => (
                  <div key={index} className="flex gap-3 items-end p-3 border rounded-lg">
                    <div className="flex-1">
                      <Label className="text-sm">Field Name</Label>
                      <Input
                        value={field.name}
                        onChange={(e) => {
                          const newFields = [...customFields];
                          newFields[index].name = e.target.value;
                          setCustomFields(newFields);
                        }}
                        placeholder="e.g., phone_number"
                        className="mt-1"
                      />
                    </div>
                    <div className="flex-1">
                      <Label className="text-sm">Display Label</Label>
                      <Input
                        value={field.label}
                        onChange={(e) => {
                          const newFields = [...customFields];
                          newFields[index].label = e.target.value;
                          setCustomFields(newFields);
                        }}
                        placeholder="e.g., Phone Number"
                        className="mt-1"
                      />
                    </div>
                    <div className="w-24">
                      <Label className="text-sm">Type</Label>
                      <Select 
                        value={field.type} 
                        onValueChange={(value) => {
                          const newFields = [...customFields];
                          newFields[index].type = value;
                          setCustomFields(newFields);
                        }}
                      >
                        <SelectTrigger className="mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="text">Text</SelectItem>
                          <SelectItem value="email">Email</SelectItem>
                          <SelectItem value="tel">Phone</SelectItem>
                          <SelectItem value="number">Number</SelectItem>
                          <SelectItem value="select">Select</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Switch
                        id={`required-${index}`}
                        checked={field.required}
                        onCheckedChange={(checked) => {
                          const newFields = [...customFields];
                          newFields[index].required = checked;
                          setCustomFields(newFields);
                        }}
                      />
                      <Label htmlFor={`required-${index}`} className="text-sm">Required</Label>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setCustomFields(customFields.filter((_, i) => i !== index))}
                      className="text-red-600 hover:text-red-700"
                    >
                      Remove
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          {/* Notification Settings */}
          <div className="space-y-3">
            <Label className="text-base font-semibold">Notification Settings</Label>
            <div className="flex items-center space-x-2">
              <Switch
                id="notify_all"
                checked={notifyAll}
                onCheckedChange={setNotifyAll}
              />
              <Label htmlFor="notify_all">Notify all members when form is submitted</Label>
            </div>
          </div>
          
          <Button 
            onClick={createForm} 
            disabled={creating || !eventId.trim()}
            className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg hover:shadow-xl transition-all duration-200"
          >
            {creating ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Creating Form...
              </>
            ) : (
              <>
                <FileText className="w-4 h-4 mr-2" />
                Create Registration Form
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
