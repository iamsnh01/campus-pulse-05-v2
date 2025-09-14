import { useState, useEffect, useCallback } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Search, Filter, X, TrendingUp, Users, Award, BookOpen, Zap } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

interface SearchFilters {
  query: string;
  university: string;
  major: string;
  batch: string;
  graduationYear: string;
  skills: string[];
  interests: string[];
  achievements: string[];
  extracurricular: string[];
  minMatchScore: number;
  hasGithub: boolean;
  hasLinkedin: boolean;
  verified: boolean;
  recentlyActive: boolean;
  matchingMode: 'similarity' | 'difference' | 'mixed';
}

interface EnhancedSearchProps {
  onSearch: (filters: SearchFilters, users: any[]) => void;
  onSaveSearch?: (filters: SearchFilters) => void;
}

export const EnhancedSearch = ({ onSearch, onSaveSearch }: EnhancedSearchProps) => {
  const { user } = useAuth();
  const [filters, setFilters] = useState<SearchFilters>({
    query: '',
    university: '',
    major: '',
    batch: '',
    graduationYear: '',
    skills: [],
    interests: [],
    achievements: [],
    extracurricular: [],
    minMatchScore: 0,
    hasGithub: false,
    hasLinkedin: false,
    verified: false,
    recentlyActive: false,
    matchingMode: 'similarity'
  });
  
  const [searchSuggestions, setSearchSuggestions] = useState<string[]>([]);
  const [filterOptions, setFilterOptions] = useState({
    universities: [] as string[],
    majors: [] as string[],
    batches: [] as string[],
    graduationYears: [] as string[],
    skills: [] as string[],
    interests: [] as string[],
    achievements: [] as string[],
    extracurricular: [] as string[]
  });
  const [isSearching, setIsSearching] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);

  useEffect(() => {
    loadFilterOptions();
    loadSearchHistory();
  }, []);

  const loadFilterOptions = async () => {
    const { data: profiles } = await supabase
      .from('profiles')
      .select('university, major, batch, graduation_year, skills, interests, extracurricular');

    const { data: achievements } = await supabase
      .from('user_achievements')
      .select('category, tags');

    if (profiles) {
      setFilterOptions({
        universities: [...new Set(profiles.map(p => p.university).filter(Boolean))],
        majors: [...new Set(profiles.map(p => p.major).filter(Boolean))],
        batches: [...new Set(profiles.map(p => p.batch).filter(Boolean))],
        graduationYears: [...new Set(profiles.map(p => p.graduation_year?.toString()).filter(Boolean))],
        skills: [...new Set(profiles.flatMap(p => p.skills || []))],
        interests: [...new Set(profiles.flatMap(p => p.interests || []))],
        achievements: [...new Set(achievements?.map(a => a.category) || [])],
        extracurricular: [...new Set(profiles.flatMap(p => p.extracurricular || []))]
      });
    }
  };

  const loadSearchHistory = async () => {
    if (!user) return;
    
    const { data } = await supabase
      .from('search_history')
      .select('search_query')
      .eq('user_id', user.id)
      .order('searched_at', { ascending: false })
      .limit(5);

    if (data) {
      setSearchSuggestions([...new Set(data.map(s => s.search_query))]);
    }
  };

  const saveSearchHistory = async (searchFilters: SearchFilters, resultCount: number) => {
    if (!user) return;
    
      await supabase
        .from('search_history')
        .insert({
          user_id: user.id,
          search_query: searchFilters.query,
          filters_used: searchFilters as any,
          results_count: resultCount
        });
  };

  const performSearch = useCallback(async () => {
    setIsSearching(true);
    
    try {
      let query = supabase
        .from('profiles')
        .select(`
          *,
          user_achievements (
            category,
            title,
            tags
          )
        `)
        .neq('id', user?.id || '');

      // Apply text search
      if (filters.query) {
        query = query.or(`
          full_name.ilike.%${filters.query}%,
          username.ilike.%${filters.query}%,
          bio.ilike.%${filters.query}%,
          skills.cs.{${filters.query}},
          interests.cs.{${filters.query}}
        `);
      }

      // Apply filters
      if (filters.university) query = query.eq('university', filters.university);
      if (filters.major) query = query.eq('major', filters.major);
      if (filters.batch) query = query.eq('batch', filters.batch);
      if (filters.graduationYear) query = query.eq('graduation_year', parseInt(filters.graduationYear));
      if (filters.verified) query = query.eq('is_verified', true);
      if (filters.hasGithub) query = query.not('github_url', 'is', null);
      if (filters.hasLinkedin) query = query.not('linkedin_url', 'is', null);
      
      if (filters.recentlyActive) {
        const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
        query = query.gte('last_active_at', oneWeekAgo);
      }

      const { data: results, error } = await query.limit(50);

      if (error) throw error;

      // Client-side filtering for arrays
      const filteredResults = (results || []).filter(profile => {
        if (filters.skills.length > 0) {
          const hasSkills = filters.skills.some(skill => 
            (profile.skills || []).some((s: string) => 
              s.toLowerCase().includes(skill.toLowerCase())
            )
          );
          if (!hasSkills) return false;
        }

        if (filters.interests.length > 0) {
          const hasInterests = filters.interests.some(interest => 
            (profile.interests || []).some((i: string) => 
              i.toLowerCase().includes(interest.toLowerCase())
            )
          );
          if (!hasInterests) return false;
        }

        if (filters.achievements.length > 0) {
          const achievements = Array.isArray(profile.user_achievements) ? profile.user_achievements : [];
          const hasAchievements = filters.achievements.some(category => 
            achievements.some((a: any) => a.category === category)
          );
          if (!hasAchievements) return false;
        }

        return true;
      });

      // Save search history
      await saveSearchHistory(filters, filteredResults.length);

      onSearch(filters, filteredResults);
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setIsSearching(false);
    }
  }, [filters, user, onSearch]);

  const updateFilter = (key: keyof SearchFilters, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const addArrayFilter = (key: 'skills' | 'interests' | 'achievements' | 'extracurricular', value: string) => {
    if (value && !filters[key].includes(value)) {
      updateFilter(key, [...filters[key], value]);
    }
  };

  const removeArrayFilter = (key: 'skills' | 'interests' | 'achievements' | 'extracurricular', value: string) => {
    updateFilter(key, filters[key].filter(item => item !== value));
  };

  const clearFilters = () => {
    setFilters({
      query: '',
      university: '',
      major: '',
      batch: '',
      graduationYear: '',
      skills: [],
      interests: [],
      achievements: [],
      extracurricular: [],
      minMatchScore: 0,
      hasGithub: false,
      hasLinkedin: false,
      verified: false,
      recentlyActive: false,
      matchingMode: 'similarity'
    });
  };

  const activeFiltersCount = Object.entries(filters).filter(([key, value]) => {
    if (key === 'query' || key === 'minMatchScore' || key === 'matchingMode') return false;
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === 'boolean') return value;
    return value && value !== '';
  }).length;

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Search className="h-5 w-5" />
          Advanced Search & Discovery
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Main Search */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Input
              placeholder="Search by name, skills, interests, or keywords..."
              value={filters.query}
              onChange={(e) => updateFilter('query', e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && performSearch()}
            />
            {searchSuggestions.length > 0 && filters.query === '' && (
              <div className="absolute top-full left-0 right-0 bg-background border rounded-md mt-1 p-2 z-10">
                <div className="text-sm text-muted-foreground mb-2">Recent searches:</div>
                <div className="flex flex-wrap gap-1">
                  {searchSuggestions.map((suggestion, index) => (
                    <Badge 
                      key={index}
                      variant="secondary" 
                      className="cursor-pointer"
                      onClick={() => updateFilter('query', suggestion)}
                    >
                      {suggestion}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
          <Button onClick={performSearch} disabled={isSearching}>
            {isSearching ? 'Searching...' : 'Search'}
          </Button>
        </div>

        {/* Matching Mode */}
        <div className="flex items-center gap-4">
          <Label>Discovery Mode:</Label>
          <Tabs value={filters.matchingMode} onValueChange={(value) => updateFilter('matchingMode', value as any)}>
            <TabsList>
              <TabsTrigger value="similarity" className="flex items-center gap-1">
                <Users className="h-4 w-4" />
                Similar
              </TabsTrigger>
              <TabsTrigger value="difference" className="flex items-center gap-1">
                <Zap className="h-4 w-4" />
                Different
              </TabsTrigger>
              <TabsTrigger value="mixed" className="flex items-center gap-1">
                <TrendingUp className="h-4 w-4" />
                Mixed
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* Quick Filters */}
        <div className="flex flex-wrap gap-2">
          <Button
            variant={showAdvanced ? "default" : "outline"}
            size="sm"
            onClick={() => setShowAdvanced(!showAdvanced)}
          >
            <Filter className="h-4 w-4 mr-2" />
            Advanced Filters
            {activeFiltersCount > 0 && (
              <Badge variant="secondary" className="ml-2">
                {activeFiltersCount}
              </Badge>
            )}
          </Button>
          
          <div className="flex items-center space-x-2">
            <Switch
              id="recent-active"
              checked={filters.recentlyActive}
              onCheckedChange={(checked) => updateFilter('recentlyActive', checked)}
            />
            <Label htmlFor="recent-active">Recently Active</Label>
          </div>
          
          <div className="flex items-center space-x-2">
            <Switch
              id="verified"
              checked={filters.verified}
              onCheckedChange={(checked) => updateFilter('verified', checked)}
            />
            <Label htmlFor="verified">Verified Only</Label>
          </div>

          {activeFiltersCount > 0 && (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              Clear All
            </Button>
          )}
        </div>

        {/* Advanced Filters */}
        {showAdvanced && (
          <div className="space-y-4 border-t pt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Academic Filters */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4" />
                  Academic
                </Label>
                <Select value={filters.university} onValueChange={(value) => updateFilter('university', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="University" />
                  </SelectTrigger>
                  <SelectContent>
                    {filterOptions.universities.map(uni => (
                      <SelectItem key={uni} value={uni}>{uni}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                
                <Select value={filters.major} onValueChange={(value) => updateFilter('major', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Major/Department" />
                  </SelectTrigger>
                  <SelectContent>
                    {filterOptions.majors.map(major => (
                      <SelectItem key={major} value={major}>{major}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                
                <Select value={filters.batch} onValueChange={(value) => updateFilter('batch', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Batch" />
                  </SelectTrigger>
                  <SelectContent>
                    {filterOptions.batches.map(batch => (
                      <SelectItem key={batch} value={batch}>{batch}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Skills & Interests */}
              <div className="space-y-2">
                <Label>Skills & Interests</Label>
                <Select onValueChange={(value) => addArrayFilter('skills', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Add Skill" />
                  </SelectTrigger>
                  <SelectContent>
                    {filterOptions.skills.map(skill => (
                      <SelectItem key={skill} value={skill}>{skill}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                
                <Select onValueChange={(value) => addArrayFilter('interests', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Add Interest" />
                  </SelectTrigger>
                  <SelectContent>
                    {filterOptions.interests.map(interest => (
                      <SelectItem key={interest} value={interest}>{interest}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Achievements & Activities */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Award className="h-4 w-4" />
                  Achievements
                </Label>
                <Select onValueChange={(value) => addArrayFilter('achievements', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Achievement Category" />
                  </SelectTrigger>
                  <SelectContent>
                    {filterOptions.achievements.map(category => (
                      <SelectItem key={category} value={category}>{category}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Selected Filters Display */}
            <div className="space-y-2">
              {['skills', 'interests', 'achievements', 'extracurricular'].map(key => (
                Array.isArray(filters[key as keyof SearchFilters]) && (filters[key as keyof SearchFilters] as string[]).length > 0 && (
                  <div key={key}>
                    <Label className="capitalize">{key}:</Label>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {(filters[key as keyof SearchFilters] as string[]).map(item => (
                        <Badge key={item} variant="secondary" className="flex items-center gap-1">
                          {item}
                          <X 
                            className="h-3 w-3 cursor-pointer" 
                            onClick={() => removeArrayFilter(key as any, item)}
                          />
                        </Badge>
                      ))}
                    </div>
                  </div>
                )
              ))}
            </div>

            {/* Social Links */}
            <div className="flex gap-4">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="github"
                  checked={filters.hasGithub}
                  onCheckedChange={(checked) => updateFilter('hasGithub', checked)}
                />
                <Label htmlFor="github">Has GitHub</Label>
              </div>
              
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="linkedin"
                  checked={filters.hasLinkedin}
                  onCheckedChange={(checked) => updateFilter('hasLinkedin', checked)}
                />
                <Label htmlFor="linkedin">Has LinkedIn</Label>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};