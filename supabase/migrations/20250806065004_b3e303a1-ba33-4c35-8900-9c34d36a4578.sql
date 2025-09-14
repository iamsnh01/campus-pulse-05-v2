-- Create user_calls table for voice and video calling
CREATE TABLE IF NOT EXISTS public.user_calls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  caller_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  call_type TEXT NOT NULL CHECK (call_type IN ('audio', 'video')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'answered', 'rejected', 'ended', 'missed')),
  started_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  duration_seconds INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.user_calls ENABLE ROW LEVEL SECURITY;

-- Create policies for user_calls
CREATE POLICY "Users can view their own calls" 
  ON public.user_calls 
  FOR SELECT 
  USING (auth.uid() = caller_id OR auth.uid() = receiver_id);

CREATE POLICY "Users can create calls" 
  ON public.user_calls 
  FOR INSERT 
  WITH CHECK (auth.uid() = caller_id);

CREATE POLICY "Users can update their own calls" 
  ON public.user_calls 
  FOR UPDATE 
  USING (auth.uid() = caller_id OR auth.uid() = receiver_id);

-- Add realtime for user_calls table
ALTER TABLE public.user_calls REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.user_calls;

-- Create updated_at trigger
CREATE TRIGGER update_user_calls_updated_at
  BEFORE UPDATE ON public.user_calls
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create indexes for better performance
CREATE INDEX idx_user_calls_caller_id ON public.user_calls(caller_id);
CREATE INDEX idx_user_calls_receiver_id ON public.user_calls(receiver_id);
CREATE INDEX idx_user_calls_status ON public.user_calls(status);
CREATE INDEX idx_user_calls_created_at ON public.user_calls(created_at);