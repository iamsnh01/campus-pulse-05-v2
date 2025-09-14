import { useEffect, useState } from 'react';
import { TrendingUp, Users, Calendar, MessageSquare, Activity } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';

interface AnalyticsData {
  totalMembers: number;
  totalEvents: number;
  totalPosts: number;
  totalChannels: number;
  weeklyGrowth: number;
}

interface ClubAnalyticsProps {
  clubId: string;
}

export function ClubAnalytics({ clubId }: ClubAnalyticsProps) {
  const [analytics, setAnalytics] = useState<AnalyticsData>({
    totalMembers: 0,
    totalEvents: 0,
    totalPosts: 0,
    totalChannels: 0,
    weeklyGrowth: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        // Fetch member count
        const { count: memberCount } = await supabase
          .from('club_members')
          .select('*', { count: 'exact', head: true })
          .eq('club_id', clubId);

        // Fetch event count
        const { count: eventCount } = await supabase
          .from('club_events')
          .select('*', { count: 'exact', head: true })
          .eq('club_id', clubId);

        // Fetch post count
        const { count: postCount } = await supabase
          .from('club_posts')
          .select('*', { count: 'exact', head: true })
          .eq('club_id', clubId);

        // Fetch channel count
        const { count: channelCount } = await supabase
          .from('club_channels')
          .select('*', { count: 'exact', head: true })
          .eq('club_id', clubId);

        setAnalytics({
          totalMembers: memberCount || 0,
          totalEvents: eventCount || 0,
          totalPosts: postCount || 0,
          totalChannels: channelCount || 0,
          weeklyGrowth: memberCount > 1 ? Math.round(((memberCount - 1) / 1) * 100) : 0 // Simple growth calculation
        });
      } catch (error) {
        // Silent error - show fallback data
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, [clubId]);

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}>
            <CardHeader className="pb-2">
              <div className="h-4 bg-muted animate-pulse rounded"></div>
            </CardHeader>
            <CardContent>
              <div className="h-8 bg-muted animate-pulse rounded"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const metrics = [
    {
      title: "Total Members",
      value: analytics.totalMembers,
      icon: Users,
      description: "Active club members"
    },
    {
      title: "Events",
      value: analytics.totalEvents,
      icon: Calendar,
      description: "Total events created"
    },
    {
      title: "Posts",
      value: analytics.totalPosts,
      icon: MessageSquare,
      description: "Total posts shared"
    },
    {
      title: "Channels",
      value: analytics.totalChannels,
      icon: Activity,
      description: "Communication channels"
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {metrics.map((metric, index) => (
        <Card key={index}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{metric.title}</CardTitle>
            <metric.icon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metric.value}</div>
            <p className="text-xs text-muted-foreground">
              {metric.description}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}