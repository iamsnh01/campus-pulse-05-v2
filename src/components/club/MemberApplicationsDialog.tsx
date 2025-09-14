import { useState, useEffect } from 'react';
import { Users, Check, X, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface Application {
  id: string;
  user_id: string;
  status: string;
  created_at: string;
  notes: string | null;
  profiles: {
    full_name: string | null;
    username: string | null;
  } | null;
}

interface MemberApplicationsDialogProps {
  clubId: string;
}

export function MemberApplicationsDialog({ clubId }: MemberApplicationsDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [applications, setApplications] = useState<Application[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    if (open) {
      fetchApplications();
    }
  }, [open, clubId]);

  const fetchApplications = async () => {
    try {
      const { data: applicationsData, error } = await supabase
        .from('club_applications')
        .select('id, user_id, status, created_at, notes')
        .eq('club_id', clubId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Get profiles for applicants
      const userIds = applicationsData?.map(app => app.user_id) || [];
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('id, full_name, username')
        .in('id', userIds);

      const applicationsWithProfiles = (applicationsData || []).map(app => ({
        ...app,
        profiles: profilesData?.find(p => p.id === app.user_id) || null
      }));

      setApplications(applicationsWithProfiles);
    } catch (error) {
      console.error('Error fetching applications:', error);
      toast({
        title: "Error",
        description: "Failed to load applications.",
        variant: "destructive"
      });
    }
  };

  const handleApplication = async (applicationId: string, action: 'accepted' | 'rejected') => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from('club_applications')
        .update({ 
          status: action,
          reviewed_at: new Date().toISOString()
        })
        .eq('id', applicationId);

      if (error) throw error;

      // If approved, add user to club members
      if (action === 'accepted') {
        const application = applications.find(app => app.id === applicationId);
        if (application) {
          const { error: memberError } = await supabase
            .from('club_members')
            .insert({
              club_id: clubId,
              user_id: application.user_id,
              role: 'general_member'
            });

          if (memberError) throw memberError;
        }
      }

      toast({
        title: action === 'accepted' ? "Application approved" : "Application rejected",
        description: `The membership application has been ${action}.`,
      });

      fetchApplications();
    } catch (error) {
      console.error('Error handling application:', error);
      toast({
        title: "Error",
        description: "Failed to process application. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'applied':
        return <Badge variant="secondary"><Clock className="w-3 h-3 mr-1" />Pending</Badge>;
      case 'accepted':
        return <Badge variant="default" className="bg-green-500"><Check className="w-3 h-3 mr-1" />Approved</Badge>;
      case 'rejected':
        return <Badge variant="destructive"><X className="w-3 h-3 mr-1" />Rejected</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Users className="w-4 h-4 mr-2" />
          View Requests
        </Button>
      </DialogTrigger>
      
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Membership Applications</DialogTitle>
          <DialogDescription>
            Review and manage membership requests for your club.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 max-h-96 overflow-y-auto">
          {applications.length > 0 ? (
            applications.map((application) => (
              <div key={application.id} className="border rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                      <Users className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="font-medium">
                        {application.profiles?.full_name || application.profiles?.username || 'Unknown User'}
                      </h4>
                      <p className="text-sm text-muted-foreground">
                        Applied {new Date(application.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  {getStatusBadge(application.status)}
                </div>

                {application.notes && (
                  <p className="text-sm text-muted-foreground bg-muted p-2 rounded">
                    {application.notes}
                  </p>
                )}

                {application.status === 'applied' && (
                  <div className="flex gap-2">
                    <Button 
                      size="sm" 
                      onClick={() => handleApplication(application.id, 'accepted')}
                      disabled={loading}
                      className="bg-green-500 hover:bg-green-600"
                    >
                      <Check className="w-4 h-4 mr-1" />
                      Approve
                    </Button>
                    <Button 
                      size="sm" 
                      variant="destructive"
                      onClick={() => handleApplication(application.id, 'rejected')}
                      disabled={loading}
                    >
                      <X className="w-4 h-4 mr-1" />
                      Reject
                    </Button>
                  </div>
                )}
              </div>
            ))
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              No membership applications found.
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}