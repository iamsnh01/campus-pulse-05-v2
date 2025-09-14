-- Add new fields to profiles table for enhanced profile setup
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS skills TEXT[];
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS interests TEXT[];
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS batch TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS clubs TEXT[];
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS github_url TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS instagram_url TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS blog_url TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS linkedin_url TEXT;

-- Create table for user projects/experience
CREATE TABLE IF NOT EXISTS public.user_projects (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  technologies TEXT[],
  project_url TEXT,
  github_url TEXT,
  type TEXT CHECK (type IN ('project', 'internship', 'achievement', 'hackathon')) NOT NULL,
  start_date DATE,
  end_date DATE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on user_projects
ALTER TABLE public.user_projects ENABLE ROW LEVEL SECURITY;

-- Create policies for user_projects
CREATE POLICY "Projects are viewable by everyone" 
ON public.user_projects 
FOR SELECT 
USING (true);

CREATE POLICY "Users can insert their own projects" 
ON public.user_projects 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own projects" 
ON public.user_projects 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own projects" 
ON public.user_projects 
FOR DELETE 
USING (auth.uid() = user_id);

-- Create table for user matches/recommendations
CREATE TABLE IF NOT EXISTS public.user_matches (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  matched_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  match_score DECIMAL(3,2),
  match_reason TEXT,
  match_type TEXT CHECK (match_type IN ('skill_based', 'interest_based', 'role_based', 'hackathon_team')) NOT NULL,
  is_mutual BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, matched_user_id)
);

-- Enable RLS on user_matches
ALTER TABLE public.user_matches ENABLE ROW LEVEL SECURITY;

-- Create policies for user_matches
CREATE POLICY "Users can view their own matches" 
ON public.user_matches 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create matches" 
ON public.user_matches 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their matches" 
ON public.user_matches 
FOR UPDATE 
USING (auth.uid() = user_id);

-- Add trigger for updated_at on user_projects
CREATE TRIGGER update_user_projects_updated_at
BEFORE UPDATE ON public.user_projects
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();