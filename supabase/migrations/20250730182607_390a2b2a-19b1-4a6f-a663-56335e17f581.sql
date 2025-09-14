-- Add comprehensive social features to profiles table
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS email TEXT,
ADD COLUMN IF NOT EXISTS profile_pic_url TEXT,
ADD COLUMN IF NOT EXISTS gender TEXT CHECK (gender IN ('male', 'female', 'other', 'prefer_not_to_say')),
ADD COLUMN IF NOT EXISTS college_name TEXT,
ADD COLUMN IF NOT EXISTS department TEXT,
ADD COLUMN IF NOT EXISTS year_of_study INTEGER,
ADD COLUMN IF NOT EXISTS bio TEXT,
ADD COLUMN IF NOT EXISTS skills_or_interests TEXT[], -- Array of tags
ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'available' CHECK (status IN ('available', 'vibing', 'studying', 'offline')),
ADD COLUMN IF NOT EXISTS crush_tag TEXT,
ADD COLUMN IF NOT EXISTS profile_music_url TEXT,
ADD COLUMN IF NOT EXISTS theme_skin TEXT DEFAULT 'minimal' CHECK (theme_skin IN ('neon', 'minimal', 'meme_lord', 'aesthetic', 'dark_mode')),
ADD COLUMN IF NOT EXISTS badges TEXT[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS profile_views INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_active_at TIMESTAMPTZ DEFAULT now(),
ADD COLUMN IF NOT EXISTS anonymous_nickname TEXT,
ADD COLUMN IF NOT EXISTS relationship_status TEXT CHECK (relationship_status IN ('single', 'taken', 'complicated', 'prefer_not_to_say'));

-- Update existing records to have default values for new required fields
UPDATE public.profiles 
SET 
  profile_pic_url = COALESCE(avatar_url, ''),
  status = COALESCE(status, 'available'),
  theme_skin = COALESCE(theme_skin, 'minimal'),
  badges = COALESCE(badges, '{}'),
  profile_views = COALESCE(profile_views, 0),
  last_active_at = COALESCE(last_active_at, now())
WHERE profile_pic_url IS NULL OR status IS NULL OR theme_skin IS NULL OR badges IS NULL OR profile_views IS NULL OR last_active_at IS NULL;

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_profiles_department ON public.profiles(department);
CREATE INDEX IF NOT EXISTS idx_profiles_year_of_study ON public.profiles(year_of_study);
CREATE INDEX IF NOT EXISTS idx_profiles_college_name ON public.profiles(college_name);
CREATE INDEX IF NOT EXISTS idx_profiles_status ON public.profiles(status);
CREATE INDEX IF NOT EXISTS idx_profiles_last_active_at ON public.profiles(last_active_at);
CREATE INDEX IF NOT EXISTS idx_profiles_skills_interests ON public.profiles USING GIN(skills_or_interests);
CREATE INDEX IF NOT EXISTS idx_profiles_verified ON public.profiles(verified);

-- Function to update last_active_at automatically
CREATE OR REPLACE FUNCTION public.update_last_active()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  NEW.last_active_at = now();
  RETURN NEW;
END;
$$;

-- Trigger to automatically update last_active_at on profile updates
DROP TRIGGER IF EXISTS update_profiles_last_active ON public.profiles;
CREATE TRIGGER update_profiles_last_active
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_last_active();

-- Function for profile matching suggestions
CREATE OR REPLACE FUNCTION public.get_profile_suggestions(user_id UUID, limit_count INTEGER DEFAULT 10)
RETURNS TABLE(
  id UUID,
  full_name TEXT,
  username TEXT,
  profile_pic_url TEXT,
  department TEXT,
  year_of_study INTEGER,
  bio TEXT,
  status TEXT,
  verified BOOLEAN,
  match_score INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  user_department TEXT;
  user_year INTEGER;
  user_skills TEXT[];
BEGIN
  -- Get current user's info for matching
  SELECT p.department, p.year_of_study, p.skills_or_interests
  INTO user_department, user_year, user_skills
  FROM public.profiles p
  WHERE p.id = user_id;

  RETURN QUERY
  SELECT 
    p.id,
    p.full_name,
    p.username,
    p.profile_pic_url,
    p.department,
    p.year_of_study,
    p.bio,
    p.status,
    p.verified,
    (
      CASE WHEN p.department = user_department THEN 30 ELSE 0 END +
      CASE WHEN p.year_of_study = user_year THEN 20 ELSE 0 END +
      CASE WHEN p.skills_or_interests && user_skills THEN 25 ELSE 0 END +
      CASE WHEN p.status IN ('available', 'vibing') THEN 15 ELSE 0 END +
      CASE WHEN p.last_active_at > (now() - INTERVAL '1 hour') THEN 10 ELSE 0 END +
      CASE WHEN p.verified THEN 5 ELSE 0 END
    ) as match_score
  FROM public.profiles p
  WHERE p.id != user_id
    AND p.status != 'offline'
  ORDER BY match_score DESC, p.last_active_at DESC
  LIMIT limit_count;
END;
$$;

-- Function to increment profile views
CREATE OR REPLACE FUNCTION public.increment_profile_views(profile_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  UPDATE public.profiles 
  SET profile_views = profile_views + 1
  WHERE id = profile_id;
  
  RETURN FOUND;
END;
$$;

-- Function to award badges
CREATE OR REPLACE FUNCTION public.award_badge(user_id UUID, badge_name TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  UPDATE public.profiles 
  SET badges = array_append(badges, badge_name)
  WHERE id = user_id 
    AND NOT (badge_name = ANY(badges)); -- Prevent duplicates
  
  RETURN FOUND;
END;
$$;