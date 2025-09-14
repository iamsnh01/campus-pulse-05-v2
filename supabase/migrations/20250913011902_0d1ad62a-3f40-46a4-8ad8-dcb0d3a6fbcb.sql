-- First, create a function to sync missing profiles with unique username handling
CREATE OR REPLACE FUNCTION public.sync_missing_profiles_safe()
RETURNS TABLE(
  users_count bigint,
  profiles_count_before bigint,
  profiles_count_after bigint,
  synced_count integer
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
DECLARE
  v_synced_count integer := 0;
  v_user_record RECORD;
  v_username text;
  v_counter integer;
BEGIN
  -- Get counts before sync
  SELECT COUNT(*) INTO users_count FROM auth.users;
  SELECT COUNT(*) INTO profiles_count_before FROM public.profiles;
  
  -- Loop through each missing user
  FOR v_user_record IN 
    SELECT au.*
    FROM auth.users au
    LEFT JOIN public.profiles p ON p.id = au.id
    WHERE p.id IS NULL
  LOOP
    -- Generate unique username
    v_username := COALESCE(
      v_user_record.raw_user_meta_data->>'username',
      'user_' || SUBSTRING(v_user_record.id::text, 1, 8)
    );
    
    -- Check if username exists and make it unique
    v_counter := 1;
    WHILE EXISTS (SELECT 1 FROM public.profiles WHERE username = v_username) LOOP
      v_username := COALESCE(
        v_user_record.raw_user_meta_data->>'username',
        'user_' || SUBSTRING(v_user_record.id::text, 1, 8)
      ) || '_' || v_counter;
      v_counter := v_counter + 1;
    END LOOP;
    
    -- Insert the profile with unique username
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
        university,
        major,
        batch,
        created_at
      )
      VALUES (
        v_user_record.id,
        v_user_record.email,
        COALESCE(v_user_record.raw_user_meta_data->>'full_name', 'User'),
        v_username,
        COALESCE(v_user_record.raw_user_meta_data->>'profile_pic_url', '/placeholder.svg'),
        COALESCE(
          (v_user_record.raw_user_meta_data->>'gender')::gender_type,
          'prefer_not_to_say'::gender_type
        ),
        COALESCE(
          v_user_record.raw_user_meta_data->>'college',
          v_user_record.raw_user_meta_data->>'college_name',
          'Unknown College'
        ),
        COALESCE(
          v_user_record.raw_user_meta_data->>'major',
          v_user_record.raw_user_meta_data->>'department',
          'Unknown Department'
        ),
        COALESCE(
          (v_user_record.raw_user_meta_data->>'year_of_study')::integer,
          CASE 
            WHEN v_user_record.raw_user_meta_data->>'batch' IS NOT NULL 
            THEN LEAST(GREATEST((v_user_record.raw_user_meta_data->>'batch')::integer, 1), 4)
            ELSE 1
          END
        ),
        false,
        COALESCE(
          v_user_record.raw_user_meta_data->>'college',
          v_user_record.raw_user_meta_data->>'university',
          'Unknown College'
        ),
        COALESCE(
          v_user_record.raw_user_meta_data->>'major',
          v_user_record.raw_user_meta_data->>'department',
          'Unknown Department'
        ),
        COALESCE(v_user_record.raw_user_meta_data->>'batch', '1'),
        COALESCE(v_user_record.created_at, NOW())
      );
      
      v_synced_count := v_synced_count + 1;
      RAISE NOTICE 'Created profile for user % with username %', v_user_record.id, v_username;
    EXCEPTION
      WHEN OTHERS THEN
        RAISE WARNING 'Failed to create profile for user %: %', v_user_record.id, SQLERRM;
    END;
  END LOOP;
  
  -- Get count after sync
  SELECT COUNT(*) INTO profiles_count_after FROM public.profiles;
  
  synced_count := v_synced_count;
  
  RETURN NEXT;
END;
$function$;

-- Run the safe sync function
SELECT * FROM sync_missing_profiles_safe();

-- Verify the results
SELECT 
  (SELECT COUNT(*) FROM auth.users) as total_auth_users,
  (SELECT COUNT(*) FROM public.profiles) as total_profiles,
  (SELECT COUNT(*) FROM auth.users au LEFT JOIN public.profiles p ON p.id = au.id WHERE p.id IS NULL) as missing_profiles;