-- Fix the trigger to handle year_of_study properly
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = ''
AS $$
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
    COALESCE((NEW.raw_user_meta_data ->> 'gender')::gender_enum, 'other'),
    COALESCE(NEW.raw_user_meta_data ->> 'college', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'major', ''),
    COALESCE((NEW.raw_user_meta_data ->> 'batch')::integer, 1)
  );
  RETURN NEW;
END;
$$;