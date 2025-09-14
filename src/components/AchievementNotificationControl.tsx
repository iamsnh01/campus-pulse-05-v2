import React from 'react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useBadges } from '@/hooks/useBadges';
import { Bell, BellOff } from 'lucide-react';

export const AchievementNotificationControl: React.FC = () => {
  const { 
    notificationsEnabled, 
    toggleAchievementNotifications, 
    clearAchievementNotifications 
  } = useBadges();

  const handleToggle = (enabled: boolean) => {
    toggleAchievementNotifications(enabled);
    if (!enabled) {
      clearAchievementNotifications();
    }
  };

  return (
    <div className="flex items-center space-x-2 p-2 bg-muted/50 rounded-lg">
      <Switch
        id="achievement-notifications"
        checked={notificationsEnabled}
        onCheckedChange={handleToggle}
      />
      <Label htmlFor="achievement-notifications" className="text-sm">
        Achievement Notifications
      </Label>
      {notificationsEnabled ? (
        <Bell className="h-4 w-4 text-green-500" />
      ) : (
        <BellOff className="h-4 w-4 text-muted-foreground" />
      )}
      <Button
        variant="outline"
        size="sm"
        onClick={() => clearAchievementNotifications()}
        className="ml-2"
      >
        Clear All
      </Button>
    </div>
  );
};
