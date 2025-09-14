-- 🚀 FINAL RELATIONSHIP STATUS ENUM FIX
-- This script will ensure the enum is consistent and all data uses valid values

-- Step 1: Check current enum definition
DO $$
BEGIN
  RAISE NOTICE 'Current relationship_status_type enum values: %', 
    (SELECT string_agg(enumlabel, ', ') FROM pg_enum WHERE enumtypid = 'public.relationship_status_type'::regtype);
END $$;

-- Step 2: Drop and recreate the enum with the correct values
-- This ensures consistency across all migrations
DROP TYPE IF EXISTS public.relationship_status_type CASCADE;

CREATE TYPE public.relationship_status_type AS ENUM (
  'single',
  'taken', 
  'complicated',
  'prefer_not_to_say'
);

-- Step 3: Update the profiles table to use the new enum
ALTER TABLE public.profiles 
  ALTER COLUMN relationship_status TYPE relationship_status_type 
  USING relationship_status::text::relationship_status_type;

-- Step 4: Fix any existing invalid data
-- Map old values to new ones
UPDATE public.profiles 
SET relationship_status = 'taken'::relationship_status_type
WHERE relationship_status::text IN ('in_relationship', 'in_a_relationship', 'married', 'taken');

UPDATE public.profiles 
SET relationship_status = 'single'::relationship_status_type
WHERE relationship_status::text = 'single';

UPDATE public.profiles 
SET relationship_status = 'complicated'::relationship_status_type
WHERE relationship_status::text = 'complicated';

UPDATE public.profiles 
SET relationship_status = 'prefer_not_to_say'::relationship_status_type
WHERE relationship_status::text = 'prefer_not_to_say';

-- Set any other invalid values to 'prefer_not_to_say'
UPDATE public.profiles 
SET relationship_status = 'prefer_not_to_say'::relationship_status_type
WHERE relationship_status::text NOT IN ('single', 'taken', 'complicated', 'prefer_not_to_say')
  AND relationship_status IS NOT NULL;

-- Step 5: Verify the fix
SELECT 
  'VERIFICATION' as step,
  COUNT(*) as total_profiles,
  COUNT(CASE WHEN relationship_status::text IN ('single', 'taken', 'complicated', 'prefer_not_to_say') THEN 1 END) as valid_profiles,
  COUNT(CASE WHEN relationship_status IS NOT NULL AND relationship_status::text NOT IN ('single', 'taken', 'complicated', 'prefer_not_to_say') THEN 1 END) as invalid_profiles
FROM public.profiles;

-- Step 6: Show final enum values
DO $$
BEGIN
  RAISE NOTICE 'Final relationship_status_type enum values: %', 
    (SELECT string_agg(enumlabel, ', ') FROM pg_enum WHERE enumtypid = 'public.relationship_status_type'::regtype);
END $$;

-- Step 7: Show sample of updated data
SELECT 
  id,
  full_name,
  relationship_status,
  CASE 
    WHEN relationship_status::text IN ('single', 'taken', 'complicated', 'prefer_not_to_say') 
    THEN '✅ VALID' 
    ELSE '❌ INVALID - ' || relationship_status::text
  END as status_check
FROM public.profiles 
WHERE relationship_status IS NOT NULL
ORDER BY relationship_status
LIMIT 10;
