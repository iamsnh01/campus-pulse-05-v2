-- Drop and recreate the handle_new_user function to ensure it uses the latest schema
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;

-- Recreate the function with explicit gender_type reference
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
    year_of_study
  )
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'username', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'profile_pic_url', ''),
    COALESCE((NEW.raw_user_meta_data ->> 'gender')::public.gender_type, 'prefer_not_to_say'::public.gender_type),
    COALESCE(NEW.raw_user_meta_data ->> 'college', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'major', ''),
    COALESCE((NEW.raw_user_meta_data ->> 'batch')::integer, 1)
  );
  RETURN NEW;
END;
$function$;

-- Recreate the trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();