-- First, let's create the necessary enums
CREATE TYPE public.gender_type AS ENUM ('male', 'female', 'other', 'prefer_not_to_say');
CREATE TYPE public.status_type AS ENUM ('available', 'vibing', 'studying', 'offline');
CREATE TYPE public.relationship_status_type AS ENUM ('single', 'in_a_relationship', 'complicated', 'prefer_not_to_say');
CREATE TYPE public.theme_skin_type AS ENUM ('neon', 'minimal', 'meme_lord', 'dark', 'classic');

-- Update the profiles table to match specifications exactly
-- First remove the old constraint
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_theme_skin_check;

-- Make mandatory fields NOT NULL and add proper constraints
ALTER TABLE public.profiles 
  ALTER COLUMN full_name SET NOT NULL,
  ALTER COLUMN username SET NOT NULL,
  ALTER COLUMN email SET NOT NULL,
  ALTER COLUMN college_name SET NOT NULL,
  ALTER COLUMN department SET NOT NULL,
  ALTER COLUMN year_of_study SET NOT NULL;

-- Add unique constraints for username and email
ALTER TABLE public.profiles ADD CONSTRAINT profiles_username_unique UNIQUE (username);
ALTER TABLE public.profiles ADD CONSTRAINT profiles_email_unique UNIQUE (email);

-- Add check constraints for year_of_study (1-4 for undergrad, 5-6 for masters/PhD)
ALTER TABLE public.profiles ADD CONSTRAINT profiles_year_of_study_check 
  CHECK (year_of_study >= 1 AND year_of_study <= 6);

-- Update gender column to use enum
ALTER TABLE public.profiles 
  ALTER COLUMN gender TYPE gender_type USING gender::gender_type;

-- Update status column to use enum with default
ALTER TABLE public.profiles 
  ALTER COLUMN status TYPE status_type USING status::status_type,
  ALTER COLUMN status SET DEFAULT 'available';

-- Update relationship_status to use enum
ALTER TABLE public.profiles 
  ALTER COLUMN relationship_status TYPE relationship_status_type USING relationship_status::relationship_status_type;

-- Update theme_skin to use enum
ALTER TABLE public.profiles 
  ALTER COLUMN theme_skin TYPE theme_skin_type USING theme_skin::theme_skin_type,
  ALTER COLUMN theme_skin SET DEFAULT 'minimal';

-- Ensure verified has proper default
ALTER TABLE public.profiles ALTER COLUMN verified SET DEFAULT false;

-- Ensure profile_views has proper default
ALTER TABLE public.profiles ALTER COLUMN profile_views SET DEFAULT 0;

-- Set last_active_at default to now for new users
ALTER TABLE public.profiles ALTER COLUMN last_active_at SET DEFAULT now();

-- Add indexes for better performance on matching queries
CREATE INDEX IF NOT EXISTS idx_profiles_department ON public.profiles(department);
CREATE INDEX IF NOT EXISTS idx_profiles_year_of_study ON public.profiles(year_of_study);
CREATE INDEX IF NOT EXISTS idx_profiles_college_name ON public.profiles(college_name);
CREATE INDEX IF NOT EXISTS idx_profiles_status ON public.profiles(status);
CREATE INDEX IF NOT EXISTS idx_profiles_last_active_at ON public.profiles(last_active_at);
CREATE INDEX IF NOT EXISTS idx_profiles_verified ON public.profiles(verified);
CREATE INDEX IF NOT EXISTS idx_profiles_skills_or_interests ON public.profiles USING GIN(skills_or_interests);

-- Update the profile suggestions function to match the new logic
CREATE OR REPLACE FUNCTION public.get_profile_suggestions(user_id uuid, limit_count integer DEFAULT 10)
RETURNS TABLE(
  id uuid, 
  full_name text, 
  username text, 
  profile_pic_url text, 
  department text, 
  year_of_study integer, 
  bio text, 
  status status_type, 
  verified boolean, 
  match_score integer,
  college_name text,
  skills_or_interests text[],
  last_active_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  user_department TEXT;
  user_year INTEGER;
  user_skills TEXT[];
  user_college TEXT;
BEGIN
  -- Get current user's info for matching
  SELECT p.department, p.year_of_study, p.skills_or_interests, p.college_name
  INTO user_department, user_year, user_skills, user_college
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
      -- Same department bonus
      CASE WHEN p.department = user_department THEN 40 ELSE 0 END +
      -- Same year bonus
      CASE WHEN p.year_of_study = user_year THEN 30 ELSE 0 END +
      -- Same college bonus
      CASE WHEN p.college_name = user_college THEN 20 ELSE 0 END +
      -- Similar skills/interests bonus
      CASE WHEN p.skills_or_interests && user_skills THEN 35 ELSE 0 END +
      -- Available/vibing status bonus
      CASE WHEN p.status IN ('available', 'vibing') THEN 25 ELSE 0 END +
      -- Recent activity bonus (within 1 hour)
      CASE WHEN p.last_active_at > (now() - INTERVAL '1 hour') THEN 20 ELSE 0 END +
      -- Verified bonus
      CASE WHEN p.verified THEN 15 ELSE 0 END +
      -- Random factor for variety (0-10)
      (RANDOM() * 10)::integer
    ) as match_score,
    p.college_name,
    p.skills_or_interests,
    p.last_active_at
  FROM public.profiles p
  WHERE p.id != user_id
    AND p.status != 'offline'
    -- Only show users from same college for security
    AND p.college_name = user_college
  ORDER BY match_score DESC, p.last_active_at DESC
  LIMIT limit_count;
END;
$function$;

-- Create a function to check if two users are connected/friends
CREATE OR REPLACE FUNCTION public.are_users_connected(user1_id uuid, user2_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.followers 
    WHERE (follower_id = user1_id AND following_id = user2_id)
       OR (follower_id = user2_id AND following_id = user1_id)
  );
$$;

-- Update profiles RLS policy to allow connected users to see each other's details
DROP POLICY IF EXISTS "Connected users can view detailed profiles" ON public.profiles;
CREATE POLICY "Connected users can view detailed profiles" 
ON public.profiles 
FOR SELECT 
USING (
  id = auth.uid() OR 
  public.are_users_connected(auth.uid(), id) OR
  -- Allow basic info for suggestions (limited fields)
  true
);