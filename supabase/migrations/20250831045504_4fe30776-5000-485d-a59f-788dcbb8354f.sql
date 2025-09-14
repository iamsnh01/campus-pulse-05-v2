-- First, let's check and create the group_chats table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.group_chats (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  avatar_url TEXT,
  member_count INTEGER NOT NULL DEFAULT 0
);

-- Create group_chat_members table
CREATE TABLE IF NOT EXISTS public.group_chat_members (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  group_id UUID NOT NULL REFERENCES public.group_chats(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  role TEXT NOT NULL DEFAULT 'member',
  joined_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(group_id, user_id)
);

-- Create group_polls table for group polls functionality
CREATE TABLE IF NOT EXISTS public.group_polls (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  group_id UUID NOT NULL REFERENCES public.group_chats(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  options JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  expires_at TIMESTAMP WITH TIME ZONE
);

-- Create group_poll_votes table
CREATE TABLE IF NOT EXISTS public.group_poll_votes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  poll_id UUID NOT NULL REFERENCES public.group_polls(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  option_index INTEGER NOT NULL,
  voted_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(poll_id, user_id)
);

-- Enable RLS on all tables
ALTER TABLE public.group_chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_chat_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_polls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_poll_votes ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for group_chats
CREATE POLICY "Users can view groups they are members of" 
ON public.group_chats 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.group_chat_members 
    WHERE group_chat_members.group_id = group_chats.id 
    AND group_chat_members.user_id = auth.uid()
  )
);

CREATE POLICY "Users can create groups" 
ON public.group_chats 
FOR INSERT 
WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Group creators can update their groups" 
ON public.group_chats 
FOR UPDATE 
USING (auth.uid() = created_by);

-- Create RLS policies for group_chat_members
CREATE POLICY "Members can view group members" 
ON public.group_chat_members 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.group_chat_members gcm
    WHERE gcm.group_id = group_chat_members.group_id 
    AND gcm.user_id = auth.uid()
  )
);

CREATE POLICY "Group creators can add members" 
ON public.group_chat_members 
FOR INSERT 
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.group_chats 
    WHERE group_chats.id = group_chat_members.group_id 
    AND group_chats.created_by = auth.uid()
  )
);

CREATE POLICY "Users can leave groups" 
ON public.group_chat_members 
FOR DELETE 
USING (auth.uid() = user_id);

-- Create RLS policies for group_polls
CREATE POLICY "Members can view group polls" 
ON public.group_polls 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.group_chat_members 
    WHERE group_chat_members.group_id = group_polls.group_id 
    AND group_chat_members.user_id = auth.uid()
  )
);

CREATE POLICY "Members can create polls" 
ON public.group_polls 
FOR INSERT 
WITH CHECK (
  auth.uid() = created_by AND
  EXISTS (
    SELECT 1 FROM public.group_chat_members 
    WHERE group_chat_members.group_id = group_polls.group_id 
    AND group_chat_members.user_id = auth.uid()
  )
);

-- Create RLS policies for group_poll_votes
CREATE POLICY "Members can view votes" 
ON public.group_poll_votes 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.group_polls gp
    JOIN public.group_chat_members gcm ON gp.group_id = gcm.group_id
    WHERE gp.id = group_poll_votes.poll_id 
    AND gcm.user_id = auth.uid()
  )
);

CREATE POLICY "Members can vote" 
ON public.group_poll_votes 
FOR INSERT 
WITH CHECK (
  auth.uid() = user_id AND
  EXISTS (
    SELECT 1 FROM public.group_polls gp
    JOIN public.group_chat_members gcm ON gp.group_id = gcm.group_id
    WHERE gp.id = group_poll_votes.poll_id 
    AND gcm.user_id = auth.uid()
  )
);

-- Create trigger to update member count
CREATE OR REPLACE FUNCTION public.update_group_member_count()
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

-- Create trigger for member count
DROP TRIGGER IF EXISTS update_group_member_count_trigger ON public.group_chat_members;
CREATE TRIGGER update_group_member_count_trigger
AFTER INSERT OR DELETE ON public.group_chat_members
FOR EACH ROW
EXECUTE FUNCTION public.update_group_member_count();