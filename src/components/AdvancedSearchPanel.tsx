import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Search, 
  Filter, 
  X, 
  Brain, 
  Zap, 
  Target,
  TrendingUp,
  Users,
  Sparkles,
  Settings,
  BarChart3,
  Eye,
  CheckCircle
} from 'lucide-react';
import { type AdvancedSearchOptions, type ScoredProfile } from '@/lib/advancedSearch';

interface AdvancedSearchPanelProps {
  filters: AdvancedSearchOptions;
  onFiltersChange: (filters: AdvancedSearchOptions) => void;
  onToggleAdvanced: (enabled: boolean) => void;
  isAdvanced: boolean;
  scoredProfiles: ScoredProfile[];
  universities: string[];
  majors: string[];
  batches: string[];
  availableSkills: string[];
  availableInterests: string[];
  className?: string;
}

export const AdvancedSearchPanel: React.FC<AdvancedSearchPanelProps> = ({
  filters,
  onFiltersChange,
  onToggleAdvanced,
  isAdvanced,
  scoredProfiles,
  universities,
  majors,
  batches,
  availableSkills,
  availableInterests,
  className = ""
}) => {
  const [skillInput, setSkillInput] = useState('');
  const [interestInput, setInterestInput] = useState('');
  const [showAnalytics, setShowAnalytics] = useState(false);

  const updateFilter = (key: keyof AdvancedSearchOptions, value: any) => {
    onFiltersChange({ ...filters, [key]: value });
  };

  const addSkill = (skill: string) => {
    if (skill && !filters.skills.includes(skill)) {
      updateFilter('skills', [...filters.skills, skill]);
    }
    setSkillInput('');
  };

  const removeSkill = (skill: string) => {
    updateFilter('skills', filters.skills.filter(s => s !== skill));
  };

  const addInterest = (interest: string) => {
    if (interest && !filters.interests.includes(interest)) {
      updateFilter('interests', [...filters.interests, interest]);
    }
    setInterestInput('');
  };

  const removeInterest = (interest: string) => {
    updateFilter('interests', filters.interests.filter(i => i !== interest));
  };

  const clearAllFilters = () => {
    onFiltersChange({
      query: '',
      skills: [],
      interests: [],
      university: '',
      major: '',
      batch: '',
      gender: 'any_gender',
      minMatchScore: 0,
      fuzzyThreshold: 0.7,
      semanticSearch: true,
      useCollaborativeFiltering: true,
      personalizedRanking: true
    });
  };

  const getActiveFilterCount = () => {
    let count = 0;
    if (filters.query) count++;
    if (filters.skills.length > 0) count++;
    if (filters.interests.length > 0) count++;
    if (filters.university) count++;
    if (filters.major) count++;
    if (filters.batch) count++;
    if (filters.minMatchScore > 0) count++;
    return count;
  };

  const getAverageScore = () => {
    if (scoredProfiles.length === 0) return 0;
    return Math.round(
      scoredProfiles.reduce((sum, profile) => sum + profile.relevanceScore, 0) / scoredProfiles.length
    );
  };

  const getScoreDistribution = () => {
    const distribution = { excellent: 0, good: 0, fair: 0, poor: 0 };
    scoredProfiles.forEach(profile => {
      if (profile.relevanceScore >= 80) distribution.excellent++;
      else if (profile.relevanceScore >= 60) distribution.good++;
      else if (profile.relevanceScore >= 40) distribution.fair++;
      else distribution.poor++;
    });
    return distribution;
  };

  return (
    <Card className={`w-full ${className}`}>
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2">
              {isAdvanced ? (
                <Brain className="h-5 w-5 text-primary" />
              ) : (
                <Search className="h-5 w-5 text-primary" />
              )}
              {isAdvanced ? 'AI-Powered Search' : 'Basic Search'}
              {isAdvanced && <Badge variant="secondary" className="text-xs">BETA</Badge>}
            </CardTitle>
            <CardDescription>
              {isAdvanced 
                ? 'Advanced semantic search with ML scoring and collaborative filtering'
                : 'Simple keyword and filter-based search'
              }
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowAnalytics(!showAnalytics)}
              className="text-xs"
            >
              <BarChart3 className="h-4 w-4 mr-1" />
              Analytics
            </Button>
            <div className="flex items-center gap-2">
              <Label htmlFor="advanced-toggle" className="text-sm">AI Mode</Label>
              <Switch
                id="advanced-toggle"
                checked={isAdvanced}
                onCheckedChange={onToggleAdvanced}
              />
            </div>
          </div>
        </div>
        
        {getActiveFilterCount() > 0 && (
          <div className="flex items-center justify-between pt-2">
            <Badge variant="outline" className="text-xs">
              {getActiveFilterCount()} active filter{getActiveFilterCount() !== 1 ? 's' : ''}
            </Badge>
            <Button variant="ghost" size="sm" onClick={clearAllFilters} className="text-xs h-6">
              <X className="h-3 w-3 mr-1" />
              Clear all
            </Button>
          </div>
        )}
      </CardHeader>
      
      <CardContent className="space-y-6">
        <Tabs defaultValue="search" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="search" className="text-xs">Search</TabsTrigger>
            <TabsTrigger value="filters" className="text-xs">Filters</TabsTrigger>
            {isAdvanced && <TabsTrigger value="advanced" className="text-xs">AI Settings</TabsTrigger>}
          </TabsList>
          
          <TabsContent value="search" className="space-y-4">
            {/* Main Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={isAdvanced 
                  ? "Search with AI understanding (try 'ML engineer' or 'startup founder')" 
                  : "Search by name, skills, or interests..."
                }
                value={filters.query}
                onChange={(e) => updateFilter('query', e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Skills */}
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Target className="h-4 w-4" />
                Skills {isAdvanced && <Badge variant="outline" className="text-xs">Fuzzy Match</Badge>}
              </Label>
              <div className="flex gap-2">
                <Input
                  placeholder="Add skill (e.g., React, Python, Design)"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && skillInput.trim()) {
                      addSkill(skillInput.trim());
                    }
                  }}
                />
                <Button 
                  size="sm" 
                  onClick={() => addSkill(skillInput.trim())}
                  disabled={!skillInput.trim()}
                >
                  Add
                </Button>
              </div>
              {filters.skills.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {filters.skills.map(skill => (
                    <Badge key={skill} variant="secondary" className="text-xs">
                      {skill}
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-auto p-0 ml-2"
                        onClick={() => removeSkill(skill)}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </Badge>
                  ))}
                </div>
              )}
              {isAdvanced && availableSkills.length > 0 && (
                <div className="text-xs text-muted-foreground">
                  Suggestions: {availableSkills.slice(0, 5).map((skill, i) => (
                    <button
                      key={skill}
                      className="text-primary hover:underline mr-2"
                      onClick={() => addSkill(skill)}
                    >
                      {skill}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Interests */}
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Sparkles className="h-4 w-4" />
                Interests {isAdvanced && <Badge variant="outline" className="text-xs">Semantic</Badge>}
              </Label>
              <div className="flex gap-2">
                <Input
                  placeholder="Add interest (e.g., Photography, Startup, Music)"
                  value={interestInput}
                  onChange={(e) => setInterestInput(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && interestInput.trim()) {
                      addInterest(interestInput.trim());
                    }
                  }}
                />
                <Button 
                  size="sm" 
                  onClick={() => addInterest(interestInput.trim())}
                  disabled={!interestInput.trim()}
                >
                  Add
                </Button>
              </div>
              {filters.interests.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {filters.interests.map(interest => (
                    <Badge key={interest} variant="secondary" className="text-xs">
                      {interest}
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-auto p-0 ml-2"
                        onClick={() => removeInterest(interest)}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>
          
          <TabsContent value="filters" className="space-y-4">
            {/* Basic Filters */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label>University</Label>
                <Select 
                  value={filters.university} 
                  onValueChange={(value) => updateFilter('university', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Any university" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="any_university">Any university</SelectItem>
                    {universities.map(uni => (
                      <SelectItem key={uni} value={uni}>{uni}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Major</Label>
                <Select 
                  value={filters.major} 
                  onValueChange={(value) => updateFilter('major', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Any major" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="any_major">Any major</SelectItem>
                    {majors.map(major => (
                      <SelectItem key={major} value={major}>{major}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Batch</Label>
                <Select 
                  value={filters.batch} 
                  onValueChange={(value) => updateFilter('batch', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Any batch" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="any_batch">Any batch</SelectItem>
                    {batches.map(batch => (
                      <SelectItem key={batch} value={batch}>{batch}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Match Score Filter */}
            <div className="space-y-2">
              <Label className="flex items-center justify-between">
                <span>Minimum Match Score</span>
                <Badge variant="outline">{filters.minMatchScore}%</Badge>
              </Label>
              <Slider
                value={[filters.minMatchScore]}
                onValueChange={(value) => updateFilter('minMatchScore', value[0])}
                max={100}
                step={5}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Any match</span>
                <span>Perfect match</span>
              </div>
            </div>
          </TabsContent>
          
          {isAdvanced && (
            <TabsContent value="advanced" className="space-y-4">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <Zap className="h-4 w-4" />
                      Fuzzy Matching Sensitivity
                    </span>
                    <Badge variant="outline">{Math.round(filters.fuzzyThreshold * 100)}%</Badge>
                  </Label>
                  <Slider
                    value={[filters.fuzzyThreshold]}
                    onValueChange={(value) => updateFilter('fuzzyThreshold', value[0])}
                    min={0.1}
                    max={1}
                    step={0.1}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Strict</span>
                    <span>Loose</span>
                  </div>
                </div>

                <Separator />

                <div className="space-y-3">
                  <Label className="text-sm font-medium">AI Features</Label>
                  
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <Label className="text-sm">Semantic Search</Label>
                      <p className="text-xs text-muted-foreground">
                        Understand meaning behind words (e.g., "ML" = "Machine Learning")
                      </p>
                    </div>
                    <Switch
                      checked={filters.semanticSearch}
                      onCheckedChange={(value) => updateFilter('semanticSearch', value)}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <Label className="text-sm">Collaborative Filtering</Label>
                      <p className="text-xs text-muted-foreground">
                        Show people similar users connected with
                      </p>
                    </div>
                    <Switch
                      checked={filters.useCollaborativeFiltering}
                      onCheckedChange={(value) => updateFilter('useCollaborativeFiltering', value)}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <Label className="text-sm">Personalized Ranking</Label>
                      <p className="text-xs text-muted-foreground">
                        Learn from your behavior to improve results
                      </p>
                    </div>
                    <Switch
                      checked={filters.personalizedRanking}
                      onCheckedChange={(value) => updateFilter('personalizedRanking', value)}
                    />
                  </div>
                </div>
              </div>
            </TabsContent>
          )}
        </Tabs>

        {/* Analytics Panel */}
        {showAnalytics && isAdvanced && scoredProfiles.length > 0 && (
          <Card className="border-primary/20 bg-primary/10">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <BarChart3 className="h-4 w-4" />
                Search Analytics
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <Label className="text-xs text-muted-foreground">Results Found</Label>
                  <p className="font-semibold">{scoredProfiles.length}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Avg. Score</Label>
                  <p className="font-semibold">{getAverageScore()}%</p>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label className="text-xs text-muted-foreground">Score Distribution</Label>
                {(() => {
                  const dist = getScoreDistribution();
                  const total = scoredProfiles.length;
                  return (
                    <div className="space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span>Excellent (80%+)</span>
                        <span>{dist.excellent} ({Math.round(dist.excellent/total*100)}%)</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Good (60-79%)</span>
                        <span>{dist.good} ({Math.round(dist.good/total*100)}%)</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Fair (40-59%)</span>
                        <span>{dist.fair} ({Math.round(dist.fair/total*100)}%)</span>
                      </div>
                                              <div className="flex justify-between">
                          <span>Poor (&lt;40%)</span>
                          <span>{dist.poor} ({Math.round(dist.poor/total*100)}%)</span>
                        </div>
                    </div>
                  );
                })()}
              </div>
            </CardContent>
          </Card>
        )}
      </CardContent>
    </Card>
  );
};