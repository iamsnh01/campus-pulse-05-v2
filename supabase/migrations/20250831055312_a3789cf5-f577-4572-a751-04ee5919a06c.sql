-- Create call_signaling table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.call_signaling (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  call_id TEXT NOT NULL,
  sender_id UUID NOT NULL,
  receiver_id UUID NOT NULL,
  signal_type TEXT NOT NULL,
  signal_data JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add RLS policies
ALTER TABLE public.call_signaling ENABLE ROW LEVEL SECURITY;

-- Users can view their own signaling messages
CREATE POLICY "Users can view their own signaling messages" 
ON public.call_signaling 
FOR SELECT 
USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

-- Users can create signaling messages
CREATE POLICY "Users can create signaling messages" 
ON public.call_signaling 
FOR INSERT 
WITH CHECK (auth.uid() = sender_id);

-- Add index for performance
CREATE INDEX IF NOT EXISTS idx_call_signaling_call_id ON public.call_signaling(call_id);
CREATE INDEX IF NOT EXISTS idx_call_signaling_receiver ON public.call_signaling(receiver_id);

-- Also ensure user_calls table has proper structure
ALTER TABLE public.user_calls 
ADD COLUMN IF NOT EXISTS offer_data JSONB,
ADD COLUMN IF NOT EXISTS answer_data JSONB;