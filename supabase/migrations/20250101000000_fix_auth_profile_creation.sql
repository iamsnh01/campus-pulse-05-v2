-- Fix the handle_new_user function to properly create profiles with all required fields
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
    '/placeholder.svg', -- Provide default profile picture
    'prefer_not_to_say'::public.gender_type, -- Default gender
    COALESCE(NEW.raw_user_meta_data ->> 'college', NEW.raw_user_meta_data ->> 'college_name', 'Unknown College'),
    COALESCE(NEW.raw_user_meta_data ->> 'major', NEW.raw_user_meta_data ->> 'department', 'Unknown Department'),
    COALESCE((NEW.raw_user_meta_data ->> 'batch')::integer, (NEW.raw_user_meta_data ->> 'year_of_study')::integer, 1),
    false, -- Default to not verified
    -- Legacy fields
    COALESCE(NEW.raw_user_meta_data ->> 'college', NEW.raw_user_meta_data ->> 'college_name', 'Unknown College'),
    COALESCE(NEW.raw_user_meta_data ->> 'major', NEW.raw_user_meta_data ->> 'department', 'Unknown Department'),
    COALESCE(NEW.raw_user_meta_data ->> 'batch', '1')
  );
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log the error but don't fail the user creation
    RAISE LOG 'Error creating profile for user %: %', NEW.id, SQLERRM;
    RETURN NEW;
END;
$function$;

-- Recreate the trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Add function to manually create profile if missing
CREATE OR REPLACE FUNCTION public.ensure_user_profile(user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $function$
DECLARE
  profile_exists boolean;
  user_data record;
BEGIN
  -- Check if profile exists
  SELECT EXISTS(SELECT 1 FROM public.profiles WHERE id = user_id) INTO profile_exists;
  
  IF NOT profile_exists THEN
    -- Get user data from auth.users
    SELECT * INTO user_data FROM auth.users WHERE id = user_id;
    
    IF user_data IS NOT NULL THEN
      -- Create profile with default values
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
        university,
        major,
        batch
      )
      VALUES (
        user_data.id,
        user_data.email,
        COALESCE(user_data.raw_user_meta_data ->> 'full_name', 'New User'),
        COALESCE(user_data.raw_user_meta_data ->> 'username', 'user_' || SUBSTRING(user_data.id::text, 1, 8)),
        '/placeholder.svg',
        'prefer_not_to_say'::public.gender_type,
        COALESCE(user_data.raw_user_meta_data ->> 'college', user_data.raw_user_meta_data ->> 'college_name', 'Unknown College'),
        COALESCE(user_data.raw_user_meta_data ->> 'major', user_data.raw_user_meta_data ->> 'department', 'Unknown Department'),
        COALESCE((user_data.raw_user_meta_data ->> 'batch')::integer, (user_data.raw_user_meta_data ->> 'year_of_study')::integer, 1),
        false,
        COALESCE(user_data.raw_user_meta_data ->> 'college', user_data.raw_user_meta_data ->> 'college_name', 'Unknown College'),
        COALESCE(user_data.raw_user_meta_data ->> 'major', user_data.raw_user_meta_data ->> 'department', 'Unknown Department'),
        COALESCE(user_data.raw_user_meta_data ->> 'batch', '1')
      );
      RETURN true;
    END IF;
  END IF;
  
  RETURN profile_exists;
END;
$function$;
