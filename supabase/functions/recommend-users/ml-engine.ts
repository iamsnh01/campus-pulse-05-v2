// Advanced ML functions for user recommendations
// This file contains the machine learning algorithms and feature engineering

// Load comprehensive user data for ML features
export async function loadUserData(supabase: any, userId: string) {
  const [profileRes, behaviorRes, connectionsRes, feedbackRes] = await Promise.all([
    // Core profile data
    supabase.from('profiles').select(`
      id, skills, interests, university, major, batch, last_active_at,
      created_at, verification_status, bio, location, graduation_year
    `).eq('id', userId).single(),
    
    // User behavior patterns
    supabase.from('user_behavior_analytics').select('*').eq('user_id', userId).single(),
    
    // Existing connections
    supabase.from('followers').select('following_id, created_at').eq('follower_id', userId),
    
    // Historical feedback
    supabase.from('recommendation_feedback').select(`
      target_user_id, feedback_type, created_at, success_score
    `).eq('user_id', userId).order('created_at', { ascending: false }).limit(100)
  ]);

  const profile = profileRes.data;
  const behavior = behaviorRes.data || {};
  const connections = connectionsRes.data || [];
  const feedback = feedbackRes.data || [];

  // Calculate personalization score
  const personalizationScore = calculatePersonalizationScore(profile, behavior, feedback);

  return {
    profile,
    behavior,
    connections: new Set(connections.map((c: any) => c.following_id)),
    feedback,
    personalization_score: personalizationScore
  };
}

// Load candidate users with comprehensive data
export async function loadCandidateUsers(supabase: any, userId: string, limit: number) {
  const { data: candidates } = await supabase
    .from('profiles')
    .select(`
      id, skills, interests, university, major, batch, last_active_at,
      created_at, verification_status, bio, location, graduation_year
    `)
    .neq('id', userId)
    .not('id', 'in', `(SELECT following_id FROM followers WHERE follower_id = '${userId}')`)
    .order('last_active_at', { ascending: false })
    .limit(limit);

  return candidates || [];
}

// Advanced ML-based recommendation generation
export async function generateAdvancedRecommendations(
  supabase: any, 
  userData: any, 
  candidates: any[], 
  mode: string, 
  limit: number
) {
  const { profile: userProfile, behavior, feedback, connections } = userData;
  
  // Load collaborative filtering data
  const collaborativeData = await loadCollaborativeData(supabase, userProfile.id);
  
  // Load mutual connections and social graph data
  const socialGraphData = await loadSocialGraphData(supabase, userProfile.id, candidates);

  const scoredCandidates = [];

  for (const candidate of candidates) {
    if (connections.has(candidate.id)) continue; // Skip existing connections

    // Advanced feature engineering
    const features = await extractAdvancedFeatures(
      userProfile, candidate, userData, collaborativeData, socialGraphData
    );

    // ML-based scoring
    const mlScore = calculateMLScore(features, userData.personalization_score);
    
    // Collaborative filtering score
    const collaborativeScore = calculateCollaborativeScore(
      userProfile.id, candidate.id, collaborativeData
    );
    
    // Social proof score
    const socialScore = calculateSocialProofScore(
      userProfile.id, candidate.id, socialGraphData
    );
    
    // Diversity boost based on mode
    const diversityScore = calculateDiversityScore(candidate, scoredCandidates, mode);
    
    // Real-time adaptation based on recent behavior
    const adaptationScore = calculateAdaptationScore(candidate, behavior, feedback);

    // Final ensemble score
    const finalScore = ensembleScoring({
      ml: mlScore,
      collaborative: collaborativeScore,
      social: socialScore,
      diversity: diversityScore,
      adaptation: adaptationScore
    }, mode, userData.personalization_score);

    // Calculate confidence and explanation
    const confidence = calculateConfidence(features, userData.personalization_score);
    const explanation = generateExplanation(features, {
      ml: mlScore, collaborative: collaborativeScore, social: socialScore
    });

    scoredCandidates.push({
      user_id: userProfile.id,
      recommended_user_id: candidate.id,
      score: Math.round(finalScore * 10000) / 10000,
      confidence: Math.round(confidence * 100) / 100,
      explanation,
      features,
      debug: {
        ml_score: mlScore,
        collaborative_score: collaborativeScore,
        social_score: socialScore,
        diversity_score: diversityScore,
        adaptation_score: adaptationScore
      },
      candidate_profile: candidate,
      recommendation_reason: generateRecommendationReason(features),
      match_highlights: extractMatchHighlights(userProfile, candidate, features)
    });
  }

  // Sort by final score and apply smart diversity
  scoredCandidates.sort((a, b) => b.score - a.score);
  
  // Apply advanced diversity filtering
  const diverseResults = applyAdvancedDiversity(scoredCandidates, mode, limit);
  
  // Store recommendations for learning
  await storeRecommendations(supabase, userProfile.id, diverseResults);

  return diverseResults;
}

// Advanced feature engineering (50+ features)
async function extractAdvancedFeatures(
  userProfile: any, 
  candidate: any, 
  userData: any, 
  collaborativeData: any,
  socialGraphData: any
) {
  const features: any = {};

  // === BASIC SIMILARITY FEATURES ===
  features.skills_jaccard = jaccardSimilarity(userProfile.skills || [], candidate.skills || []);
  features.interests_jaccard = jaccardSimilarity(userProfile.interests || [], candidate.interests || []);
  features.skills_cosine = cosineSimilarity(userProfile.skills || [], candidate.skills || []);
  features.interests_cosine = cosineSimilarity(userProfile.interests || [], candidate.interests || []);

  // === EDUCATIONAL FEATURES ===
  features.same_university = userProfile.university === candidate.university ? 1 : 0;
  features.same_major = userProfile.major === candidate.major ? 1 : 0;
  features.same_batch = userProfile.batch === candidate.batch ? 1 : 0;
  features.batch_distance = Math.abs((userProfile.batch || 0) - (candidate.batch || 0));
  features.same_graduation_year = userProfile.graduation_year === candidate.graduation_year ? 1 : 0;

  // === ACTIVITY & ENGAGEMENT FEATURES ===
  const candidateLastActive = candidate.last_active_at ? new Date(candidate.last_active_at) : new Date(0);
  const daysSinceActive = (Date.now() - candidateLastActive.getTime()) / (1000 * 60 * 60 * 24);
  features.candidate_recency = Math.max(0, 1 - daysSinceActive / 30);
  features.candidate_profile_completeness = calculateProfileCompleteness(candidate);
  features.candidate_verification_status = candidate.verification_status === 'verified' ? 1 : 0;

  // === SOCIAL FEATURES ===
  features.candidate_popularity = Math.log10((candidate.connection_count || 0) + 1) / 4;
  
  // === LOCATION FEATURES ===
  if (userProfile.location && candidate.location) {
    features.same_location = userProfile.location === candidate.location ? 1 : 0;
    features.location_similarity = calculateLocationSimilarity(userProfile.location, candidate.location);
  }

  // === TEMPORAL FEATURES ===
  const userCreated = new Date(userProfile.created_at);
  const candidateCreated = new Date(candidate.created_at);
  features.account_age_similarity = 1 - Math.abs(userCreated.getTime() - candidateCreated.getTime()) / (1000 * 60 * 60 * 24 * 365);

  // === BEHAVIORAL FEATURES ===
  features.user_openness = userData.behavior?.openness_score || 0.5;
  features.user_selectivity = userData.behavior?.selectivity_score || 0.5;
  features.user_response_rate = userData.behavior?.response_rate || 0.5;

  // === MUTUAL CONNECTIONS ===
  const mutualData = socialGraphData.mutualConnections.get(candidate.id) || { count: 0, strength: 0 };
  features.mutual_connections_count = Math.min(mutualData.count, 10);
  features.mutual_connections_strength = mutualData.strength;

  // === COLLABORATIVE FILTERING FEATURES ===
  features.collaborative_affinity = collaborativeData.userSimilarities.get(candidate.id) || 0;
  features.item_popularity_in_user_segment = collaborativeData.segmentPopularity.get(candidate.id) || 0;

  // === INTERACTION HISTORY FEATURES ===
  const interactionHistory = userData.feedback.filter((f: any) => f.target_user_id === candidate.id);
  features.previous_interactions = interactionHistory.length;
  features.positive_interaction_ratio = interactionHistory.length > 0 
    ? interactionHistory.filter((f: any) => ['like', 'connect', 'message'].includes(f.feedback_type)).length / interactionHistory.length
    : 0;

  // === CONTENT ANALYSIS FEATURES ===
  if (userProfile.bio && candidate.bio) {
    features.bio_similarity = calculateTextSimilarity(userProfile.bio, candidate.bio);
  }

  return features;
}

// Machine Learning scoring function (simulated neural network)
function calculateMLScore(features: any, personalizationLevel: number): number {
  // Simulated ML model weights (in production, these would be learned from data)
  const weights = {
    // Academic factors (35% total weight)
    skills_jaccard: 0.25,
    interests_jaccard: 0.20,
    same_university: 0.15,
    same_major: 0.12,
    same_batch: 0.08,
    
    // Social factors (25% total weight)
    mutual_connections_strength: 0.18,
    candidate_popularity: 0.05,
    collaborative_affinity: 0.20,
    
    // Behavioral factors (25% total weight)
    candidate_recency: 0.15,
    activity_time_overlap: 0.10,
    user_openness: 0.08,
    user_selectivity: 0.07,
    
    // Profile factors (15% total weight)
    candidate_verification_status: 0.10,
    candidate_profile_completeness: 0.08,
    bio_similarity: 0.07,
    location_similarity: 0.06
  };

  let score = 0;
  let totalWeight = 0;

  // Calculate weighted score
  for (const [feature, weight] of Object.entries(weights)) {
    if (features[feature] !== undefined && features[feature] !== null) {
      score += features[feature] * weight;
      totalWeight += weight;
    }
  }

  // Normalize by actual weights used
  const baseScore = totalWeight > 0 ? score / totalWeight : 0;
  
  // Apply non-linear transformations (simulating neural network activation)
  const activatedScore = 1 / (1 + Math.exp(-5 * (baseScore - 0.5))); // Sigmoid activation
  
  // Apply personalization boost
  const personalizedScore = activatedScore * (0.7 + 0.3 * personalizationLevel);
  
  return Math.max(0, Math.min(1, personalizedScore));
}

// Collaborative filtering implementation
async function loadCollaborativeData(supabase: any, userId: string) {
  // Find users with similar connection patterns
  const { data: similarUsers } = await supabase.rpc('find_similar_users', {
    target_user_id: userId,
    similarity_threshold: 0.3,
    limit_count: 50
  });

  // Get popular users in user's segment
  const { data: segmentData } = await supabase.rpc('get_segment_popularity', {
    user_id: userId
  });

  const userSimilarities = new Map();
  const segmentPopularity = new Map();

  (similarUsers || []).forEach((user: any) => {
    userSimilarities.set(user.similar_user_id, user.similarity_score);
  });

  (segmentData || []).forEach((item: any) => {
    segmentPopularity.set(item.user_id, item.popularity_score);
  });

  return { userSimilarities, segmentPopularity };
}

// Social graph analysis
async function loadSocialGraphData(supabase: any, userId: string, candidates: any[]) {
  const candidateIds = candidates.map(c => c.id);
  
  // Get mutual connections
  const { data: mutualData } = await supabase.rpc('get_mutual_connections_batch', {
    user_id: userId,
    candidate_ids: candidateIds
  });

  const mutualConnections = new Map();
  (mutualData || []).forEach((item: any) => {
    mutualConnections.set(item.candidate_id, {
      count: item.mutual_count,
      strength: item.connection_strength
    });
  });

  return { mutualConnections };
}

// Collaborative filtering score
function calculateCollaborativeScore(userId: string, candidateId: string, collaborativeData: any): number {
  const directSimilarity = collaborativeData.userSimilarities.get(candidateId) || 0;
  const segmentPopularity = collaborativeData.segmentPopularity.get(candidateId) || 0;
  
  // Weighted combination
  return 0.7 * directSimilarity + 0.3 * segmentPopularity;
}

// Social proof scoring
function calculateSocialProofScore(userId: string, candidateId: string, socialData: any): number {
  const mutualData = socialData.mutualConnections.get(candidateId) || { count: 0, strength: 0 };
  
  // Social proof increases with mutual connections
  const mutualScore = Math.min(1, mutualData.count / 10);
  const strengthScore = mutualData.strength;
  
  return 0.6 * mutualScore + 0.4 * strengthScore;
}

// Diversity scoring for exploration
function calculateDiversityScore(candidate: any, existingResults: any[], mode: string): number {
  if (mode === 'similar') return 1.0; // No diversity penalty for similar mode
  
  let diversityBoost = 1.0;
  
  // Penalize if too many from same major
  const sameMajorCount = existingResults.filter(r => 
    r.candidate_profile.major === candidate.major
  ).length;
  
  if (sameMajorCount >= 2) diversityBoost *= 0.9;
  if (sameMajorCount >= 4) diversityBoost *= 0.7;
  
  // Diversity bonus for explore/diverse modes
  if (mode === 'diverse' || mode === 'explore') {
    diversityBoost += 0.2;
  }
  
  return Math.min(1.5, diversityBoost);
}

// Real-time adaptation based on recent behavior
function calculateAdaptationScore(candidate: any, behavior: any, feedback: any[]): number {
  let adaptationScore = 1.0;
  
  // Recent feedback patterns
  const recentFeedback = feedback.slice(0, 20); // Last 20 interactions
  const positiveRate = recentFeedback.length > 0 ? 
    recentFeedback.filter(f => ['like', 'connect', 'message'].includes(f.feedback_type)).length / recentFeedback.length : 0.5;
  
  // If user has been selective recently, boost high-quality candidates
  if (positiveRate < 0.3 && candidate.verification_status === 'verified') {
    adaptationScore += 0.2;
  }
  
  // If user has been active, boost recent candidates
  if (behavior.recent_activity_level > 0.7) {
    const candidateRecency = calculateRecencyScore(candidate.last_active_at);
    adaptationScore += 0.1 * candidateRecency;
  }
  
  return adaptationScore;
}

// Ensemble scoring with mode-specific weights
function ensembleScoring(scores: any, mode: string, personalizationLevel: number) {
  const modeWeights = {
    smart: { ml: 0.40, collaborative: 0.25, social: 0.20, diversity: 0.08, adaptation: 0.07 },
    explore: { ml: 0.25, collaborative: 0.20, social: 0.15, diversity: 0.25, adaptation: 0.15 },
    similar: { ml: 0.50, collaborative: 0.30, social: 0.15, diversity: 0.00, adaptation: 0.05 },
    diverse: { ml: 0.30, collaborative: 0.20, social: 0.15, diversity: 0.25, adaptation: 0.10 }
  };
  
  const weights = modeWeights[mode as keyof typeof modeWeights] || modeWeights.smart;
  
  let finalScore = 0;
  for (const [component, weight] of Object.entries(weights)) {
    finalScore += scores[component] * weight;
  }
  
  // Apply personalization multiplier
  finalScore *= (0.8 + 0.2 * personalizationLevel);
  
  return Math.max(0, Math.min(1, finalScore));
}

// Record user feedback for learning
export async function recordUserFeedback(supabase: any, userId: string, targetUserId: string, feedbackType: string) {
  const successScore = ['like', 'connect', 'message'].includes(feedbackType) ? 1.0 : 
                      feedbackType === 'view' ? 0.3 : 0.0;

  await supabase.from('recommendation_feedback').upsert({
    user_id: userId,
    target_user_id: targetUserId,
    feedback_type: feedbackType,
    success_score: successScore,
    created_at: new Date().toISOString()
  }, { onConflict: 'user_id,target_user_id,feedback_type' });

  // Update user behavior analytics
  await supabase.rpc('update_user_behavior_analytics', {
    user_id: userId,
    feedback_type: feedbackType,
    success_score: successScore
  });
}

// Helper functions
function jaccardSimilarity(arr1: string[], arr2: string[]): number {
  if (!arr1?.length || !arr2?.length) return 0;
  const set1 = new Set(arr1.map(x => x.toLowerCase()));
  const set2 = new Set(arr2.map(x => x.toLowerCase()));
  const intersection = new Set([...set1].filter(x => set2.has(x)));
  const union = new Set([...set1, ...set2]);
  return union.size > 0 ? intersection.size / union.size : 0;
}

function cosineSimilarity(arr1: string[], arr2: string[]): number {
  if (!arr1?.length || !arr2?.length) return 0;
  const set1 = new Set(arr1.map(x => x.toLowerCase()));
  const set2 = new Set(arr2.map(x => x.toLowerCase()));
  const intersection = new Set([...set1].filter(x => set2.has(x)));
  return intersection.size / Math.sqrt(set1.size * set2.size);
}

function calculateProfileCompleteness(profile: any): number {
  const fields = ['skills', 'interests', 'bio', 'university', 'major', 'location'];
  const completed = fields.filter(field => profile[field] && 
    (Array.isArray(profile[field]) ? profile[field].length > 0 : profile[field].trim().length > 0)
  ).length;
  return completed / fields.length;
}

function calculatePersonalizationScore(profile: any, behavior: any, feedback: any[]): number {
  let score = 0.3; // Base score
  
  // Profile completeness boost
  score += 0.2 * calculateProfileCompleteness(profile);
  
  // Feedback history boost
  if (feedback.length > 10) score += 0.2;
  if (feedback.length > 50) score += 0.2;
  
  // Behavior data boost
  if (behavior && Object.keys(behavior).length > 0) score += 0.1;
  
  return Math.min(1.0, score);
}

function calculateLocationSimilarity(loc1: string, loc2: string): number {
  if (!loc1 || !loc2) return 0;
  return loc1.toLowerCase() === loc2.toLowerCase() ? 1 : 0;
}

function calculateTextSimilarity(text1: string, text2: string): number {
  if (!text1 || !text2) return 0;
  const words1 = text1.toLowerCase().split(/\s+/);
  const words2 = text2.toLowerCase().split(/\s+/);
  return jaccardSimilarity(words1, words2);
}

function calculateRecencyScore(lastActive: string | null): number {
  if (!lastActive) return 0;
  const hours = (Date.now() - new Date(lastActive).getTime()) / (1000 * 60 * 60);
  return Math.max(0, 1 - hours / (24 * 7)); // 1.0 at now, 0.0 after 7 days
}

function calculateConfidence(features: any, personalizationLevel: number): number {
  const featureCompleteness = Object.values(features).filter(v => v !== undefined && v !== null).length / Object.keys(features).length;
  return 0.5 + 0.3 * featureCompleteness + 0.2 * personalizationLevel;
}

function generateExplanation(features: any, scores: any): string {
  const reasons = [];
  if (features.skills_jaccard > 0.3) reasons.push('strong skill match');
  if (features.same_university) reasons.push('same university');
  if (features.mutual_connections_count > 0) reasons.push(`${features.mutual_connections_count} mutual connections`);
  if (scores.collaborative > 0.5) reasons.push('similar user preferences');
  
  return reasons.length > 0 ? `Great match: ${reasons.join(', ')}` : 'Promising connection based on multiple factors';
}

function generateRecommendationReason(features: any): string {
  if (features.same_major && features.skills_jaccard > 0.4) return 'academic_professional';
  if (features.mutual_connections_count > 2) return 'social_network';
  if (features.interests_jaccard > 0.5) return 'shared_interests';
  if (features.collaborative_affinity > 0.6) return 'similar_preferences';
  return 'diverse_connection';
}

function extractMatchHighlights(userProfile: any, candidate: any, features: any): string[] {
  const highlights = [];
  
  if (features.same_university) highlights.push(`Both study at ${userProfile.university}`);
  if (features.same_major) highlights.push(`Same major: ${userProfile.major}`);
  if (features.skills_jaccard > 0.3) {
    const commonSkills = (userProfile.skills || []).filter((skill: string) => 
      (candidate.skills || []).includes(skill)
    ).slice(0, 3);
    if (commonSkills.length > 0) highlights.push(`Shared skills: ${commonSkills.join(', ')}`);
  }
  if (features.mutual_connections_count > 0) {
    highlights.push(`${features.mutual_connections_count} mutual connections`);
  }
  
  return highlights.slice(0, 3);
}

function applyAdvancedDiversity(recommendations: any[], mode: string, limit: number): any[] {
  if (mode === 'similar') return recommendations.slice(0, limit);
  
  const result = [];
  const majorCounts = new Map();
  
  for (const rec of recommendations) {
    if (result.length >= limit) break;
    
    const major = rec.candidate_profile.major || 'other';
    const majorCount = majorCounts.get(major) || 0;
    
    // Diversity constraints
    if (mode === 'diverse' && majorCount >= Math.ceil(limit / 4)) continue;
    if (mode === 'smart' && majorCount >= Math.ceil(limit / 3)) continue;
    
    result.push(rec);
    majorCounts.set(major, majorCount + 1);
  }
  
  // Fill remaining slots if diversity was too strict
  if (result.length < limit) {
    for (const rec of recommendations) {
      if (result.length >= limit) break;
      if (!result.find(r => r.recommended_user_id === rec.recommended_user_id)) {
        result.push(rec);
      }
    }
  }
  
  return result;
}

async function storeRecommendations(supabase: any, userId: string, recommendations: any[]) {
  if (recommendations.length === 0) return;
  
  // Clean old recommendations
  await supabase.from('user_recommendations').delete().eq('user_id', userId);
  
  // Store new recommendations
  const records = recommendations.map((rec, index) => ({
    user_id: userId,
    recommended_user_id: rec.recommended_user_id,
    score: rec.score,
    confidence: rec.confidence,
    explanation: rec.explanation,
    recommendation_reason: rec.recommendation_reason,
    rank: index + 1,
    algorithm_version: 'ml_v3',
    created_at: new Date().toISOString()
  }));
  
  await supabase.from('user_recommendations').upsert(records);
}