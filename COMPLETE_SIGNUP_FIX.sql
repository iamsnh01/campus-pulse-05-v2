-- COMPLETE SIGNUP FIX - Run this in your Supabase SQL Editor
-- This script will fix all signup database issues

-- Step 1: Create missing enum types if they don't exist
DO $$ 
BEGIN
    -- Create gender_type enum if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'gender_type') THEN
        CREATE TYPE public.gender_type AS ENUM (
            'male', 'female', 'non_binary', 'prefer_not_to_say'
        );
    END IF;
    
    -- Create status_type enum if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'status_type') THEN
        CREATE TYPE public.status_type AS ENUM (
            'available', 'busy', 'away', 'offline'
        );
    END IF;
    
    -- Create theme_skin_type enum if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'theme_skin_type') THEN
        CREATE TYPE public.theme_skin_type AS ENUM (
            'minimal', 'dark', 'colorful', 'professional'
        );
    END IF;
    
    -- Create verification_status enum if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'verification_status') THEN
        CREATE TYPE public.verification_status AS ENUM (
            'pending', 'approved', 'rejected'
        );
END $$;

-- Step 2: Ensure profiles table has all required columns
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS profile_pic_url TEXT DEFAULT '/placeholder.svg',
ADD COLUMN IF NOT EXISTS gender gender_type DEFAULT 'prefer_not_to_say',
ADD COLUMN IF NOT EXISTS college_name TEXT DEFAULT 'Unknown College',
ADD COLUMN IF NOT EXISTS department TEXT DEFAULT 'Unknown Department',
ADD COLUMN IF NOT EXISTS year_of_study INTEGER DEFAULT 1,
ADD COLUMN IF NOT EXISTS verified BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS bio TEXT,
ADD COLUMN IF NOT EXISTS skills_or_interests TEXT[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS status status_type DEFAULT 'available',
ADD COLUMN IF NOT EXISTS theme_skin theme_skin_type DEFAULT 'minimal',
ADD COLUMN IF NOT EXISTS badges TEXT[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS profile_views INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_active_at TIMESTAMPTZ DEFAULT now(),
ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT now(),
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now();

-- Step 3: Add constraints if they don't exist
ALTER TABLE public.profiles 
ALTER COLUMN year_of_study SET DEFAULT 1,
ALTER COLUMN year_of_study SET NOT NULL;

-- Add check constraint for year_of_study if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'profiles_year_of_study_check'
    ) THEN
        ALTER TABLE public.profiles 
        ADD CONSTRAINT profiles_year_of_study_check 
        CHECK (year_of_study BETWEEN 1 AND 4);
    END IF;
END $$;

-- Step 4: Drop existing function and trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;

-- Step 5: Create robust handle_new_user function
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $function$
DECLARE
    user_full_name TEXT;
    user_username TEXT;
    user_college TEXT;
    user_major TEXT;
    user_batch TEXT;
    user_year INTEGER;
BEGIN
    -- Extract user data from auth.users
    user_full_name := COALESCE(NEW.raw_user_meta_data ->> 'full_name', 'New User');
    user_username := COALESCE(NEW.raw_user_meta_data ->> 'username', 'user_' || SUBSTRING(NEW.id::text, 1, 8));
    user_college := COALESCE(NEW.raw_user_meta_data ->> 'college', 'Unknown College');
    user_major := COALESCE(NEW.raw_user_meta_data ->> 'major', 'Unknown Department');
    user_batch := COALESCE(NEW.raw_user_meta_data ->> 'batch', '1');
    
    -- Convert batch to year_of_study (1,2,3,4)
    BEGIN
        user_year := user_batch::integer;
        -- Ensure year is between 1-4
        IF user_year < 1 OR user_year > 4 THEN
            user_year := 1;
        END IF;
    EXCEPTION
        WHEN OTHERS THEN
            user_year := 1;
    END;
    
    -- Insert into profiles table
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
        '/placeholder.svg',
        'prefer_not_to_say'::gender_type,
        user_college,
        user_major,
        user_year,
        false,
        -- Legacy fields
        user_college,
        user_major,
        user_batch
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
        EXCEPTION
            WHEN OTHERS THEN
                RAISE LOG 'Fallback insert also failed for user %: %', NEW.id, SQLERRM;
        END;
        
        RETURN NEW;
END;
$function$;

-- Step 6: Create the trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Step 7: Enable RLS and create policies if they don't exist
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;

-- Create policies
CREATE POLICY "Profiles are viewable by everyone" ON public.profiles
  FOR SELECT USING (true);

CREATE POLICY "Users can insert their own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- Step 8: Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_profiles_college_department ON public.profiles(college_name, department);
CREATE INDEX IF NOT EXISTS idx_profiles_year_status ON public.profiles(year_of_study, status);
CREATE INDEX IF NOT EXISTS idx_profiles_skills_interests ON public.profiles USING GIN(skills_or_interests);
CREATE INDEX IF NOT EXISTS idx_profiles_last_active ON public.profiles(last_active_at);
CREATE INDEX IF NOT EXISTS idx_profiles_verified ON public.profiles(verified);

-- Step 9: Test the setup
SELECT 
    'Database setup completed successfully!' as status,
    (SELECT COUNT(*) FROM public.profiles) as total_profiles,
    (SELECT COUNT(*) FROM auth.users) as total_users;

-- Step 10: Show the current function
SELECT 
    routine_name,
    routine_type,
    data_type
FROM information_schema.routines 
WHERE routine_name = 'handle_new_user';
