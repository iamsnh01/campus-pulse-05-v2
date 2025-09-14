-- Drop existing function first
DROP FUNCTION IF EXISTS public.get_profile_suggestions(uuid, integer);

-- Create enums for profile fields
CREATE TYPE public.gender_type AS ENUM ('male', 'female', 'other', 'prefer_not_to_say');
CREATE TYPE public.status_type AS ENUM ('available', 'vibing', 'studying', 'offline');
CREATE TYPE public.theme_skin_type AS ENUM ('neon', 'minimal', 'meme_lord', 'dark', 'modern', 'classic');
CREATE TYPE public.relationship_status_type AS ENUM ('single', 'taken', 'complicated', 'prefer_not_to_say');

-- Store existing data before dropping table
CREATE TEMP TABLE temp_profiles AS 
SELECT id, full_name, username, email, profile_pic_url, bio, avatar_url, 
       university, college_name, department, major, batch, year_of_study, graduation_year,
       skills, interests, skills_or_interests, clubs, status, theme_skin,
       badges, profile_views, last_active_at, verified, is_verified
FROM public.profiles;

-- Drop existing profiles table and recreate with new structure
DROP TABLE IF EXISTS public.profiles CASCADE;

CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  -- Mandatory fields
  full_name TEXT NOT NULL,
  username TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  profile_pic_url TEXT NOT NULL,
  gender gender_type NOT NULL,
  college_name TEXT NOT NULL,
  department TEXT NOT NULL,
  year_of_study INTEGER NOT NULL CHECK (year_of_study BETWEEN 1 AND 4),
  verified BOOLEAN DEFAULT false NOT NULL,
  
  -- Optional but powerful fields
  bio TEXT,
  skills_or_interests TEXT[],
  status status_type DEFAULT 'available',
  crush_tag TEXT,
  profile_music_url TEXT,
  theme_skin theme_skin_type DEFAULT 'minimal',
  badges TEXT[] DEFAULT '{}',
  profile_views INTEGER DEFAULT 0,
  last_active_at TIMESTAMPTZ DEFAULT now(),
  anonymous_nickname TEXT,
  relationship_status relationship_status_type,
  
  -- Legacy fields for compatibility
  university TEXT,
  major TEXT,
  batch TEXT,
  graduation_year INTEGER,
  skills TEXT[],
  interests TEXT[],
  clubs TEXT[],
  avatar_url TEXT,
  instagram_url TEXT,
  linkedin_url TEXT,
  github_url TEXT,
  blog_url TEXT,
  is_verified BOOLEAN DEFAULT false,
  verification_status verification_status DEFAULT 'pending',
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Restore data with proper defaults for new mandatory fields
INSERT INTO public.profiles (
  id, full_name, username, email, profile_pic_url, gender, college_name, 
  department, year_of_study, verified, bio, skills_or_interests, status,
  theme_skin, badges, profile_views, last_active_at, university, major, 
  batch, graduation_year, skills, interests, clubs, avatar_url, is_verified
)
SELECT 
  id,
  COALESCE(full_name, 'User'),
  COALESCE(username, 'user_' || SUBSTRING(id::text, 1, 8)),
  COALESCE(email, id::text || '@example.com'),
  COALESCE(profile_pic_url, avatar_url, '/placeholder.svg'),
  'prefer_not_to_say'::gender_type,
  COALESCE(college_name, university, 'Unknown College'),
  COALESCE(department, major, 'Unknown Department'),
  COALESCE(year_of_study, 1),
  COALESCE(verified, is_verified, false),
  bio,
  skills_or_interests,
  COALESCE(status::text, 'available')::status_type,
  COALESCE(theme_skin::text, 'minimal')::theme_skin_type,
  COALESCE(badges, '{}'),
  COALESCE(profile_views, 0),
  COALESCE(last_active_at, now()),
  university,
  major,
  batch,
  graduation_year,
  skills,
  interests,
  clubs,
  avatar_url,
  COALESCE(is_verified, false)
FROM temp_profiles;

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Create indexes for performance
CREATE INDEX idx_profiles_college_department ON public.profiles(college_name, department);
CREATE INDEX idx_profiles_year_status ON public.profiles(year_of_study, status);
CREATE INDEX idx_profiles_skills_interests ON public.profiles USING GIN(skills_or_interests);
CREATE INDEX idx_profiles_last_active ON public.profiles(last_active_at);
CREATE INDEX idx_profiles_verified ON public.profiles(verified);

-- RLS Policies
CREATE POLICY "Profiles are viewable by everyone" ON public.profiles
  FOR SELECT USING (true);

CREATE POLICY "Users can insert their own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- Create updated profile suggestion function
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
  match_score integer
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
      -- Same college bonus
      CASE WHEN p.college_name = user_college THEN 40 ELSE 0 END +
      -- Same department bonus
      CASE WHEN p.department = user_department THEN 30 ELSE 0 END +
      -- Same year bonus
      CASE WHEN p.year_of_study = user_year THEN 25 ELSE 0 END +
      -- Similar skills/interests bonus
      CASE WHEN p.skills_or_interests && user_skills THEN 25 ELSE 0 END +
      -- Active status bonus
      CASE WHEN p.status IN ('available', 'vibing') THEN 15 ELSE 0 END +
      -- Recent activity bonus
      CASE WHEN p.last_active_at > (now() - INTERVAL '1 hour') THEN 10 ELSE 0 END +
      -- Verified bonus
      CASE WHEN p.verified THEN 5 ELSE 0 END
    ) as match_score
  FROM public.profiles p
  WHERE p.id != user_id
    AND p.status != 'offline'
  ORDER BY match_score DESC, p.last_active_at DESC
  LIMIT limit_count;
END;
$function$;

-- Create function to check if users are connected/friends
CREATE OR REPLACE FUNCTION public.are_users_connected(user1_id uuid, user2_id uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.followers 
    WHERE (follower_id = user1_id AND following_id = user2_id)
       OR (follower_id = user2_id AND following_id = user1_id)
  );
END;
$function$;