-- Advanced ML-based recommendation system schema
-- This creates the infrastructure for machine learning recommendations

-- User behavior analytics table
CREATE TABLE IF NOT EXISTS public.user_behavior_analytics (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  
  -- Behavioral metrics
  openness_score FLOAT DEFAULT 0.5 CHECK (openness_score >= 0 AND openness_score <= 1),
  selectivity_score FLOAT DEFAULT 0.5 CHECK (selectivity_score >= 0 AND selectivity_score <= 1),
  response_rate FLOAT DEFAULT 0.5 CHECK (response_rate >= 0 AND response_rate <= 1),
  recent_activity_level FLOAT DEFAULT 0.5 CHECK (recent_activity_level >= 0 AND recent_activity_level <= 1),
  
  -- Preference patterns
  preferred_time_slots TEXT[], -- e.g., ['morning', 'evening']
  preferred_connection_types TEXT[], -- e.g., ['academic', 'social', 'professional']
  avg_session_duration_minutes INTEGER DEFAULT 0,
  
  -- Interaction patterns
  total_connections_made INTEGER DEFAULT 0,
  total_messages_sent INTEGER DEFAULT 0,
  total_profile_views INTEGER DEFAULT 0,
  successful_matches INTEGER DEFAULT 0,
  
  -- ML features
  personality_vector FLOAT[], -- ML-derived personality features
  interest_embedding FLOAT[], -- Deep learning interest embeddings
  behavior_cluster_id INTEGER, -- User behavior cluster
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  UNIQUE(user_id)
);

-- Recommendation feedback table for learning
CREATE TABLE IF NOT EXISTS public.recommendation_feedback (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  
  -- Feedback types
  feedback_type TEXT NOT NULL CHECK (feedback_type IN (
    'view', 'like', 'connect', 'reject', 'message', 'block', 'report'
  )),
  
  -- Success scoring for ML
  success_score FLOAT DEFAULT 0 CHECK (success_score >= 0 AND success_score <= 1),
  
  -- Context data
  recommendation_rank INTEGER, -- Position in recommendation list
  algorithm_version TEXT DEFAULT 'ml_v3',
  recommendation_context JSONB, -- Context when recommendation was made
  
  -- Timing data
  time_to_action_seconds INTEGER, -- How long user took to act
  session_id TEXT, -- Track session-based behavior
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Prevent duplicate feedback for same user pair and type within 24 hours
  UNIQUE(user_id, target_user_id, feedback_type, date_trunc('day', created_at))
);

-- Enhanced user recommendations table
DROP TABLE IF EXISTS public.user_recommendations;
CREATE TABLE public.user_recommendations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  recommended_user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  
  -- Scoring data
  score FLOAT NOT NULL CHECK (score >= 0 AND score <= 1),
  confidence FLOAT DEFAULT 0.5 CHECK (confidence >= 0 AND confidence <= 1),
  
  -- ML components
  ml_score FLOAT DEFAULT 0,
  collaborative_score FLOAT DEFAULT 0,
  social_score FLOAT DEFAULT 0,
  diversity_score FLOAT DEFAULT 1,
  adaptation_score FLOAT DEFAULT 1,
  
  -- Explanation data
  explanation TEXT,
  recommendation_reason TEXT,
  match_highlights TEXT[],
  
  -- Metadata
  rank INTEGER DEFAULT 1,
  algorithm_version TEXT DEFAULT 'ml_v3',
  recommendation_mode TEXT DEFAULT 'smart',
  
  -- Feature vector for debugging/analysis
  feature_vector JSONB,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '24 hours'),
  
  UNIQUE(user_id, recommended_user_id, date_trunc('day', created_at))
);

-- User similarity matrix for collaborative filtering
CREATE TABLE IF NOT EXISTS public.user_similarity_matrix (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id_1 UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  user_id_2 UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  
  -- Similarity scores
  overall_similarity FLOAT CHECK (overall_similarity >= 0 AND overall_similarity <= 1),
  skill_similarity FLOAT CHECK (skill_similarity >= 0 AND skill_similarity <= 1),
  interest_similarity FLOAT CHECK (interest_similarity >= 0 AND interest_similarity <= 1),
  behavioral_similarity FLOAT CHECK (behavioral_similarity >= 0 AND behavioral_similarity <= 1),
  
  -- Collaborative filtering data
  connection_overlap_ratio FLOAT DEFAULT 0,
  interaction_pattern_similarity FLOAT DEFAULT 0,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Ensure no duplicate pairs and symmetric relationship
  CHECK (user_id_1 < user_id_2),
  UNIQUE(user_id_1, user_id_2)
);

-- Mutual connections cache for social proof
CREATE TABLE IF NOT EXISTS public.mutual_connections_cache (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  
  mutual_count INTEGER DEFAULT 0,
  connection_strength FLOAT DEFAULT 0,
  mutual_user_ids UUID[],
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '6 hours'),
  
  UNIQUE(user_id, target_user_id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_user_behavior_analytics_user_id ON public.user_behavior_analytics(user_id);
CREATE INDEX IF NOT EXISTS idx_recommendation_feedback_user_id ON public.recommendation_feedback(user_id);
CREATE INDEX IF NOT EXISTS idx_recommendation_feedback_target_user_id ON public.recommendation_feedback(target_user_id);
CREATE INDEX IF NOT EXISTS idx_recommendation_feedback_feedback_type ON public.recommendation_feedback(feedback_type);
CREATE INDEX IF NOT EXISTS idx_recommendation_feedback_created_at ON public.recommendation_feedback(created_at);

CREATE INDEX IF NOT EXISTS idx_user_recommendations_user_id ON public.user_recommendations(user_id);
CREATE INDEX IF NOT EXISTS idx_user_recommendations_score ON public.user_recommendations(score DESC);
CREATE INDEX IF NOT EXISTS idx_user_recommendations_expires_at ON public.user_recommendations(expires_at);

CREATE INDEX IF NOT EXISTS idx_user_similarity_matrix_user_1 ON public.user_similarity_matrix(user_id_1);
CREATE INDEX IF NOT EXISTS idx_user_similarity_matrix_user_2 ON public.user_similarity_matrix(user_id_2);
CREATE INDEX IF NOT EXISTS idx_user_similarity_matrix_similarity ON public.user_similarity_matrix(overall_similarity DESC);

CREATE INDEX IF NOT EXISTS idx_mutual_connections_user_id ON public.mutual_connections_cache(user_id);
CREATE INDEX IF NOT EXISTS idx_mutual_connections_expires ON public.mutual_connections_cache(expires_at);

-- RLS policies
ALTER TABLE public.user_behavior_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recommendation_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_similarity_matrix ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mutual_connections_cache ENABLE ROW LEVEL SECURITY;

-- Users can only see their own behavior analytics
CREATE POLICY "Users can view own behavior analytics" ON public.user_behavior_analytics
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own behavior analytics" ON public.user_behavior_analytics
  FOR UPDATE USING (auth.uid() = user_id);

-- Users can provide feedback on recommendations
CREATE POLICY "Users can insert feedback" ON public.recommendation_feedback
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view own feedback" ON public.recommendation_feedback
  FOR SELECT USING (auth.uid() = user_id);

-- Users can view recommendations made for them
CREATE POLICY "Users can view own recommendations" ON public.user_recommendations
  FOR SELECT USING (auth.uid() = user_id);

-- Function to update user behavior analytics
CREATE OR REPLACE FUNCTION public.update_user_behavior_analytics(
  user_id UUID,
  feedback_type TEXT,
  success_score FLOAT
) RETURNS VOID AS $$
DECLARE
  current_analytics RECORD;
BEGIN
  -- Get current analytics
  SELECT * INTO current_analytics 
  FROM public.user_behavior_analytics 
  WHERE user_behavior_analytics.user_id = update_user_behavior_analytics.user_id;
  
  -- Create if doesn't exist
  IF current_analytics IS NULL THEN
    INSERT INTO public.user_behavior_analytics (user_id) 
    VALUES (update_user_behavior_analytics.user_id);
    SELECT * INTO current_analytics 
    FROM public.user_behavior_analytics 
    WHERE user_behavior_analytics.user_id = update_user_behavior_analytics.user_id;
  END IF;
  
  -- Update metrics based on feedback
  UPDATE public.user_behavior_analytics SET
    openness_score = CASE 
      WHEN feedback_type IN ('like', 'connect', 'message') THEN 
        LEAST(1.0, openness_score + 0.01)
      WHEN feedback_type IN ('reject', 'block') THEN 
        GREATEST(0.0, openness_score - 0.01)
      ELSE openness_score
    END,
    selectivity_score = CASE
      WHEN feedback_type = 'reject' THEN 
        LEAST(1.0, selectivity_score + 0.02)
      WHEN feedback_type IN ('like', 'connect') THEN 
        GREATEST(0.0, selectivity_score - 0.01)
      ELSE selectivity_score
    END,
    response_rate = CASE
      WHEN feedback_type IN ('message', 'connect') THEN 
        LEAST(1.0, response_rate + 0.01)
      ELSE response_rate
    END,
    successful_matches = CASE
      WHEN feedback_type = 'connect' THEN successful_matches + 1
      ELSE successful_matches
    END,
    updated_at = NOW()
  WHERE user_behavior_analytics.user_id = update_user_behavior_analytics.user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to find similar users for collaborative filtering
CREATE OR REPLACE FUNCTION public.find_similar_users(
  target_user_id UUID,
  similarity_threshold FLOAT DEFAULT 0.3,
  limit_count INTEGER DEFAULT 50
) RETURNS TABLE (
  similar_user_id UUID,
  similarity_score FLOAT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    CASE 
      WHEN usm.user_id_1 = target_user_id THEN usm.user_id_2
      ELSE usm.user_id_1
    END as similar_user_id,
    usm.overall_similarity as similarity_score
  FROM public.user_similarity_matrix usm
  WHERE (usm.user_id_1 = target_user_id OR usm.user_id_2 = target_user_id)
    AND usm.overall_similarity >= similarity_threshold
  ORDER BY usm.overall_similarity DESC
  LIMIT limit_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get segment popularity
CREATE OR REPLACE FUNCTION public.get_segment_popularity(
  user_id UUID
) RETURNS TABLE (
  user_id UUID,
  popularity_score FLOAT
) AS $$
DECLARE
  user_major TEXT;
  user_university TEXT;
BEGIN
  -- Get user's major and university
  SELECT p.major, p.university INTO user_major, user_university
  FROM public.profiles p
  WHERE p.id = get_segment_popularity.user_id;
  
  RETURN QUERY
  SELECT 
    p.id as user_id,
    (COALESCE(p.connection_count, 0)::FLOAT / 100.0) as popularity_score
  FROM public.profiles p
  WHERE p.major = user_major 
    AND p.university = user_university
    AND p.id != get_segment_popularity.user_id
  ORDER BY p.connection_count DESC NULLS LAST
  LIMIT 100;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get mutual connections in batch
CREATE OR REPLACE FUNCTION public.get_mutual_connections_batch(
  user_id UUID,
  candidate_ids UUID[]
) RETURNS TABLE (
  candidate_id UUID,
  mutual_count INTEGER,
  connection_strength FLOAT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    unnest(candidate_ids) as candidate_id,
    COALESCE(mc.mutual_count, 0) as mutual_count,
    COALESCE(mc.connection_strength, 0.0) as connection_strength
  FROM unnest(candidate_ids) AS candidate_id
  LEFT JOIN public.mutual_connections_cache mc ON (
    mc.user_id = get_mutual_connections_batch.user_id 
    AND mc.target_user_id = candidate_id
    AND mc.expires_at > NOW()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get user activity patterns
CREATE OR REPLACE FUNCTION public.get_user_activity_patterns(
  user_id UUID
) RETURNS JSONB AS $$
DECLARE
  activity_data JSONB;
BEGIN
  -- This would analyze user's activity patterns
  -- For now, return a placeholder structure
  activity_data := jsonb_build_object(
    'peak_hours', ARRAY[9, 12, 15, 18, 21],
    'active_days', ARRAY['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
    'session_pattern', 'evening_active',
    'avg_session_length_minutes', 45
  );
  
  RETURN activity_data;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to update user analytics
CREATE OR REPLACE FUNCTION public.update_user_analytics(
  user_id UUID,
  action_type TEXT,
  mode TEXT DEFAULT 'smart',
  result_count INTEGER DEFAULT 0
) RETURNS VOID AS $$
BEGIN
  -- Update behavior analytics based on actions
  INSERT INTO public.user_behavior_analytics (user_id, recent_activity_level, updated_at)
  VALUES (user_id, 0.8, NOW())
  ON CONFLICT (user_id) 
  DO UPDATE SET 
    recent_activity_level = LEAST(1.0, user_behavior_analytics.recent_activity_level + 0.1),
    updated_at = NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;