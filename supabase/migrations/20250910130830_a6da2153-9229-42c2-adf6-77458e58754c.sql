-- First, let's update profiles that have "New User" as their full name by using auth metadata
WITH auth_metadata AS (
  SELECT 
    u.id,
    u.email,
    COALESCE(
      u.raw_user_meta_data ->> 'full_name',
      u.raw_user_meta_data ->> 'name',
      split_part(u.email, '@', 1)
    ) as actual_name,
    COALESCE(
      u.raw_user_meta_data ->> 'username',
      NULL
    ) as actual_username
  FROM auth.users u
)
UPDATE public.profiles p
SET 
  full_name = CASE 
    WHEN am.actual_name IS NOT NULL AND am.actual_name != '' THEN am.actual_name
    ELSE p.full_name
  END,
  username = CASE 
    WHEN p.username LIKE 'user_%' AND am.actual_username IS NOT NULL THEN 
      am.actual_username || '_' || LEFT(p.id::text, 4)
    ELSE p.username
  END
FROM auth_metadata am
WHERE p.id = am.id
  AND p.full_name = 'New User';

-- Check remaining "New User" profiles and update them with email-based names
UPDATE public.profiles
SET full_name = split_part(email, '@', 1)
WHERE full_name = 'New User' OR full_name IS NULL OR full_name = '';

-- Return summary of updates
SELECT 
  COUNT(*) FILTER (WHERE full_name NOT IN ('New User', '')) as fixed_profiles,
  COUNT(*) FILTER (WHERE full_name IN ('New User', '')) as remaining_new_users,
  COUNT(*) as total_profiles
FROM public.profiles;