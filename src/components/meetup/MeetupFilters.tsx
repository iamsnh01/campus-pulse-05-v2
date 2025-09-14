import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { Filter, Users, GraduationCap, Building2, X } from 'lucide-react';

interface MeetupFiltersProps {
  filters: {
    department?: string[];
    yearOfStudy?: number[];
    college?: string;
    sameCollege?: boolean;
  };
  onFiltersChange: (filters: any) => void;
  userProfile: {
    college_name: string;
    department: string;
    year_of_study: number;
  };
}

const departments = [
  'Computer Science',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Civil Engineering',
  'Chemical Engineering',
  'Information Technology',
  'Electronics & Communication',
  'Biotechnology',
  'Mathematics',
  'Physics',
  'Chemistry',
  'Business Administration',
  'Economics',
  'Psychology',
  'English',
  'Other'
];

const years = [1, 2, 3, 4, 5]; // Graduate years

export const MeetupFilters = ({ filters, onFiltersChange, userProfile }: MeetupFiltersProps) => {
  const [isOpen, setIsOpen] = useState(false);

  const toggleDepartment = (dept: string) => {
    const current = filters.department || [];
    const updated = current.includes(dept)
      ? current.filter(d => d !== dept)
      : [...current, dept];
    onFiltersChange({ ...filters, department: updated });
  };

  const toggleYear = (year: number) => {
    const current = filters.yearOfStudy || [];
    const updated = current.includes(year)
      ? current.filter(y => y !== year)
      : [...current, year];
    onFiltersChange({ ...filters, yearOfStudy: updated });
  };

  const clearAllFilters = () => {
    onFiltersChange({});
  };

  const activeFilterCount = 
    (filters.department?.length || 0) + 
    (filters.yearOfStudy?.length || 0) + 
    (filters.sameCollege ? 1 : 0);

  if (!isOpen) {
    return (
      <Button
        variant="outline"
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2"
      >
        <Filter className="h-4 w-4" />
        Filters
        {activeFilterCount > 0 && (
          <Badge variant="secondary" className="ml-1">
            {activeFilterCount}
          </Badge>
        )}
      </Button>
    );
  }

  return (
    <Card className="w-full">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="flex items-center gap-2">
          <Filter className="h-5 w-5" />
          Filter Matches
        </CardTitle>
        <div className="flex items-center gap-2">
          {activeFilterCount > 0 && (
            <Button variant="ghost" size="sm" onClick={clearAllFilters}>
              Clear All
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsOpen(false)}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* College Filter */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-muted-foreground" />
            <h3 className="font-medium">College</h3>
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox
              id="sameCollege"
              checked={filters.sameCollege || false}
              onCheckedChange={(checked) =>
                onFiltersChange({ ...filters, sameCollege: checked })
              }
            />
            <label htmlFor="sameCollege" className="text-sm">
              Only from my college ({userProfile.college_name})
            </label>
          </div>
        </div>

        <Separator />

        {/* Department Filter */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-4 w-4 text-muted-foreground" />
            <h3 className="font-medium">Department/Branch</h3>
          </div>
          
          {/* Quick select for same department */}
          <div className="flex items-center space-x-2">
            <Checkbox
              id="sameDept"
              checked={filters.department?.includes(userProfile.department) || false}
              onCheckedChange={(checked) => {
                if (checked) {
                  toggleDepartment(userProfile.department);
                } else {
                  const updated = (filters.department || []).filter(d => d !== userProfile.department);
                  onFiltersChange({ ...filters, department: updated });
                }
              }}
            />
            <label htmlFor="sameDept" className="text-sm">
              Same as mine ({userProfile.department})
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {departments.map((dept) => (
              <div key={dept} className="flex items-center space-x-2">
                <Checkbox
                  id={dept}
                  checked={filters.department?.includes(dept) || false}
                  onCheckedChange={() => toggleDepartment(dept)}
                />
                <label htmlFor={dept} className="text-sm">
                  {dept}
                </label>
              </div>
            ))}
          </div>
        </div>

        <Separator />

        {/* Year Filter */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-muted-foreground" />
            <h3 className="font-medium">Year of Study</h3>
          </div>
          
          {/* Quick select for same year */}
          <div className="flex items-center space-x-2">
            <Checkbox
              id="sameYear"
              checked={filters.yearOfStudy?.includes(userProfile.year_of_study) || false}
              onCheckedChange={(checked) => {
                if (checked) {
                  toggleYear(userProfile.year_of_study);
                } else {
                  const updated = (filters.yearOfStudy || []).filter(y => y !== userProfile.year_of_study);
                  onFiltersChange({ ...filters, yearOfStudy: updated });
                }
              }}
            />
            <label htmlFor="sameYear" className="text-sm">
              Same year ({userProfile.year_of_study})
            </label>
          </div>

          <div className="flex flex-wrap gap-2">
            {years.map((year) => (
              <div key={year} className="flex items-center space-x-2">
                <Checkbox
                  id={`year-${year}`}
                  checked={filters.yearOfStudy?.includes(year) || false}
                  onCheckedChange={() => toggleYear(year)}
                />
                <label htmlFor={`year-${year}`} className="text-sm">
                  Year {year}
                </label>
              </div>
            ))}
          </div>
        </div>

        {/* Applied Filters Summary */}
        {activeFilterCount > 0 && (
          <>
            <Separator />
            <div className="space-y-2">
              <h4 className="font-medium text-sm">Active Filters:</h4>
              <div className="flex flex-wrap gap-2">
                {filters.sameCollege && (
                  <Badge variant="secondary">Same College</Badge>
                )}
                {filters.department?.map(dept => (
                  <Badge key={dept} variant="secondary" className="flex items-center gap-1">
                    {dept}
                    <X 
                      className="h-3 w-3 cursor-pointer" 
                      onClick={() => toggleDepartment(dept)}
                    />
                  </Badge>
                ))}
                {filters.yearOfStudy?.map(year => (
                  <Badge key={year} variant="secondary" className="flex items-center gap-1">
                    Year {year}
                    <X 
                      className="h-3 w-3 cursor-pointer" 
                      onClick={() => toggleYear(year)}
                    />
                  </Badge>
                ))}
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};