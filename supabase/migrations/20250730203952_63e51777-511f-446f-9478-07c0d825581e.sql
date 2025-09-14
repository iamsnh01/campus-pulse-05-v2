-- Now create the enums and update the schema
CREATE TYPE public.gender_type AS ENUM ('male', 'female', 'other', 'prefer_not_to_say');
CREATE TYPE public.status_type AS ENUM ('available', 'vibing', 'studying', 'offline');
CREATE TYPE public.relationship_status_type AS ENUM ('single', 'in_a_relationship', 'complicated', 'prefer_not_to_say');
CREATE TYPE public.theme_skin_type AS ENUM ('neon', 'minimal', 'meme_lord', 'dark', 'classic');

-- Remove old constraint first
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_theme_skin_check;

-- Make mandatory fields NOT NULL
ALTER TABLE public.profiles 
  ALTER COLUMN full_name SET NOT NULL,
  ALTER COLUMN username SET NOT NULL,
  ALTER COLUMN email SET NOT NULL,
  ALTER COLUMN college_name SET NOT NULL,
  ALTER COLUMN department SET NOT NULL,
  ALTER COLUMN year_of_study SET NOT NULL;

-- Handle potential duplicate usernames before adding unique constraint
UPDATE public.profiles 
SET username = username || '_' || SUBSTRING(id::text, 1, 4)
WHERE id NOT IN (
  SELECT DISTINCT ON (username) id 
  FROM public.profiles 
  ORDER BY username, created_at
);

-- Handle potential duplicate emails before adding unique constraint  
UPDATE public.profiles 
SET email = SUBSTRING(id::text, 1, 8) || '@temp.connectx.app'
WHERE id NOT IN (
  SELECT DISTINCT ON (email) id 
  FROM public.profiles 
  ORDER BY email, created_at
);

-- Add unique constraints
ALTER TABLE public.profiles ADD CONSTRAINT profiles_username_unique UNIQUE (username);
ALTER TABLE public.profiles ADD CONSTRAINT profiles_email_unique UNIQUE (email);

-- Add check constraints for year_of_study
ALTER TABLE public.profiles ADD CONSTRAINT profiles_year_of_study_check 
  CHECK (year_of_study >= 1 AND year_of_study <= 6);