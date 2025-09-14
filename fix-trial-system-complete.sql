-- Comprehensive Trial System Fix
-- This script will fix all trial-related issues and ensure proper functionality

-- 1. First, ensure the trial_expires_at column exists
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS trial_expires_at TIMESTAMPTZ;

-- 2. Drop and recreate the handle_new_user function with proper trial logic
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
    trial_expires_at,
    -- Legacy fields
    university,
    major,
    batch,
    -- Additional fields
    bio,
    location,
    phone,
    website,
    created_at,
    updated_at
  )
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', 'New User'),
    COALESCE(NEW.raw_user_meta_data ->> 'username', 'user_' || SUBSTRING(NEW.id::text, 1, 8)),
    COALESCE(NEW.raw_user_meta_data ->> 'profile_pic_url', '/placeholder.svg'),
    COALESCE((NEW.raw_user_meta_data ->> 'gender')::public.gender_type, 'prefer_not_to_say'::public.gender_type),
    COALESCE(NEW.raw_user_meta_data ->> 'college', 'Unknown College'),
    COALESCE(NEW.raw_user_meta_data ->> 'major', 'Unknown Department'),
    COALESCE((NEW.raw_user_meta_data ->> 'batch')::integer, 1),
    false, -- Start as unverified
    -- Set trial to expire 30 days from now
    NOW() + INTERVAL '30 days',
    -- Legacy fields
    COALESCE(NEW.raw_user_meta_data ->> 'college', 'Unknown College'),
    COALESCE(NEW.raw_user_meta_data ->> 'major', 'Unknown Department'),
    COALESCE((NEW.raw_user_meta_data ->> 'batch', '1')::integer, 1),
    -- Additional fields
    COALESCE(NEW.raw_user_meta_data ->> 'bio', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'location', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'phone', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'website', ''),
    NOW(),
    NOW()
  );
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log the error but don't fail the signup
    RAISE LOG 'Error in handle_new_user: %', SQLERRM;
    RETURN NEW;
END;
$function$;

-- 3. Recreate the trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 4. Create function to check if user needs verification
CREATE OR REPLACE FUNCTION public.user_needs_verification(user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
DECLARE
  user_profile RECORD;
  verification_record RECORD;
BEGIN
  -- Get user profile
  SELECT verified, trial_expires_at, created_at 
  INTO user_profile
  FROM public.profiles 
  WHERE id = user_id;
  
  -- If user doesn't exist, return true
  IF user_profile IS NULL THEN
    RETURN TRUE;
  END IF;
  
  -- If user is already verified, return false
  IF user_profile.verified = TRUE THEN
    RETURN FALSE;
  END IF;
  
  -- Check if verification is approved in student_verifications table
  SELECT status INTO verification_record
  FROM public.student_verifications
  WHERE user_id = user_id AND status = 'approved'
  LIMIT 1;
  
  -- If verification is approved, return false
  IF verification_record IS NOT NULL THEN
    RETURN FALSE;
  END IF;
  
  -- Check if trial has expired
  IF user_profile.trial_expires_at IS NOT NULL AND user_profile.trial_expires_at < NOW() THEN
    RETURN TRUE;
  END IF;
  
  -- Trial hasn't expired yet
  RETURN FALSE;
END;
$function$;

-- 5. Create function to get trial status
CREATE OR REPLACE FUNCTION public.get_trial_status(user_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
DECLARE
  user_profile RECORD;
  verification_record RECORD;
  result JSON;
BEGIN
  -- Get user profile
  SELECT verified, trial_expires_at, created_at 
  INTO user_profile
  FROM public.profiles 
  WHERE id = user_id;
  
  -- If user doesn't exist, return error
  IF user_profile IS NULL THEN
    RETURN json_build_object(
      'error', 'User not found',
      'status', 'unknown',
      'days_remaining', 0,
      'needs_verification', true
    );
  END IF;
  
  -- Check verification status
  SELECT status INTO verification_record
  FROM public.student_verifications
  WHERE user_id = user_id AND status = 'approved'
  LIMIT 1;
  
  -- Calculate trial status
  IF user_profile.verified = TRUE OR verification_record IS NOT NULL THEN
    -- User is verified
    result := json_build_object(
      'status', 'verified',
      'days_remaining', 0,
      'needs_verification', false,
      'trial_expires_at', user_profile.trial_expires_at
    );
  ELSIF user_profile.trial_expires_at IS NULL THEN
    -- No trial info
    result := json_build_object(
      'status', 'no_trial',
      'days_remaining', 0,
      'needs_verification', true,
      'trial_expires_at', null
    );
  ELSIF user_profile.trial_expires_at < NOW() THEN
    -- Trial expired
    result := json_build_object(
      'status', 'trial_expired',
      'days_remaining', 0,
      'needs_verification', true,
      'trial_expires_at', user_profile.trial_expires_at
    );
  ELSE
    -- Trial active
    result := json_build_object(
      'status', 'trial_active',
      'days_remaining', EXTRACT(DAY FROM (user_profile.trial_expires_at - NOW())),
      'needs_verification', false,
      'trial_expires_at', user_profile.trial_expires_at
    );
  END IF;
  
  RETURN result;
END;
$function$;

-- 6. Create function to extend trial
CREATE OR REPLACE FUNCTION public.extend_trial(user_id UUID, days_to_add INTEGER)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
DECLARE
  current_expiry TIMESTAMPTZ;
  new_expiry TIMESTAMPTZ;
BEGIN
  -- Get current trial expiry
  SELECT trial_expires_at INTO current_expiry
  FROM public.profiles 
  WHERE id = user_id;
  
  -- If no current expiry, set from now
  IF current_expiry IS NULL THEN
    current_expiry := NOW();
  END IF;
  
  -- Calculate new expiry (add days to current expiry, not from now)
  new_expiry := current_expiry + INTERVAL '1 day' * days_to_add;
  
  -- Update trial expiry
  UPDATE public.profiles 
  SET trial_expires_at = new_expiry
  WHERE id = user_id;
  
  RETURN FOUND;
END;
$function$;

-- 7. Create function to reset trial
CREATE OR REPLACE FUNCTION public.reset_trial(user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
BEGIN
  -- Reset trial to 30 days from now
  UPDATE public.profiles 
  SET trial_expires_at = NOW() + INTERVAL '30 days'
  WHERE id = user_id;
  
  RETURN FOUND;
END;
$function$;

-- 8. Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_profiles_trial_expires_at ON public.profiles(trial_expires_at);
CREATE INDEX IF NOT EXISTS idx_profiles_verified ON public.profiles(verified);
CREATE INDEX IF NOT EXISTS idx_profiles_created_at ON public.profiles(created_at);

-- 9. Fix existing users who don't have trial periods
-- Only add trial period to users who are not verified and don't have a trial period set
UPDATE public.profiles 
SET trial_expires_at = created_at + INTERVAL '30 days'
WHERE trial_expires_at IS NULL 
  AND verified = FALSE 
  AND created_at IS NOT NULL;

-- For users without created_at, set trial from now
UPDATE public.profiles 
SET trial_expires_at = NOW() + INTERVAL '30 days'
WHERE trial_expires_at IS NULL 
  AND verified = FALSE 
  AND created_at IS NULL;

-- 10. Create a view for admin trial management
CREATE OR REPLACE VIEW public.admin_trial_overview AS
SELECT 
  p.id,
  p.email,
  p.full_name,
  p.username,
  p.verified,
  p.trial_expires_at,
  p.created_at,
  p.last_sign_in_at,
  CASE 
    WHEN p.verified THEN 'Verified'
    WHEN p.trial_expires_at IS NULL THEN 'No Trial'
    WHEN p.trial_expires_at < NOW() THEN 'Trial Expired'
    ELSE 'Trial Active'
  END as trial_status,
  CASE 
    WHEN p.verified THEN 0
    WHEN p.trial_expires_at IS NULL THEN 0
    WHEN p.trial_expires_at < NOW() THEN 0
    ELSE EXTRACT(DAY FROM (p.trial_expires_at - NOW()))
  END as days_remaining
FROM public.profiles p
ORDER BY p.created_at DESC;

-- 11. Grant permissions
GRANT EXECUTE ON FUNCTION public.user_needs_verification(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_trial_status(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.extend_trial(UUID, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reset_trial(UUID) TO authenticated;
GRANT SELECT ON public.admin_trial_overview TO authenticated;

-- 12. Add RLS policies for trial functions
ALTER FUNCTION public.user_needs_verification(UUID) SECURITY DEFINER;
ALTER FUNCTION public.get_trial_status(UUID) SECURITY DEFINER;
ALTER FUNCTION public.extend_trial(UUID, INTEGER) SECURITY DEFINER;
ALTER FUNCTION public.reset_trial(UUID) SECURITY DEFINER;

-- 13. Create a function to sync trial status with verification
CREATE OR REPLACE FUNCTION public.sync_trial_with_verification()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $function$
BEGIN
  -- When a user is verified, extend their trial indefinitely (or set to far future)
  IF NEW.status = 'approved' AND OLD.status != 'approved' THEN
    UPDATE public.profiles 
    SET verified = true, trial_expires_at = NOW() + INTERVAL '100 years'
    WHERE id = NEW.user_id;
  END IF;
  
  -- When verification is revoked, reset trial
  IF OLD.status = 'approved' AND NEW.status != 'approved' THEN
    UPDATE public.profiles 
    SET verified = false, trial_expires_at = NOW() + INTERVAL '30 days'
    WHERE id = NEW.user_id;
  END IF;
  
  RETURN NEW;
END;
$function$;

-- 14. Create trigger for verification status changes
DROP TRIGGER IF EXISTS sync_trial_on_verification_change ON public.student_verifications;
CREATE TRIGGER sync_trial_on_verification_change
  AFTER UPDATE ON public.student_verifications
  FOR EACH ROW EXECUTE FUNCTION public.sync_trial_with_verification();

-- 15. Final verification - show current trial status
SELECT 
  'Trial System Status' as info,
  COUNT(*) as total_users,
  COUNT(CASE WHEN verified THEN 1 END) as verified_users,
  COUNT(CASE WHEN NOT verified AND trial_expires_at > NOW() THEN 1 END) as active_trials,
  COUNT(CASE WHEN NOT verified AND trial_expires_at < NOW() THEN 1 END) as expired_trials,
  COUNT(CASE WHEN trial_expires_at IS NULL THEN 1 END) as no_trial_info
FROM public.profiles;
