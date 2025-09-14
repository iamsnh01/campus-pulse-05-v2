-- Fix critical security issue: profiles table publicly readable
-- Remove the overly permissive policy and create secure visibility controls

-- Drop the dangerous "Profiles are viewable by everyone" policy
DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.profiles;

-- Drop the existing flawed visibility policy
DROP POLICY IF EXISTS "Respect profile visibility settings" ON public.profiles;

-- Create a new, secure visibility policy that properly restricts access
CREATE POLICY "Secure profile visibility" 
ON public.profiles 
FOR SELECT 
USING (
  -- Users can always view their own profile
  auth.uid() = id
  OR
  -- Public profiles are viewable by authenticated users only
  (profile_visibility = 'public' AND auth.uid() IS NOT NULL)
  OR
  -- Friends-only profiles are viewable by mutual connections
  (
    profile_visibility = 'friends_only' 
    AND auth.uid() IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.followers f1
      JOIN public.followers f2 ON f1.follower_id = f2.following_id AND f1.following_id = f2.follower_id
      WHERE f1.follower_id = auth.uid() AND f1.following_id = id
    )
  )
);

-- Create a function to get limited public profile info for discovery features
-- This allows minimal profile data for matching/discovery while protecting sensitive info
CREATE OR REPLACE FUNCTION public.get_discovery_profile(profile_id uuid)
RETURNS TABLE(
  id uuid, 
  full_name text, 
  username text, 
  college_name text, 
  department text, 
  year_of_study integer,
  bio text,
  verified boolean,
  profile_pic_url text,
  status status_type
)
LANGUAGE sql
STABLE SECURITY DEFINER
AS $$
  SELECT 
    p.id,
    p.full_name,
    p.username,
    p.college_name,
    p.department,
    p.year_of_study,
    p.bio,
    p.verified,
    p.profile_pic_url,
    p.status
  FROM public.profiles p
  WHERE p.id = profile_id
    AND (
      p.profile_visibility = 'public' 
      OR (
        p.profile_visibility = 'friends_only' 
        AND auth.uid() IS NOT NULL
        AND EXISTS (
          SELECT 1 FROM public.followers f1
          JOIN public.followers f2 ON f1.follower_id = f2.following_id AND f1.following_id = f2.follower_id
          WHERE f1.follower_id = auth.uid() AND f1.following_id = p.id
        )
      )
    );
$$;

-- Ensure anonymous users cannot access profiles at all
-- Update existing policies to require authentication
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;

CREATE POLICY "Authenticated users can view their own profile" 
ON public.profiles 
FOR SELECT 
USING (auth.uid() = id AND auth.uid() IS NOT NULL);

-- Ensure profile updates require authentication and ownership
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;

CREATE POLICY "Authenticated users can update their own profile" 
ON public.profiles 
FOR UPDATE 
USING (auth.uid() = id AND auth.uid() IS NOT NULL);

-- Ensure profile inserts require authentication and ownership
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;

CREATE POLICY "Authenticated users can insert their own profile" 
ON public.profiles 
FOR INSERT 
WITH CHECK (auth.uid() = id AND auth.uid() IS NOT NULL);