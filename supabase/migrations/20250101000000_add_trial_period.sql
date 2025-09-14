-- Add trial period functionality to profiles table
-- Users can use the app for 30 days without verification, then must verify

-- Add trial_expires_at field to profiles table
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS trial_expires_at TIMESTAMPTZ;

-- Update handle_new_user function to set trial period (30 days from signup)
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $function$
DECLARE
    new_user_code VARCHAR(10);
    code_exists BOOLEAN;
BEGIN
  -- Generate unique user code
  LOOP
    -- Generate code using CP + 6 random alphanumeric characters
    new_user_code := 'CP' || 
        chr(65 + floor(random() * 26)::int) || 
        chr(65 + floor(random() * 26)::int) || 
        lpad(floor(random() * 10000)::text, 4, '0');
    
    -- Check if code already exists
    SELECT EXISTS(SELECT 1 FROM profiles WHERE user_code = new_user_code) INTO code_exists;
    
    -- If code doesn't exist, use it
    IF NOT code_exists THEN
      EXIT;
    END IF;
  END LOOP;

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
    user_code,
    -- Legacy fields
    university,
    major,
    batch
  )
  VALUES (
    NEW.id,
    NEW.email,
    -- Handle Google OAuth users (they have different metadata structure)
    COALESCE(
      NEW.raw_user_meta_data ->> 'full_name',
      NEW.raw_user_meta_data ->> 'name',
      'New User'
    ),
    COALESCE(
      NEW.raw_user_meta_data ->> 'username',
      NEW.raw_user_meta_data ->> 'preferred_username',
      'user_' || SUBSTRING(NEW.id::text, 1, 8)
    ),
    -- Use Google avatar if available, otherwise placeholder
    COALESCE(
      NEW.raw_user_meta_data ->> 'profile_pic_url',
      NEW.raw_user_meta_data ->> 'avatar_url',
      NEW.raw_user_meta_data ->> 'picture',
      '/placeholder.svg'
    ),
    COALESCE((NEW.raw_user_meta_data ->> 'gender')::public.gender_type, 'prefer_not_to_say'::public.gender_type),
    COALESCE(NEW.raw_user_meta_data ->> 'college', 'Unknown College'),
    COALESCE(NEW.raw_user_meta_data ->> 'major', 'Unknown Department'),
    COALESCE((NEW.raw_user_meta_data ->> 'batch')::integer, 1),
    false,
    -- Set trial to expire 30 days from now
    NOW() + INTERVAL '30 days',
    -- Set unique user code
    new_user_code,
    -- Legacy fields
    COALESCE(NEW.raw_user_meta_data ->> 'college', 'Unknown College'),
    COALESCE(NEW.raw_user_meta_data ->> 'major', 'Unknown Department'),
    COALESCE(NEW.raw_user_meta_data ->> 'batch', '1')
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

-- Create function to check if user needs verification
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

-- Create index for trial_expires_at for performance
CREATE INDEX IF NOT EXISTS idx_profiles_trial_expires_at ON public.profiles(trial_expires_at);

-- Update existing users to have trial periods (for existing data)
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
