-- Create enum types for the meetup system
CREATE TYPE intent_type AS ENUM ('eat', 'study', 'coffee', 'activity');
CREATE TYPE availability_status AS ENUM ('active', 'matched', 'expired');
CREATE TYPE match_status AS ENUM ('pending', 'confirmed', 'expired');
CREATE TYPE meetup_status AS ENUM ('scheduled', 'checked_in', 'completed', 'cancelled', 'no_show');
CREATE TYPE vibe_type AS ENUM ('focus', 'chill', 'hype');

-- Campus locations table for POIs
CREATE TABLE public.campus_locations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL, -- 'dining', 'library', 'cafe', 'study_room', 'outdoor'
  latitude DECIMAL(10,8),
  longitude DECIMAL(11,8),
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- User availability cards
CREATE TABLE public.availability_cards (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  intent intent_type NOT NULL,
  vibe vibe_type NOT NULL DEFAULT 'chill',
  available_from TIMESTAMP WITH TIME ZONE NOT NULL,
  available_until TIMESTAMP WITH TIME ZONE NOT NULL,
  duration_minutes INTEGER NOT NULL, -- 15, 30, 60, 90
  location_id UUID REFERENCES public.campus_locations(id),
  location_hint TEXT,
  tags TEXT[] DEFAULT '{}',
  dietary_notes TEXT,
  group_mode BOOLEAN NOT NULL DEFAULT false,
  visibility TEXT NOT NULL DEFAULT 'everyone', -- 'everyone', 'same_major', 'same_year'
  status availability_status NOT NULL DEFAULT 'active',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Meetup matches (mutual interest)
CREATE TABLE public.meetup_matches (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user1_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  user2_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  user1_card_id UUID NOT NULL REFERENCES public.availability_cards(id) ON DELETE CASCADE,
  user2_card_id UUID NOT NULL REFERENCES public.availability_cards(id) ON DELETE CASCADE,
  status match_status NOT NULL DEFAULT 'pending',
  matched_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT (now() + INTERVAL '2 hours'),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  
  CONSTRAINT meetup_matches_different_users CHECK (user1_id != user2_id),
  CONSTRAINT meetup_matches_unique_pair UNIQUE (LEAST(user1_id, user2_id), GREATEST(user1_id, user2_id), user1_card_id, user2_card_id)
);

-- Confirmed meetups
CREATE TABLE public.meetups (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  match_id UUID NOT NULL REFERENCES public.meetup_matches(id) ON DELETE CASCADE,
  user1_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  user2_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  location_id UUID REFERENCES public.campus_locations(id),
  custom_location TEXT,
  scheduled_for TIMESTAMP WITH TIME ZONE NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 60,
  status meetup_status NOT NULL DEFAULT 'scheduled',
  user1_checked_in BOOLEAN NOT NULL DEFAULT false,
  user2_checked_in BOOLEAN NOT NULL DEFAULT false,
  user1_checkin_time TIMESTAMP WITH TIME ZONE,
  user2_checkin_time TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Post-meetup ratings and feedback
CREATE TABLE public.meetup_ratings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  meetup_id UUID NOT NULL REFERENCES public.meetups(id) ON DELETE CASCADE,
  rater_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  rated_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  happened BOOLEAN NOT NULL,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  feedback_tags TEXT[] DEFAULT '{}', -- 'on_time', 'friendly', 'focused', 'flaked'
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  
  CONSTRAINT meetup_ratings_unique_rating UNIQUE (meetup_id, rater_id)
);

-- User streaks and stats
CREATE TABLE public.user_meetup_stats (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  total_meetups INTEGER NOT NULL DEFAULT 0,
  successful_meetups INTEGER NOT NULL DEFAULT 0,
  flaked_count INTEGER NOT NULL DEFAULT 0,
  current_streak INTEGER NOT NULL DEFAULT 0,
  longest_streak INTEGER NOT NULL DEFAULT 0,
  last_meetup_date DATE,
  show_up_rate DECIMAL(3,2) DEFAULT 0.00, -- percentage
  reputation_score INTEGER NOT NULL DEFAULT 100,
  badges TEXT[] DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Swipe history to prevent re-showing same cards
CREATE TABLE public.swipe_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  swiper_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  swiped_card_id UUID NOT NULL REFERENCES public.availability_cards(id) ON DELETE CASCADE,
  swiped_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  swipe_direction TEXT NOT NULL CHECK (swipe_direction IN ('left', 'right')),
  swiped_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  
  CONSTRAINT swipe_history_unique_swipe UNIQUE (swiper_id, swiped_card_id)
);

-- Enable Row Level Security
ALTER TABLE public.campus_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.availability_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meetup_matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meetups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meetup_ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_meetup_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.swipe_history ENABLE ROW LEVEL SECURITY;

-- RLS Policies for campus_locations
CREATE POLICY "Campus locations are viewable by everyone" 
ON public.campus_locations FOR SELECT 
USING (true);

-- RLS Policies for availability_cards
CREATE POLICY "Users can create their own availability cards" 
ON public.availability_cards FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view their own cards" 
ON public.availability_cards FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own cards" 
ON public.availability_cards FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own cards" 
ON public.availability_cards FOR DELETE 
USING (auth.uid() = user_id);

CREATE POLICY "Active cards are viewable by authenticated users" 
ON public.availability_cards FOR SELECT 
USING (status = 'active' AND available_until > now());

-- RLS Policies for meetup_matches
CREATE POLICY "Users can view their own matches" 
ON public.meetup_matches FOR SELECT 
USING (auth.uid() = user1_id OR auth.uid() = user2_id);

CREATE POLICY "Users can create matches" 
ON public.meetup_matches FOR INSERT 
WITH CHECK (auth.uid() = user1_id OR auth.uid() = user2_id);

CREATE POLICY "Users can update their matches" 
ON public.meetup_matches FOR UPDATE 
USING (auth.uid() = user1_id OR auth.uid() = user2_id);

-- RLS Policies for meetups
CREATE POLICY "Users can view their own meetups" 
ON public.meetups FOR SELECT 
USING (auth.uid() = user1_id OR auth.uid() = user2_id);

CREATE POLICY "Users can create meetups" 
ON public.meetups FOR INSERT 
WITH CHECK (auth.uid() = user1_id OR auth.uid() = user2_id);

CREATE POLICY "Users can update their meetups" 
ON public.meetups FOR UPDATE 
USING (auth.uid() = user1_id OR auth.uid() = user2_id);

-- RLS Policies for meetup_ratings
CREATE POLICY "Users can create their own ratings" 
ON public.meetup_ratings FOR INSERT 
WITH CHECK (auth.uid() = rater_id);

CREATE POLICY "Users can view ratings for their meetups" 
ON public.meetup_ratings FOR SELECT 
USING (
  auth.uid() = rater_id OR 
  auth.uid() = rated_user_id OR
  EXISTS (
    SELECT 1 FROM public.meetups m 
    WHERE m.id = meetup_id AND (m.user1_id = auth.uid() OR m.user2_id = auth.uid())
  )
);

-- RLS Policies for user_meetup_stats
CREATE POLICY "Users can view their own stats" 
ON public.user_meetup_stats FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Public stats are viewable by everyone" 
ON public.user_meetup_stats FOR SELECT 
USING (true);

CREATE POLICY "Users can update their own stats" 
ON public.user_meetup_stats FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own stats" 
ON public.user_meetup_stats FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- RLS Policies for swipe_history
CREATE POLICY "Users can create their own swipe history" 
ON public.swipe_history FOR INSERT 
WITH CHECK (auth.uid() = swiper_id);

CREATE POLICY "Users can view their own swipe history" 
ON public.swipe_history FOR SELECT 
USING (auth.uid() = swiper_id);

-- Indexes for performance
CREATE INDEX idx_availability_cards_user_status ON public.availability_cards(user_id, status);
CREATE INDEX idx_availability_cards_active ON public.availability_cards(status, available_until) WHERE status = 'active';
CREATE INDEX idx_availability_cards_intent_time ON public.availability_cards(intent, available_from, available_until);
CREATE INDEX idx_meetup_matches_users ON public.meetup_matches(user1_id, user2_id, status);
CREATE INDEX idx_meetups_users ON public.meetups(user1_id, user2_id, scheduled_for);
CREATE INDEX idx_swipe_history_user ON public.swipe_history(swiper_id, swiped_at);

-- Insert some sample campus locations
INSERT INTO public.campus_locations (name, type, description) VALUES
('Main Library', 'library', 'Central campus library with study areas'),
('Student Center Cafe', 'cafe', 'Popular coffee spot in student center'),
('North Dining Hall', 'dining', 'Main dining hall on north campus'),
('South Dining Hall', 'dining', 'Dining hall on south campus'),
('Engineering Building Cafe', 'cafe', 'Small cafe in engineering building'),
('Quiet Study Lounge', 'study_room', 'Silent study area in library'),
('Group Study Room A', 'study_room', 'Collaborative study space'),
('Campus Quad', 'outdoor', 'Open outdoor space for activities'),
('Science Library', 'library', 'Specialized science and tech library'),
('24/7 Study Center', 'study_room', 'Always open study space');

-- Triggers for updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_availability_cards_updated_at
  BEFORE UPDATE ON public.availability_cards
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_meetup_matches_updated_at
  BEFORE UPDATE ON public.meetup_matches
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_meetups_updated_at
  BEFORE UPDATE ON public.meetups
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_meetup_stats_updated_at
  BEFORE UPDATE ON public.user_meetup_stats
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();