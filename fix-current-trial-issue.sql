-- IMMEDIATE FIX for the trial period issue
-- Run this in your Supabase SQL Editor to fix the current problem

-- First, let's see what's happening with trial periods
SELECT 
  id,
  email,
  created_at,
  trial_expires_at,
  verified,
  CASE 
    WHEN trial_expires_at IS NULL THEN 'No trial set'
    WHEN trial_expires_at < NOW() THEN 'Trial expired'
    ELSE 'Trial active'
  END as trial_status,
  CASE 
    WHEN trial_expires_at IS NULL THEN NULL
    ELSE EXTRACT(DAY FROM (trial_expires_at - NOW()))
  END as days_remaining
FROM public.profiles 
WHERE trial_expires_at IS NOT NULL
ORDER BY created_at DESC
LIMIT 10;

-- Fix the immediate issue: Reset trial periods for users created today
UPDATE public.profiles 
SET trial_expires_at = NOW() + INTERVAL '30 days'
WHERE created_at >= NOW()::date 
  AND verified = FALSE 
  AND (trial_expires_at IS NULL OR trial_expires_at < NOW());

-- Fix any other users who have expired trials but were created recently
UPDATE public.profiles 
SET trial_expires_at = NOW() + INTERVAL '30 days'
WHERE created_at >= NOW() - INTERVAL '7 days'
  AND verified = FALSE 
  AND trial_expires_at < NOW();

-- Verify the fix worked
SELECT 
  id,
  email,
  created_at,
  trial_expires_at,
  CASE 
    WHEN trial_expires_at IS NULL THEN 'No trial set'
    WHEN trial_expires_at < NOW() THEN 'Trial expired'
    ELSE 'Trial active'
  END as trial_status,
  CASE 
    WHEN trial_expires_at IS NULL THEN NULL
    ELSE EXTRACT(DAY FROM (trial_expires_at - NOW()))
  END as days_remaining
FROM public.profiles 
WHERE created_at >= NOW()::date
ORDER BY created_at DESC;
