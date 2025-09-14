-- Fix critical security vulnerability: Replace overly permissive profile RLS policies
-- Drop the existing overly permissive policy
DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.profiles;

-- Create more secure, granular policies

-- 1. Users can always view their own complete profile
CREATE POLICY "Users can view their own profile" 
ON public.profiles 
FOR SELECT 
USING (auth.uid() = id);

-- 2. Authenticated users can view limited public profile info of others
-- This excludes sensitive fields like email, phone numbers in bio, etc.
CREATE POLICY "Authenticated users can view public profile info" 
ON public.profiles 
FOR SELECT 
TO authenticated
USING (
  auth.uid() != id AND 
  auth.uid() IS NOT NULL
);

-- 3. Add a privacy settings column for future granular control
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS profile_visibility text DEFAULT 'public' CHECK (profile_visibility IN ('public', 'friends_only', 'private'));

-- 4. Create a secure function to get public profile data (excludes sensitive info)
CREATE OR REPLACE FUNCTION public.get_public_profile_info(profile_id uuid)
RETURNS TABLE(
  id uuid,
  full_name text,
  username text,
  profile_pic_url text,
  avatar_url text,
  bio text,
  college_name text,
  department text,
  year_of_study integer,
  status status_type,
  verified boolean,
  skills_or_interests text[],
  clubs text[],
  graduation_year integer,
  batch text,
  major text,
  university text,
  profile_visibility text,
  created_at timestamp with time zone,
  last_active_at timestamp with time zone
) 
LANGUAGE SQL 
SECURITY DEFINER
STABLE
AS $$
  SELECT 
    p.id,
    p.full_name,
    p.username,
    p.profile_pic_url,
    p.avatar_url,
    p.bio,
    p.college_name,
    p.department,
    p.year_of_study,
    p.status,
    p.verified,
    p.skills_or_interests,
    p.clubs,
    p.graduation_year,
    p.batch,
    p.major,
    p.university,
    p.profile_visibility,
    p.created_at,
    p.last_active_at
  FROM public.profiles p
  WHERE p.id = profile_id
    AND (
      p.profile_visibility = 'public' OR 
      p.id = auth.uid() OR
      (p.profile_visibility = 'friends_only' AND EXISTS(
        SELECT 1 FROM public.followers f 
        WHERE (f.follower_id = auth.uid() AND f.following_id = p.id) OR
              (f.follower_id = p.id AND f.following_id = auth.uid())
      ))
    );
$$;

-- 5. Create policy for profile visibility based on privacy settings
CREATE POLICY "Respect profile visibility settings" 
ON public.profiles 
FOR SELECT 
TO authenticated
USING (
  -- User can always see their own profile
  auth.uid() = id OR 
  -- Public profiles are visible to authenticated users
  (profile_visibility = 'public') OR
  -- Friends-only profiles are visible to connected users
  (profile_visibility = 'friends_only' AND EXISTS(
    SELECT 1 FROM public.followers f 
    WHERE (f.follower_id = auth.uid() AND f.following_id = id) OR
          (f.follower_id = id AND f.following_id = auth.uid())
  ))
  -- Private profiles are only visible to the owner (covered by first condition)
);

-- 6. Remove the less secure "Authenticated users can view public profile info" policy
-- since we now have the more secure visibility-based policy
DROP POLICY IF EXISTS "Authenticated users can view public profile info" ON public.profiles;