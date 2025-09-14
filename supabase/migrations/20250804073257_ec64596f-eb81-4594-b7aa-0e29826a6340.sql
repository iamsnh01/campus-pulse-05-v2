-- Fix the handle_new_user function to handle year_of_study constraint properly
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $function$
DECLARE
  user_year_of_study INTEGER;
BEGIN
  -- Handle year_of_study with proper validation
  user_year_of_study := COALESCE((NEW.raw_user_meta_data ->> 'batch')::integer, 1);
  -- Ensure year_of_study is within valid range (1-4)
  IF user_year_of_study < 1 OR user_year_of_study > 4 THEN
    user_year_of_study := 1;
  END IF;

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
    user_year_of_study
  );
  RETURN NEW;
END;
$function$;