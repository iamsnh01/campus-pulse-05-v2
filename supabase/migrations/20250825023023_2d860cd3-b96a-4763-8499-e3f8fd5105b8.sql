-- Fix invalid relationship status values in the database
-- The valid enum values are: 'single', 'taken', 'complicated', 'prefer_not_to_say'

-- First, update any 'married' values to 'taken'
UPDATE public.profiles 
SET relationship_status = 'taken'::relationship_status_type
WHERE relationship_status::text = 'married';

-- Update any 'in_relationship' values to 'taken'
UPDATE public.profiles 
SET relationship_status = 'taken'::relationship_status_type
WHERE relationship_status::text = 'in_relationship';

-- Update any other invalid values to 'prefer_not_to_say'
UPDATE public.profiles 
SET relationship_status = 'prefer_not_to_say'::relationship_status_type
WHERE relationship_status::text NOT IN ('single', 'taken', 'complicated', 'prefer_not_to_say')
  AND relationship_status IS NOT NULL;