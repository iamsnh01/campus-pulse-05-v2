-- Update the schema with correct enum mappings using the actual enum values

-- Remove old constraint first
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_theme_skin_check;

-- Update columns to use the enums that already exist with correct mappings
ALTER TABLE public.profiles 
  ALTER COLUMN gender TYPE gender_type USING 
    CASE 
      WHEN gender::text = 'male' THEN 'male'::gender_type
      WHEN gender::text = 'female' THEN 'female'::gender_type  
      WHEN gender::text = 'other' THEN 'other'::gender_type
      ELSE 'prefer_not_to_say'::gender_type
    END;

ALTER TABLE public.profiles 
  ALTER COLUMN status TYPE status_type USING 
    CASE 
      WHEN status::text = 'available' THEN 'available'::status_type
      WHEN status::text = 'vibing' THEN 'vibing'::status_type
      WHEN status::text = 'studying' THEN 'studying'::status_type
      WHEN status::text = 'offline' THEN 'offline'::status_type
      ELSE 'available'::status_type
    END;

-- Fix relationship_status mapping to use actual enum values: single, taken, complicated, prefer_not_to_say
ALTER TABLE public.profiles 
  ALTER COLUMN relationship_status TYPE relationship_status_type USING 
    CASE 
      WHEN relationship_status::text = 'single' THEN 'single'::relationship_status_type
      WHEN relationship_status::text = 'taken' THEN 'taken'::relationship_status_type
      WHEN relationship_status::text = 'in_a_relationship' THEN 'taken'::relationship_status_type
      WHEN relationship_status::text = 'complicated' THEN 'complicated'::relationship_status_type
      ELSE 'prefer_not_to_say'::relationship_status_type
    END;

ALTER TABLE public.profiles 
  ALTER COLUMN theme_skin TYPE theme_skin_type USING 
    CASE 
      WHEN theme_skin::text = 'neon' THEN 'neon'::theme_skin_type
      WHEN theme_skin::text = 'minimal' THEN 'minimal'::theme_skin_type
      WHEN theme_skin::text = 'meme_lord' THEN 'meme_lord'::theme_skin_type
      WHEN theme_skin::text = 'dark' THEN 'dark'::theme_skin_type
      WHEN theme_skin::text = 'classic' THEN 'classic'::theme_skin_type
      ELSE 'minimal'::theme_skin_type
    END;

-- Set proper defaults for enum columns
ALTER TABLE public.profiles ALTER COLUMN gender SET DEFAULT 'prefer_not_to_say'::gender_type;
ALTER TABLE public.profiles ALTER COLUMN status SET DEFAULT 'available'::status_type;
ALTER TABLE public.profiles ALTER COLUMN theme_skin SET DEFAULT 'minimal'::theme_skin_type;

-- Make gender NOT NULL after setting defaults
UPDATE public.profiles SET gender = 'prefer_not_to_say'::gender_type WHERE gender IS NULL;
ALTER TABLE public.profiles ALTER COLUMN gender SET NOT NULL;

-- Create performance indexes for the new enum columns
CREATE INDEX IF NOT EXISTS idx_profiles_gender ON public.profiles(gender);
CREATE INDEX IF NOT EXISTS idx_profiles_status_enum ON public.profiles(status);
CREATE INDEX IF NOT EXISTS idx_profiles_relationship_status ON public.profiles(relationship_status);
CREATE INDEX IF NOT EXISTS idx_profiles_theme_skin ON public.profiles(theme_skin);