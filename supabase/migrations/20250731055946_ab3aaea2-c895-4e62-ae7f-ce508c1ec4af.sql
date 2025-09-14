-- Fix the handle_new_user trigger function to include email and all required fields
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.profiles (
    id, 
    full_name, 
    username, 
    email,
    profile_pic_url,
    gender,
    college_name,
    department,
    year_of_study
  )
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', 'User'),
    COALESCE(NEW.raw_user_meta_data ->> 'username', 'user_' || SUBSTRING(NEW.id::text, 1, 8)),
    COALESCE(NEW.email, NEW.raw_user_meta_data ->> 'email', NEW.id::text || '@temp.app'),
    COALESCE(NEW.raw_user_meta_data ->> 'avatar_url', '/placeholder.svg'),
    'prefer_not_to_say'::gender_type,
    COALESCE(NEW.raw_user_meta_data ->> 'college', 'Unknown College'),
    COALESCE(NEW.raw_user_meta_data ->> 'department', NEW.raw_user_meta_data ->> 'major', 'Unknown Department'),
    COALESCE((NEW.raw_user_meta_data ->> 'year_of_study')::integer, (NEW.raw_user_meta_data ->> 'batch')::integer, 1)
  );
  RETURN NEW;
END;
$$;