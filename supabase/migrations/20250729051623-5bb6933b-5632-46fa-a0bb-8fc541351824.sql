-- Add tables for calling functionality and enhanced messaging
CREATE TABLE IF NOT EXISTS public.user_calls (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  caller_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  call_type TEXT NOT NULL CHECK (call_type IN ('audio', 'video')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'answered', 'rejected', 'ended', 'missed')),
  started_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  ended_at TIMESTAMP WITH TIME ZONE,
  duration_seconds INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add RLS policies for calls
ALTER TABLE public.user_calls ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own calls" ON public.user_calls
FOR SELECT USING (caller_id = auth.uid() OR receiver_id = auth.uid());

CREATE POLICY "Users can create calls to others" ON public.user_calls
FOR INSERT WITH CHECK (caller_id = auth.uid());

CREATE POLICY "Users can update their own calls" ON public.user_calls
FOR UPDATE USING (caller_id = auth.uid() OR receiver_id = auth.uid());

-- Add message status and media support
ALTER TABLE public.messages 
ADD COLUMN IF NOT EXISTS message_type TEXT DEFAULT 'text' CHECK (message_type IN ('text', 'image', 'file')),
ADD COLUMN IF NOT EXISTS media_url TEXT,
ADD COLUMN IF NOT EXISTS file_name TEXT,
ADD COLUMN IF NOT EXISTS file_size INTEGER;

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_user_calls_caller_receiver ON public.user_calls(caller_id, receiver_id);
CREATE INDEX IF NOT EXISTS idx_user_calls_status ON public.user_calls(status);
CREATE INDEX IF NOT EXISTS idx_messages_type ON public.messages(message_type);

-- Add trigger for updating timestamps
CREATE TRIGGER update_user_calls_updated_at
BEFORE UPDATE ON public.user_calls
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();