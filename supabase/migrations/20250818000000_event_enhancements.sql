-- Event Enhancements Migration
-- Adds ticketing, QR codes, feedback, points system, and gamification

-- Create enum types for event enhancements
CREATE TYPE public.ticket_type AS ENUM ('free', 'paid', 'vip');
CREATE TYPE public.ticket_status AS ENUM ('reserved', 'paid', 'cancelled');
CREATE TYPE public.badge_type AS ENUM (
  'newcomer', 'active_member', 'dedicated_member', 'club_veteran', 'club_legend',
  'event_organizer', 'top_volunteer', '3_years_member', 'first_event', 'feedback_champion'
);

-- Create event_tickets table for ticketing system
CREATE TABLE public.event_tickets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id UUID NOT NULL REFERENCES public.club_events(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  ticket_type ticket_type NOT NULL DEFAULT 'free',
  price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  status ticket_status NOT NULL DEFAULT 'reserved',
  qr_code TEXT NOT NULL UNIQUE,
  checked_in BOOLEAN NOT NULL DEFAULT false,
  checked_in_at TIMESTAMP WITH TIME ZONE,
  payment_reference TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(event_id, user_id)
);

-- Create event_feedback table for post-event engagement
CREATE TABLE public.event_feedback (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id UUID NOT NULL REFERENCES public.club_events(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  feedback TEXT,
  photos_uploaded TEXT[] DEFAULT '{}',
  anonymous BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(event_id, user_id)
);

-- Create user_points table for gamification system
CREATE TABLE public.user_points (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  points INTEGER NOT NULL DEFAULT 0,
  level INTEGER NOT NULL DEFAULT 1,
  badges badge_type[] DEFAULT '{}',
  total_events_attended INTEGER NOT NULL DEFAULT 0,
  total_events_organized INTEGER NOT NULL DEFAULT 0,
  total_hours_volunteered DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  last_activity TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, club_id)
);

-- Create points_history table for tracking point changes
CREATE TABLE public.points_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  event_id UUID REFERENCES public.club_events(id) ON DELETE SET NULL,
  points_change INTEGER NOT NULL,
  reason TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create achievements table for tracking user achievements
CREATE TABLE public.achievements (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  badge_type badge_type NOT NULL,
  earned_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  description TEXT,
  UNIQUE(user_id, club_id, badge_type)
);

-- Create certificates table for downloadable certificates
CREATE TABLE public.certificates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  certificate_type TEXT NOT NULL,
  certificate_data JSONB NOT NULL,
  download_url TEXT,
  expires_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.event_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_points ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.points_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;

-- RLS Policies for event_tickets
CREATE POLICY "Users can view their own tickets" 
ON public.event_tickets FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Event organizers can view all tickets" 
ON public.event_tickets FOR SELECT 
USING (
  event_id IN (
    SELECT id FROM public.club_events 
    WHERE created_by = auth.uid()
  )
);

CREATE POLICY "Users can create tickets for themselves" 
ON public.event_tickets FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Event organizers can update tickets" 
ON public.event_tickets FOR UPDATE 
USING (
  event_id IN (
    SELECT id FROM public.club_events 
    WHERE created_by = auth.uid()
  )
);

-- RLS Policies for event_feedback
CREATE POLICY "Users can view all feedback for events they can access" 
ON public.event_feedback FOR SELECT 
USING (
  event_id IN (
    SELECT ce.id FROM public.club_events ce
    JOIN public.club_members cm ON ce.club_id = cm.club_id
    WHERE cm.user_id = auth.uid()
  )
);

CREATE POLICY "Users can create feedback for events they attended" 
ON public.event_feedback FOR INSERT 
WITH CHECK (
  auth.uid() = user_id AND
  event_id IN (
    SELECT et.event_id FROM public.event_tickets et
    WHERE et.user_id = auth.uid() AND et.checked_in = true
  )
);

CREATE POLICY "Users can update their own feedback" 
ON public.event_feedback FOR UPDATE 
USING (auth.uid() = user_id);

-- RLS Policies for user_points
CREATE POLICY "Users can view their own points" 
ON public.user_points FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Club admins can view all member points" 
ON public.user_points FOR SELECT 
USING (
  club_id IN (
    SELECT club_id FROM public.club_members 
    WHERE user_id = auth.uid() AND role IN ('owner', 'admin')
  )
);

CREATE POLICY "System can insert points" 
ON public.user_points FOR INSERT 
WITH CHECK (true);

CREATE POLICY "System can update points" 
ON public.user_points FOR UPDATE 
USING (true);

-- RLS Policies for points_history
CREATE POLICY "Users can view their own points history" 
ON public.points_history FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Club admins can view all points history" 
ON public.points_history FOR SELECT 
USING (
  club_id IN (
    SELECT club_id FROM public.club_members 
    WHERE user_id = auth.uid() AND role IN ('owner', 'admin')
  )
);

CREATE POLICY "System can insert points history" 
ON public.points_history FOR INSERT 
WITH CHECK (true);

-- RLS Policies for achievements
CREATE POLICY "Users can view their own achievements" 
ON public.achievements FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Club admins can view all achievements" 
ON public.achievements FOR SELECT 
USING (
  club_id IN (
    SELECT club_id FROM public.club_members 
    WHERE user_id = auth.uid() AND role IN ('owner', 'admin')
  )
);

CREATE POLICY "System can insert achievements" 
ON public.achievements FOR INSERT 
WITH CHECK (true);

-- RLS Policies for certificates
CREATE POLICY "Users can view their own certificates" 
ON public.certificates FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Club admins can view all certificates" 
ON public.certificates FOR SELECT 
USING (
  club_id IN (
    SELECT club_id FROM public.club_members 
    WHERE user_id = auth.uid() AND role IN ('owner', 'admin')
  )
);

CREATE POLICY "System can insert certificates" 
ON public.certificates FOR INSERT 
WITH CHECK (true);

-- Create triggers for updated_at
CREATE TRIGGER update_event_tickets_updated_at
  BEFORE UPDATE ON public.event_tickets
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_event_feedback_updated_at
  BEFORE UPDATE ON public.event_feedback
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_user_points_updated_at
  BEFORE UPDATE ON public.user_points
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create function to calculate user level from points
CREATE OR REPLACE FUNCTION public.calculate_user_level(points INTEGER)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF points < 100 THEN
    RETURN 1;
  ELSIF points < 250 THEN
    RETURN 2;
  ELSIF points < 500 THEN
    RETURN 3;
  ELSIF points < 1000 THEN
    RETURN 4;
  ELSE
    RETURN 5;
  END IF;
END;
$$;

-- Create function to award points
CREATE OR REPLACE FUNCTION public.award_points(
  p_user_id UUID,
  p_club_id UUID,
  p_points INTEGER,
  p_reason TEXT,
  p_event_id UUID DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  current_points INTEGER;
  new_points INTEGER;
  new_level INTEGER;
  current_level INTEGER;
BEGIN
  -- Get current points
  SELECT points, level INTO current_points, current_level
  FROM public.user_points
  WHERE user_id = p_user_id AND club_id = p_club_id;
  
  -- If no record exists, create one
  IF current_points IS NULL THEN
    INSERT INTO public.user_points (user_id, club_id, points, level)
    VALUES (p_user_id, p_club_id, p_points, 1);
    current_points := 0;
    current_level := 1;
  END IF;
  
  -- Calculate new points and level
  new_points := current_points + p_points;
  new_level := public.calculate_user_level(new_points);
  
  -- Update points
  UPDATE public.user_points
  SET 
    points = new_points,
    level = new_level,
    last_activity = now()
  WHERE user_id = p_user_id AND club_id = p_club_id;
  
  -- Record points history
  INSERT INTO public.points_history (user_id, club_id, event_id, points_change, reason)
  VALUES (p_user_id, p_club_id, p_event_id, p_points, p_reason);
  
  -- Check for level up achievements
  IF new_level > current_level THEN
    INSERT INTO public.achievements (user_id, club_id, badge_type, description)
    VALUES (
      p_user_id, 
      p_club_id, 
      CASE 
        WHEN new_level = 2 THEN 'active_member'
        WHEN new_level = 3 THEN 'dedicated_member'
        WHEN new_level = 4 THEN 'club_veteran'
        WHEN new_level = 5 THEN 'club_legend'
        ELSE 'newcomer'
      END,
      'Reached level ' || new_level
    )
    ON CONFLICT (user_id, club_id, badge_type) DO NOTHING;
  END IF;
  
  RETURN TRUE;
END;
$$;

-- Create function to check in attendee and award points
CREATE OR REPLACE FUNCTION public.check_in_attendee(p_ticket_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  ticket_record RECORD;
BEGIN
  -- Get ticket information
  SELECT * INTO ticket_record
  FROM public.event_tickets
  WHERE id = p_ticket_id;
  
  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;
  
  -- Update ticket as checked in
  UPDATE public.event_tickets
  SET 
    checked_in = true,
    checked_in_at = now()
  WHERE id = p_ticket_id;
  
  -- Award points for attendance
  PERFORM public.award_points(
    ticket_record.user_id,
    (SELECT club_id FROM public.club_events WHERE id = ticket_record.event_id),
    10,
    'Event attendance',
    ticket_record.event_id
  );
  
  -- Update events attended count
  UPDATE public.user_points
  SET total_events_attended = total_events_attended + 1
  WHERE user_id = ticket_record.user_id 
    AND club_id = (SELECT club_id FROM public.club_events WHERE id = ticket_record.event_id);
  
  RETURN TRUE;
END;
$$;

-- Create function to award feedback points
CREATE OR REPLACE FUNCTION public.award_feedback_points(p_user_id UUID, p_event_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  club_id UUID;
BEGIN
  -- Get club ID from event
  SELECT ce.club_id INTO club_id
  FROM public.club_events ce
  WHERE ce.id = p_event_id;
  
  IF club_id IS NULL THEN
    RETURN FALSE;
  END IF;
  
  -- Award points for feedback
  PERFORM public.award_points(p_user_id, club_id, 5, 'Event feedback', p_event_id);
  
  -- Check for feedback champion achievement
  INSERT INTO public.achievements (user_id, club_id, badge_type, description)
  VALUES (p_user_id, club_id, 'feedback_champion', 'Submitted event feedback')
  ON CONFLICT (user_id, club_id, badge_type) DO NOTHING;
  
  RETURN TRUE;
END;
$$;

-- Create indexes for better performance
CREATE INDEX idx_event_tickets_event_id ON public.event_tickets(event_id);
CREATE INDEX idx_event_tickets_user_id ON public.event_tickets(user_id);
CREATE INDEX idx_event_tickets_qr_code ON public.event_tickets(qr_code);
CREATE INDEX idx_event_feedback_event_id ON public.event_feedback(event_id);
CREATE INDEX idx_user_points_club_id ON public.user_points(club_id);
CREATE INDEX idx_user_points_points ON public.user_points(points DESC);
CREATE INDEX idx_points_history_user_id ON public.points_history(user_id);
CREATE INDEX idx_achievements_user_id ON public.achievements(user_id);
CREATE INDEX idx_certificates_user_id ON public.certificates(user_id);
