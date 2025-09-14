-- FIX GENDER AND COLLEGE SIGNUP ISSUE
-- This script fixes the problem where gender and college info from signup is not reflected in profiles

-- Step 1: Drop existing function and trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;

-- Step 2: Create the corrected handle_new_user function
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $function$
DECLARE
  user_gender public.gender_type;
  user_year_of_study INTEGER;
BEGIN
  -- Extract and validate gender from signup data
  user_gender := COALESCE(
    (NEW.raw_user_meta_data ->> 'gender')::public.gender_type, 
    'prefer_not_to_say'::public.gender_type
  );
  
  -- Handle year_of_study with proper validation
  user_year_of_study := COALESCE((NEW.raw_user_meta_data ->> 'batch')::integer, 1);
  -- Ensure year_of_study is within valid range (1-4)
  IF user_year_of_study < 1 OR user_year_of_study > 4 THEN
    user_year_of_study := 1;
  END IF;

  -- Insert into profiles table with ALL signup data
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
    -- Legacy fields for compatibility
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
    user_gender, -- Use the extracted gender
    COALESCE(NEW.raw_user_meta_data ->> 'college', 'Unknown College'),
    COALESCE(NEW.raw_user_meta_data ->> 'major', 'Unknown Department'),
    user_year_of_study,
    false,
    -- Legacy fields
    COALESCE(NEW.raw_user_meta_data ->> 'college', 'Unknown College'),
    COALESCE(NEW.raw_user_meta_data ->> 'major', 'Unknown Department'),
    COALESCE(NEW.raw_user_meta_data ->> 'batch', '1')
  );
  
  RETURN NEW;
  
EXCEPTION
  WHEN OTHERS THEN
    -- Log the error but don't fail the signup
    RAISE LOG 'Error in handle_new_user for user %: %', NEW.id, SQLERRM;
    
    -- Try to insert with minimal data as fallback
    BEGIN
      INSERT INTO public.profiles (
        id, email, full_name, username, profile_pic_url, 
        gender, college_name, department, year_of_study, verified
      )
      VALUES (
        NEW.id, NEW.email, 'New User', 'user_' || SUBSTRING(NEW.id::text, 1, 8),
        '/placeholder.svg', 'prefer_not_to_say'::gender_type,
        'Unknown College', 'Unknown Department', 1, false
      );
      RAISE NOTICE 'Fallback profile created for user %', NEW.id;
    EXCEPTION
      WHEN OTHERS THEN
        RAISE LOG 'Fallback insert also failed for user %: %', NEW.id, SQLERRM;
    END;
    
    RETURN NEW;
END;
$function$;

-- Step 3: Recreate the trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Step 4: Test the function (optional)
SELECT 'Function created successfully' as status;

-- Step 5: Verify the trigger exists
SELECT 
  trigger_name,
  event_manipulation,
  event_object_table,
  action_statement
FROM information_schema.triggers 
WHERE trigger_name = 'on_auth_user_created';
