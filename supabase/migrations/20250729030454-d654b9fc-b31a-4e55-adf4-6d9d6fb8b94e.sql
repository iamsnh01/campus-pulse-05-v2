-- Create enum types for club system
CREATE TYPE public.club_status AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE public.club_type AS ENUM ('Technical', 'Cultural', 'Sports', 'Academic', 'Social', 'Professional', 'Other');
CREATE TYPE public.join_policy AS ENUM ('open', 'approval', 'invite_only');
CREATE TYPE public.club_member_role AS ENUM ('owner', 'admin', 'team_lead', 'team_member', 'general_member', 'follower');
CREATE TYPE public.event_status AS ENUM ('draft', 'published', 'cancelled', 'completed');
CREATE TYPE public.task_status AS ENUM ('todo', 'in_progress', 'done');
CREATE TYPE public.application_status AS ENUM ('applied', 'shortlisted', 'accepted', 'rejected');

-- Create clubs table
CREATE TABLE public.clubs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  college TEXT NOT NULL,
  type club_type NOT NULL DEFAULT 'Other',
  tags TEXT[] DEFAULT '{}',
  logo_url TEXT,
  banner_url TEXT,
  website_url TEXT,
  instagram_url TEXT,
  linkedin_url TEXT,
  public_profile BOOLEAN NOT NULL DEFAULT false,
  join_policy join_policy NOT NULL DEFAULT 'approval',
  status club_status NOT NULL DEFAULT 'pending',
  owner_id UUID NOT NULL,
  approved_by UUID,
  approved_at TIMESTAMP WITH TIME ZONE,
  rejection_reason TEXT,
  member_count INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create club_members table
CREATE TABLE public.club_members (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  role club_member_role NOT NULL DEFAULT 'general_member',
  joined_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  invited_by UUID,
  UNIQUE(club_id, user_id)
);

-- Create club_working_groups table
CREATE TABLE public.club_working_groups (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  lead_id UUID,
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create club_events table
CREATE TABLE public.club_events (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  banner_url TEXT,
  event_date TIMESTAMP WITH TIME ZONE NOT NULL,
  venue TEXT,
  max_attendees INTEGER,
  is_public BOOLEAN NOT NULL DEFAULT false,
  registration_required BOOLEAN NOT NULL DEFAULT true,
  status event_status NOT NULL DEFAULT 'draft',
  created_by UUID NOT NULL,
  attendee_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create club_posts table (announcements and posts)
CREATE TABLE public.club_posts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  title TEXT,
  content TEXT NOT NULL,
  image_url TEXT,
  is_announcement BOOLEAN NOT NULL DEFAULT false,
  is_public BOOLEAN NOT NULL DEFAULT false,
  pinned BOOLEAN NOT NULL DEFAULT false,
  created_by UUID NOT NULL,
  likes_count INTEGER NOT NULL DEFAULT 0,
  comments_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create club_tasks table
CREATE TABLE public.club_tasks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  working_group_id UUID REFERENCES public.club_working_groups(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  assigned_to UUID,
  assigned_by UUID NOT NULL,
  due_date TIMESTAMP WITH TIME ZONE,
  status task_status NOT NULL DEFAULT 'todo',
  priority INTEGER DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create club_applications table
CREATE TABLE public.club_applications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  position TEXT,
  working_group_id UUID REFERENCES public.club_working_groups(id) ON DELETE SET NULL,
  application_data JSONB,
  status application_status NOT NULL DEFAULT 'applied',
  reviewed_by UUID,
  reviewed_at TIMESTAMP WITH TIME ZONE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(club_id, user_id, working_group_id)
);

-- Create club_event_registrations table
CREATE TABLE public.club_event_registrations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id UUID NOT NULL REFERENCES public.club_events(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  attended BOOLEAN DEFAULT false,
  registered_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(event_id, user_id)
);

-- Enable Row Level Security
ALTER TABLE public.clubs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_working_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_event_registrations ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for clubs
CREATE POLICY "Public clubs are viewable by everyone" 
ON public.clubs FOR SELECT 
USING (public_profile = true AND status = 'approved');

CREATE POLICY "Club members can view their clubs" 
ON public.clubs FOR SELECT 
USING (
  id IN (
    SELECT club_id FROM public.club_members 
    WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Users can create clubs" 
ON public.clubs FOR INSERT 
WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Club owners can update their clubs" 
ON public.clubs FOR UPDATE 
USING (auth.uid() = owner_id);

-- Create RLS policies for club_members
CREATE POLICY "Club members are viewable by club members" 
ON public.club_members FOR SELECT 
USING (
  club_id IN (
    SELECT club_id FROM public.club_members 
    WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Club admins can manage members" 
ON public.club_members FOR INSERT 
WITH CHECK (
  club_id IN (
    SELECT club_id FROM public.club_members 
    WHERE user_id = auth.uid() 
    AND role IN ('owner', 'admin')
  )
);

CREATE POLICY "Users can join clubs" 
ON public.club_members FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Club admins can update members" 
ON public.club_members FOR UPDATE 
USING (
  club_id IN (
    SELECT club_id FROM public.club_members 
    WHERE user_id = auth.uid() 
    AND role IN ('owner', 'admin')
  )
);

-- Create RLS policies for club_posts
CREATE POLICY "Public club posts are viewable by everyone" 
ON public.club_posts FOR SELECT 
USING (
  is_public = true AND 
  club_id IN (
    SELECT id FROM public.clubs 
    WHERE public_profile = true AND status = 'approved'
  )
);

CREATE POLICY "Club members can view club posts" 
ON public.club_posts FOR SELECT 
USING (
  club_id IN (
    SELECT club_id FROM public.club_members 
    WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Club members can create posts" 
ON public.club_posts FOR INSERT 
WITH CHECK (
  auth.uid() = created_by AND
  club_id IN (
    SELECT club_id FROM public.club_members 
    WHERE user_id = auth.uid()
  )
);

-- Create RLS policies for club_events
CREATE POLICY "Public club events are viewable by everyone" 
ON public.club_events FOR SELECT 
USING (
  is_public = true AND 
  club_id IN (
    SELECT id FROM public.clubs 
    WHERE public_profile = true AND status = 'approved'
  )
);

CREATE POLICY "Club members can view club events" 
ON public.club_events FOR SELECT 
USING (
  club_id IN (
    SELECT club_id FROM public.club_members 
    WHERE user_id = auth.uid()
  )
);

-- Create triggers for updated_at
CREATE TRIGGER update_clubs_updated_at
  BEFORE UPDATE ON public.clubs
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_club_working_groups_updated_at
  BEFORE UPDATE ON public.club_working_groups
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_club_events_updated_at
  BEFORE UPDATE ON public.club_events
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_club_posts_updated_at
  BEFORE UPDATE ON public.club_posts
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_club_tasks_updated_at
  BEFORE UPDATE ON public.club_tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_club_applications_updated_at
  BEFORE UPDATE ON public.club_applications
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create function to update member counts
CREATE OR REPLACE FUNCTION public.update_club_member_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.clubs 
    SET member_count = member_count + 1 
    WHERE id = NEW.club_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.clubs 
    SET member_count = member_count - 1 
    WHERE id = OLD.club_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for member count
CREATE TRIGGER update_club_member_count_trigger
  AFTER INSERT OR DELETE ON public.club_members
  FOR EACH ROW
  EXECUTE FUNCTION public.update_club_member_count();

-- Function to approve/reject clubs (admin only)
CREATE OR REPLACE FUNCTION public.update_club_status(
  club_id UUID,
  new_status club_status,
  reason TEXT DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- For now, allow any authenticated user (you can add admin check later)
  UPDATE public.clubs
  SET 
    status = new_status,
    approved_by = CASE WHEN new_status = 'approved' THEN auth.uid() ELSE NULL END,
    approved_at = CASE WHEN new_status = 'approved' THEN now() ELSE NULL END,
    rejection_reason = CASE WHEN new_status = 'rejected' THEN reason ELSE NULL END,
    updated_at = now()
  WHERE id = club_id;
  
  RETURN FOUND;
END;
$$;