import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { 
  Filter, 
  X, 
  Search,
  Users,
  MapPin,
  BookOpen,
  Code,
  Lightbulb,
  Heart,
  Star
} from 'lucide-react';

interface FilterState {
  query: string;
  university: string;
  major: string;
  batch: string;
  skills: string[];
  interests: string[];
  matchType: string;
  minMatchScore: number;
  status: string;
  hasGithub: boolean;
  hasLinkedin: boolean;
  verified: boolean;
  fuzzyThreshold: number;
  semanticSearch: boolean;
  useCollaborativeFiltering: boolean;
  personalizedRanking: boolean;
}

interface AdvancedFiltersProps {
  filters: FilterState;
  onFiltersChange: (filters: FilterState) => void;
  universities: string[];
  majors: string[];
  batches: string[];
  availableSkills: string[];
  availableInterests: string[];
  className?: string;
}

export const AdvancedFilters = ({
  filters,
  onFiltersChange,
  universities,
  majors,
  batches,
  availableSkills,
  availableInterests,
  className = ""
}: AdvancedFiltersProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [skillInput, setSkillInput] = useState('');
  const [interestInput, setInterestInput] = useState('');

  const updateFilter = (key: keyof FilterState, value: any) => {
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
      university: 'any_university',
      major: 'any_major',
      batch: 'any_batch',
      skills: [],
      interests: [],
      matchType: 'all',
      minMatchScore: 0,
      status: 'all',
      hasGithub: false,
      hasLinkedin: false,
      verified: false,
      fuzzyThreshold: 0.7,
      semanticSearch: true,
      useCollaborativeFiltering: true,
      personalizedRanking: true
    });
  };

  const getActiveFilterCount = () => {
    let count = 0;
    if (filters.query) count++;
    if (filters.university && filters.university !== 'any_university') count++;
    if (filters.major && filters.major !== 'any_major') count++;
    if (filters.batch && filters.batch !== 'any_batch') count++;
    if (filters.skills.length > 0) count++;
    if (filters.interests.length > 0) count++;
    if (filters.matchType && filters.matchType !== 'all') count++;
    if (filters.minMatchScore > 0) count++;
    if (filters.status && filters.status !== 'all') count++;
    if (filters.hasGithub) count++;
    if (filters.hasLinkedin) count++;
    if (filters.verified) count++;
    if (filters.fuzzyThreshold !== 0.7) count++;
    if (!filters.semanticSearch) count++;
    if (!filters.useCollaborativeFiltering) count++;
    if (!filters.personalizedRanking) count++;
    return count;
  };

  const activeFilterCount = getActiveFilterCount();

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filters
            {activeFilterCount > 0 && (
              <Badge variant="secondary" className="ml-2">
                {activeFilterCount}
              </Badge>
            )}
          </CardTitle>
          <div className="flex items-center gap-2">
            {activeFilterCount > 0 && (
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={clearAllFilters}
                className="text-xs"
              >
                Clear All
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsExpanded(!isExpanded)}
            >
              {isExpanded ? 'Less' : 'More'}
            </Button>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name, skills, or interests..."
            value={filters.query}
            onChange={(e) => updateFilter('query', e.target.value)}
            className="pl-10 placeholder:text-muted-foreground"
          />
        </div>

        {/* Basic Filters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <Label className="text-foreground">College</Label>
            <Select 
              value={filters.university} 
              onValueChange={(value) => updateFilter('university', value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Any college" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="any_university">Any college</SelectItem>
                {universities.map(uni => (
                  <SelectItem key={uni} value={uni}>{uni}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-foreground">Major</Label>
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
            <Label className="text-foreground">Batch</Label>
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

        {/* Expanded Filters */}
        {isExpanded && (
          <div className="space-y-4 border-t pt-4">

            {/* Skills */}
            <div>
              <Label className="text-foreground">Skills</Label>
              <div className="space-y-2">
                <div className="flex gap-2">
                  <Input
                    placeholder="Add skill..."
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addSkill(skillInput);
                      }
                    }}
                    className="placeholder:text-muted-foreground"
                  />
                  <Button 
                    type="button" 
                    size="sm" 
                    onClick={() => addSkill(skillInput)}
                    disabled={!skillInput}
                  >
                    Add
                  </Button>
                </div>
                {filters.skills.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {filters.skills.map(skill => (
                      <Badge key={skill} variant="secondary" className="gap-1">
                        <Code className="h-3 w-3" />
                        {skill}
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => removeSkill(skill)}
                          className="h-auto p-0 ml-1"
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Interests */}
            <div>
              <Label className="text-foreground">Interests</Label>
              <div className="space-y-2">
                <div className="flex gap-2">
                  <Input
                    placeholder="Add interest..."
                    value={interestInput}
                    onChange={(e) => setInterestInput(e.target.value)}
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addInterest(interestInput);
                      }
                    }}
                    className="placeholder:text-muted-foreground"
                  />
                  <Button 
                    type="button" 
                    size="sm" 
                    onClick={() => addInterest(interestInput)}
                    disabled={!interestInput}
                  >
                    Add
                  </Button>
                </div>
                {filters.interests.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {filters.interests.map(interest => (
                      <Badge key={interest} variant="secondary" className="gap-1">
                        <Lightbulb className="h-3 w-3" />
                        {interest}
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => removeInterest(interest)}
                          className="h-auto p-0 ml-1"
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Match Score Filter */}
            <div>
              <Label className="text-foreground">Minimum Match Score: {filters.minMatchScore}%</Label>
              <Slider
                value={[filters.minMatchScore]}
                onValueChange={(value) => updateFilter('minMatchScore', value[0])}
                max={100}
                min={0}
                step={5}
                className="mt-2"
              />
            </div>

            {/* Fuzzy Threshold */}
            <div>
              <Label className="text-foreground">Fuzzy Match Threshold: {filters.fuzzyThreshold}</Label>
              <Slider
                value={[filters.fuzzyThreshold]}
                onValueChange={(value) => updateFilter('fuzzyThreshold', value[0])}
                max={1}
                min={0.1}
                step={0.1}
                className="mt-2"
              />
            </div>

            {/* Advanced Search Options */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="flex items-center gap-2 text-foreground">
                  <Search className="h-4 w-4" />
                  Semantic Search
                </Label>
                <Switch
                  checked={filters.semanticSearch}
                  onCheckedChange={(checked) => updateFilter('semanticSearch', checked)}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <Label className="flex items-center gap-2 text-foreground">
                  <Users className="h-4 w-4" />
                  Collaborative Filtering
                </Label>
                <Switch
                  checked={filters.useCollaborativeFiltering}
                  onCheckedChange={(checked) => updateFilter('useCollaborativeFiltering', checked)}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <Label className="flex items-center gap-2 text-foreground">
                  <Star className="h-4 w-4" />
                  Personalized Ranking
                </Label>
                <Switch
                  checked={filters.personalizedRanking}
                  onCheckedChange={(checked) => updateFilter('personalizedRanking', checked)}
                />
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};