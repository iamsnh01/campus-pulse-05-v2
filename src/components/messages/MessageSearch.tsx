import React, { useState, useCallback } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Search, X, MessageCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { toast } from 'sonner';

interface SearchResult {
  id: string;
  content: string;
  created_at: string;
  sender_name: string;
  receiver_name: string;
  group_name: string;
}

interface MessageSearchProps {
  userId: string;
  onClose: () => void;
  onMessageClick: (messageId: string) => void;
}

export const MessageSearch: React.FC<MessageSearchProps> = ({
  userId,
  onClose,
  onMessageClick
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);

  const handleSearch = useCallback(async () => {
    if (!query.trim() || query.length < 3) {
      toast.error('Please enter at least 3 characters to search');
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.rpc('search_messages', {
        p_user_id: userId,
        p_query: query,
        p_limit: 50
      });

      if (error) throw error;
      setResults(data || []);
    } catch (error) {
      console.error('Search error:', error);
      toast.error('Failed to search messages');
    } finally {
      setLoading(false);
    }
  }, [query, userId]);

  return (
    <Card className="absolute top-0 left-0 right-0 bottom-0 z-50 bg-background">
      <div className="flex items-center justify-between p-4 border-b">
        <h3 className="font-semibold">Search Messages</h3>
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="p-4 space-y-4">
        <div className="flex gap-2">
          <Input
            placeholder="Search messages..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            className="flex-1"
          />
          <Button
            onClick={handleSearch}
            disabled={loading || !query.trim()}
          >
            <Search className="h-4 w-4 mr-2" />
            Search
          </Button>
        </div>

        <ScrollArea className="h-[400px]">
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">
              Searching...
            </div>
          ) : results.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              {query ? 'No messages found' : 'Enter a search term'}
            </div>
          ) : (
            <div className="space-y-2">
              {results.map((result) => (
                <Card
                  key={result.id}
                  className="p-3 cursor-pointer hover:bg-muted/50 transition-colors"
                  onClick={() => {
                    onMessageClick(result.id);
                    onClose();
                  }}
                >
                  <div className="flex items-start gap-2">
                    <MessageCircle className="h-4 w-4 mt-1 text-muted-foreground" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium">
                        {result.group_name ? (
                          <span>{result.group_name}</span>
                        ) : (
                          <span>
                            {result.sender_name} → {result.receiver_name}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground truncate">
                        {result.content}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {format(new Date(result.created_at), 'MMM d, yyyy h:mm a')}
                      </p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </ScrollArea>
      </div>
    </Card>
  );
};