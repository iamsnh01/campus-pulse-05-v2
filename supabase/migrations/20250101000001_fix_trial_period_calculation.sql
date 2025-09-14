-- Fix trial period calculation for newly registered students
-- The issue was that existing users were getting trial periods set to NOW() + 30 days
-- This caused newly registered students to appear as if their trial expired

-- First, let's check what's happening with trial periods
-- This will help us debug the issue

-- Fix the trial period calculation for existing users
-- Only set trial periods for users who don't have them and are not verified
UPDATE public.profiles 
SET trial_expires_at = created_at + INTERVAL '30 days'
WHERE trial_expires_at IS NULL 
  AND verified = FALSE 
  AND created_at IS NOT NULL
  AND created_at < NOW() - INTERVAL '1 day'; -- Only for users created more than 1 day ago

-- For users created today or recently, set trial to start from now
UPDATE public.profiles 
SET trial_expires_at = NOW() + INTERVAL '30 days'
WHERE trial_expires_at IS NULL 
  AND verified = FALSE 
  AND created_at >= NOW() - INTERVAL '1 day';

-- Fix any incorrectly set trial periods that are in the past
UPDATE public.profiles 
SET trial_expires_at = NOW() + INTERVAL '30 days'
WHERE trial_expires_at < NOW() 
  AND verified = FALSE 
  AND created_at >= NOW() - INTERVAL '1 day';

-- Create a function to properly calculate trial periods
CREATE OR REPLACE FUNCTION public.calculate_trial_period(user_created_at TIMESTAMPTZ)
RETURNS TIMESTAMPTZ
LANGUAGE plpgsql
IMMUTABLE
AS $function$
BEGIN
  -- If user was created more than 1 day ago, use created_at + 30 days
  -- If user was created today/recently, use NOW() + 30 days
  IF user_created_at < NOW() - INTERVAL '1 day' THEN
    RETURN user_created_at + INTERVAL '30 days';
  ELSE
    RETURN NOW() + INTERVAL '30 days';
  END IF;
END;
$function$;

-- Update the handle_new_user function to use the new calculation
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
    batch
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
    false,
    -- Set trial to expire 30 days from NOW (for new users)
    NOW() + INTERVAL '30 days',
    -- Legacy fields
    COALESCE(NEW.raw_user_meta_data ->> 'college', 'Unknown College'),
    COALESCE(NEW.raw_user_meta_data ->> 'major', 'Unknown Department'),
    COALESCE((NEW.raw_user_meta_data ->> 'batch')::integer, 1)
  );
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log the error but don't fail the signup
    RAISE LOG 'Error in handle_new_user: %', SQLERRM;
    RETURN NEW;
END;
$function$;

-- Recreate the trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Create a function to reset trial periods for testing
CREATE OR REPLACE FUNCTION public.reset_user_trial(user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
BEGIN
  UPDATE public.profiles 
  SET trial_expires_at = NOW() + INTERVAL '30 days'
  WHERE id = user_id AND verified = FALSE;
  
  RETURN FOUND;
END;
$function$;

-- Create a function to get trial status for debugging
CREATE OR REPLACE FUNCTION public.get_trial_status(user_id UUID)
RETURNS TABLE(
  user_id UUID,
  email TEXT,
  created_at TIMESTAMPTZ,
  trial_expires_at TIMESTAMPTZ,
  days_remaining INTEGER,
  is_trial_active BOOLEAN,
  needs_verification BOOLEAN
)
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
  
  -- If user doesn't exist, return empty
  IF user_profile IS NULL THEN
    RETURN;
  END IF;
  
  -- Check verification status
  SELECT status INTO verification_record
  FROM public.student_verifications
  WHERE user_id = user_id AND status = 'approved'
  LIMIT 1;
  
  -- Calculate trial status
  RETURN QUERY
  SELECT 
    user_id,
    (SELECT email FROM public.profiles WHERE id = user_id),
    user_profile.created_at,
    user_profile.trial_expires_at,
    CASE 
      WHEN user_profile.trial_expires_at IS NULL THEN 0
      ELSE GREATEST(0, EXTRACT(DAY FROM (user_profile.trial_expires_at - NOW())))
    END::INTEGER as days_remaining,
    CASE 
      WHEN user_profile.verified OR verification_record IS NOT NULL THEN true
      WHEN user_profile.trial_expires_at IS NULL THEN false
      ELSE user_profile.trial_expires_at > NOW()
    END as is_trial_active,
    CASE 
      WHEN user_profile.verified OR verification_record IS NOT NULL THEN false
      WHEN user_profile.trial_expires_at IS NULL THEN true
      ELSE user_profile.trial_expires_at <= NOW()
    END as needs_verification;
END;
$function$;

-- Test the functions (optional - remove in production)
-- SELECT public.get_trial_status('your-user-id-here');
-- SELECT public.reset_user_trial('your-user-id-here');
