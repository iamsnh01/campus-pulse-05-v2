-- Fix: Create profiles for existing auth users so real names show in Lens of Truth chat
-- Run this in your Supabase SQL Editor

-- Step 1: Create profiles for existing auth users with all required fields
-- Handle duplicate usernames by making them unique
INSERT INTO public.profiles (
  id, 
  full_name, 
  username, 
  email, 
  profile_pic_url, 
  college_name,
  department,
  created_at, 
  updated_at
)
SELECT 
  u.id,
  COALESCE(u.raw_user_meta_data->>'full_name', u.raw_user_meta_data->>'name', split_part(u.email, '@', 1)) as full_name,
  COALESCE(u.raw_user_meta_data->>'username', split_part(u.email, '@', 1)) || '_' || LEFT(u.id::text, 8) as username,
  u.email,
  COALESCE(u.raw_user_meta_data->>'avatar_url', 'https://via.placeholder.com/150x150/3B82F6/FFFFFF?text=' || LEFT(COALESCE(u.raw_user_meta_data->>'full_name', u.raw_user_meta_data->>'name', split_part(u.email, '@', 1)), 1)) as profile_pic_url,
  COALESCE(u.raw_user_meta_data->>'college_name', 'University') as college_name,
  COALESCE(u.raw_user_meta_data->>'department', 'Computer Science') as department,
  u.created_at,
  u.updated_at
FROM auth.users u
WHERE NOT EXISTS (
  SELECT 1 FROM public.profiles p WHERE p.id = u.id
)
ON CONFLICT (id) DO NOTHING;

-- Step 2: Verify the fix
SELECT 'Profiles created successfully!' as status;
SELECT COUNT(*) as total_profiles FROM public.profiles;
SELECT COUNT(*) as total_auth_users FROM auth.users;

-- Step 3: Show sample profiles
SELECT id, full_name, username, email, profile_pic_url, college_name, department FROM public.profiles LIMIT 5;

-- Step 4: Check if lens_of_truth_chat_messages table has user_id references
SELECT 'Chat messages with user info:' as info;
SELECT 
  id,
  user_id,
  username,
  content,
  created_at
FROM public.lens_of_truth_chat_messages 
ORDER BY created_at DESC 
LIMIT 5;
