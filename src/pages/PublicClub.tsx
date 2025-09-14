import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';

interface Club {
  id: string;
  name: string;
  description: string | null;
  banner_url: string | null;
  logo_url: string | null;
  public_slug: string | null;
}

interface PublicPost {
  id: string;
  title: string;
  content: string | null;
  image_url: string | null;
  video_url: string | null;
  created_at: string;
}

interface EventItem {
  id: string;
  title: string;
  start_time: string;
  end_time: string | null;
  status: string;
}

export default function PublicClub() {
  const { slug } = useParams();
  const [club, setClub] = useState<Club | null>(null);
  const [posts, setPosts] = useState<PublicPost[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const { data: clubData, error: clubErr } = await supabase
          .from('clubs')
          .select('id, name, description')
          .eq('name', slug)
          .single();
        
        if (clubErr || !clubData?.id) {
          console.error('Club not found:', clubErr);
          setLoading(false);
          return;
        }
        
        setClub(clubData as any);

        const { data: postsData } = await supabase
          .from('club_posts')
          .select('*')
          .eq('club_id', clubData.id)
          .order('created_at', { ascending: false });
        setPosts((postsData || []).map(p => ({ 
          ...p, 
          content: p.content || '', 
          image_url: p.image_url || null, 
          video_url: null 
        })));

        const { data: eventsData } = await supabase
          .from('club_events')
          .select('id, title, event_date, status')
          .eq('club_id', clubData.id)
          .order('event_date', { ascending: true });
        setEvents((eventsData || []).map(e => ({ 
          ...e, 
          start_time: e.event_date, 
          end_time: e.event_date 
        })));
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    if (slug) load();
  }, [slug]);

  if (loading) return <div className="p-6">Loading...</div>;
  if (!club) return <div className="p-6">Club not found</div>;

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{club.name}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">{club.description || 'No description yet.'}</p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Public Posts</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {posts.length === 0 && <div className="text-sm text-muted-foreground">No posts yet.</div>}
              {posts.map(p => (
                <div key={p.id} className="p-4 border rounded-lg hover:shadow-sm transition-shadow">
                  <div className="font-semibold text-lg mb-2">{p.title}</div>
                  {p.content && <div className="text-gray-700 mb-3">{p.content}</div>}
                  
                  {p.image_url && (
                    <div className="mb-3">
                      <img 
                        src={p.image_url} 
                        alt={p.title}
                        className="w-full max-h-64 object-cover rounded-lg"
                        loading="lazy"
                      />
                    </div>
                  )}
                  
                  <div className="text-xs text-muted-foreground">{new Date(p.created_at).toLocaleString()}</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Events</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {events.length === 0 && <div className="text-sm text-muted-foreground">No upcoming events.</div>}
              {events.map(e => (
                <div key={e.id} className="p-3 border rounded">
                  <div className="flex items-center justify-between">
                    <div className="font-medium">{e.title}</div>
                    <Badge>{e.status}</Badge>
                  </div>
                  <div className="text-sm text-muted-foreground mt-1">
                    {new Date(e.start_time).toLocaleString()}
                  </div>
                  <Link to={`/event-form/${e.id}`} className="text-sm text-blue-600 underline mt-2 inline-block">Register</Link>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}