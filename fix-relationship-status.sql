-- Fix invalid relationship status values
-- This script updates any profiles with invalid enum values to use valid ones

-- Update 'married' to 'taken' (closest equivalent)
UPDATE public.profiles 
SET relationship_status = 'taken'::relationship_status_type
WHERE relationship_status::text = 'married';

-- Update 'in_relationship' to 'taken' (exact equivalent)
UPDATE public.profiles 
SET relationship_status = 'taken'::relationship_status_type
WHERE relationship_status::text = 'in_relationship';

-- Update any other invalid values to 'prefer_not_to_say'
UPDATE public.profiles 
SET relationship_status = 'prefer_not_to_say'::relationship_status_type
WHERE relationship_status::text NOT IN ('single', 'taken', 'complicated', 'prefer_not_to_say');

-- Verify the fix
SELECT 
  id,
  full_name,
  relationship_status,
  CASE 
    WHEN relationship_status::text IN ('single', 'taken', 'complicated', 'prefer_not_to_say') 
    THEN 'VALID' 
    ELSE 'INVALID' 
  END as status_check
FROM public.profiles 
WHERE relationship_status IS NOT NULL
ORDER BY relationship_status;
