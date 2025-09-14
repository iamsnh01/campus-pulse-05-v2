import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useBadges } from '@/hooks/useBadges';
import { Award, Lock } from 'lucide-react';

interface BadgeDisplayProps {
  variant?: 'grid' | 'compact' | 'list';
  showProgress?: boolean;
  className?: string;
}

export const BadgeDisplay = ({ 
  variant = 'grid', 
  showProgress = false,
  className = "" 
}: BadgeDisplayProps) => {
  const { getUserBadgeInfo, getAvailableBadges, userBadges } = useBadges();
  
  const earnedBadges = getUserBadgeInfo();
  const allBadges = getAvailableBadges();
  const unearnedBadges = allBadges.filter(badge => !userBadges.includes(badge.id));

  if (variant === 'compact') {
    return (
      <div className={`flex flex-wrap gap-2 ${className}`}>
        {earnedBadges.slice(0, 5).map((badge) => (
          <div
            key={badge.id}
            className={`flex items-center gap-1 px-2 py-1 rounded-full bg-gradient-to-r ${badge.color} text-white text-xs font-medium`}
            title={`${badge.name}: ${badge.description}`}
          >
            <span className="text-xs">{badge.icon}</span>
            <span className="hidden sm:inline">{badge.name}</span>
          </div>
        ))}
        {earnedBadges.length > 5 && (
          <Badge variant="secondary" className="text-xs">
            +{earnedBadges.length - 5} more
          </Badge>
        )}
      </div>
    );
  }

  if (variant === 'list') {
    return (
      <div className={`space-y-2 ${className}`}>
        {earnedBadges.map((badge) => (
          <div key={badge.id} className="flex items-center gap-3 p-2 rounded-lg bg-card border">
            <div className={`w-8 h-8 rounded-full bg-gradient-to-r ${badge.color} flex items-center justify-center text-white`}>
              <span className="text-sm">{badge.icon}</span>
            </div>
            <div className="flex-1">
              <p className="font-medium text-sm">{badge.name}</p>
              <p className="text-xs text-muted-foreground">{badge.description}</p>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={className}>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {/* Earned Badges */}
        {earnedBadges.map((badge) => (
          <Card key={badge.id} className="relative overflow-hidden hover:shadow-lg transition-shadow">
            <div className={`absolute inset-0 bg-gradient-to-br ${badge.color} opacity-10`} />
            <CardHeader className="pb-2 text-center">
              <div className="mx-auto w-12 h-12 rounded-full bg-gradient-to-r from-primary to-primary-foreground flex items-center justify-center text-white text-xl mb-2">
                {badge.icon}
              </div>
              <CardTitle className="text-sm">{badge.name}</CardTitle>
            </CardHeader>
            <CardContent className="pt-0 text-center">
              <CardDescription className="text-xs">{badge.description}</CardDescription>
              <div className="mt-2 flex items-center justify-center gap-1">
                <Award className="w-3 h-3 text-yellow-500" />
                <span className="text-xs font-medium text-yellow-600 dark:text-yellow-400">Earned</span>
              </div>
            </CardContent>
          </Card>
        ))}

        {/* Unearned Badges (if showing progress) */}
        {showProgress && unearnedBadges.map((badge) => (
          <Card key={badge.id} className="relative overflow-hidden opacity-60 hover:opacity-80 transition-opacity">
            <CardHeader className="pb-2 text-center">
              <div className="mx-auto w-12 h-12 rounded-full bg-muted flex items-center justify-center text-muted-foreground text-xl mb-2 relative">
                <Lock className="w-4 h-4 absolute top-1 right-1" />
                {badge.icon}
              </div>
              <CardTitle className="text-sm text-muted-foreground">{badge.name}</CardTitle>
            </CardHeader>
            <CardContent className="pt-0 text-center">
              <CardDescription className="text-xs">{badge.description}</CardDescription>
              <div className="mt-2">
                <Progress value={0} className="h-1" />
                <span className="text-xs text-muted-foreground mt-1 block">Not earned</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {earnedBadges.length === 0 && (
        <div className="text-center py-8">
          <Award className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">No badges earned yet</p>
          <p className="text-sm text-muted-foreground">Start engaging to unlock achievements!</p>
        </div>
      )}
    </div>
  );
};