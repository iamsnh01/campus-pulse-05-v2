-- Update profile suggestion function to only show users from the same college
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

  -- Only return users from the same college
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
      -- Same college bonus (always 40 since we're filtering by college)
      40 +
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
    AND p.college_name = user_college  -- Only show users from same college
  ORDER BY match_score DESC, p.last_active_at DESC
  LIMIT limit_count;
END;
$function$;
