import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Bell, X, Check } from 'lucide-react';
import { useRealtimeNotifications } from '@/hooks/useRealtimeNotifications';
import { 
  isNotificationSupported, 
  getNotificationPermission,
  requestNotificationPermission as safeRequestPermission
} from '@/utils/iosCompatibility';
import { toast } from '@/components/ui/use-toast';

export const NotificationPermissionRequest = () => {
  const [showRequest, setShowRequest] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [isRequesting, setIsRequesting] = useState(false);
  const { requestNotificationPermission } = useRealtimeNotifications();

  useEffect(() => {
    const hasRequested = localStorage.getItem('notification_permission_requested');
    if (!hasRequested && isNotificationSupported) {
      const currentPermission = getNotificationPermission();
      if (currentPermission === 'default') {
        setShowRequest(true);
      }
    }
    setPermission(isNotificationSupported ? getNotificationPermission() : 'denied');
  }, []);

  const handleRequestPermission = async () => {
    if (!isNotificationSupported) {
      console.log('Notifications not supported in this browser');
      return;
    }

    try {
      const permission = await safeRequestPermission();
      setPermission(permission);
      
      if (permission === 'granted') {
        setShowRequest(false);
        localStorage.setItem('notification_permission_requested', 'true');
        toast({
          title: 'Notifications enabled!',
          description: 'You will now receive notifications for new messages and activities.',
          duration: 3000,
        });
      } else {
        toast({
          title: 'Permission denied',
          description: 'You can enable notifications later in your browser settings.',
          duration: 3000,
        });
      }
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      toast({
        title: 'Error',
        description: 'Failed to request notification permission. Please try again.',
        duration: 3000,
      });
    }
  };

  const handleDismiss = () => {
    setShowRequest(false);
    localStorage.setItem('notification_permission_requested', 'true');
  };

  // Don't show if notifications are not supported
  if (!isNotificationSupported || !showRequest || permission !== 'default') {
    return null;
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 animate-in slide-in-from-bottom-2">
      <Card className="w-80 shadow-xl border-2 border-primary/20 bg-gradient-to-r from-background to-primary/5">
        <CardContent className="p-4">
          <div className="flex items-start space-x-3">
            <div className="flex-shrink-0">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <Bell className="h-5 w-5 text-primary" />
              </div>
            </div>
            
            <div className="flex-1 min-w-0">
              <h3 className="text-sm font-semibold text-foreground mb-1">
                Enable Notifications 🔔
              </h3>
              <p className="text-xs text-muted-foreground mb-3">
                Get real-time updates about messages, likes, and important activities on Connect X.
              </p>
              
              <div className="flex space-x-2">
                <Button
                  size="sm"
                  onClick={handleRequestPermission}
                  disabled={isRequesting}
                  className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground"
                >
                  {isRequesting ? (
                    <>
                      <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-current mr-2"></div>
                      Enabling...
                    </>
                  ) : (
                    <>
                      <Check className="h-3 w-3 mr-1" />
                      Enable
                    </>
                  )}
                </Button>
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleDismiss}
                  className="px-3"
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
