-- Enhanced WebRTC Calling System Tables

-- Create user_calls table for tracking call history
CREATE TABLE IF NOT EXISTS public.user_calls (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  caller_id UUID NOT NULL,
  receiver_id UUID NOT NULL,
  call_type TEXT NOT NULL CHECK (call_type IN ('audio', 'video')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'ringing', 'answered', 'rejected', 'ended', 'missed', 'failed')),
  started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  answered_at TIMESTAMP WITH TIME ZONE,
  ended_at TIMESTAMP WITH TIME ZONE,
  duration INTEGER DEFAULT 0,
  call_quality TEXT,
  rejection_reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create call_participants table for group calls
CREATE TABLE IF NOT EXISTS public.call_participants (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  call_id UUID NOT NULL REFERENCES public.user_calls(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  left_at TIMESTAMP WITH TIME ZONE,
  connection_quality TEXT,
  audio_enabled BOOLEAN DEFAULT true,
  video_enabled BOOLEAN DEFAULT true,
  screen_sharing BOOLEAN DEFAULT false,
  is_presenter BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create call_ice_candidates table for ICE candidate storage
CREATE TABLE IF NOT EXISTS public.call_ice_candidates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  call_id UUID NOT NULL REFERENCES public.user_calls(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL,
  receiver_id UUID NOT NULL,
  candidate JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create call_signaling table for signaling messages
CREATE TABLE IF NOT EXISTS public.call_signaling (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  call_id UUID NOT NULL REFERENCES public.user_calls(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL,
  receiver_id UUID NOT NULL,
  signal_type TEXT NOT NULL CHECK (signal_type IN ('offer', 'answer', 'ice-candidate', 'hangup', 'renegotiate')),
  signal_data JSONB NOT NULL,
  processed BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create user_call_settings table
CREATE TABLE IF NOT EXISTS public.user_call_settings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  ringtone TEXT DEFAULT 'default',
  auto_answer BOOLEAN DEFAULT false,
  video_quality TEXT DEFAULT 'auto' CHECK (video_quality IN ('auto', 'low', '480p', '720p', '1080p')),
  preferred_camera TEXT,
  preferred_microphone TEXT,
  preferred_speaker TEXT,
  echo_cancellation BOOLEAN DEFAULT true,
  noise_suppression BOOLEAN DEFAULT true,
  auto_gain_control BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.user_calls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.call_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.call_ice_candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.call_signaling ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_call_settings ENABLE ROW LEVEL SECURITY;

-- RLS Policies for user_calls
CREATE POLICY "Users can view their own calls" ON public.user_calls
  FOR SELECT USING (auth.uid() = caller_id OR auth.uid() = receiver_id);

CREATE POLICY "Users can create calls" ON public.user_calls
  FOR INSERT WITH CHECK (auth.uid() = caller_id);

CREATE POLICY "Users can update their calls" ON public.user_calls
  FOR UPDATE USING (auth.uid() = caller_id OR auth.uid() = receiver_id);

-- RLS Policies for call_participants
CREATE POLICY "Users can view call participants" ON public.call_participants
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.user_calls 
      WHERE id = call_id 
      AND (caller_id = auth.uid() OR receiver_id = auth.uid())
    )
  );

CREATE POLICY "Users can join calls" ON public.call_participants
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their participation" ON public.call_participants
  FOR UPDATE USING (auth.uid() = user_id);

-- RLS Policies for call_ice_candidates
CREATE POLICY "Users can view ICE candidates" ON public.call_ice_candidates
  FOR SELECT USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

CREATE POLICY "Users can create ICE candidates" ON public.call_ice_candidates
  FOR INSERT WITH CHECK (auth.uid() = sender_id);

-- RLS Policies for call_signaling
CREATE POLICY "Users can view signaling" ON public.call_signaling
  FOR SELECT USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

CREATE POLICY "Users can create signaling" ON public.call_signaling
  FOR INSERT WITH CHECK (auth.uid() = sender_id);

CREATE POLICY "Users can update signaling" ON public.call_signaling
  FOR UPDATE USING (auth.uid() = receiver_id);

-- RLS Policies for user_call_settings
CREATE POLICY "Users can view their settings" ON public.user_call_settings
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create their settings" ON public.user_call_settings
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their settings" ON public.user_call_settings
  FOR UPDATE USING (auth.uid() = user_id);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_user_calls_caller ON public.user_calls(caller_id);
CREATE INDEX IF NOT EXISTS idx_user_calls_receiver ON public.user_calls(receiver_id);
CREATE INDEX IF NOT EXISTS idx_user_calls_status ON public.user_calls(status);
CREATE INDEX IF NOT EXISTS idx_call_participants_call ON public.call_participants(call_id);
CREATE INDEX IF NOT EXISTS idx_call_signaling_call ON public.call_signaling(call_id);
CREATE INDEX IF NOT EXISTS idx_call_signaling_processed ON public.call_signaling(processed);

-- Function to update call duration
CREATE OR REPLACE FUNCTION public.update_call_duration()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.ended_at IS NOT NULL AND NEW.answered_at IS NOT NULL THEN
    NEW.duration = EXTRACT(EPOCH FROM (NEW.ended_at - NEW.answered_at))::INTEGER;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for updating call duration
CREATE TRIGGER update_call_duration_trigger
  BEFORE UPDATE ON public.user_calls
  FOR EACH ROW
  WHEN (NEW.ended_at IS NOT NULL)
  EXECUTE FUNCTION update_call_duration();