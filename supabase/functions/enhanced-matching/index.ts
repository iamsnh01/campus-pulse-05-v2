import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface MatchingCriteria {
  user_id: string;
  matching_mode?: 'similarity' | 'difference' | 'mixed';
  prioritize_recent_activity?: boolean;
  include_trending_users?: boolean;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { user_id, matching_mode = 'similarity', prioritize_recent_activity = true, include_trending_users = false }: MatchingCriteria = await req.json();

    if (!user_id) {
      throw new Error('User ID is required');
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log('Fetching enhanced user profile for:', user_id);

    // Get current user's enhanced profile
    const { data: userProfile, error: userError } = await supabase
      .from('profiles')
      .select(`
        *,
        user_achievements (
          category,
          tags,
          achievement_date
        ),
        user_preferences (
          matching_mode,
          profile_visibility
        )
      `)
      .eq('id', user_id)
      .single();

    if (userError || !userProfile) {
      throw new Error('Failed to fetch user profile');
    }

    // Get all other users with enhanced data
    const { data: otherUsers, error: usersError } = await supabase
      .from('profiles')
      .select(`
        *,
        user_achievements (
          category,
          tags,
          achievement_date
        )
      `)
      .neq('id', user_id);

    if (usersError || !otherUsers) {
      throw new Error('Failed to fetch other users');
    }

    console.log('Found', otherUsers.length, 'potential matches');

    // Get recent interactions data
    const { data: recentVisits } = await supabase
      .from('profile_visits')
      .select('visited_profile_id')
      .eq('visitor_id', user_id)
      .gte('visited_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString());

    const recentlyVisitedIds = recentVisits?.map(v => v.visited_profile_id) || [];

    // Get mutual connections data
    const { data: mutualData } = await supabase
      .from('mutual_connections')
      .select('*')
      .or(`user1_id.eq.${user_id},user2_id.eq.${user_id}`);

    const mutualMap = new Map();
    mutualData?.forEach(mc => {
      const otherId = mc.user1_id === user_id ? mc.user2_id : mc.user1_id;
      mutualMap.set(otherId, mc.mutual_count);
    });

    // Calculate enhanced matches
    const matches = [];

    for (const otherUser of otherUsers) {
      try {
        const matchScore = calculateEnhancedMatchScore(
          userProfile,
          otherUser,
          matching_mode,
          recentlyVisitedIds,
          mutualMap.get(otherUser.id) || 0
        );

        if (matchScore.total > 0.15) {
          let matchReason = generateMatchReason(matchScore, userProfile, otherUser);
          
          // Use AI for better explanations if available
          if (geminiApiKey) {
            try {
              matchReason = await generateAIMatchReason(userProfile, otherUser, matchScore, geminiApiKey);
            } catch (error) {
              console.log('Failed to generate AI match reason:', error);
            }
          }

          matches.push({
            user_id: user_id,
            matched_user_id: otherUser.id,
            match_score: Math.round(matchScore.total * 100) / 100,
            match_reason: matchReason,
            match_type: matchScore.primaryType,
            is_mutual: false,
            match_details: matchScore.breakdown
          });
        }
      } catch (error) {
        console.log('Error processing match for user:', otherUser.id, error);
      }
    }

    // Sort and prioritize matches
    matches.sort((a, b) => {
      // Prioritize by match score primarily
      if (Math.abs(a.match_score - b.match_score) > 0.1) {
        return b.match_score - a.match_score;
      }
      
      // Secondary sort by recent activity if enabled
      if (prioritize_recent_activity) {
        const aRecent = recentlyVisitedIds.includes(a.matched_user_id) ? 1 : 0;
        const bRecent = recentlyVisitedIds.includes(b.matched_user_id) ? 1 : 0;
        return bRecent - aRecent;
      }
      
      return b.match_score - a.match_score;
    });

    // Take top matches (15 for variety)
    const topMatches = matches.slice(0, 15);

    // Save matches to database
    await supabase
      .from('user_matches')
      .delete()
      .eq('user_id', user_id);

    if (topMatches.length > 0) {
      const { error: insertError } = await supabase
        .from('user_matches')
        .insert(topMatches.map(match => ({
          user_id: match.user_id,
          matched_user_id: match.matched_user_id,
          match_score: match.match_score,
          match_reason: match.match_reason,
          match_type: match.match_type,
          is_mutual: match.is_mutual
        })));

      if (insertError) {
        throw new Error('Failed to save matches');
      }
    }

    console.log('Successfully saved', topMatches.length, 'enhanced matches');

    return new Response(
      JSON.stringify({ 
        success: true, 
        matches_generated: topMatches.length,
        matching_mode: matching_mode,
        message: `Generated ${topMatches.length} smart matches using ${matching_mode} mode`
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in enhanced-matching function:', error);
    return new Response(
      JSON.stringify({ 
        error: error.message,
        success: false 
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});

function calculateEnhancedMatchScore(
  user1: any, 
  user2: any, 
  mode: string, 
  recentlyVisited: string[], 
  mutualCount: number
) {
  const breakdown = {
    academic: 0,
    skills: 0,
    interests: 0,
    achievements: 0,
    social: 0,
    recency: 0,
    total: 0
  };

  // Academic similarity (branch, year, university)
  const sameUniversity = user1.university === user2.university ? 0.3 : 0;
  const sameMajor = user1.major === user2.major ? 0.25 : 0;
  const sameBatch = user1.batch === user2.batch ? 0.2 : 0;
  const sameGradYear = user1.graduation_year === user2.graduation_year ? 0.15 : 0;
  
  breakdown.academic = sameUniversity + sameMajor + sameBatch + sameGradYear;

  // Skills matching
  const skillsSimilarity = calculateArraySimilarity(user1.skills || [], user2.skills || []);
  breakdown.skills = skillsSimilarity * 0.4;

  // Interests matching
  const interestsSimilarity = calculateArraySimilarity(user1.interests || [], user2.interests || []);
  breakdown.interests = interestsSimilarity * 0.3;

  // Achievement category overlap
  const user1Categories = (user1.user_achievements || []).map((a: any) => a.category);
  const user2Categories = (user2.user_achievements || []).map((a: any) => a.category);
  const achievementSimilarity = calculateArraySimilarity(user1Categories, user2Categories);
  breakdown.achievements = achievementSimilarity * 0.25;

  // Social connections (mutual friends)
  breakdown.social = Math.min(mutualCount * 0.05, 0.3); // Cap at 0.3

  // Recent activity boost
  breakdown.recency = recentlyVisited.includes(user2.id) ? 0.1 : 0;

  // Adjust scoring based on matching mode
  if (mode === 'difference') {
    // For networking outside field, prioritize different majors/skills
    breakdown.academic *= (sameMajor ? 0.3 : 1.5); // Reduce same major, boost different
    breakdown.skills *= (skillsSimilarity > 0.3 ? 0.5 : 1.2); // Boost complementary skills
  } else if (mode === 'mixed') {
    // Balanced approach
    breakdown.academic *= 1.1;
    breakdown.skills *= 1.1;
  }

  // Calculate total with base score for active users
  breakdown.total = 0.05 + // Base score
    breakdown.academic * 0.25 +
    breakdown.skills * 0.3 +
    breakdown.interests * 0.2 +
    breakdown.achievements * 0.15 +
    breakdown.social * 0.1 +
    breakdown.recency;

  // Determine primary match type
  const scores = [
    { type: 'academic', score: breakdown.academic },
    { type: 'skill_based', score: breakdown.skills },
    { type: 'interest_based', score: breakdown.interests },
    { type: 'achievement_based', score: breakdown.achievements },
    { type: 'social', score: breakdown.social }
  ];
  
  const primaryType = scores.reduce((max, current) => 
    current.score > max.score ? current : max
  ).type;

  return { ...breakdown, primaryType };
}

function calculateArraySimilarity(arr1: string[], arr2: string[]): number {
  if (!arr1 || !arr2 || arr1.length === 0 || arr2.length === 0) {
    return 0;
  }

  const set1 = new Set(arr1.map(item => item.toLowerCase()));
  const set2 = new Set(arr2.map(item => item.toLowerCase()));
  
  const intersection = new Set([...set1].filter(x => set2.has(x)));
  const union = new Set([...set1, ...set2]);
  
  return intersection.size / union.size;
}

function generateMatchReason(matchScore: any, user1: any, user2: any): string {
  const reasons = [];
  
  if (matchScore.academic > 0.2) {
    if (user1.university === user2.university) reasons.push('same university');
    if (user1.major === user2.major) reasons.push('same major');
    if (user1.batch === user2.batch) reasons.push('same batch');
  }
  
  if (matchScore.skills > 0.2) {
    reasons.push('shared technical skills');
  }
  
  if (matchScore.interests > 0.2) {
    reasons.push('common interests');
  }
  
  if (matchScore.achievements > 0.15) {
    reasons.push('similar achievements');
  }
  
  if (matchScore.social > 0.1) {
    reasons.push('mutual connections');
  }

  return reasons.length > 0 
    ? `Great match based on ${reasons.join(', ')}` 
    : 'Potential collaboration opportunity';
}

async function generateAIMatchReason(user1: any, user2: any, matchScore: any, apiKey: string): Promise<string> {
  const prompt = `Generate a brief, friendly explanation (max 60 words) for why these two college students would be good collaborators:

Student 1: ${user1.full_name || user1.username}
- University: ${user1.university || 'Not specified'}
- Major: ${user1.major || 'Not specified'}
- Skills: ${(user1.skills || []).join(', ')}
- Interests: ${(user1.interests || []).join(', ')}

Student 2: ${user2.full_name || user2.username}
- University: ${user2.university || 'Not specified'}
- Major: ${user2.major || 'Not specified'}
- Skills: ${(user2.skills || []).join(', ')}
- Interests: ${(user2.interests || []).join(', ')}

Match strengths: Academic (${Math.round(matchScore.academic * 100)}%), Skills (${Math.round(matchScore.skills * 100)}%), Interests (${Math.round(matchScore.interests * 100)}%)

Focus on specific collaboration opportunities and be encouraging.`;

  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }]
      }),
    });

    if (!response.ok) {
      throw new Error(`Gemini API error: ${response.status}`);
    }

    const data = await response.json();
    
    if (data.candidates && data.candidates[0] && data.candidates[0].content) {
      return data.candidates[0].content.parts[0].text.trim();
    }
    
    throw new Error('No content generated');
  } catch (error) {
    console.log('Gemini API error:', error);
    throw error;
  }
}