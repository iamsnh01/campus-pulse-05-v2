import { useState } from 'react';
import { Users, Settings, MessageSquare, FolderOpen, CheckSquare } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

interface WorkingGroup {
  id: string;
  name: string;
  description: string | null;
  lead_id: string | null;
  member_count: number;
  created_at: string;
}

interface WorkingGroupCardProps {
  workingGroup: WorkingGroup;
  onManage: (groupId: string) => void;
  isOwner: boolean;
}

export function WorkingGroupCard({ workingGroup, onManage, isOwner }: WorkingGroupCardProps) {
  const [showDetails, setShowDetails] = useState(false);

  return (
    <>
      <Card className="hover:shadow-md transition-shadow">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <CardTitle className="text-lg">{workingGroup.name}</CardTitle>
              <CardDescription className="mt-1">
                {workingGroup.description || "No description provided"}
              </CardDescription>
            </div>
            <Badge variant="secondary" className="ml-2">
              <Users className="w-3 h-3 mr-1" />
              {workingGroup.member_count}
            </Badge>
          </div>
        </CardHeader>
        
        <CardContent className="pt-0">
          <div className="flex items-center justify-between">
            <div className="flex space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowDetails(true)}
              >
                <FolderOpen className="w-4 h-4 mr-1" />
                View
              </Button>
              
              {isOwner && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onManage(workingGroup.id)}
                >
                  <Settings className="w-4 h-4 mr-1" />
                  Manage
                </Button>
              )}
            </div>
            
            <div className="flex space-x-1">
              <div className="w-2 h-2 bg-primary rounded-full" title="Active channel" />
              <div className="w-2 h-2 bg-muted rounded-full" title="Task board" />
              <div className="w-2 h-2 bg-muted rounded-full" title="File storage" />
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog open={showDetails} onOpenChange={setShowDetails}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{workingGroup.name}</DialogTitle>
            <DialogDescription>
              Working group details and activities
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6">
            <div>
              <h4 className="font-semibold mb-2">Description</h4>
              <p className="text-muted-foreground">
                {workingGroup.description || "No description provided"}
              </p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center">
                    <MessageSquare className="w-4 h-4 mr-2" />
                    Private Channel
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">
                    Team communication hub
                  </p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center">
                    <CheckSquare className="w-4 h-4 mr-2" />
                    Task Board
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">
                    Internal work management
                  </p>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center">
                    <FolderOpen className="w-4 h-4 mr-2" />
                    File Storage
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground">
                    Design files & resources
                  </p>
                </CardContent>
              </Card>
            </div>
            
            <div>
              <h4 className="font-semibold mb-3">Recent Activity</h4>
              <div className="space-y-2">
                <div className="text-sm text-muted-foreground">
                  No recent activity
                </div>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}