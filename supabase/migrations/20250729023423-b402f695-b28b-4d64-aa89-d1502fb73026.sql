-- Create anonymous_posts table for campus wall
CREATE TABLE public.anonymous_posts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL, -- tracks original poster (hidden from others)
  content TEXT NOT NULL,
  image_url TEXT,
  category TEXT DEFAULT 'general' CHECK (category IN ('general', 'confession', 'rant', 'question', 'compliment', 'meme')),
  reactions_count INTEGER DEFAULT 0,
  replies_count INTEGER DEFAULT 0,
  weekly_score INTEGER DEFAULT 0, -- for tracking top posts
  is_featured BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create anonymous_reactions table
CREATE TABLE public.anonymous_reactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  post_id UUID NOT NULL,
  user_id UUID NOT NULL,
  reaction_type TEXT NOT NULL CHECK (reaction_type IN ('like', 'love', 'laugh', 'angry', 'sad', 'wow')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(post_id, user_id, reaction_type)
);

-- Create anonymous_replies table
CREATE TABLE public.anonymous_replies (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  post_id UUID NOT NULL,
  user_id UUID NOT NULL,
  content TEXT NOT NULL,
  is_revealed BOOLEAN DEFAULT false, -- if user chose to reveal identity
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create weekly_badges table for gamification
CREATE TABLE public.weekly_badges (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  post_id UUID NOT NULL,
  week_start DATE NOT NULL,
  badge_type TEXT NOT NULL DEFAULT 'top_anonymous_post',
  awarded_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.anonymous_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.anonymous_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.anonymous_replies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_badges ENABLE ROW LEVEL SECURITY;

-- RLS Policies for anonymous_posts
CREATE POLICY "Anonymous posts are viewable by everyone" 
ON public.anonymous_posts 
FOR SELECT 
USING (true);

CREATE POLICY "Users can create anonymous posts" 
ON public.anonymous_posts 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own anonymous posts" 
ON public.anonymous_posts 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own anonymous posts" 
ON public.anonymous_posts 
FOR DELETE 
USING (auth.uid() = user_id);

-- RLS Policies for anonymous_reactions
CREATE POLICY "Anonymous reactions are viewable by everyone" 
ON public.anonymous_reactions 
FOR SELECT 
USING (true);

CREATE POLICY "Users can create their own reactions" 
ON public.anonymous_reactions 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own reactions" 
ON public.anonymous_reactions 
FOR DELETE 
USING (auth.uid() = user_id);

-- RLS Policies for anonymous_replies
CREATE POLICY "Anonymous replies are viewable by everyone" 
ON public.anonymous_replies 
FOR SELECT 
USING (true);

CREATE POLICY "Users can create replies" 
ON public.anonymous_replies 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own replies" 
ON public.anonymous_replies 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own replies" 
ON public.anonymous_replies 
FOR DELETE 
USING (auth.uid() = user_id);

-- RLS Policies for weekly_badges
CREATE POLICY "Weekly badges are viewable by everyone" 
ON public.weekly_badges 
FOR SELECT 
USING (true);

-- Add triggers for updated_at
CREATE TRIGGER update_anonymous_posts_updated_at
BEFORE UPDATE ON public.anonymous_posts
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_anonymous_replies_updated_at
BEFORE UPDATE ON public.anonymous_replies
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Function to update reaction counts
CREATE OR REPLACE FUNCTION public.update_anonymous_post_reactions_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE anonymous_posts SET reactions_count = reactions_count + 1 WHERE id = NEW.post_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE anonymous_posts SET reactions_count = reactions_count - 1 WHERE id = OLD.post_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

-- Function to update reply counts
CREATE OR REPLACE FUNCTION public.update_anonymous_post_replies_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE anonymous_posts SET replies_count = replies_count + 1 WHERE id = NEW.post_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE anonymous_posts SET replies_count = replies_count - 1 WHERE id = OLD.post_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

-- Create triggers
CREATE TRIGGER update_anonymous_reactions_count
AFTER INSERT OR DELETE ON public.anonymous_reactions
FOR EACH ROW
EXECUTE FUNCTION public.update_anonymous_post_reactions_count();

CREATE TRIGGER update_anonymous_replies_count
AFTER INSERT OR DELETE ON public.anonymous_replies
FOR EACH ROW
EXECUTE FUNCTION public.update_anonymous_post_replies_count();

-- Function to calculate weekly scores and award badges
CREATE OR REPLACE FUNCTION public.award_weekly_badges()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  current_week_start DATE;
  top_post_record RECORD;
BEGIN
  -- Get start of current week (Monday)
  current_week_start := date_trunc('week', CURRENT_DATE);
  
  -- Find top post of the week
  SELECT ap.id, ap.user_id, (ap.reactions_count * 2 + ap.replies_count) as score
  INTO top_post_record
  FROM anonymous_posts ap
  WHERE ap.created_at >= current_week_start
    AND ap.created_at < current_week_start + INTERVAL '7 days'
  ORDER BY (ap.reactions_count * 2 + ap.replies_count) DESC
  LIMIT 1;
  
  -- Award badge if top post found and not already awarded
  IF top_post_record.id IS NOT NULL THEN
    INSERT INTO weekly_badges (user_id, post_id, week_start)
    VALUES (top_post_record.user_id, top_post_record.id, current_week_start)
    ON CONFLICT DO NOTHING;
    
    -- Mark post as featured
    UPDATE anonymous_posts 
    SET is_featured = true 
    WHERE id = top_post_record.id;
  END IF;
END;
$$;