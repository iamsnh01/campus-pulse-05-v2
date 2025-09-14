import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ReqBody {
  limit?: number;
  window_hours?: number;
  user_id?: string; // for personalization
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { limit = 5, window_hours = 72, user_id }: ReqBody = await req.json().catch(() => ({ limit: 5, window_hours: 72 }));

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const sinceIso = new Date(Date.now() - window_hours * 60 * 60 * 1000).toISOString();
    const recentIso = new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(); // 6 hours for viral detection

    // 1) Load recent posts with more metadata
    const { data: posts, error: postsErr } = await supabase
      .from('posts')
      .select('id, user_id, content, image_url, created_at, club_id')
      .gte('created_at', sinceIso)
      .order('created_at', { ascending: false })
      .limit(500); // Increased limit for better selection

    if (postsErr) throw postsErr;
    if (!posts || posts.length === 0) {
      return new Response(JSON.stringify({ items: [] }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const postIds = posts.map((p: any) => p.id);
    const userIds = [...new Set(posts.map((p: any) => p.user_id))];

    // 2) Fetch comprehensive engagement and user data
    const [likesRes, commentsRes, profilesRes, followersRes, recentEngagementRes] = await Promise.all([
      supabase.from('likes').select('post_id, created_at').in('post_id', postIds),
      supabase.from('comments').select('post_id, created_at').in('post_id', postIds),
      supabase.from('profiles').select('id, full_name, username, avatar_url, verification_status, created_at').in('id', userIds),
      supabase.from('followers').select('followed_id').in('followed_id', userIds),
      supabase.from('likes').select('post_id, created_at').in('post_id', postIds).gte('created_at', recentIso)
    ]);

    const likes = likesRes.data || [];
    const comments = commentsRes.data || [];
    const profiles = profilesRes.data || [];
    const followers = followersRes.data || [];
    const recentLikes = recentEngagementRes.data || [];

    // 3) Build engagement maps
    const likeCount = new Map<string, number>();
    const commentCount = new Map<string, number>();
    const recentLikeCount = new Map<string, number>();
    const followerCount = new Map<string, number>();

    likes.forEach((l: any) => likeCount.set(l.post_id, (likeCount.get(l.post_id) || 0) + 1));
    comments.forEach((c: any) => commentCount.set(c.post_id, (commentCount.get(c.post_id) || 0) + 1));
    recentLikes.forEach((l: any) => recentLikeCount.set(l.post_id, (recentLikeCount.get(l.post_id) || 0) + 1));
    followers.forEach((f: any) => followerCount.set(f.followed_id, (followerCount.get(f.followed_id) || 0) + 1));

    const profileMap = new Map(profiles.map((p: any) => [p.id, p] as const));

    const now = Date.now();

    // 4) Enhanced scoring function
    function calculateEnhancedScore(post: any) {
      const profile = profileMap.get(post.user_id);
      const lc = likeCount.get(post.id) || 0;
      const cc = commentCount.get(post.id) || 0;
      const recentLc = recentLikeCount.get(post.id) || 0;
      const userFollowers = followerCount.get(post.user_id) || 0;
      
      const postAge = Math.max(0, (now - new Date(post.created_at).getTime()) / (1000 * 60 * 60));
      const userAge = profile ? Math.max(0, (now - new Date(profile.created_at).getTime()) / (1000 * 60 * 60 * 24)) : 0;

      // Content Quality Score (0-1)
      const contentScore = calculateContentQuality(post.content, post.image_url);
      
      // User Reputation Score (0-2)
      const userReputationScore = calculateUserReputation(profile, userFollowers, userAge);
      
      // Base Engagement Score
      const baseEngagement = lc * 1 + cc * 2.5; // Slightly higher weight for comments
      
      // Viral Velocity (rapid engagement in last 6 hours)
      const viralBoost = recentLc > 0 ? Math.log(recentLc + 1) * 1.5 : 1;
      
      // Time Decay - Reddit-style with log component
      const timeDecay = Math.log(Math.max(baseEngagement, 1)) + (postAge / 24); // 24-hour half-life
      const redditStyleScore = timeDecay > 0 ? baseEngagement / Math.pow(timeDecay, 1.2) : baseEngagement;
      
      // Campus-specific boosts
      const campusBoost = calculateCampusRelevance(post, profile);
      
      // Final score combining all factors
      const finalScore = (redditStyleScore * contentScore * userReputationScore * viralBoost * campusBoost);
      
      return {
        score: Math.round(finalScore * 100) / 100,
        likes: lc,
        comments: cc,
        contentQuality: contentScore,
        userReputation: userReputationScore,
        viralVelocity: recentLc,
        debug: {
          baseEngagement,
          viralBoost,
          timeDecay: redditStyleScore,
          campusBoost,
          postAge: Math.round(postAge * 100) / 100
        }
      };
    }

    // 5) Content Quality Assessment
    function calculateContentQuality(content: string, imageUrl?: string): number {
      let score = 0.5; // Base score
      
      if (!content || content.trim().length < 10) return 0.1; // Too short
      
      // Length bonus (sweet spot: 50-300 characters)
      const length = content.length;
      if (length >= 50 && length <= 300) score += 0.3;
      else if (length > 300 && length <= 500) score += 0.2;
      else if (length < 50) score += length / 200; // Gradual increase for short posts
      
      // Engagement indicators
      if (content.includes('?')) score += 0.1; // Questions encourage discussion
      if (content.includes('#')) score += 0.1; // Hashtags for discoverability
      if (imageUrl) score += 0.2; // Visual content bonus
      
      // Quality indicators
      const sentences = content.split(/[.!?]+/).length;
      if (sentences > 1) score += 0.1; // Multi-sentence posts
      
      // Spam detection (negative scoring)
      const upperCaseRatio = (content.match(/[A-Z]/g) || []).length / content.length;
      if (upperCaseRatio > 0.5) score -= 0.3; // Too much caps
      
      if (content.includes('!!!') || content.includes('???')) score -= 0.1; // Spam patterns
      
      return Math.max(0.1, Math.min(1, score));
    }

    // 6) User Reputation Scoring
    function calculateUserReputation(profile: any, followerCount: number, accountAgeInDays: number): number {
      let score = 1.0; // Base score
      
      if (!profile) return 0.5;
      
      // Verification boost
      if (profile.verification_status === 'verified') score += 0.5;
      else if (profile.verification_status === 'pending') score += 0.2;
      
      // Follower influence (logarithmic to prevent dominance)
      if (followerCount > 0) {
        score += Math.log(followerCount + 1) * 0.1;
      }
      
      // Account age factor (newer users get slight penalty, very old users get boost)
      if (accountAgeInDays < 7) score *= 0.8; // New user penalty
      else if (accountAgeInDays > 90) score += 0.2; // Established user bonus
      
      // Profile completeness
      if (profile.full_name && profile.username) score += 0.1;
      if (profile.avatar_url) score += 0.1;
      
      return Math.min(2.0, score); // Cap at 2x boost
    }

    // 7) Campus Relevance Scoring
    function calculateCampusRelevance(post: any, profile: any): number {
      let score = 1.0; // Base relevance
      
      // Club posts get boost
      if (post.club_id) score += 0.3;
      
      // Time-based relevance (higher during active hours)
      const hour = new Date().getHours();
      if (hour >= 9 && hour <= 22) score += 0.1; // Active campus hours
      
      // Verified student content prioritized
      if (profile?.verification_status === 'verified') score += 0.2;
      
      return score;
    }

    // 8) Calculate scores for all posts
    const enriched = posts.map((p: any) => {
      const scoreData = calculateEnhancedScore(p);
      return {
        id: p.id,
        content: p.content,
        created_at: p.created_at,
        image_url: p.image_url,
        club_id: p.club_id,
        likes_count: scoreData.likes,
        comments_count: scoreData.comments,
        score: scoreData.score,
        viral_velocity: scoreData.viralVelocity,
        content_quality: scoreData.contentQuality,
        user_reputation: scoreData.userReputation,
        profiles: profileMap.get(p.user_id) || null,
        debug: scoreData.debug
      };
    });

    // 9) Sort and apply diversity filter
    enriched.sort((a, b) => b.score - a.score);
    
    // 10) Topic diversity - prevent similar content domination
    const diverseResults = applyDiversityFilter(enriched, limit * 2);
    const top = diverseResults.slice(0, limit);

    return new Response(JSON.stringify({ 
      items: top,
      algorithm_version: "enhanced_v2",
      total_candidates: posts.length,
      diversity_applied: diverseResults.length !== enriched.slice(0, limit * 2).length
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (e: any) {
    console.error('enhanced-trending error:', e);
    return new Response(JSON.stringify({ error: e.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

// 11) Diversity Filter - Prevent topic clustering
function applyDiversityFilter(posts: any[], maxResults: number): any[] {
  const result: any[] = [];
  const usedKeywords: Set<string> = new Set();
  
  for (const post of posts) {
    if (result.length >= maxResults) break;
    
    // Extract keywords from content
    const keywords = extractKeywords(post.content);
    const hasOverlap = keywords.some(keyword => usedKeywords.has(keyword));
    
    // Allow post if no significant overlap or if it's high quality
    if (!hasOverlap || post.score > 10 || post.content_quality > 0.8) {
      result.push(post);
      keywords.forEach(keyword => usedKeywords.add(keyword));
    }
  }
  
  // Fill remaining slots if we're too strict
  if (result.length < maxResults) {
    for (const post of posts) {
      if (result.length >= maxResults) break;
      if (!result.find(p => p.id === post.id)) {
        result.push(post);
      }
    }
  }
  
  return result;
}

// Helper function to extract keywords
function extractKeywords(content: string): string[] {
  if (!content) return [];
  
  const words = content.toLowerCase()
    .replace(/[^\w\s#]/g, ' ')
    .split(/\s+/)
    .filter(word => word.length > 3);
  
  // Extract hashtags and significant words
  const hashtags = content.match(/#\w+/g) || [];
  const significantWords = words.filter(word => 
    !['this', 'that', 'with', 'have', 'will', 'from', 'they', 'been', 'have', 'were'].includes(word)
  );
  
  return [...hashtags, ...significantWords.slice(0, 3)]; // Top 3 significant words + hashtags
}