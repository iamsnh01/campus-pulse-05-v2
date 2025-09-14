import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { 
  loadUserData, 
  loadCandidateUsers, 
  generateAdvancedRecommendations, 
  recordUserFeedback 
} from "./ml-engine.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ReqBody {
  user_id: string;
  limit?: number;
  mode?: 'explore' | 'similar' | 'diverse' | 'smart';
  feedback_type?: 'view' | 'like' | 'connect' | 'reject' | 'message';
  target_user_id?: string;
}

// Advanced ML-based recommendation engine
serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { 
      user_id, 
      limit = 20, 
      mode = 'smart',
      feedback_type,
      target_user_id 
    }: ReqBody = await req.json();
    
    if (!user_id) throw new Error('user_id is required');

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // Handle feedback first if provided
    if (feedback_type && target_user_id) {
      await recordUserFeedback(supabase, user_id, target_user_id, feedback_type);
    }

    // Load comprehensive user data for ML
    const userData = await loadUserData(supabase, user_id);
    const candidateUsers = await loadCandidateUsers(supabase, user_id, limit * 3);
    
    // Generate advanced recommendations
    const recommendations = await generateAdvancedRecommendations(
      supabase, userData, candidateUsers, mode, limit
    );

    // Update user behavior analytics
    await updateUserAnalytics(supabase, user_id, mode, recommendations.length);

    return new Response(JSON.stringify({
      success: true,
      algorithm_version: 'ml_v3',
      mode,
      recommendations: recommendations.slice(0, limit),
      ml_confidence: recommendations.length > 0 ? recommendations[0].confidence : 0,
      personalization_level: userData.personalization_score
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  } catch (e: any) {
    console.error('advanced-recommend error:', e);
    return new Response(JSON.stringify({ success: false, error: e.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

// Update user analytics helper
async function updateUserAnalytics(supabase: any, userId: string, mode: string, recommendationCount: number) {
  await supabase.rpc('update_user_analytics', {
    user_id: userId,
    action_type: 'recommendation_request',
    mode: mode,
    result_count: recommendationCount
  });
}
