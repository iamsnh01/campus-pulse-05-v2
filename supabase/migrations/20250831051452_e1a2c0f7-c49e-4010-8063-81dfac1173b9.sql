-- Remove the check constraint that's causing issues
ALTER TABLE public.user_calls 
DROP CONSTRAINT IF EXISTS user_calls_status_check;

-- Ensure the status column accepts any text value
ALTER TABLE public.user_calls 
ALTER COLUMN status SET DEFAULT 'pending';