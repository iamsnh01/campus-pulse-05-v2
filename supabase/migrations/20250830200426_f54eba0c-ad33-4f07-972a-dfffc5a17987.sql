-- Create group chats table
CREATE TABLE IF NOT EXISTS public.group_chats (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  avatar_url TEXT,
  created_by UUID REFERENCES auth.users NOT NULL,
  max_members INTEGER DEFAULT 1024,
  member_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create group chat members table
CREATE TABLE IF NOT EXISTS public.group_chat_members (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  group_id UUID REFERENCES public.group_chats ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users NOT NULL,
  role TEXT DEFAULT 'member' CHECK (role IN ('admin', 'moderator', 'member')),
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(group_id, user_id)
);

-- Create enhanced messages table with delivery status
CREATE TABLE IF NOT EXISTS public.enhanced_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  sender_id UUID REFERENCES auth.users NOT NULL,
  receiver_id UUID REFERENCES auth.users,
  group_id UUID REFERENCES public.group_chats,
  content TEXT,
  media_url TEXT,
  media_type TEXT,
  file_name TEXT,
  file_size INTEGER,
  reply_to UUID REFERENCES public.enhanced_messages,
  delivery_status TEXT DEFAULT 'sent' CHECK (delivery_status IN ('sent', 'delivered', 'read')),
  delivered_at TIMESTAMP WITH TIME ZONE,
  read_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  edited_at TIMESTAMP WITH TIME ZONE,
  deleted_at TIMESTAMP WITH TIME ZONE,
  CHECK ((receiver_id IS NOT NULL AND group_id IS NULL) OR (receiver_id IS NULL AND group_id IS NOT NULL))
);

-- Create message receipts table for tracking individual read status in groups
CREATE TABLE IF NOT EXISTS public.message_receipts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  message_id UUID REFERENCES public.enhanced_messages ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users NOT NULL,
  delivered_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  read_at TIMESTAMP WITH TIME ZONE,
  UNIQUE(message_id, user_id)
);

-- Create typing indicators table
CREATE TABLE IF NOT EXISTS public.typing_indicators (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users NOT NULL,
  conversation_id UUID,
  group_id UUID REFERENCES public.group_chats,
  is_typing BOOLEAN DEFAULT false,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(user_id, conversation_id, group_id)
);

-- Create last seen table
CREATE TABLE IF NOT EXISTS public.user_last_seen (
  user_id UUID REFERENCES auth.users PRIMARY KEY,
  last_seen_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  is_online BOOLEAN DEFAULT false
);

-- Create message search index
CREATE INDEX IF NOT EXISTS idx_enhanced_messages_content ON public.enhanced_messages USING gin(to_tsvector('english', content));
CREATE INDEX IF NOT EXISTS idx_enhanced_messages_sender ON public.enhanced_messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_enhanced_messages_receiver ON public.enhanced_messages(receiver_id);
CREATE INDEX IF NOT EXISTS idx_enhanced_messages_group ON public.enhanced_messages(group_id);
CREATE INDEX IF NOT EXISTS idx_enhanced_messages_created ON public.enhanced_messages(created_at DESC);

-- Enable RLS
ALTER TABLE public.group_chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_chat_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enhanced_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.message_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.typing_indicators ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_last_seen ENABLE ROW LEVEL SECURITY;

-- RLS Policies for group_chats
CREATE POLICY "Users can view groups they're members of" 
ON public.group_chats FOR SELECT 
USING (EXISTS (
  SELECT 1 FROM public.group_chat_members 
  WHERE group_chat_members.group_id = group_chats.id 
  AND group_chat_members.user_id = auth.uid()
));

CREATE POLICY "Users can create groups" 
ON public.group_chats FOR INSERT 
WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Group admins can update groups" 
ON public.group_chats FOR UPDATE 
USING (EXISTS (
  SELECT 1 FROM public.group_chat_members 
  WHERE group_chat_members.group_id = group_chats.id 
  AND group_chat_members.user_id = auth.uid()
  AND group_chat_members.role IN ('admin', 'moderator')
));

-- RLS Policies for group_chat_members
CREATE POLICY "Members can view group members" 
ON public.group_chat_members FOR SELECT 
USING (EXISTS (
  SELECT 1 FROM public.group_chat_members gcm
  WHERE gcm.group_id = group_chat_members.group_id 
  AND gcm.user_id = auth.uid()
));

CREATE POLICY "Group admins can manage members" 
ON public.group_chat_members FOR ALL 
USING (EXISTS (
  SELECT 1 FROM public.group_chat_members gcm
  WHERE gcm.group_id = group_chat_members.group_id 
  AND gcm.user_id = auth.uid()
  AND gcm.role = 'admin'
));

-- RLS Policies for enhanced_messages
CREATE POLICY "Users can view their messages" 
ON public.enhanced_messages FOR SELECT 
USING (
  sender_id = auth.uid() 
  OR receiver_id = auth.uid()
  OR EXISTS (
    SELECT 1 FROM public.group_chat_members 
    WHERE group_chat_members.group_id = enhanced_messages.group_id 
    AND group_chat_members.user_id = auth.uid()
  )
);

CREATE POLICY "Users can send messages" 
ON public.enhanced_messages FOR INSERT 
WITH CHECK (
  auth.uid() = sender_id
  AND (
    receiver_id IS NOT NULL 
    OR EXISTS (
      SELECT 1 FROM public.group_chat_members 
      WHERE group_chat_members.group_id = enhanced_messages.group_id 
      AND group_chat_members.user_id = auth.uid()
    )
  )
);

CREATE POLICY "Users can update their own messages" 
ON public.enhanced_messages FOR UPDATE 
USING (sender_id = auth.uid());

-- RLS Policies for message_receipts
CREATE POLICY "Users can view receipts for their messages" 
ON public.message_receipts FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.enhanced_messages 
    WHERE enhanced_messages.id = message_receipts.message_id
    AND (enhanced_messages.sender_id = auth.uid() OR enhanced_messages.receiver_id = auth.uid())
  )
  OR user_id = auth.uid()
);

CREATE POLICY "Users can update their own receipts" 
ON public.message_receipts FOR ALL 
USING (user_id = auth.uid());

-- RLS Policies for typing_indicators
CREATE POLICY "Users can view typing indicators" 
ON public.typing_indicators FOR SELECT 
USING (true);

CREATE POLICY "Users can manage their own typing status" 
ON public.typing_indicators FOR ALL 
USING (user_id = auth.uid());

-- RLS Policies for user_last_seen
CREATE POLICY "Anyone can view last seen" 
ON public.user_last_seen FOR SELECT 
USING (true);

CREATE POLICY "Users can update their own last seen" 
ON public.user_last_seen FOR ALL 
USING (user_id = auth.uid());

-- Function to update message delivery status
CREATE OR REPLACE FUNCTION update_message_delivery_status()
RETURNS TRIGGER AS $$
BEGIN
  -- When a message is inserted, update delivery status for receiver
  IF TG_OP = 'INSERT' AND NEW.receiver_id IS NOT NULL THEN
    -- Check if receiver is online
    IF EXISTS (
      SELECT 1 FROM public.user_last_seen 
      WHERE user_id = NEW.receiver_id 
      AND is_online = true
    ) THEN
      NEW.delivery_status = 'delivered';
      NEW.delivered_at = now();
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for delivery status
CREATE TRIGGER update_delivery_status_trigger
BEFORE INSERT ON public.enhanced_messages
FOR EACH ROW
EXECUTE FUNCTION update_message_delivery_status();

-- Function to update group member count
CREATE OR REPLACE FUNCTION update_group_member_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.group_chats 
    SET member_count = member_count + 1 
    WHERE id = NEW.group_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.group_chats 
    SET member_count = member_count - 1 
    WHERE id = OLD.group_id;
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Trigger for group member count
CREATE TRIGGER update_group_member_count_trigger
AFTER INSERT OR DELETE ON public.group_chat_members
FOR EACH ROW
EXECUTE FUNCTION update_group_member_count();

-- Function to search messages
CREATE OR REPLACE FUNCTION search_messages(
  p_user_id UUID,
  p_query TEXT,
  p_limit INTEGER DEFAULT 50
)
RETURNS TABLE (
  id UUID,
  sender_id UUID,
  receiver_id UUID,
  group_id UUID,
  content TEXT,
  created_at TIMESTAMP WITH TIME ZONE,
  sender_name TEXT,
  receiver_name TEXT,
  group_name TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    em.id,
    em.sender_id,
    em.receiver_id,
    em.group_id,
    em.content,
    em.created_at,
    sp.full_name as sender_name,
    rp.full_name as receiver_name,
    gc.name as group_name
  FROM public.enhanced_messages em
  LEFT JOIN public.profiles sp ON em.sender_id = sp.id
  LEFT JOIN public.profiles rp ON em.receiver_id = rp.id
  LEFT JOIN public.group_chats gc ON em.group_id = gc.id
  WHERE 
    to_tsvector('english', em.content) @@ plainto_tsquery('english', p_query)
    AND (
      em.sender_id = p_user_id 
      OR em.receiver_id = p_user_id
      OR EXISTS (
        SELECT 1 FROM public.group_chat_members gcm
        WHERE gcm.group_id = em.group_id 
        AND gcm.user_id = p_user_id
      )
    )
  ORDER BY em.created_at DESC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;