-- 🚀 AUTO FIX SCRIPT FOR SIGNUP DATABASE ISSUES
-- Run this in your Supabase SQL Editor to fix everything automatically

-- Step 1: Create missing enum types
DO $$ 
BEGIN
    -- Create gender_type enum if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'gender_type') THEN
        CREATE TYPE public.gender_type AS ENUM (
            'male', 'female', 'non_binary', 'prefer_not_to_say'
        );
        RAISE NOTICE 'Created gender_type enum';
    ELSE
        RAISE NOTICE 'gender_type enum already exists';
    END IF;
    
    -- Create status_type enum if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'status_type') THEN
        CREATE TYPE public.status_type AS ENUM (
            'available', 'busy', 'away', 'offline'
        );
        RAISE NOTICE 'Created status_type enum';
    ELSE
        RAISE NOTICE 'status_type enum already exists';
    END IF;
    
    -- Create theme_skin_type enum if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'theme_skin_type') THEN
        CREATE TYPE public.theme_skin_type AS ENUM (
            'minimal', 'dark', 'colorful', 'professional'
        );
        RAISE NOTICE 'Created theme_skin_type enum';
    ELSE
        RAISE NOTICE 'theme_skin_type enum already exists';
    END IF;
    
    -- Create verification_status enum if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'verification_status') THEN
        CREATE TYPE public.verification_status AS ENUM (
            'pending', 'approved', 'rejected'
        );
        RAISE NOTICE 'Created verification_status enum';
    ELSE
        RAISE NOTICE 'verification_status enum already exists';
    END IF;
END $$;

-- Step 2: Ensure profiles table exists and has all required columns
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    username TEXT UNIQUE NOT NULL,
    profile_pic_url TEXT DEFAULT '/placeholder.svg',
    gender gender_type DEFAULT 'prefer_not_to_say',
    college_name TEXT DEFAULT 'Unknown College',
    department TEXT DEFAULT 'Unknown Department',
    year_of_study INTEGER DEFAULT 1,
    verified BOOLEAN DEFAULT false,
    bio TEXT,
    skills_or_interests TEXT[] DEFAULT '{}',
    status status_type DEFAULT 'available',
    theme_skin theme_skin_type DEFAULT 'minimal',
    badges TEXT[] DEFAULT '{}',
    profile_views INTEGER DEFAULT 0,
    last_active_at TIMESTAMPTZ DEFAULT now(),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    -- Legacy fields for compatibility
    university TEXT,
    major TEXT,
    batch TEXT,
    graduation_year INTEGER,
    skills TEXT[],
    interests TEXT[],
    clubs TEXT[],
    avatar_url TEXT,
    instagram_url TEXT,
    linkedin_url TEXT,
    github_url TEXT,
    blog_url TEXT,
    is_verified BOOLEAN DEFAULT false,
    verification_status verification_status DEFAULT 'pending'
);

-- Step 3: Add missing columns if they don't exist
DO $$
BEGIN
    -- Add profile_pic_url if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'profile_pic_url') THEN
        ALTER TABLE public.profiles ADD COLUMN profile_pic_url TEXT DEFAULT '/placeholder.svg';
        RAISE NOTICE 'Added profile_pic_url column';
    END IF;
    
    -- Add gender if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'gender') THEN
        ALTER TABLE public.profiles ADD COLUMN gender gender_type DEFAULT 'prefer_not_to_say';
        RAISE NOTICE 'Added gender column';
    END IF;
    
    -- Add college_name if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'college_name') THEN
        ALTER TABLE public.profiles ADD COLUMN college_name TEXT DEFAULT 'Unknown College';
        RAISE NOTICE 'Added college_name column';
    END IF;
    
    -- Add department if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'department') THEN
        ALTER TABLE public.profiles ADD COLUMN department TEXT DEFAULT 'Unknown Department';
        RAISE NOTICE 'Added department column';
    END IF;
    
    -- Add year_of_study if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'year_of_study') THEN
        ALTER TABLE public.profiles ADD COLUMN year_of_study INTEGER DEFAULT 1;
        RAISE NOTICE 'Added year_of_study column';
    END IF;
    
    -- Add verified if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'verified') THEN
        ALTER TABLE public.profiles ADD COLUMN verified BOOLEAN DEFAULT false;
        RAISE NOTICE 'Added verified column';
    END IF;
    
    -- Add other required columns
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'bio') THEN
        ALTER TABLE public.profiles ADD COLUMN bio TEXT;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'skills_or_interests') THEN
        ALTER TABLE public.profiles ADD COLUMN skills_or_interests TEXT[] DEFAULT '{}';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'status') THEN
        ALTER TABLE public.profiles ADD COLUMN status status_type DEFAULT 'available';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'theme_skin') THEN
        ALTER TABLE public.profiles ADD COLUMN theme_skin theme_skin_type DEFAULT 'minimal';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'badges') THEN
        ALTER TABLE public.profiles ADD COLUMN badges TEXT[] DEFAULT '{}';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'profile_views') THEN
        ALTER TABLE public.profiles ADD COLUMN profile_views INTEGER DEFAULT 0;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'last_active_at') THEN
        ALTER TABLE public.profiles ADD COLUMN last_active_at TIMESTAMPTZ DEFAULT now();
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'created_at') THEN
        ALTER TABLE public.profiles ADD COLUMN created_at TIMESTAMPTZ DEFAULT now();
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'updated_at') THEN
        ALTER TABLE public.profiles ADD COLUMN updated_at TIMESTAMPTZ DEFAULT now();
    END IF;
    
    -- Add legacy fields if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'university') THEN
        ALTER TABLE public.profiles ADD COLUMN university TEXT;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'major') THEN
        ALTER TABLE public.profiles ADD COLUMN major TEXT;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'batch') THEN
        ALTER TABLE public.profiles ADD COLUMN batch TEXT;
    END IF;
    
    RAISE NOTICE 'All required columns added';
END $$;

-- Step 4: Add constraints
DO $$
BEGIN
    -- Add check constraint for year_of_study if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'profiles_year_of_study_check'
    ) THEN
        ALTER TABLE public.profiles 
        ADD CONSTRAINT profiles_year_of_study_check 
        CHECK (year_of_study BETWEEN 1 AND 4);
        RAISE NOTICE 'Added year_of_study constraint';
    END IF;
    
    -- Make year_of_study NOT NULL if it isn't already
    ALTER TABLE public.profiles ALTER COLUMN year_of_study SET NOT NULL;
    ALTER TABLE public.profiles ALTER COLUMN year_of_study SET DEFAULT 1;
END $$;

-- Step 5: Drop existing function and trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;

-- Step 6: Create robust handle_new_user function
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
    
    RAISE NOTICE 'Profile created for user %: %', NEW.id, user_full_name;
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

-- Step 7: Create the trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Step 8: Enable RLS and create policies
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

-- Step 9: Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_profiles_college_department ON public.profiles(college_name, department);
CREATE INDEX IF NOT EXISTS idx_profiles_year_status ON public.profiles(year_of_study, status);
CREATE INDEX IF NOT EXISTS idx_profiles_skills_interests ON public.profiles USING GIN(skills_or_interests);
CREATE INDEX IF NOT EXISTS idx_profiles_last_active ON public.profiles(last_active_at);
CREATE INDEX IF NOT EXISTS idx_profiles_verified ON public.profiles(verified);

-- Step 10: Test the setup
SELECT 
    '🎉 Database setup completed successfully!' as status,
    (SELECT COUNT(*) FROM public.profiles) as total_profiles,
    (SELECT COUNT(*) FROM auth.users) as total_users;

-- Show the current function
SELECT 
    routine_name,
    routine_type,
    data_type
FROM information_schema.routines 
WHERE routine_name = 'handle_new_user';

-- Show the trigger
SELECT 
    trigger_name,
    event_manipulation,
    action_timing
FROM information_schema.triggers 
WHERE trigger_name = 'on_auth_user_created';

-- Show table structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'profiles' 
ORDER BY ordinal_position;
