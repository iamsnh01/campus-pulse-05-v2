-- Add missing columns to user_calls table
ALTER TABLE public.user_calls 
ADD COLUMN IF NOT EXISTS answered_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS call_quality TEXT,
ADD COLUMN IF NOT EXISTS rejection_reason TEXT;

-- Rename duration_seconds to duration
ALTER TABLE public.user_calls 
RENAME COLUMN duration_seconds TO duration;