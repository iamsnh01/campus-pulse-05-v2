-- Fix the handle_new_user function to properly map signup fields to database fields
-- Run this in your Supabase SQL Editor

DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $function$
BEGIN
  INSERT INTO public.profiles (
    id, 
    email, 
    full_name, 
    username, 
    profile_pic_url, 
    gender, 
    college_name, 
    department, 
    year_of_study,
    verified,
    -- Also populate legacy fields for compatibility
    university,
    major,
    batch
  )
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', 'New User'),
    COALESCE(NEW.raw_user_meta_data ->> 'username', 'user_' || SUBSTRING(NEW.id::text, 1, 8)),
    COALESCE(NEW.raw_user_meta_data ->> 'profile_pic_url', '/placeholder.svg'),
    'prefer_not_to_say'::public.gender_type,
    COALESCE(NEW.raw_user_meta_data ->> 'college', 'Unknown College'),
    COALESCE(NEW.raw_user_meta_data ->> 'major', 'Unknown Department'),
    COALESCE((NEW.raw_user_meta_data ->> 'batch')::integer, 1),
    false,
    -- Legacy fields
    COALESCE(NEW.raw_user_meta_data ->> 'college', 'Unknown College'),
    COALESCE(NEW.raw_user_meta_data ->> 'major', 'Unknown Department'),
    COALESCE(NEW.raw_user_meta_data ->> 'batch', '1')
  );
  RETURN NEW;
END;
$function$;

-- Recreate the trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Test the function (optional)
-- SELECT * FROM public.profiles LIMIT 5;
