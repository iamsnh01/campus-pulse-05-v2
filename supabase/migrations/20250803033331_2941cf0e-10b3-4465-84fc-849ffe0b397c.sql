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
  visited_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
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