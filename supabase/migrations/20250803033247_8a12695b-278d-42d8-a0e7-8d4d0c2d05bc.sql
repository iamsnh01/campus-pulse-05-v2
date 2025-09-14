-- Add new tables and columns for enhanced matchmaking system

-- Add achievements table for user accomplishments
CREATE TABLE IF NOT EXISTS public.user_achievements (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL DEFAULT 'other', -- academic, sports, cultural, technical, other
  achievement_date DATE,
  image_url TEXT,
  certificate_url TEXT,
  visibility TEXT NOT NULL DEFAULT 'public', -- public, campus_only, private
  tags TEXT[] DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add profile visits tracking
CREATE TABLE IF NOT EXISTS public.profile_visits (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  visitor_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  visited_profile_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  visited_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT unique_visitor_profile_date UNIQUE (visitor_id, visited_profile_id, visited_at::date)
);

-- Add match feedback table for algorithm improvement
CREATE TABLE IF NOT EXISTS public.match_feedback (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  match_id UUID NOT NULL REFERENCES public.user_matches(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  feedback_type TEXT NOT NULL, -- helpful, not_helpful, connected, blocked
  feedback_reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add search history for personalization
CREATE TABLE IF NOT EXISTS public.search_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  search_query TEXT NOT NULL,
  filters_used JSONB DEFAULT '{}',
  results_count INTEGER DEFAULT 0,
  clicked_profiles UUID[] DEFAULT '{}',
  searched_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add user preferences for matching algorithm
CREATE TABLE IF NOT EXISTS public.user_preferences (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  matching_mode TEXT NOT NULL DEFAULT 'similarity', -- similarity, difference, mixed
  profile_visibility TEXT NOT NULL DEFAULT 'everyone', -- everyone, same_branch, mutuals
  show_activity_status BOOLEAN NOT NULL DEFAULT true,
  allow_profile_visits BOOLEAN NOT NULL DEFAULT true,
  notification_preferences JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add mutual connections tracking
CREATE TABLE IF NOT EXISTS public.mutual_connections (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user1_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  user2_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  mutual_count INTEGER NOT NULL DEFAULT 0,
  mutual_connections UUID[] DEFAULT '{}',
  last_calculated TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT unique_user_pair UNIQUE (user1_id, user2_id)
);

-- Update profiles table with new fields for enhanced matching
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS graduation_year INTEGER;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS achievements_count INTEGER DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS extracurricular TEXT[] DEFAULT '{}';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS project_links TEXT[] DEFAULT '{}';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS certification_urls TEXT[] DEFAULT '{}';

-- Enable RLS on new tables
ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.match_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.search_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mutual_connections ENABLE ROW LEVEL SECURITY;

-- RLS Policies for user_achievements
CREATE POLICY "Users can view public achievements" ON public.user_achievements
  FOR SELECT USING (
    visibility = 'public' OR 
    (visibility = 'campus_only' AND EXISTS (
      SELECT 1 FROM profiles p1, profiles p2 
      WHERE p1.id = auth.uid() AND p2.id = user_id 
      AND p1.university = p2.university
    )) OR
    user_id = auth.uid()
  );

CREATE POLICY "Users can manage their own achievements" ON public.user_achievements
  FOR ALL USING (auth.uid() = user_id);

-- RLS Policies for profile_visits
CREATE POLICY "Users can view their own visit history" ON public.profile_visits
  FOR SELECT USING (auth.uid() = visitor_id OR auth.uid() = visited_profile_id);

CREATE POLICY "Users can create visit records" ON public.profile_visits
  FOR INSERT WITH CHECK (auth.uid() = visitor_id);

-- RLS Policies for match_feedback
CREATE POLICY "Users can manage their own feedback" ON public.match_feedback
  FOR ALL USING (auth.uid() = user_id);

-- RLS Policies for search_history
CREATE POLICY "Users can manage their own search history" ON public.search_history
  FOR ALL USING (auth.uid() = user_id);

-- RLS Policies for user_preferences
CREATE POLICY "Users can manage their own preferences" ON public.user_preferences
  FOR ALL USING (auth.uid() = user_id);

-- RLS Policies for mutual_connections
CREATE POLICY "Users can view their mutual connections" ON public.mutual_connections
  FOR SELECT USING (auth.uid() = user1_id OR auth.uid() = user2_id);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_user_achievements_user_id ON public.user_achievements(user_id);
CREATE INDEX IF NOT EXISTS idx_user_achievements_category ON public.user_achievements(category);
CREATE INDEX IF NOT EXISTS idx_user_achievements_visibility ON public.user_achievements(visibility);
CREATE INDEX IF NOT EXISTS idx_profile_visits_visitor ON public.profile_visits(visitor_id);
CREATE INDEX IF NOT EXISTS idx_profile_visits_visited ON public.profile_visits(visited_profile_id);
CREATE INDEX IF NOT EXISTS idx_profile_visits_date ON public.profile_visits(visited_at);
CREATE INDEX IF NOT EXISTS idx_match_feedback_match_id ON public.match_feedback(match_id);
CREATE INDEX IF NOT EXISTS idx_search_history_user_id ON public.search_history(user_id);
CREATE INDEX IF NOT EXISTS idx_mutual_connections_users ON public.mutual_connections(user1_id, user2_id);

-- Create triggers for automatic timestamp updates
CREATE OR REPLACE TRIGGER update_user_achievements_updated_at
  BEFORE UPDATE ON public.user_achievements
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE TRIGGER update_user_preferences_updated_at
  BEFORE UPDATE ON public.user_preferences
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Function to calculate mutual connections
CREATE OR REPLACE FUNCTION public.calculate_mutual_connections(user1_id UUID, user2_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  mutual_count INTEGER;
BEGIN
  -- Count mutual followers
  SELECT COUNT(DISTINCT f1.following_id) INTO mutual_count
  FROM followers f1
  JOIN followers f2 ON f1.following_id = f2.following_id
  WHERE f1.follower_id = user1_id 
    AND f2.follower_id = user2_id
    AND f1.following_id NOT IN (user1_id, user2_id);
  
  -- Update or insert mutual connections record
  INSERT INTO mutual_connections (user1_id, user2_id, mutual_count, last_calculated)
  VALUES (LEAST(user1_id, user2_id), GREATEST(user1_id, user2_id), mutual_count, now())
  ON CONFLICT (user1_id, user2_id) 
  DO UPDATE SET 
    mutual_count = EXCLUDED.mutual_count,
    last_calculated = EXCLUDED.last_calculated;
    
  RETURN mutual_count;
END;
$$;

-- Function to record profile visit
CREATE OR REPLACE FUNCTION public.record_profile_visit(visitor_id UUID, visited_profile_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  -- Don't record self-visits
  IF visitor_id = visited_profile_id THEN
    RETURN FALSE;
  END IF;
  
  -- Insert visit record (will be ignored if already exists today due to unique constraint)
  INSERT INTO profile_visits (visitor_id, visited_profile_id)
  VALUES (visitor_id, visited_profile_id)
  ON CONFLICT (visitor_id, visited_profile_id, visited_at::date) DO NOTHING;
  
  RETURN TRUE;
END;
$$;