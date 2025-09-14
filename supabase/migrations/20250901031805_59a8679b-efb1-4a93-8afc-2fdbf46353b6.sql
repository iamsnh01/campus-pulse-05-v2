-- Create shared chat themes table for conversations and groups
CREATE TABLE IF NOT EXISTS public.conversation_themes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  conversation_id TEXT, -- For 1-on-1 chats (user1_id:user2_id format)
  group_id UUID, -- For group chats
  theme_name TEXT,
  primary_color TEXT NOT NULL DEFAULT '#3b82f6',
  secondary_color TEXT NOT NULL DEFAULT '#60a5fa',
  background_type TEXT NOT NULL DEFAULT 'solid' CHECK (background_type IN ('solid', 'gradient', 'image')),
  background_value TEXT NOT NULL DEFAULT '#ffffff',
  bubble_style TEXT NOT NULL DEFAULT 'rounded' CHECK (bubble_style IN ('rounded', 'square', 'bubble')),
  font_size TEXT NOT NULL DEFAULT 'medium' CHECK (font_size IN ('small', 'medium', 'large')),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT unique_conversation_theme UNIQUE(conversation_id),
  CONSTRAINT unique_group_theme UNIQUE(group_id),
  CONSTRAINT conversation_or_group CHECK (
    (conversation_id IS NOT NULL AND group_id IS NULL) OR 
    (conversation_id IS NULL AND group_id IS NOT NULL)
  )
);

-- Enable RLS
ALTER TABLE public.conversation_themes ENABLE ROW LEVEL SECURITY;

-- Create policies for shared themes
CREATE POLICY "Users can view themes for their conversations" 
ON public.conversation_themes 
FOR SELECT 
USING (
  (conversation_id IS NOT NULL AND (
    conversation_id LIKE '%:' || auth.uid()::text || '%' OR 
    conversation_id LIKE '%' || auth.uid()::text || ':%'
  )) OR
  (group_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.group_members 
    WHERE group_id = conversation_themes.group_id 
    AND user_id = auth.uid()
  ))
);

CREATE POLICY "Users can update themes for their conversations" 
ON public.conversation_themes 
FOR ALL
USING (
  (conversation_id IS NOT NULL AND (
    conversation_id LIKE '%:' || auth.uid()::text || '%' OR 
    conversation_id LIKE '%' || auth.uid()::text || ':%'
  )) OR
  (group_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.group_members 
    WHERE group_id = conversation_themes.group_id 
    AND user_id = auth.uid()
  ))
);

-- Add trigger for updated_at
CREATE OR REPLACE FUNCTION public.update_conversation_themes_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_conversation_themes_updated_at
BEFORE UPDATE ON public.conversation_themes
FOR EACH ROW
EXECUTE FUNCTION public.update_conversation_themes_updated_at();

-- Add to realtime publication
ALTER PUBLICATION supabase_realtime ADD TABLE public.conversation_themes;