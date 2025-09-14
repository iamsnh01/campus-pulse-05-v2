import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface ConversationTheme {
  id?: string;
  conversation_id: string;
  theme_name?: string;
  primary_color: string;
  secondary_color: string;
  background_type: 'solid' | 'gradient' | 'image';
  background_value: string;
  bubble_style: 'rounded' | 'square' | 'bubble';
  font_size: 'small' | 'medium' | 'large';
  created_by?: string;
  created_at?: string;
  updated_at?: string;
}

export const useSharedChatThemes = (userId?: string) => {
  const [themes, setThemes] = useState<Map<string, ConversationTheme>>(new Map());
  const [loading, setLoading] = useState(false);

  // Generate conversation key
  const getConversationKey = (userId1: string, userId2: string): string => {
    return [userId1, userId2].sort().join(':');
  };

  // Fetch theme for a specific conversation
  const fetchConversationTheme = async (otherUserId: string): Promise<ConversationTheme | null> => {
    if (!userId) return null;
    
    const conversationKey = getConversationKey(userId, otherUserId);
    
    try {
      const { data, error } = await supabase
        .from('conversation_themes')
        .select('*')
        .eq('conversation_id', conversationKey)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching theme:', error);
        return null;
      }

      if (data) {
        setThemes(prev => new Map(prev.set(conversationKey, data as ConversationTheme)));
        return data as ConversationTheme;
      }
      
      return null;
    } catch (error) {
      console.error('Error fetching conversation theme:', error);
      return null;
    }
  };

  // Save theme for a conversation
  const saveConversationTheme = async (
    otherUserId: string, 
    theme: Partial<ConversationTheme>
  ): Promise<ConversationTheme | null> => {
    if (!userId) return null;
    
    setLoading(true);
    const conversationKey = getConversationKey(userId, otherUserId);
    
    try {
      const themeData = {
        conversation_id: conversationKey,
        ...theme,
        created_by: userId,
        updated_at: new Date().toISOString()
      };

      const { data, error } = await supabase
        .from('conversation_themes')
        .upsert(themeData, {
          onConflict: 'conversation_id'
        })
        .select()
        .single();

      if (error) throw error;

      const newTheme = data as ConversationTheme;
      setThemes(prev => new Map(prev.set(conversationKey, newTheme)));
      toast.success('Theme updated for both users!');
      
      return newTheme;
    } catch (error) {
      console.error('Error saving theme:', error);
      toast.error('Failed to save theme');
      return null;
    } finally {
      setLoading(false);
    }
  };

  // Get theme for a conversation from cache
  const getConversationTheme = (otherUserId: string): ConversationTheme | null => {
    if (!userId) return null;
    const conversationKey = getConversationKey(userId, otherUserId);
    return themes.get(conversationKey) || null;
  };

  // Set up real-time subscriptions for theme changes
  const subscribeToThemeChanges = (otherUserId: string, onThemeChange: (theme: ConversationTheme | null) => void) => {
    if (!userId) return () => {};

    const conversationKey = getConversationKey(userId, otherUserId);
    
    const channel = supabase
      .channel(`conversation_themes:${conversationKey}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'conversation_themes',
          filter: `conversation_id=eq.${conversationKey}`
        },
        (payload) => {
          const theme = payload.new as ConversationTheme;
          
          if (payload.eventType === 'UPDATE' || payload.eventType === 'INSERT') {
            setThemes(prev => new Map(prev.set(conversationKey, theme)));
            onThemeChange(theme);
          } else if (payload.eventType === 'DELETE') {
            setThemes(prev => {
              const newMap = new Map(prev);
              newMap.delete(conversationKey);
              return newMap;
            });
            onThemeChange(null);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  return {
    themes,
    loading,
    fetchConversationTheme,
    saveConversationTheme,
    getConversationTheme,
    subscribeToThemeChanges,
    getConversationKey
  };
};