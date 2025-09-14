import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { createClient } from '@supabase/supabase-js';

// Create admin client with service role key for admin operations
const SUPABASE_URL = "https://lldlumlmvfpalcliubvr.supabase.co";
const SUPABASE_SERVICE_ROLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8";

const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
import { Plus, Edit, Trash2, Building2, GraduationCap } from 'lucide-react';

interface College {
  id: string;
  name: string;
  short_name?: string;
  location?: string;
  type: string;
  branch_count: number;
  branches: Array<{
    id: string;
    name: string;
    short_name?: string;
    degree_type: string;
    duration_years: number;
  }>;
}

interface Branch {
  id: string;
  name: string;
  short_name?: string;
  degree_type: string;
  duration_years: number;
}

export const AdminCollegeManagement = () => {
  const [colleges, setColleges] = useState<College[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCollege, setSelectedCollege] = useState<string>('');
  const [isAddingCollege, setIsAddingCollege] = useState(false);
  const [isAddingBranch, setIsAddingBranch] = useState(false);
  const [editingCollege, setEditingCollege] = useState<College | null>(null);
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);
  
  // Form states
  const [collegeForm, setCollegeForm] = useState({
    name: '',
    short_name: '',
    location: '',
    type: 'college'
  });
  
  const [branchForm, setBranchForm] = useState({
    name: '',
    short_name: '',
    degree_type: 'bachelor',
    duration_years: 4
  });

  const { toast } = useToast();

  useEffect(() => {
    fetchColleges();
  }, []);

  const fetchColleges = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('colleges')
        .select('*')
        .eq('is_active', true)
        .order('name');
      
      if (error) {
        console.error('Error fetching colleges:', error);
        toast({
          title: "Error",
          description: "Failed to fetch colleges",
          variant: "destructive",
        });
        return;
      }
      
      // Transform data to match expected format
      const transformedColleges = (data || []).map(college => ({
        id: college.id,
        name: college.name,
        short_name: college.name.split(' ').map(word => word[0]).join(''),
        location: `${college.city}, ${college.state}`,
        type: college.type,
        branch_count: 0, // We'll calculate this separately
        branches: [] // We'll populate this separately
      }));
      
      setColleges(transformedColleges);
    } catch (err) {
      console.error('Error:', err);
      toast({
        title: "Error",
        description: "Failed to fetch colleges",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchBranches = async (collegeId: string) => {
    try {
      // Get branches from localStorage first
      const storedBranches = localStorage.getItem(`branches_${collegeId}`);
      
      if (storedBranches) {
        setBranches(JSON.parse(storedBranches));
        return;
      }

      // If no stored branches, use predefined branches
      const college = colleges.find(c => c.id === collegeId);
      
      let defaultBranches = [];
      if (college?.name === 'Methodist College of Engineering and Technology') {
        defaultBranches = [
          { id: 'cse', name: 'Computer Science and Engineering', short_name: 'CSE', degree_type: 'bachelor', duration_years: 4 },
          { id: 'ece', name: 'Electronics and Communication Engineering', short_name: 'ECE', degree_type: 'bachelor', duration_years: 4 },
          { id: 'me', name: 'Mechanical Engineering', short_name: 'ME', degree_type: 'bachelor', duration_years: 4 },
          { id: 'ce', name: 'Civil Engineering', short_name: 'CE', degree_type: 'bachelor', duration_years: 4 },
          { id: 'eee', name: 'Electrical and Electronics Engineering', short_name: 'EEE', degree_type: 'bachelor', duration_years: 4 },
          { id: 'it', name: 'Information Technology', short_name: 'IT', degree_type: 'bachelor', duration_years: 4 },
          { id: 'ae', name: 'Aerospace Engineering', short_name: 'AE', degree_type: 'bachelor', duration_years: 4 },
          { id: 'bt', name: 'Biotechnology', short_name: 'BT', degree_type: 'bachelor', duration_years: 4 }
        ];
      } else {
        defaultBranches = [
          { id: 'cse', name: 'Computer Science and Engineering', short_name: 'CSE', degree_type: 'bachelor', duration_years: 4 },
          { id: 'ece', name: 'Electronics and Communication Engineering', short_name: 'ECE', degree_type: 'bachelor', duration_years: 4 },
          { id: 'me', name: 'Mechanical Engineering', short_name: 'ME', degree_type: 'bachelor', duration_years: 4 },
          { id: 'ce', name: 'Civil Engineering', short_name: 'CE', degree_type: 'bachelor', duration_years: 4 },
          { id: 'eee', name: 'Electrical and Electronics Engineering', short_name: 'EEE', degree_type: 'bachelor', duration_years: 4 },
          { id: 'it', name: 'Information Technology', short_name: 'IT', degree_type: 'bachelor', duration_years: 4 }
        ];
      }
      
      // Store default branches in localStorage
      localStorage.setItem(`branches_${collegeId}`, JSON.stringify(defaultBranches));
      setBranches(defaultBranches);
    } catch (err) {
      console.error('Error:', err);
    }
  };

  const handleAddCollege = async () => {
    try {
      // Parse location to extract city and state
      const [city, state] = collegeForm.location.split(',').map(s => s.trim());
      
      const collegeData = {
        name: collegeForm.name,
        country: 'India', // Default to India
        state: state || 'Unknown',
        city: city || 'Unknown',
        type: collegeForm.type,
        is_active: true
      };
      
      const { error } = await supabaseAdmin
        .from('colleges')
        .insert([collegeData]);
      
      if (error) {
        console.error('Error adding college:', error);
        toast({
          title: "Error",
          description: "Failed to add college",
          variant: "destructive",
        });
        return;
      }
      
      toast({
        title: "Success",
        description: "College added successfully",
      });
      
      setCollegeForm({ name: '', short_name: '', location: '', type: 'college' });
      setIsAddingCollege(false);
      fetchColleges();
    } catch (err) {
      console.error('Error:', err);
      toast({
        title: "Error",
        description: "Failed to add college",
        variant: "destructive",
      });
    }
  };

  const handleAddBranch = async () => {
    if (!selectedCollege) {
      toast({
        title: "Error",
        description: "Please select a college first",
        variant: "destructive",
      });
      return;
    }

    if (!branchForm.name.trim()) {
      toast({
        title: "Error",
        description: "Please enter a branch name",
        variant: "destructive",
      });
      return;
    }

    try {
      // Generate a unique ID for the new branch
      const newBranch: Branch = {
        id: `branch_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        name: branchForm.name.trim(),
        short_name: branchForm.short_name.trim() || branchForm.name.split(' ').map(word => word[0]).join(''),
        degree_type: branchForm.degree_type,
        duration_years: branchForm.duration_years
      };

      // Get current branches from localStorage
      const storedBranches = localStorage.getItem(`branches_${selectedCollege}`);
      const currentBranches = storedBranches ? JSON.parse(storedBranches) : [];

      // Add new branch
      const updatedBranches = [...currentBranches, newBranch];

      // Save to localStorage
      localStorage.setItem(`branches_${selectedCollege}`, JSON.stringify(updatedBranches));

      // Update state
      setBranches(updatedBranches);

      toast({
        title: "Success",
        description: "Branch added successfully",
      });
      
      setBranchForm({ name: '', short_name: '', degree_type: 'bachelor', duration_years: 4 });
      setIsAddingBranch(false);
    } catch (err) {
      console.error('Error:', err);
      toast({
        title: "Error",
        description: "Failed to add branch",
        variant: "destructive",
      });
    }
  };

  const handleDeleteCollege = async (collegeId: string) => {
    if (!confirm('Are you sure you want to delete this college? This will also delete all its branches.')) {
      return;
    }

    try {
      const { error } = await supabaseAdmin
        .from('colleges')
        .update({ is_active: false })
        .eq('id', collegeId);
      
      if (error) {
        console.error('Error deleting college:', error);
        toast({
          title: "Error",
          description: "Failed to delete college",
          variant: "destructive",
        });
        return;
      }
      
      toast({
        title: "Success",
        description: "College deleted successfully",
      });
      
      fetchColleges();
    } catch (err) {
      console.error('Error:', err);
      toast({
        title: "Error",
        description: "Failed to delete college",
        variant: "destructive",
      });
    }
  };

  const handleDeleteBranch = async (branchId: string) => {
    if (!confirm('Are you sure you want to delete this branch?')) {
      return;
    }

    if (!selectedCollege) {
      toast({
        title: "Error",
        description: "No college selected",
        variant: "destructive",
      });
      return;
    }

    try {
      // Get current branches from localStorage
      const storedBranches = localStorage.getItem(`branches_${selectedCollege}`);
      const currentBranches = storedBranches ? JSON.parse(storedBranches) : [];

      // Remove the branch
      const updatedBranches = currentBranches.filter((branch: Branch) => branch.id !== branchId);

      // Save to localStorage
      localStorage.setItem(`branches_${selectedCollege}`, JSON.stringify(updatedBranches));

      // Update state
      setBranches(updatedBranches);

      toast({
        title: "Success",
        description: "Branch deleted successfully",
      });
    } catch (err) {
      console.error('Error:', err);
      toast({
        title: "Error",
        description: "Failed to delete branch",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading colleges...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">College & Branch Management</h1>
          <p className="text-gray-400">Manage colleges and their branches for the signup form</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Colleges Section */}
          <Card className="bg-gray-800 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Building2 className="h-5 w-5" />
                Colleges ({colleges.length})
              </CardTitle>
              <CardDescription className="text-gray-400">
                Manage colleges and universities
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {/* Add College Button */}
                <Dialog open={isAddingCollege} onOpenChange={setIsAddingCollege}>
                  <DialogTrigger asChild>
                    <Button className="w-full bg-purple-600 hover:bg-purple-700">
                      <Plus className="h-4 w-4 mr-2" />
                      Add New College
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="bg-gray-800 border-gray-700">
                    <DialogHeader>
                      <DialogTitle className="text-white">Add New College</DialogTitle>
                      <DialogDescription className="text-gray-400">
                        Add a new college or university to the system
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <Label className="text-white">College Name *</Label>
                        <Input
                          value={collegeForm.name}
                          onChange={(e) => setCollegeForm({...collegeForm, name: e.target.value})}
                          placeholder="e.g., Methodist College of Engineering and Technology"
                          className="bg-gray-700 border-gray-600 text-white"
                        />
                      </div>
                      <div>
                        <Label className="text-white">Short Name</Label>
                        <Input
                          value={collegeForm.short_name}
                          onChange={(e) => setCollegeForm({...collegeForm, short_name: e.target.value})}
                          placeholder="e.g., MCET"
                          className="bg-gray-700 border-gray-600 text-white"
                        />
                      </div>
                      <div>
                        <Label className="text-white">Location</Label>
                        <Input
                          value={collegeForm.location}
                          onChange={(e) => setCollegeForm({...collegeForm, location: e.target.value})}
                          placeholder="e.g., Hyderabad, Telangana"
                          className="bg-gray-700 border-gray-600 text-white"
                        />
                      </div>
                      <div>
                        <Label className="text-white">Type</Label>
                        <Select value={collegeForm.type} onValueChange={(value) => setCollegeForm({...collegeForm, type: value})}>
                          <SelectTrigger className="bg-gray-700 border-gray-600 text-white">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="bg-gray-800 border-gray-700">
                            <SelectItem value="college" className="text-white">College</SelectItem>
                            <SelectItem value="university" className="text-white">University</SelectItem>
                            <SelectItem value="institute" className="text-white">Institute</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="flex gap-2">
                        <Button onClick={handleAddCollege} className="bg-purple-600 hover:bg-purple-700">
                          Add College
                        </Button>
                        <Button variant="outline" onClick={() => setIsAddingCollege(false)}>
                          Cancel
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>

                {/* Colleges List */}
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {colleges.map((college) => (
                    <div
                      key={college.id}
                      className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                        selectedCollege === college.id
                          ? 'bg-purple-600/20 border-purple-500'
                          : 'bg-gray-700 border-gray-600 hover:bg-gray-600'
                      }`}
                      onClick={() => {
                        setSelectedCollege(college.id);
                        fetchBranches(college.id);
                      }}
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className="text-white font-medium">{college.name}</h3>
                          <p className="text-gray-400 text-sm">
                            {college.short_name && `${college.short_name} • `}
                            {college.location && `${college.location} • `}
                            {college.branch_count} branches
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteCollege(college.id);
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Branches Section */}
          <Card className="bg-gray-800 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <GraduationCap className="h-5 w-5" />
                Branches ({branches.length})
              </CardTitle>
              <CardDescription className="text-gray-400">
                {selectedCollege ? 'Manage branches for selected college' : 'Select a college to manage branches'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {selectedCollege ? (
                <div className="space-y-4">
                  {/* Add Branch Button */}
                  <Dialog open={isAddingBranch} onOpenChange={setIsAddingBranch}>
                    <DialogTrigger asChild>
                      <Button className="w-full bg-purple-600 hover:bg-purple-700">
                        <Plus className="h-4 w-4 mr-2" />
                        Add New Branch
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="bg-gray-800 border-gray-700">
                      <DialogHeader>
                        <DialogTitle className="text-white">Add New Branch</DialogTitle>
                        <DialogDescription className="text-gray-400">
                          Add a new branch to the selected college
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label className="text-white">Branch Name *</Label>
                          <Input
                            value={branchForm.name}
                            onChange={(e) => setBranchForm({...branchForm, name: e.target.value})}
                            placeholder="e.g., Computer Science and Engineering"
                            className="bg-gray-700 border-gray-600 text-white"
                          />
                        </div>
                        <div>
                          <Label className="text-white">Short Name</Label>
                          <Input
                            value={branchForm.short_name}
                            onChange={(e) => setBranchForm({...branchForm, short_name: e.target.value})}
                            placeholder="e.g., CSE"
                            className="bg-gray-700 border-gray-600 text-white"
                          />
                        </div>
                        <div>
                          <Label className="text-white">Degree Type</Label>
                          <Select value={branchForm.degree_type} onValueChange={(value) => setBranchForm({...branchForm, degree_type: value})}>
                            <SelectTrigger className="bg-gray-700 border-gray-600 text-white">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="bg-gray-800 border-gray-700">
                              <SelectItem value="bachelor" className="text-white">Bachelor</SelectItem>
                              <SelectItem value="master" className="text-white">Master</SelectItem>
                              <SelectItem value="phd" className="text-white">PhD</SelectItem>
                              <SelectItem value="diploma" className="text-white">Diploma</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label className="text-white">Duration (Years)</Label>
                          <Input
                            type="number"
                            value={branchForm.duration_years}
                            onChange={(e) => setBranchForm({...branchForm, duration_years: parseInt(e.target.value) || 4})}
                            className="bg-gray-700 border-gray-600 text-white"
                          />
                        </div>
                        <div className="flex gap-2">
                          <Button onClick={handleAddBranch} className="bg-purple-600 hover:bg-purple-700">
                            Add Branch
                          </Button>
                          <Button variant="outline" onClick={() => setIsAddingBranch(false)}>
                            Cancel
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>

                  {/* Branches List */}
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {branches.map((branch) => (
                      <div
                        key={branch.id}
                        className="p-3 rounded-lg bg-gray-700 border border-gray-600"
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="text-white font-medium">{branch.name}</h3>
                            <p className="text-gray-400 text-sm">
                              {branch.short_name && `${branch.short_name} • `}
                              {branch.degree_type} • {branch.duration_years} years
                            </p>
                          </div>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteBranch(branch.id);
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <GraduationCap className="h-12 w-12 text-gray-500 mx-auto mb-4" />
                  <p className="text-gray-400">Select a college to manage its branches</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};