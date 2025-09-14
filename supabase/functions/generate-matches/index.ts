import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { user_id } = await req.json();

    if (!user_id) {
      throw new Error('User ID is required');
    }

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log('Fetching user profile for:', user_id);

    // Get current user's profile
    const { data: userProfile, error: userError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user_id)
      .single();

    if (userError || !userProfile) {
      throw new Error('Failed to fetch user profile');
    }

    console.log('User profile fetched:', userProfile.username);

    // Get all other users
    const { data: otherUsers, error: usersError } = await supabase
      .from('profiles')
      .select('*')
      .neq('id', user_id);

    if (usersError || !otherUsers) {
      throw new Error('Failed to fetch other users');
    }

    console.log('Found', otherUsers.length, 'potential matches');

    // Calculate matches for each user
    const matches = [];

    for (const otherUser of otherUsers) {
      try {
        // Calculate skill-based score
        const skillScore = calculateArraySimilarity(userProfile.skills || [], otherUser.skills || []);
        
        // Calculate interest-based score
        const interestScore = calculateArraySimilarity(userProfile.interests || [], otherUser.interests || []);
        
        // Calculate college/batch/major similarity
        const collegeMatch = userProfile.college === otherUser.college ? 0.25 : 0;
        const batchMatch = userProfile.batch === otherUser.batch ? 0.15 : 0;
        const majorMatch = userProfile.major === otherUser.major ? 0.2 : 0;
        
        // Calculate overall match score (give higher base score if users have any data)
        let baseScore = 0.05; // Base score for being active users
        const overallScore = baseScore + (skillScore * 0.3) + (interestScore * 0.2) + collegeMatch + batchMatch + majorMatch;
        
        // Only include matches above threshold (lowered threshold)
        if (overallScore > 0.1) {
          let matchType = 'interest_based';
          if (skillScore > interestScore) {
            matchType = 'skill_based';
          }
          
          // Generate match reason using Gemini API if available
          let matchReason = `Shared ${skillScore > interestScore ? 'skills' : 'interests'} and similar background`;
          
          if (geminiApiKey) {
            try {
              matchReason = await generateMatchReason(userProfile, otherUser, geminiApiKey);
            } catch (error) {
              console.log('Failed to generate AI match reason:', error);
              // Keep default reason
            }
          }

          matches.push({
            user_id: user_id,
            matched_user_id: otherUser.id,
            match_score: Math.round(overallScore * 100) / 100,
            match_reason: matchReason,
            match_type: matchType,
            is_mutual: false
          });
        }
      } catch (error) {
        console.log('Error processing match for user:', otherUser.id, error);
      }
    }

    console.log('Generated', matches.length, 'matches');

    // Sort matches by score
    matches.sort((a, b) => b.match_score - a.match_score);

    // Take top 10 matches
    const topMatches = matches.slice(0, 10);

    // Delete existing matches for this user
    await supabase
      .from('user_matches')
      .delete()
      .eq('user_id', user_id);

    // Insert new matches
    if (topMatches.length > 0) {
      const { error: insertError } = await supabase
        .from('user_matches')
        .insert(topMatches);

      if (insertError) {
        throw new Error('Failed to save matches');
      }
    }

    console.log('Successfully saved', topMatches.length, 'matches');

    return new Response(
      JSON.stringify({ 
        success: true, 
        matches_generated: topMatches.length,
        message: `Generated ${topMatches.length} smart matches`
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in generate-matches function:', error);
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

async function generateMatchReason(user1: any, user2: any, apiKey: string): Promise<string> {
  const prompt = `Generate a brief, friendly explanation (max 50 words) for why these two college students would be good collaborators:

Student 1: ${user1.full_name || user1.username}
- Skills: ${(user1.skills || []).join(', ')}
- Interests: ${(user1.interests || []).join(', ')}
- Major: ${user1.major || 'Not specified'}

Student 2: ${user2.full_name || user2.username}
- Skills: ${(user2.skills || []).join(', ')}
- Interests: ${(user2.interests || []).join(', ')}
- Major: ${user2.major || 'Not specified'}

Focus on shared skills, complementary abilities, or common interests. Be specific and encouraging.`;

  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: prompt
          }]
        }]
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
