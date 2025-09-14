import Fuse from 'fuse.js';
// Simple Levenshtein distance implementation since ml-distance export issue
const levenshteinDistance = (str1: string, str2: string): number => {
  const matrix = [];
  for (let i = 0; i <= str2.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= str1.length; j++) {
    matrix[0][j] = j;
  }
  for (let i = 1; i <= str2.length; i++) {
    for (let j = 1; j <= str1.length; j++) {
      if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  return matrix[str2.length][str1.length];
};

// Semantic mappings for skills and interests
const SKILL_SYNONYMS = {
  // Programming Languages
  'javascript': ['js', 'ecmascript', 'node.js', 'nodejs', 'react', 'vue', 'angular'],
  'python': ['py', 'django', 'flask', 'pandas', 'numpy', 'tensorflow', 'pytorch'],
  'java': ['jvm', 'spring', 'hibernate', 'android'],
  'typescript': ['ts', 'angular', 'nest.js', 'nestjs'],
  'react': ['reactjs', 'react.js', 'jsx', 'next.js', 'nextjs', 'gatsby'],
  'angular': ['angularjs', 'ng', 'typescript'],
  'vue': ['vuejs', 'vue.js', 'nuxt', 'quasar'],
  
  // Technologies
  'machine learning': ['ml', 'ai', 'artificial intelligence', 'deep learning', 'neural networks', 'tensorflow', 'pytorch'],
  'artificial intelligence': ['ai', 'machine learning', 'ml', 'deep learning', 'nlp', 'computer vision'],
  'web development': ['frontend', 'backend', 'fullstack', 'html', 'css', 'javascript'],
  'mobile development': ['ios', 'android', 'react native', 'flutter', 'swift', 'kotlin'],
  'data science': ['analytics', 'statistics', 'python', 'r', 'sql', 'tableau', 'power bi'],
  'cybersecurity': ['infosec', 'security', 'penetration testing', 'ethical hacking'],
  'devops': ['ci/cd', 'docker', 'kubernetes', 'aws', 'azure', 'gcp'],
  'blockchain': ['crypto', 'bitcoin', 'ethereum', 'smart contracts', 'web3'],
  
  // Databases
  'database': ['sql', 'nosql', 'mongodb', 'postgresql', 'mysql', 'redis'],
  'sql': ['mysql', 'postgresql', 'sqlite', 'oracle', 'sql server'],
  
  // Cloud
  'cloud': ['aws', 'azure', 'gcp', 'google cloud', 'amazon web services'],
  'aws': ['amazon web services', 'ec2', 's3', 'lambda', 'dynamodb'],
};

const INTEREST_SYNONYMS = {
  'entrepreneurship': ['startup', 'business', 'innovation', 'venture capital', 'founding'],
  'photography': ['photo', 'camera', 'instagram', 'visual arts', 'portraits'],
  'music': ['singing', 'guitar', 'piano', 'bands', 'concerts', 'spotify'],
  'sports': ['fitness', 'gym', 'athletics', 'running', 'basketball', 'football'],
  'travel': ['wanderlust', 'backpacking', 'adventure', 'culture', 'exploration'],
  'reading': ['books', 'literature', 'novels', 'kindle', 'goodreads'],
  'gaming': ['video games', 'esports', 'twitch', 'streaming', 'pc gaming'],
  'cooking': ['food', 'recipes', 'baking', 'culinary', 'chef'],
};

export interface AdvancedSearchOptions {
  query: string;
  skills: string[];
  interests: string[];
  university: string;
  major: string;
  batch: string;
  gender: string;
  minMatchScore: number;
  fuzzyThreshold: number;
  semanticSearch: boolean;
  useCollaborativeFiltering: boolean;
  personalizedRanking: boolean;
}

export interface UserProfile {
  id: string;
  full_name: string;
  username: string;
  bio: string;
  skills: string[];
  interests: string[];
  university: string;
  major: string;
  batch: string;
  gender?: string;
  github_url?: string;
  linkedin_url?: string;
  instagram_url?: string;
  blog_url?: string;
  avatar_url?: string;
  clubs?: string[];
  badges?: string[];
  status?: string;
  is_verified: boolean;
  profile_views: number;
  last_active_at: string;
  created_at: string;
}

export interface ScoredProfile extends UserProfile {
  relevanceScore: number;
  matchBreakdown: {
    skillsMatch: number;
    interestsMatch: number;
    demographicMatch: number;
    activityScore: number;
    verificationBonus: number;
    totalScore: number;
  };
  matchReasons: string[];
}

export class AdvancedSearchEngine {
  private skillsFuse: Fuse<{ name: string }>;
  private interestsFuse: Fuse<{ name: string }>;
  private profilesFuse: Fuse<UserProfile>;
  private userBehaviorData: Map<string, any> = new Map();

  constructor() {
    // Initialize Fuse.js for fuzzy searching
    const fuseOptions = {
      threshold: 0.3, // More strict matching
      distance: 100,
      includeScore: true,
      keys: ['name']
    };

    // Create skill and interest indexes
    const allSkills = Object.keys(SKILL_SYNONYMS).concat(
      Object.values(SKILL_SYNONYMS).flat()
    );
    const allInterests = Object.keys(INTEREST_SYNONYMS).concat(
      Object.values(INTEREST_SYNONYMS).flat()
    );

    this.skillsFuse = new Fuse(
      allSkills.map(skill => ({ name: skill })), 
      fuseOptions
    );
    this.interestsFuse = new Fuse(
      allInterests.map(interest => ({ name: interest })), 
      fuseOptions
    );
  }

  /**
   * Advanced fuzzy matching for skills with semantic understanding
   */
  public matchSkills(userSkills: string[], filterSkills: string[], threshold = 0.7): number {
    if (!filterSkills.length) return 1;
    
    let totalScore = 0;
    let maxPossibleScore = filterSkills.length;

    for (const filterSkill of filterSkills) {
      let bestMatch = 0;
      
      for (const userSkill of userSkills) {
        // Direct string similarity
        const directSimilarity = this.calculateStringSimilarity(userSkill, filterSkill);
        
        // Semantic similarity through synonyms
        const semanticSimilarity = this.calculateSemanticSimilarity(userSkill, filterSkill, SKILL_SYNONYMS);
        
        // Fuzzy search similarity
        const fuzzyResults = this.skillsFuse.search(filterSkill);
        const fuzzyMatch = fuzzyResults.find(result => 
          result.item.name.toLowerCase() === userSkill.toLowerCase()
        );
        const fuzzySimilarity = fuzzyMatch ? (1 - fuzzyMatch.score!) : 0;
        
        // Take the best similarity score
        const combinedScore = Math.max(directSimilarity, semanticSimilarity, fuzzySimilarity);
        bestMatch = Math.max(bestMatch, combinedScore);
      }
      
      totalScore += bestMatch;
    }

    return Math.min(totalScore / maxPossibleScore, 1);
  }

  /**
   * Advanced fuzzy matching for interests
   */
  public matchInterests(userInterests: string[], filterInterests: string[], threshold = 0.7): number {
    if (!filterInterests.length) return 1;
    
    let totalScore = 0;
    let maxPossibleScore = filterInterests.length;

    for (const filterInterest of filterInterests) {
      let bestMatch = 0;
      
      for (const userInterest of userInterests) {
        const directSimilarity = this.calculateStringSimilarity(userInterest, filterInterest);
        const semanticSimilarity = this.calculateSemanticSimilarity(userInterest, filterInterest, INTEREST_SYNONYMS);
        
        const fuzzyResults = this.interestsFuse.search(filterInterest);
        const fuzzyMatch = fuzzyResults.find(result => 
          result.item.name.toLowerCase() === userInterest.toLowerCase()
        );
        const fuzzySimilarity = fuzzyMatch ? (1 - fuzzyMatch.score!) : 0;
        
        const combinedScore = Math.max(directSimilarity, semanticSimilarity, fuzzySimilarity);
        bestMatch = Math.max(bestMatch, combinedScore);
      }
      
      totalScore += bestMatch;
    }

    return Math.min(totalScore / maxPossibleScore, 1);
  }

  /**
   * Calculate ML-based relevance score
   */
  public calculateRelevanceScore(
    profile: UserProfile, 
    searchOptions: AdvancedSearchOptions,
    currentUser?: UserProfile
  ): ScoredProfile {
    const skillsMatch = this.matchSkills(profile.skills || [], searchOptions.skills);
    const interestsMatch = this.matchInterests(profile.interests || [], searchOptions.interests);
    
    // Demographic matching
    let demographicMatch = 0;
    let demographicFactors = 0;
    
    if (searchOptions.university && searchOptions.university !== 'any_university') {
      demographicFactors++;
      if (profile.university === searchOptions.university) demographicMatch++;
    }
    
    if (searchOptions.major && searchOptions.major !== 'any_major') {
      demographicFactors++;
      if (profile.major === searchOptions.major) demographicMatch++;
    }
    
    if (searchOptions.batch && searchOptions.batch !== 'any_batch') {
      demographicFactors++;
      if (profile.batch === searchOptions.batch) demographicMatch++;
    }
    
    demographicMatch = demographicFactors > 0 ? demographicMatch / demographicFactors : 1;

    // Activity score (how active the user is)
    const daysSinceActive = profile.last_active_at ? 
      Math.floor((Date.now() - new Date(profile.last_active_at).getTime()) / (1000 * 60 * 60 * 24)) : 
      999;
    const activityScore = Math.max(0, 1 - (daysSinceActive / 30)); // Decay over 30 days

    // Verification bonus
    const verificationBonus = profile.is_verified ? 0.1 : 0;

    // Advanced ML-inspired scoring
    const weights = {
      skills: 0.35,
      interests: 0.25, 
      demographic: 0.15,
      activity: 0.15,
      verification: 0.1
    };

    const totalScore = (
      skillsMatch * weights.skills +
      interestsMatch * weights.interests +
      demographicMatch * weights.demographic +
      activityScore * weights.activity +
      verificationBonus * weights.verification
    );

    // Generate match reasons
    const matchReasons = this.generateMatchReasons(profile, searchOptions, {
      skillsMatch,
      interestsMatch, 
      demographicMatch,
      activityScore,
      verificationBonus,
      totalScore
    });

    return {
      ...profile,
      relevanceScore: Math.round(totalScore * 100),
      matchBreakdown: {
        skillsMatch: Math.round(skillsMatch * 100),
        interestsMatch: Math.round(interestsMatch * 100),
        demographicMatch: Math.round(demographicMatch * 100),
        activityScore: Math.round(activityScore * 100),
        verificationBonus: Math.round(verificationBonus * 100),
        totalScore: Math.round(totalScore * 100)
      },
      matchReasons
    };
  }

  /**
   * Text search with fuzzy matching
   */
  public textSearch(profiles: UserProfile[], query: string, threshold = 0.6): UserProfile[] {
    if (!query.trim()) return profiles;

    const searchOptions = {
      threshold: 1 - threshold, // Fuse uses inverted threshold
      distance: 100,
      includeScore: true,
      keys: [
        { name: 'full_name', weight: 0.3 },
        { name: 'username', weight: 0.3 },
        { name: 'bio', weight: 0.2 },
        { name: 'skills', weight: 0.1 },
        { name: 'interests', weight: 0.1 }
      ]
    };

    this.profilesFuse = new Fuse(profiles, searchOptions);
    const results = this.profilesFuse.search(query);
    
    return results.map(result => result.item);
  }

  /**
   * Collaborative filtering recommendations
   */
  public async getCollaborativeRecommendations(
    currentUserId: string, 
    allProfiles: UserProfile[]
  ): Promise<UserProfile[]> {
    // Simulate collaborative filtering
    // In real implementation, this would query user interaction data
    const similarUsers = await this.findSimilarUsers(currentUserId);
    const recommendations: UserProfile[] = [];

    // Get profiles that similar users interacted with
    for (const similarUser of similarUsers) {
      const interactions = this.userBehaviorData.get(similarUser.id);
      if (interactions) {
        for (const interaction of interactions.connections) {
          const profile = allProfiles.find(p => p.id === interaction.profileId);
          if (profile && !recommendations.find(r => r.id === profile.id)) {
            recommendations.push(profile);
          }
        }
      }
    }

    return recommendations.slice(0, 10); // Top 10 recommendations
  }

  /**
   * Learn from user behavior
   */
  public recordUserBehavior(userId: string, action: string, targetProfileId: string, context: any) {
    const userData = this.userBehaviorData.get(userId) || {
      connections: [],
      views: [],
      searches: [],
      preferences: {}
    };

    const behaviorRecord = {
      profileId: targetProfileId,
      action,
      timestamp: Date.now(),
      context
    };

    switch (action) {
      case 'connect':
      case 'accept_connection':
        userData.connections.push(behaviorRecord);
        break;
      case 'view_profile':
        userData.views.push(behaviorRecord);
        break;
      case 'search':
        userData.searches.push(behaviorRecord);
        break;
    }

    this.userBehaviorData.set(userId, userData);
    
    // Update user preferences based on behavior
    this.updateUserPreferences(userId, userData);
  }

  // Private helper methods
  private calculateStringSimilarity(str1: string, str2: string): number {
    const s1 = str1.toLowerCase().trim();
    const s2 = str2.toLowerCase().trim();
    
    if (s1 === s2) return 1;
    if (s1.includes(s2) || s2.includes(s1)) return 0.8;
    
    // Levenshtein distance-based similarity
    const maxLen = Math.max(s1.length, s2.length);
    if (maxLen === 0) return 1;
    
    const levDistance = levenshteinDistance(s1, s2);
    return 1 - (levDistance / maxLen);
  }

  private calculateSemanticSimilarity(str1: string, str2: string, synonymMap: any): number {
    const s1 = str1.toLowerCase().trim();
    const s2 = str2.toLowerCase().trim();
    
    // Check if str1 is a synonym of str2 or vice versa
    for (const [key, synonyms] of Object.entries(synonymMap)) {
      const allTerms = [key, ...(synonyms as string[])].map(term => term.toLowerCase());
      
      if (allTerms.includes(s1) && allTerms.includes(s2)) {
        return 0.9; // High semantic similarity
      }
    }
    
    return 0;
  }

  private generateMatchReasons(profile: UserProfile, searchOptions: AdvancedSearchOptions, scores: any): string[] {
    const reasons: string[] = [];
    
    if (scores.skillsMatch > 0.7) {
      const matchingSkills = this.findMatchingSkills(profile.skills, searchOptions.skills);
      reasons.push(`Strong skills match: ${matchingSkills.join(', ')}`);
    }
    
    if (scores.interestsMatch > 0.7) {
      const matchingInterests = this.findMatchingInterests(profile.interests, searchOptions.interests);
      reasons.push(`Shared interests: ${matchingInterests.join(', ')}`);
    }
    
    if (scores.demographicMatch === 1) {
      if (profile.university === searchOptions.university) {
        reasons.push(`Same university: ${profile.university}`);
      }
      if (profile.major === searchOptions.major) {
        reasons.push(`Same major: ${profile.major}`);
      }
    }
    
    if (scores.activityScore > 0.8) {
      reasons.push('Recently active user');
    }
    
    if (profile.is_verified) {
      reasons.push('Verified student');
    }
    
    return reasons;
  }

  private findMatchingSkills(userSkills: string[], filterSkills: string[]): string[] {
    const matches: string[] = [];
    
    for (const filterSkill of filterSkills) {
      for (const userSkill of userSkills) {
        if (this.calculateStringSimilarity(userSkill, filterSkill) > 0.7 ||
            this.calculateSemanticSimilarity(userSkill, filterSkill, SKILL_SYNONYMS) > 0.7) {
          matches.push(userSkill);
          break;
        }
      }
    }
    
    return matches;
  }

  private findMatchingInterests(userInterests: string[], filterInterests: string[]): string[] {
    const matches: string[] = [];
    
    for (const filterInterest of filterInterests) {
      for (const userInterest of userInterests) {
        if (this.calculateStringSimilarity(userInterest, filterInterest) > 0.7 ||
            this.calculateSemanticSimilarity(userInterest, filterInterest, INTEREST_SYNONYMS) > 0.7) {
          matches.push(userInterest);
          break;
        }
      }
    }
    
    return matches;
  }

  private async findSimilarUsers(userId: string): Promise<UserProfile[]> {
    // Simplified similar user finding - in production, use ML clustering
    return [];
  }

  private updateUserPreferences(userId: string, userData: any) {
    // Analyze user behavior to update preferences
    const preferences = {
      preferredSkills: this.extractPreferredSkills(userData),
      preferredInterests: this.extractPreferredInterests(userData),
      preferredDemographics: this.extractPreferredDemographics(userData)
    };
    
    userData.preferences = preferences;
  }

  private extractPreferredSkills(userData: any): string[] {
    // Analyze connection patterns to determine preferred skills
    return [];
  }

  private extractPreferredInterests(userData: any): string[] {
    // Analyze connection patterns to determine preferred interests
    return [];
  }

  private extractPreferredDemographics(userData: any): any {
    // Analyze connection patterns to determine preferred demographics
    return {};
  }
}

// Export singleton instance
export const advancedSearchEngine = new AdvancedSearchEngine();