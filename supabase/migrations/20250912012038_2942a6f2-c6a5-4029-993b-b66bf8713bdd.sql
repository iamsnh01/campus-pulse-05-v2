-- First, let's identify missing profiles and create them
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
  batch,
  created_at
)
SELECT 
  au.id,
  au.email,
  COALESCE(au.raw_user_meta_data->>'full_name', 'User'),
  COALESCE(
    au.raw_user_meta_data->>'username', 
    'user_' || SUBSTRING(au.id::text, 1, 8)
  ),
  COALESCE(au.raw_user_meta_data->>'profile_pic_url', '/placeholder.svg'),
  COALESCE(
    (au.raw_user_meta_data->>'gender')::gender_type,
    'prefer_not_to_say'::gender_type
  ),
  COALESCE(
    au.raw_user_meta_data->>'college',
    au.raw_user_meta_data->>'college_name',
    'Unknown College'
  ),
  COALESCE(
    au.raw_user_meta_data->>'major',
    au.raw_user_meta_data->>'department',
    'Unknown Department'
  ),
  COALESCE(
    (au.raw_user_meta_data->>'year_of_study')::integer,
    CASE 
      WHEN au.raw_user_meta_data->>'batch' IS NOT NULL 
      THEN LEAST(GREATEST((au.raw_user_meta_data->>'batch')::integer, 1), 4)
      ELSE 1
    END
  ),
  false,
  COALESCE(
    au.raw_user_meta_data->>'college',
    au.raw_user_meta_data->>'university',
    'Unknown College'
  ),
  COALESCE(
    au.raw_user_meta_data->>'major',
    au.raw_user_meta_data->>'department',
    'Unknown Department'
  ),
  COALESCE(au.raw_user_meta_data->>'batch', '1'),
  COALESCE(au.created_at, NOW())
FROM auth.users au
LEFT JOIN public.profiles p ON p.id = au.id
WHERE p.id IS NULL;

-- Create a function to check and sync profiles
CREATE OR REPLACE FUNCTION public.sync_missing_profiles()
RETURNS TABLE(
  users_count bigint,
  profiles_count bigint,
  missing_count bigint,
  synced_count integer
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
DECLARE
  v_synced_count integer;
BEGIN
  -- Get counts before sync
  SELECT COUNT(*) INTO users_count FROM auth.users;
  SELECT COUNT(*) INTO profiles_count FROM public.profiles;
  
  -- Insert missing profiles
  WITH missing_users AS (
    SELECT au.*
    FROM auth.users au
    LEFT JOIN public.profiles p ON p.id = au.id
    WHERE p.id IS NULL
  ),
  inserted AS (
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
      batch,
      created_at
    )
    SELECT 
      id,
      email,
      COALESCE(raw_user_meta_data->>'full_name', 'User'),
      COALESCE(
        raw_user_meta_data->>'username', 
        'user_' || SUBSTRING(id::text, 1, 8)
      ),
      COALESCE(raw_user_meta_data->>'profile_pic_url', '/placeholder.svg'),
      COALESCE(
        (raw_user_meta_data->>'gender')::gender_type,
        'prefer_not_to_say'::gender_type
      ),
      COALESCE(
        raw_user_meta_data->>'college',
        raw_user_meta_data->>'college_name',
        'Unknown College'
      ),
      COALESCE(
        raw_user_meta_data->>'major',
        raw_user_meta_data->>'department',
        'Unknown Department'
      ),
      COALESCE(
        (raw_user_meta_data->>'year_of_study')::integer,
        CASE 
          WHEN raw_user_meta_data->>'batch' IS NOT NULL 
          THEN LEAST(GREATEST((raw_user_meta_data->>'batch')::integer, 1), 4)
          ELSE 1
        END
      ),
      false,
      COALESCE(
        raw_user_meta_data->>'college',
        raw_user_meta_data->>'university',
        'Unknown College'
      ),
      COALESCE(
        raw_user_meta_data->>'major',
        raw_user_meta_data->>'department',
        'Unknown Department'
      ),
      COALESCE(raw_user_meta_data->>'batch', '1'),
      COALESCE(created_at, NOW())
    FROM missing_users
    ON CONFLICT (id) DO NOTHING
    RETURNING 1
  )
  SELECT COUNT(*) INTO v_synced_count FROM inserted;
  
  -- Calculate missing count
  missing_count := users_count - profiles_count;
  synced_count := v_synced_count;
  
  RETURN NEXT;
END;
$function$;

-- Run the sync function to see the results
SELECT * FROM sync_missing_profiles();

-- Also update the trigger to handle errors better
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
    user_gender,
    COALESCE(NEW.raw_user_meta_data ->> 'college', 'Unknown College'),
    COALESCE(NEW.raw_user_meta_data ->> 'major', 'Unknown Department'),
    user_year_of_study,
    false,
    -- Legacy fields
    COALESCE(NEW.raw_user_meta_data ->> 'college', 'Unknown College'),
    COALESCE(NEW.raw_user_meta_data ->> 'major', 'Unknown Department'),
    COALESCE(NEW.raw_user_meta_data ->> 'batch', '1')
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    updated_at = NOW()
  WHERE profiles.email IS NULL OR profiles.email = '';
  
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
      )
      ON CONFLICT (id) DO NOTHING;
      RAISE NOTICE 'Fallback profile created for user %', NEW.id;
    EXCEPTION
      WHEN OTHERS THEN
        RAISE LOG 'Fallback insert also failed for user %: %', NEW.id, SQLERRM;
    END;
    
    RETURN NEW;
END;
$function$;