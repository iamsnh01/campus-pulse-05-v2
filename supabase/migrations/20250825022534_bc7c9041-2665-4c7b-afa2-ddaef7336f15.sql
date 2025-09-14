-- Fix invalid relationship status values in profiles table
-- The valid enum values are: single, taken, complicated, prefer_not_to_say

-- First, update any 'in_relationship' values to 'taken'
UPDATE public.profiles 
SET relationship_status = 'taken'::relationship_status_type
WHERE relationship_status::text = 'in_relationship';

-- Update any 'married' values to 'taken' 
UPDATE public.profiles 
SET relationship_status = 'taken'::relationship_status_type
WHERE relationship_status::text = 'married';

-- Set any other invalid values to 'prefer_not_to_say'
UPDATE public.profiles 
SET relationship_status = 'prefer_not_to_say'::relationship_status_type
WHERE relationship_status IS NOT NULL 
  AND relationship_status::text NOT IN ('single', 'taken', 'complicated', 'prefer_not_to_say');

-- Verify the fix
SELECT 
  COUNT(*) as total_profiles,
  COUNT(CASE WHEN relationship_status::text IN ('single', 'taken', 'complicated', 'prefer_not_to_say') THEN 1 END) as valid_profiles,
  COUNT(CASE WHEN relationship_status IS NOT NULL AND relationship_status::text NOT IN ('single', 'taken', 'complicated', 'prefer_not_to_say') THEN 1 END) as invalid_profiles
FROM public.profiles;