import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { Image, Video, Calendar, Users } from 'lucide-react';

interface FeedItem {
  id: string;
  type: 'post' | 'event';
  title: string;
  content?: string | null;
  image_url?: string | null;
  video_url?: string | null;
  created_at: string;
  club_name?: string;
  is_priority?: boolean;
}

const GlobalFeed = () => {
  const [items, setItems] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const { data: posts, error: postsError } = await supabase
          .from('posts')
          .select('id, content, image_url, created_at, user_id')
          .order('created_at', { ascending: false })
          .limit(100);

        if (postsError) {
          console.error('Error fetching posts:', postsError);
        }

        const mappedPosts: FeedItem[] = (posts || []).map((p: any) => ({
          id: p.id,
          type: 'post',
          title: p.title,
          content: p.content,
          image_url: p.image_url,
          video_url: p.video_url,
          created_at: p.created_at,
          club_name: 'Public Post',
          is_priority: p.is_priority
        }));

        // For simplicity, include near-future events
        const { data: events } = await supabase
          .from('club_events')
          .select('id, title, event_date, status, clubs(name)')
          .gte('event_date', new Date(Date.now() - 24*3600*1000).toISOString())
          .order('event_date', { ascending: true })
          .limit(100);

        const mappedEvents: FeedItem[] = (events || []).map((e: any) => ({
          id: e.id,
          type: 'event',
          title: e.title,
          content: `${new Date(e.event_date).toLocaleString()} • ${e.status}`,
          created_at: e.event_date,
          club_name: e.clubs?.name
        }));

        const combined = [...mappedPosts, ...mappedEvents].sort((a, b) => (
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        ));
        setItems(combined);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const renderMedia = (item: FeedItem) => {
    if (item.image_url) {
      return (
        <div className="mt-3">
          <img 
            src={item.image_url} 
            alt={item.title}
            className="w-full max-h-96 object-cover rounded-lg"
            loading="lazy"
          />
        </div>
      );
    }
    
    if (item.video_url) {
      return (
        <div className="mt-3">
          <video 
            src={item.video_url} 
            controls
            className="w-full max-h-96 rounded-lg"
            preload="metadata"
          >
            Your browser does not support the video tag.
          </video>
        </div>
      );
    }
    
    return null;
  };

  if (loading) return (
    <div className="max-w-3xl mx-auto p-6">
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
        <span className="ml-2">Loading community feed...</span>
      </div>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            ConnectX Community Feed
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {items.length === 0 && (
              <div className="text-center py-12 text-muted-foreground">
                <Users className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No recent posts from clubs yet.</p>
                <p className="text-sm">Be the first to share something with the community!</p>
              </div>
            )}
            
            {items.map(item => (
              <div key={item.id} className={`p-4 border rounded-lg hover:shadow-md transition-shadow ${
                item.is_priority ? 'border-blue-200 bg-blue-50/30' : 'border-gray-200'
              }`}>
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Badge variant={item.type === 'post' ? 'default' : 'secondary'} className="flex items-center gap-1">
                      {item.type === 'post' ? (
                        <>
                          <Image className="w-3 h-3" />
                          POST
                        </>
                      ) : (
                        <>
                          <Calendar className="w-3 h-3" />
                          EVENT
                        </>
                      )}
                    </Badge>
                    {item.is_priority && (
                      <Badge variant="destructive" className="text-xs">
                        PRIORITY
                      </Badge>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {new Date(item.created_at).toLocaleString()}
                  </div>
                </div>
                
                <h3 className="font-semibold text-lg mb-2">{item.title}</h3>
                
                {item.club_name && (
                  <div className="text-sm text-blue-600 mb-2 font-medium">
                    📍 {item.club_name}
                  </div>
                )}
                
                {item.content && (
                  <div className="text-gray-700 mb-3 leading-relaxed">
                    {item.content}
                  </div>
                )}
                
                {renderMedia(item)}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default GlobalFeed;
