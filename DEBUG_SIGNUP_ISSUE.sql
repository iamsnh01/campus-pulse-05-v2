-- Debug script to check signup database issues
-- Run this in your Supabase SQL Editor to diagnose the problem

-- 1. Check if the trigger exists and is working
SELECT 
    trigger_name,
    event_manipulation,
    action_timing,
    action_statement
FROM information_schema.triggers 
WHERE trigger_name = 'on_auth_user_created';

-- 2. Check if the handle_new_user function exists
SELECT 
    routine_name,
    routine_type,
    data_type
FROM information_schema.routines 
WHERE routine_name = 'handle_new_user';

-- 3. Check the profiles table structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'profiles' 
ORDER BY ordinal_position;

-- 4. Check if there are any recent auth users without profiles
SELECT 
    au.id,
    au.email,
    au.created_at,
    CASE WHEN p.id IS NULL THEN 'NO PROFILE' ELSE 'HAS PROFILE' END as profile_status
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.id
WHERE au.created_at > NOW() - INTERVAL '1 hour'
ORDER BY au.created_at DESC;

-- 5. Check the latest auth users
SELECT 
    id,
    email,
    raw_user_meta_data,
    created_at
FROM auth.users 
ORDER BY created_at DESC 
LIMIT 5;

-- 6. Check if the gender_type enum exists
SELECT 
    typname,
    typtype
FROM pg_type 
WHERE typname = 'gender_type';

-- 7. Check if the status_type enum exists  
SELECT 
    typname,
    typtype
FROM pg_type 
WHERE typname = 'status_type';

-- 8. Check if the theme_skin_type enum exists
SELECT 
    typname,
    typtype
FROM pg_type 
WHERE typname = 'theme_skin_type';
