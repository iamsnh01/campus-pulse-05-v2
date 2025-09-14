-- Chat themes and customization
CREATE TABLE IF NOT EXISTS public.chat_themes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users NOT NULL,
  conversation_id UUID,
  group_id UUID REFERENCES public.group_chats,
  theme_name TEXT,
  primary_color TEXT,
  secondary_color TEXT,
  background_type TEXT DEFAULT 'solid' CHECK (background_type IN ('solid', 'gradient', 'image')),
  background_value TEXT,
  bubble_style TEXT DEFAULT 'rounded' CHECK (bubble_style IN ('rounded', 'square', 'bubble')),
  font_size TEXT DEFAULT 'medium' CHECK (font_size IN ('small', 'medium', 'large')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(user_id, conversation_id),
  UNIQUE(user_id, group_id)
);

-- Custom stickers
CREATE TABLE IF NOT EXISTS public.custom_stickers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users NOT NULL,
  name TEXT NOT NULL,
  image_url TEXT NOT NULL,
  category TEXT DEFAULT 'custom',
  is_animated BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Sticker packs
CREATE TABLE IF NOT EXISTS public.sticker_packs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  creator_id UUID REFERENCES auth.users NOT NULL,
  cover_image_url TEXT,
  is_public BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Sticker pack items
CREATE TABLE IF NOT EXISTS public.sticker_pack_items (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  pack_id UUID REFERENCES public.sticker_packs ON DELETE CASCADE NOT NULL,
  sticker_id UUID REFERENCES public.custom_stickers ON DELETE CASCADE NOT NULL,
  position INTEGER DEFAULT 0,
  UNIQUE(pack_id, sticker_id)
);

-- Vanish mode messages
CREATE TABLE IF NOT EXISTS public.vanish_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  sender_id UUID REFERENCES auth.users NOT NULL,
  receiver_id UUID REFERENCES auth.users,
  group_id UUID REFERENCES public.group_chats,
  content TEXT,
  media_url TEXT,
  media_type TEXT,
  viewed_at TIMESTAMP WITH TIME ZONE,
  expires_at TIMESTAMP WITH TIME ZONE,
  screenshot_detected BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  CHECK ((receiver_id IS NOT NULL AND group_id IS NULL) OR (receiver_id IS NULL AND group_id IS NOT NULL))
);

-- Message effects
CREATE TABLE IF NOT EXISTS public.message_effects (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  message_id UUID REFERENCES public.enhanced_messages ON DELETE CASCADE NOT NULL,
  effect_type TEXT NOT NULL CHECK (effect_type IN ('confetti', 'balloons', 'fireworks', 'heart', 'thumbs_up', 'celebration', 'snow', 'rain')),
  triggered_by UUID REFERENCES auth.users,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Group chat enhancements
ALTER TABLE public.group_chats 
ADD COLUMN IF NOT EXISTS max_members INTEGER DEFAULT 32,
ADD COLUMN IF NOT EXISTS theme_id UUID REFERENCES public.chat_themes,
ADD COLUMN IF NOT EXISTS vanish_mode_enabled BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS allow_mentions BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS allow_polls BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS allow_activities BOOLEAN DEFAULT true;

-- Group activities
CREATE TABLE IF NOT EXISTS public.group_activities (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  group_id UUID REFERENCES public.group_chats ON DELETE CASCADE NOT NULL,
  activity_type TEXT NOT NULL CHECK (activity_type IN ('watch_together', 'music_session', 'game', 'poll', 'quiz')),
  title TEXT NOT NULL,
  data JSONB,
  started_by UUID REFERENCES auth.users NOT NULL,
  started_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  ended_at TIMESTAMP WITH TIME ZONE,
  is_active BOOLEAN DEFAULT true
);

-- Activity participants
CREATE TABLE IF NOT EXISTS public.activity_participants (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  activity_id UUID REFERENCES public.group_activities ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users NOT NULL,
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  left_at TIMESTAMP WITH TIME ZONE,
  UNIQUE(activity_id, user_id)
);

-- Group polls
CREATE TABLE IF NOT EXISTS public.group_polls (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  group_id UUID REFERENCES public.group_chats ON DELETE CASCADE NOT NULL,
  created_by UUID REFERENCES auth.users NOT NULL,
  question TEXT NOT NULL,
  options JSONB NOT NULL,
  allow_multiple BOOLEAN DEFAULT false,
  anonymous_voting BOOLEAN DEFAULT false,
  expires_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Poll votes
CREATE TABLE IF NOT EXISTS public.poll_votes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  poll_id UUID REFERENCES public.group_polls ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users NOT NULL,
  option_ids INTEGER[] NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(poll_id, user_id)
);

-- Mentions
CREATE TABLE IF NOT EXISTS public.message_mentions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  message_id UUID REFERENCES public.enhanced_messages ON DELETE CASCADE NOT NULL,
  mentioned_user_id UUID REFERENCES auth.users NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(message_id, mentioned_user_id)
);

-- Shared media gallery
CREATE TABLE IF NOT EXISTS public.group_media (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  group_id UUID REFERENCES public.group_chats ON DELETE CASCADE NOT NULL,
  uploaded_by UUID REFERENCES auth.users NOT NULL,
  media_url TEXT NOT NULL,
  media_type TEXT NOT NULL,
  thumbnail_url TEXT,
  caption TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on new tables
ALTER TABLE public.chat_themes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.custom_stickers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sticker_packs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sticker_pack_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vanish_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.message_effects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_polls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.poll_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.message_mentions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_media ENABLE ROW LEVEL SECURITY;

-- RLS Policies for chat_themes
CREATE POLICY "Users can manage their own themes" 
ON public.chat_themes FOR ALL 
USING (auth.uid() = user_id);

-- RLS Policies for custom_stickers
CREATE POLICY "Users can view all public stickers" 
ON public.custom_stickers FOR SELECT 
USING (true);

CREATE POLICY "Users can manage their own stickers" 
ON public.custom_stickers FOR ALL 
USING (auth.uid() = user_id);

-- RLS Policies for vanish_messages
CREATE POLICY "Users can view their vanish messages" 
ON public.vanish_messages FOR SELECT 
USING (
  sender_id = auth.uid() 
  OR receiver_id = auth.uid()
  OR EXISTS (
    SELECT 1 FROM public.group_chat_members 
    WHERE group_chat_members.group_id = vanish_messages.group_id 
    AND group_chat_members.user_id = auth.uid()
  )
);

CREATE POLICY "Users can send vanish messages" 
ON public.vanish_messages FOR INSERT 
WITH CHECK (auth.uid() = sender_id);

CREATE POLICY "Users can update their vanish messages" 
ON public.vanish_messages FOR UPDATE 
USING (sender_id = auth.uid() OR receiver_id = auth.uid());

-- RLS Policies for message_effects
CREATE POLICY "Users can view message effects" 
ON public.message_effects FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.enhanced_messages 
    WHERE enhanced_messages.id = message_effects.message_id
    AND (enhanced_messages.sender_id = auth.uid() OR enhanced_messages.receiver_id = auth.uid())
  )
);

CREATE POLICY "Users can add effects to visible messages" 
ON public.message_effects FOR INSERT 
WITH CHECK (auth.uid() = triggered_by);

-- RLS Policies for group activities
CREATE POLICY "Group members can view activities" 
ON public.group_activities FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.group_chat_members 
    WHERE group_chat_members.group_id = group_activities.group_id 
    AND group_chat_members.user_id = auth.uid()
  )
);

CREATE POLICY "Group members can create activities" 
ON public.group_activities FOR INSERT 
WITH CHECK (
  auth.uid() = started_by AND
  EXISTS (
    SELECT 1 FROM public.group_chat_members 
    WHERE group_chat_members.group_id = group_activities.group_id 
    AND group_chat_members.user_id = auth.uid()
  )
);

-- RLS Policies for group polls
CREATE POLICY "Group members can view polls" 
ON public.group_polls FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.group_chat_members 
    WHERE group_chat_members.group_id = group_polls.group_id 
    AND group_chat_members.user_id = auth.uid()
  )
);

CREATE POLICY "Group members can create polls" 
ON public.group_polls FOR INSERT 
WITH CHECK (
  auth.uid() = created_by AND
  EXISTS (
    SELECT 1 FROM public.group_chat_members 
    WHERE group_chat_members.group_id = group_polls.group_id 
    AND group_chat_members.user_id = auth.uid()
  )
);

-- RLS Policies for poll votes
CREATE POLICY "Users can view poll votes" 
ON public.poll_votes FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.group_polls gp
    JOIN public.group_chat_members gcm ON gcm.group_id = gp.group_id
    WHERE gp.id = poll_votes.poll_id 
    AND gcm.user_id = auth.uid()
  )
);

CREATE POLICY "Users can vote in polls" 
ON public.poll_votes FOR ALL 
USING (auth.uid() = user_id);

-- Functions for vanish mode
CREATE OR REPLACE FUNCTION cleanup_expired_vanish_messages()
RETURNS void AS $$
BEGIN
  DELETE FROM public.vanish_messages 
  WHERE expires_at < now() 
  OR (viewed_at IS NOT NULL AND viewed_at < now() - INTERVAL '10 seconds');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to detect mentions in messages
CREATE OR REPLACE FUNCTION extract_mentions(message_content TEXT)
RETURNS TEXT[] AS $$
DECLARE
  mentions TEXT[];
BEGIN
  SELECT ARRAY(
    SELECT DISTINCT substring(m from 2)
    FROM regexp_split_to_table(message_content, '\s+') AS m
    WHERE m ~ '^@[a-zA-Z0-9_]+$'
  ) INTO mentions;
  
  RETURN mentions;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-detect mentions
CREATE OR REPLACE FUNCTION process_message_mentions()
RETURNS TRIGGER AS $$
DECLARE
  mention TEXT;
  mentioned_user UUID;
BEGIN
  IF NEW.content IS NOT NULL THEN
    FOR mention IN SELECT unnest(extract_mentions(NEW.content))
    LOOP
      SELECT id INTO mentioned_user 
      FROM public.profiles 
      WHERE username = mention 
      LIMIT 1;
      
      IF mentioned_user IS NOT NULL THEN
        INSERT INTO public.message_mentions (message_id, mentioned_user_id)
        VALUES (NEW.id, mentioned_user)
        ON CONFLICT DO NOTHING;
      END IF;
    END LOOP;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER detect_mentions_trigger
AFTER INSERT ON public.enhanced_messages
FOR EACH ROW
EXECUTE FUNCTION process_message_mentions();

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_vanish_messages_expires ON public.vanish_messages(expires_at);
CREATE INDEX IF NOT EXISTS idx_group_activities_active ON public.group_activities(group_id, is_active);
CREATE INDEX IF NOT EXISTS idx_message_mentions_user ON public.message_mentions(mentioned_user_id);
CREATE INDEX IF NOT EXISTS idx_group_media_group ON public.group_media(group_id, created_at DESC);