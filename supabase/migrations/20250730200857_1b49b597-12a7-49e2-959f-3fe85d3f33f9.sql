-- Create teams table for team building feature
CREATE TABLE public.teams (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  project_type TEXT NOT NULL DEFAULT 'hackathon',
  skills_needed TEXT[] DEFAULT '{}',
  max_members INTEGER NOT NULL DEFAULT 5,
  current_members INTEGER NOT NULL DEFAULT 1,
  requirements TEXT,
  status TEXT NOT NULL DEFAULT 'recruiting',
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  deadline DATE,
  location TEXT,
  remote_allowed BOOLEAN DEFAULT true
);

-- Enable RLS
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Teams are viewable by everyone" 
ON public.teams 
FOR SELECT 
USING (true);

CREATE POLICY "Users can create teams" 
ON public.teams 
FOR INSERT 
WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Team creators can update their teams" 
ON public.teams 
FOR UPDATE 
USING (auth.uid() = created_by);

CREATE POLICY "Team creators can delete their teams" 
ON public.teams 
FOR DELETE 
USING (auth.uid() = created_by);

-- Create team_members table
CREATE TABLE public.team_members (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  role TEXT NOT NULL DEFAULT 'member',
  joined_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  status TEXT NOT NULL DEFAULT 'active',
  skills_contribution TEXT[],
  UNIQUE(team_id, user_id)
);

-- Enable RLS
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Team members are viewable by everyone" 
ON public.team_members 
FOR SELECT 
USING (true);

CREATE POLICY "Users can join teams" 
ON public.team_members 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can leave teams" 
ON public.team_members 
FOR DELETE 
USING (auth.uid() = user_id);

-- Create team_applications table
CREATE TABLE public.team_applications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  message TEXT,
  skills_offered TEXT[],
  status TEXT NOT NULL DEFAULT 'pending',
  applied_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  reviewed_at TIMESTAMP WITH TIME ZONE,
  reviewed_by UUID,
  UNIQUE(team_id, user_id)
);

-- Enable RLS
ALTER TABLE public.team_applications ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view their own applications" 
ON public.team_applications 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Team creators can view applications to their teams" 
ON public.team_applications 
FOR SELECT 
USING (auth.uid() IN (SELECT created_by FROM public.teams WHERE id = team_id));

CREATE POLICY "Users can create applications" 
ON public.team_applications 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Team creators can update applications" 
ON public.team_applications 
FOR UPDATE 
USING (auth.uid() IN (SELECT created_by FROM public.teams WHERE id = team_id));

-- Create trigger to update member count
CREATE OR REPLACE FUNCTION public.update_team_member_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.teams 
    SET current_members = current_members + 1 
    WHERE id = NEW.team_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.teams 
    SET current_members = current_members - 1 
    WHERE id = OLD.team_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_teams_member_count
AFTER INSERT OR DELETE ON public.team_members
FOR EACH ROW
EXECUTE FUNCTION public.update_team_member_count();

-- Create trigger to automatically add creator as first member
CREATE OR REPLACE FUNCTION public.add_team_creator_as_member()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.team_members (team_id, user_id, role)
  VALUES (NEW.id, NEW.created_by, 'leader');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER add_team_creator_member
AFTER INSERT ON public.teams
FOR EACH ROW
EXECUTE FUNCTION public.add_team_creator_as_member();