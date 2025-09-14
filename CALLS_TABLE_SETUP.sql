-- Copy and paste this SQL into your Supabase SQL Editor

-- Create calls table
CREATE TABLE IF NOT EXISTS public.calls (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  caller_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  room_name TEXT NOT NULL,
  call_type TEXT NOT NULL CHECK (call_type IN ('voice', 'video')),
  status TEXT NOT NULL DEFAULT 'initiated' CHECK (status IN ('initiated', 'ringing', 'answered', 'declined', 'ended', 'missed')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  answered_at TIMESTAMP WITH TIME ZONE,
  ended_at TIMESTAMP WITH TIME ZONE,
  
  -- Ensure caller and receiver are different
  CONSTRAINT different_users CHECK (caller_id != receiver_id),
  
  -- Ensure room name is unique
  CONSTRAINT unique_room_name UNIQUE (room_name)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_calls_caller_id ON public.calls(caller_id);
CREATE INDEX IF NOT EXISTS idx_calls_receiver_id ON public.calls(receiver_id);
CREATE INDEX IF NOT EXISTS idx_calls_status ON public.calls(status);
CREATE INDEX IF NOT EXISTS idx_calls_created_at ON public.calls(created_at);
CREATE INDEX IF NOT EXISTS idx_calls_room_name ON public.calls(room_name);

-- Enable RLS
ALTER TABLE public.calls ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view their own calls" ON public.calls
  FOR SELECT USING (
    auth.uid() = caller_id OR auth.uid() = receiver_id
  );

CREATE POLICY "Users can initiate calls" ON public.calls
  FOR INSERT WITH CHECK (
    auth.uid() = caller_id
  );

CREATE POLICY "Users can update their calls" ON public.calls
  FOR UPDATE USING (
    auth.uid() = caller_id OR auth.uid() = receiver_id
  );

CREATE POLICY "Users can delete their calls" ON public.calls
  FOR DELETE USING (
    auth.uid() = caller_id OR auth.uid() = receiver_id
  );

-- Create a view for active calls
CREATE OR REPLACE VIEW public.active_calls AS
SELECT 
  c.*,
  caller.full_name as caller_name,
  caller.avatar_url as caller_avatar,
  receiver.full_name as receiver_name,
  receiver.avatar_url as receiver_avatar
FROM public.calls c
LEFT JOIN public.profiles caller ON c.caller_id = caller.id
LEFT JOIN public.profiles receiver ON c.receiver_id = receiver.id
WHERE c.status IN ('initiated', 'ringing', 'answered');

-- Grant access to the view
GRANT SELECT ON public.active_calls TO authenticated;
