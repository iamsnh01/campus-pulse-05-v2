-- Update the handle_new_user function to properly capture full_name
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $function$
DECLARE
  user_gender public.gender_type;
  user_year_of_study INTEGER;
  user_full_name TEXT;
  user_username TEXT;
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
  
  -- Extract full_name and username from metadata with proper fallbacks
  user_full_name := COALESCE(
    NEW.raw_user_meta_data ->> 'full_name',
    NEW.raw_user_meta_data ->> 'name',
    split_part(NEW.email, '@', 1)
  );
  
  user_username := COALESCE(
    NEW.raw_user_meta_data ->> 'username',
    'user_' || SUBSTRING(NEW.id::text, 1, 8)
  );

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
    user_full_name,
    user_username,
    COALESCE(NEW.raw_user_meta_data ->> 'profile_pic_url', '/placeholder.svg'),
    user_gender,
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
        NEW.id, NEW.email, split_part(NEW.email, '@', 1), 'user_' || SUBSTRING(NEW.id::text, 1, 8),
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

-- Now update existing profiles that have "New User" as their full_name
-- We'll try to recover the actual name from auth.users metadata
UPDATE public.profiles p
SET full_name = COALESCE(
    u.raw_user_meta_data ->> 'full_name',
    u.raw_user_meta_data ->> 'name',
    split_part(p.email, '@', 1)
  ),
  username = CASE 
    WHEN p.username LIKE 'user_%' THEN 
      COALESCE(u.raw_user_meta_data ->> 'username', p.username)
    ELSE p.username
  END
FROM auth.users u
WHERE p.id = u.id
  AND p.full_name = 'New User';

-- Update profiles that still have generic usernames to use better defaults
UPDATE public.profiles
SET username = CASE
  WHEN full_name != 'New User' AND full_name IS NOT NULL THEN
    lower(replace(full_name, ' ', '_')) || '_' || LEFT(id::text, 4)
  ELSE
    username
  END
WHERE username LIKE 'user_%' AND full_name != 'New User' AND full_name IS NOT NULL;

-- Return summary of updates
SELECT 
  COUNT(*) FILTER (WHERE full_name != 'New User') as fixed_profiles,
  COUNT(*) FILTER (WHERE full_name = 'New User') as remaining_new_users,
  COUNT(*) as total_profiles
FROM public.profiles;