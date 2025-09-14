import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Search, 
  X, 
  Filter,
  Sparkles,
  Zap,
  Target,
  TrendingUp,
  Users,
  ChevronDown,
  Plus,
  Minus,
  Settings,
  Sliders
} from 'lucide-react';
import { type AdvancedSearchOptions } from '@/lib/advancedSearch';

interface ModernSearchInterfaceProps {
  filters: AdvancedSearchOptions;
  onFiltersChange: (filters: AdvancedSearchOptions) => void;
  universities: string[];
  majors: string[];
  batches: string[];
  availableSkills: string[];
  availableInterests: string[];
  resultCount: number;
  isLoading?: boolean;
}

export const ModernSearchInterface: React.FC<ModernSearchInterfaceProps> = ({
  filters,
  onFiltersChange,
  universities,
  majors,
  batches,
  availableSkills,
  availableInterests,
  resultCount,
  isLoading = false
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [showSkillSuggestions, setShowSkillSuggestions] = useState(false);
  const [showInterestSuggestions, setShowInterestSuggestions] = useState(false);
  const [skillInput, setSkillInput] = useState('');
  const [interestInput, setInterestInput] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);

  const updateFilter = (key: keyof AdvancedSearchOptions, value: any) => {
    console.log(`🔧 ModernSearchInterface: Updating filter ${key} to:`, value);
    if (key === 'query') {
      console.log(`🔍 Search query updated to: "${value}"`);
    }
    onFiltersChange({ ...filters, [key]: value });
  };

  // Smart suggestions based on user input
  const getSkillSuggestions = (input: string) => {
    if (!input.trim()) return availableSkills.slice(0, 8);
    return availableSkills
      .filter(skill => 
        skill.toLowerCase().includes(input.toLowerCase()) &&
        !filters.skills.includes(skill)
      )
      .slice(0, 5);
  };

  const getInterestSuggestions = (input: string) => {
    if (!input.trim()) return availableInterests.slice(0, 8);
    return availableInterests
      .filter(interest => 
        interest.toLowerCase().includes(input.toLowerCase()) &&
        !filters.interests.includes(interest)
      )
      .slice(0, 5);
  };

  const addSkill = (skill: string) => {
    if (!filters.skills.includes(skill)) {
      updateFilter('skills', [...filters.skills, skill]);
    }
    setSkillInput('');
    setShowSkillSuggestions(false);
  };

  const removeSkill = (skill: string) => {
    updateFilter('skills', filters.skills.filter(s => s !== skill));
  };

  const addInterest = (interest: string) => {
    if (!filters.interests.includes(interest)) {
      updateFilter('interests', [...filters.interests, interest]);
    }
    setInterestInput('');
    setShowInterestSuggestions(false);
  };

  const removeInterest = (interest: string) => {
    updateFilter('interests', filters.interests.filter(i => i !== interest));
  };

  const clearAllFilters = () => {
    onFiltersChange({
      query: '',
      skills: [],
      interests: [],
      university: 'any_university',
      major: 'any_major',
      batch: 'any_batch',
      gender: 'any_gender',
      minMatchScore: 0,
      fuzzyThreshold: 0.7,
      semanticSearch: true,
      useCollaborativeFiltering: true,
      personalizedRanking: true
    });
    setIsExpanded(false);
  };

  const hasActiveFilters = () => {
    return filters.query.length > 0 ||
           filters.skills.length > 0 ||
           filters.interests.length > 0 ||
           filters.university !== 'any_university' ||
           filters.major !== 'any_major' ||
           filters.batch !== 'any_batch' ||
           filters.gender !== 'any_gender' ||
           filters.minMatchScore > 0;
  };

  const getFilterCount = () => {
    let count = 0;
    if (filters.query) count++;
    if (filters.skills.length > 0) count++;
    if (filters.interests.length > 0) count++;
    if (filters.university !== 'any_university') count++;
    if (filters.major !== 'any_major') count++;
    if (filters.batch !== 'any_batch') count++;
    if (filters.gender !== 'any_gender') count++;
    if (filters.minMatchScore > 0) count++;
    return count;
  };

  return (
    <div className="space-y-4">
      {/* Main Search Bar - Modern Design */}
      <Card className="border border-primary/20 shadow-lg bg-gradient-to-br from-background to-primary/5">
        <CardContent className="p-4">
          <div className="relative">
            <Search className={`absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 transition-colors ${
              filters.query ? 'text-primary' : 'text-muted-foreground'
            }`} />
            <Input
              ref={searchRef}
              placeholder="Search students... ✨"
              value={filters.query}
              onChange={(e) => updateFilter('query', e.target.value)}
              className="pl-12 pr-20 h-12 text-base border-0 focus:ring-2 focus:ring-primary bg-background/50 backdrop-blur-sm placeholder:text-muted-foreground"
            />
            {filters.query && (
              <Button
                variant="ghost"
                size="sm"
                className="absolute right-16 top-1/2 transform -translate-y-1/2 h-8 w-8 p-0 hover:bg-primary/10"
                onClick={() => updateFilter('query', '')}
              >
                <X className="h-4 w-4" />
              </Button>
            )}
            <Button
              variant={isExpanded ? 'default' : 'outline'}
              size="sm"
              className={`absolute right-2 top-1/2 transform -translate-y-1/2 h-8 px-3 transition-all ${
                isExpanded ? 'bg-primary hover:bg-primary/90 text-primary-foreground' : 'hover:bg-primary/10'
              }`}
              onClick={() => setIsExpanded(!isExpanded)}
            >
              <Sliders className="h-4 w-4 mr-1" />
              {getFilterCount() > 0 && (
                <Badge variant="secondary" className="ml-1 h-4 text-xs bg-background text-primary">
                  {getFilterCount()}
                </Badge>
              )}
            </Button>
          </div>

          {/* Results Count - Clean Design */}
          <div className="flex items-center justify-between mt-3 text-sm">
            <div className="flex items-center space-x-2">
              <Users className="h-4 w-4 text-primary" />
              <span className={`font-medium ${resultCount > 0 ? 'text-primary' : 'text-muted-foreground'}`}>
                {isLoading ? 'Searching...' : `${resultCount} found`}
              </span>
              {resultCount > 0 && (
                <Sparkles className="h-4 w-4 text-yellow-500 animate-pulse" />
              )}
            </div>
            {hasActiveFilters() && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearAllFilters}
                className="text-xs text-primary hover:text-primary/80 hover:bg-primary/10"
              >
                Clear all
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Expanded Filters - Clean Mobile Design */}
      {isExpanded && (
        <Card className="border border-primary/20 shadow-xl bg-gradient-to-br from-background to-primary/5">
          <CardContent className="p-4 space-y-5">
            
            {/* Skills Section - Clean Design */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Target className="h-4 w-4 text-primary" />
                  <span className="font-medium text-sm">Skills</span>
                  {filters.skills.length > 0 && (
                    <Badge className="bg-primary/10 text-primary text-xs h-5">
                      {filters.skills.length}
                    </Badge>
                  )}
                </div>
              </div>

              <div className="relative">
                <Input
                  placeholder="Add skills (React, Python, Design...)"
                  value={skillInput}
                  onChange={(e) => {
                    setSkillInput(e.target.value);
                    setShowSkillSuggestions(true);
                  }}
                  onFocus={() => setShowSkillSuggestions(true)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && skillInput.trim()) {
                      addSkill(skillInput.trim());
                    }
                  }}
                  className="pr-10 h-10"
                />
                <Plus 
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground cursor-pointer hover:text-primary"
                  onClick={() => skillInput.trim() && addSkill(skillInput.trim())}
                />
              </div>

              {/* Skill Suggestions */}
              {showSkillSuggestions && (
                <div className="flex flex-wrap gap-2 max-h-16 overflow-y-auto">
                  {getSkillSuggestions(skillInput).map(skill => (
                    <Badge
                      key={skill}
                      variant="outline"
                      className="cursor-pointer hover:bg-primary/10 hover:border-primary transition-colors text-xs"
                      onClick={() => addSkill(skill)}
                    >
                      <Plus className="h-3 w-3 mr-1" />
                      {skill}
                    </Badge>
                  ))}
                </div>
              )}

              {/* Selected Skills */}
              {filters.skills.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {filters.skills.map(skill => (
                    <Badge
                      key={skill}
                      className="bg-primary hover:bg-primary/90 text-primary-foreground cursor-pointer text-xs"
                      onClick={() => removeSkill(skill)}
                    >
                      {skill}
                      <X className="h-3 w-3 ml-1" />
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            {/* Interests Section */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  <span className="font-medium text-sm">Interests</span>
                  {filters.interests.length > 0 && (
                    <Badge className="bg-primary/10 text-primary text-xs h-5">
                      {filters.interests.length}
                    </Badge>
                  )}
                </div>
              </div>

              <div className="relative">
                <Input
                  placeholder="Add interests (Photography, Music, Startup...)"
                  value={interestInput}
                  onChange={(e) => {
                    setInterestInput(e.target.value);
                    setShowInterestSuggestions(true);
                  }}
                  onFocus={() => setShowInterestSuggestions(true)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && interestInput.trim()) {
                      addInterest(interestInput.trim());
                    }
                  }}
                  className="pr-10 h-10"
                />
                <Plus 
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground cursor-pointer hover:text-primary"
                  onClick={() => interestInput.trim() && addInterest(interestInput.trim())}
                />
              </div>

              {/* Interest Suggestions */}
              {showInterestSuggestions && (
                <div className="flex flex-wrap gap-2 max-h-16 overflow-y-auto">
                  {getInterestSuggestions(interestInput).map(interest => (
                    <Badge
                      key={interest}
                      variant="outline"
                      className="cursor-pointer hover:bg-primary/10 hover:border-primary transition-colors text-xs"
                      onClick={() => addInterest(interest)}
                    >
                      <Plus className="h-3 w-3 mr-1" />
                      {interest}
                    </Badge>
                  ))}
                </div>
              )}

              {/* Selected Interests */}
              {filters.interests.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {filters.interests.map(interest => (
                    <Badge
                      key={interest}
                      className="bg-primary hover:bg-primary/90 text-primary-foreground cursor-pointer text-xs"
                      onClick={() => removeInterest(interest)}
                    >
                      {interest}
                      <X className="h-3 w-3 ml-1" />
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            {/* Demographics Filters - Mobile Optimized */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-2">
                <span className="text-sm font-medium">University</span>
                <Select value={filters.university} onValueChange={(value) => updateFilter('university', value)}>
                  <SelectTrigger className="w-full h-10">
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

              <div className="space-y-2">
                <span className="text-sm font-medium">Major</span>
                <Select value={filters.major} onValueChange={(value) => updateFilter('major', value)}>
                  <SelectTrigger className="w-full h-10">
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

              <div className="space-y-2">
                <span className="text-sm font-medium">Batch</span>
                <Select value={filters.batch} onValueChange={(value) => updateFilter('batch', value)}>
                  <SelectTrigger className="w-full h-10">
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

              <div className="space-y-2">
                <span className="text-sm font-medium">Gender</span>
                <Select value={filters.gender} onValueChange={(value) => updateFilter('gender', value)}>
                  <SelectTrigger className="w-full h-10">
                    <SelectValue placeholder="Any gender" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="any_gender">Any gender</SelectItem>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                    <SelectItem value="prefer_not_to_say">Prefer not to say</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Match Score Slider - Clean Design */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-medium text-sm">Match Score</span>
                <Badge variant="outline" className="bg-primary/10 text-primary text-xs">
                  {filters.minMatchScore}%
                </Badge>
              </div>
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

            {/* AI Features - Simplified */}
            <div className="bg-primary/5 rounded-lg p-4 space-y-3">
              <div className="flex items-center space-x-2">
                <Zap className="h-4 w-4 text-primary" />
                <span className="font-medium text-sm text-primary">AI Features</span>
              </div>
              
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-sm font-medium">Smart Search</span>
                    <p className="text-xs text-muted-foreground">Context-aware matching</p>
                  </div>
                  <Switch
                    checked={filters.semanticSearch}
                    onCheckedChange={(value) => updateFilter('semanticSearch', value)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-sm font-medium">Personalized</span>
                    <p className="text-xs text-muted-foreground">Learn from preferences</p>
                  </div>
                  <Switch
                    checked={filters.personalizedRanking}
                    onCheckedChange={(value) => updateFilter('personalizedRanking', value)}
                  />
                </div>
              </div>
            </div>

          </CardContent>
        </Card>
      )}
    </div>
  );
};