-- Enhanced club management system

-- Club channels for communication
CREATE TABLE public.club_channels (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  is_public BOOLEAN NOT NULL DEFAULT true,
  working_group_id UUID REFERENCES public.club_working_groups(id) ON DELETE CASCADE,
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Club channel messages
CREATE TABLE public.club_channel_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  channel_id UUID NOT NULL REFERENCES public.club_channels(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  content TEXT NOT NULL,
  message_type TEXT NOT NULL DEFAULT 'text',
  file_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Club polls
CREATE TABLE public.club_polls (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  options JSONB NOT NULL DEFAULT '[]',
  is_public BOOLEAN NOT NULL DEFAULT true,
  expires_at TIMESTAMP WITH TIME ZONE,
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Club poll votes
CREATE TABLE public.club_poll_votes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  poll_id UUID NOT NULL REFERENCES public.club_polls(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  option_index INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(poll_id, user_id)
);

-- Club resources/files
CREATE TABLE public.club_resources (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  working_group_id UUID REFERENCES public.club_working_groups(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  file_url TEXT NOT NULL,
  file_type TEXT NOT NULL,
  file_size INTEGER,
  visibility TEXT NOT NULL DEFAULT 'members',
  uploaded_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Update working groups to have team leads
ALTER TABLE public.club_working_groups 
ADD COLUMN IF NOT EXISTS member_count INTEGER NOT NULL DEFAULT 0;

-- Working group members
CREATE TABLE public.working_group_members (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  working_group_id UUID NOT NULL REFERENCES public.club_working_groups(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  role TEXT NOT NULL DEFAULT 'member',
  joined_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(working_group_id, user_id)
);

-- Enhanced club settings
ALTER TABLE public.clubs 
ADD COLUMN IF NOT EXISTS allow_member_posts BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN IF NOT EXISTS allow_member_events BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS dm_permissions TEXT NOT NULL DEFAULT 'open',
ADD COLUMN IF NOT EXISTS theme_color TEXT,
ADD COLUMN IF NOT EXISTS external_links JSONB DEFAULT '{}';

-- Club analytics tracking
CREATE TABLE public.club_analytics (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  metric_type TEXT NOT NULL,
  metric_value INTEGER NOT NULL DEFAULT 0,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(club_id, metric_type, date)
);

-- Enable RLS on all new tables
ALTER TABLE public.club_channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_channel_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_polls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_poll_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.working_group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_analytics ENABLE ROW LEVEL SECURITY;

-- RLS Policies for club channels
CREATE POLICY "Club members can view channels" ON public.club_channels
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.club_members 
    WHERE club_id = club_channels.club_id AND user_id = auth.uid()
  )
);

CREATE POLICY "Club owners can manage channels" ON public.club_channels
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM public.clubs 
    WHERE id = club_channels.club_id AND owner_id = auth.uid()
  )
);

-- RLS Policies for channel messages
CREATE POLICY "Channel members can view messages" ON public.club_channel_messages
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.club_channels cc
    JOIN public.club_members cm ON cc.club_id = cm.club_id
    WHERE cc.id = club_channel_messages.channel_id AND cm.user_id = auth.uid()
  )
);

CREATE POLICY "Club members can create messages" ON public.club_channel_messages
FOR INSERT WITH CHECK (
  auth.uid() = user_id AND
  EXISTS (
    SELECT 1 FROM public.club_channels cc
    JOIN public.club_members cm ON cc.club_id = cm.club_id
    WHERE cc.id = club_channel_messages.channel_id AND cm.user_id = auth.uid()
  )
);

-- RLS Policies for polls
CREATE POLICY "Club members can view polls" ON public.club_polls
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.club_members 
    WHERE club_id = club_polls.club_id AND user_id = auth.uid()
  )
);

CREATE POLICY "Club owners can manage polls" ON public.club_polls
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM public.clubs 
    WHERE id = club_polls.club_id AND owner_id = auth.uid()
  )
);

-- RLS Policies for poll votes
CREATE POLICY "Users can manage their own votes" ON public.club_poll_votes
FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Club members can view votes" ON public.club_poll_votes
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.club_polls cp
    JOIN public.club_members cm ON cp.club_id = cm.club_id
    WHERE cp.id = club_poll_votes.poll_id AND cm.user_id = auth.uid()
  )
);

-- RLS Policies for resources
CREATE POLICY "Club members can view resources" ON public.club_resources
FOR SELECT USING (
  visibility = 'public' OR
  EXISTS (
    SELECT 1 FROM public.club_members 
    WHERE club_id = club_resources.club_id AND user_id = auth.uid()
  )
);

CREATE POLICY "Club members can upload resources" ON public.club_resources
FOR INSERT WITH CHECK (
  auth.uid() = uploaded_by AND
  EXISTS (
    SELECT 1 FROM public.club_members 
    WHERE club_id = club_resources.club_id AND user_id = auth.uid()
  )
);

-- RLS Policies for working group members
CREATE POLICY "Working group members can view membership" ON public.working_group_members
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.club_working_groups cwg
    JOIN public.club_members cm ON cwg.club_id = cm.club_id
    WHERE cwg.id = working_group_members.working_group_id AND cm.user_id = auth.uid()
  )
);

CREATE POLICY "Users can join working groups" ON public.working_group_members
FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can leave working groups" ON public.working_group_members
FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for analytics
CREATE POLICY "Club owners can view analytics" ON public.club_analytics
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.clubs 
    WHERE id = club_analytics.club_id AND owner_id = auth.uid()
  )
);

-- Update triggers for timestamps
CREATE TRIGGER update_club_channels_updated_at
BEFORE UPDATE ON public.club_channels
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_club_channel_messages_updated_at
BEFORE UPDATE ON public.club_channel_messages
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_club_polls_updated_at
BEFORE UPDATE ON public.club_polls
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_club_resources_updated_at
BEFORE UPDATE ON public.club_resources
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Function to update working group member count
CREATE OR REPLACE FUNCTION public.update_working_group_member_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.club_working_groups 
    SET member_count = member_count + 1 
    WHERE id = NEW.working_group_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.club_working_groups 
    SET member_count = member_count - 1 
    WHERE id = OLD.working_group_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for working group member count
CREATE TRIGGER update_working_group_member_count_trigger
AFTER INSERT OR DELETE ON public.working_group_members
FOR EACH ROW
EXECUTE FUNCTION public.update_working_group_member_count();