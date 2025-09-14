-- 🚀 COMPREHENSIVE RELATIONSHIP STATUS FIX
-- This script will fix ALL relationship status enum issues

-- Step 1: Check current invalid values
SELECT 
  id,
  full_name,
  relationship_status,
  CASE 
    WHEN relationship_status::text IN ('single', 'taken', 'complicated', 'prefer_not_to_say') 
    THEN 'VALID' 
    ELSE 'INVALID - ' || relationship_status::text
  END as status_check
FROM public.profiles 
WHERE relationship_status IS NOT NULL
ORDER BY relationship_status;

-- Step 2: Fix all invalid values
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

-- Step 3: Verify the fix
SELECT 
  id,
  full_name,
  relationship_status,
  CASE 
    WHEN relationship_status::text IN ('single', 'taken', 'complicated', 'prefer_not_to_say') 
    THEN 'VALID' 
    ELSE 'INVALID - ' || relationship_status::text
  END as status_check
FROM public.profiles 
WHERE relationship_status IS NOT NULL
ORDER BY relationship_status;

-- Step 4: Show summary of changes
SELECT 
  COUNT(*) as total_profiles,
  COUNT(CASE WHEN relationship_status::text IN ('single', 'taken', 'complicated', 'prefer_not_to_say') THEN 1 END) as valid_profiles,
  COUNT(CASE WHEN relationship_status::text NOT IN ('single', 'taken', 'complicated', 'prefer_not_to_say') THEN 1 END) as invalid_profiles
FROM public.profiles 
WHERE relationship_status IS NOT NULL;
