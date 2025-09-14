-- Add ban fields to profiles table
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS is_banned BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS ban_reason TEXT,
ADD COLUMN IF NOT EXISTS banned_at TIMESTAMP WITH TIME ZONE;

-- Update existing profiles to have default values
UPDATE public.profiles 
SET is_banned = false 
WHERE is_banned IS NULL;
