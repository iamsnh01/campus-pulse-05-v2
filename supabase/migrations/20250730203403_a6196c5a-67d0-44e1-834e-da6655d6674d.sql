-- First, let's check what data we have and fill in missing mandatory fields
UPDATE public.profiles 
SET 
  email = COALESCE(email, username || '@temp.connectx.app'),
  full_name = COALESCE(full_name, username, 'User'),
  username = COALESCE(username, 'user_' || SUBSTRING(id::text, 1, 8)),
  college_name = COALESCE(college_name, 'Default College'),
  department = COALESCE(department, 'General'),
  year_of_study = COALESCE(year_of_study, 1)
WHERE 
  email IS NULL OR 
  full_name IS NULL OR 
  username IS NULL OR 
  college_name IS NULL OR 
  department IS NULL OR 
  year_of_study IS NULL;