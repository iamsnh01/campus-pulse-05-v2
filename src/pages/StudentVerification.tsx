import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Layout } from '@/components/ui/layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { 
  Upload, 
  FileImage, 
  Video, 
  Check, 
  AlertCircle, 
  Clock, 
  UserCheck,
  Camera,
  FileText,
  Shield,
  GraduationCap,
  Building
} from 'lucide-react';

interface VerificationData {
  id?: string;
  full_name: string;
  college_name: string;
  branch_major: string;
  year_batch: string;
  roll_number: string;
  status?: 'pending' | 'approved' | 'rejected';
  verified?: boolean;
  student_id_url?: string;
  selfie_url?: string;
  video_url?: string;
  rejection_reason?: string;
  created_at?: string;
}

interface College {
  id: string;
  name: string;
  location?: string;
}

const BRANCHES = [
  'CSE',
  'CSE AI', 
  'CSE AI & ML',
  'EEE',
  'ECE',
  'Civil',
  'Mechanical',
  'Information Technology',
  'Chemical Engineering',
  'Biotechnology',
  'Business Administration',
  'Commerce',
  'Arts & Humanities',
  'Science',
  'Law',
  'Medicine'
];

const YEARS = [
  { value: '1', label: '1st Year' },
  { value: '2', label: '2nd Year' },
  { value: '3', label: '3rd Year' },
  { value: '4', label: '4th Year' }
];

export const StudentVerification = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [existingVerification, setExistingVerification] = useState<VerificationData | null>(null);
  const [colleges, setColleges] = useState<College[]>([]);
  
  const [formData, setFormData] = useState<VerificationData>({
    full_name: '',
    college_name: '',
    branch_major: '',
    year_batch: '',
    roll_number: ''
  });
  
  const [files, setFiles] = useState({
    student_id: null as File | null,
    selfie: null as File | null,
    video: null as File | null
  });

  const [uploadProgress, setUploadProgress] = useState({
    student_id: 0,
    selfie: 0,
    video: 0
  });

  useEffect(() => {
    if (user) {
      checkExistingVerification();
      ensureProfileExists();
      fetchColleges();
      checkStorageBucket();
    }
  }, [user]);

  // Handle verification approval when status changes
  useEffect(() => {
    if (existingVerification?.status === 'approved') {
      handleVerificationApproval();
    }
  }, [existingVerification?.status]);

  const fetchColleges = async () => {
    try {
      const { data, error } = await supabase
        .from('colleges' as any)
        .select('*')
        .order('name');

      if (error) {
        console.error('Error fetching colleges:', error);
        // Fallback to default colleges if table doesn't exist
        setColleges([
          { id: '1', name: 'Indian Institute of Technology (IIT)' },
          { id: '2', name: 'National Institute of Technology (NIT)' },
          { id: '3', name: 'Delhi University' },
          { id: '4', name: 'Jawaharlal Nehru University' },
          { id: '5', name: 'University of Mumbai' },
          { id: '6', name: 'Anna University' },
          { id: '7', name: 'Osmania University' },
          { id: '8', name: 'Jadavpur University' },
          { id: '9', name: 'Bangalore University' }
        ]);
      } else {
        setColleges((data as any) || []);
      }
    } catch (error) {
      console.error('Error fetching colleges:', error);
    }
  };

  const ensureProfileExists = async () => {
    if (!user) return;
    
    try {
      // Check if user has a profile
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (!profile && !error) {
        // Create a basic profile if none exists
        const { error: createError } = await supabase
          .from('profiles')
          .insert({
            id: user.id,
            email: user.email || '',
            full_name: 'New User',
            username: 'user_' + user.id.substring(0, 8),
            profile_pic_url: undefined,
            gender: 'prefer_not_to_say',
            college_name: 'Unknown College',
            department: 'Unknown Department',
            year_of_study: 1,
            verified: false
          });

        if (createError) {
          console.error('Error creating profile:', createError);
        }
      }
    } catch (error) {
      console.error('Error ensuring profile exists:', error);
    }
  };

  const checkExistingVerification = async () => {
    try {
      const { data, error } = await supabase
        .from('student_verifications')
        .select('*')
        .eq('user_id', user?.id)
        .single();

      if (data) {
        setExistingVerification(data);
        setFormData(data);
      } else if (error && error.code !== 'PGRST116') {
        throw error;
      }
    } catch (error) {
      console.error('Error checking verification:', error);
    }
  };

  const checkStorageBucket = async () => {
    try {
      console.log('🔍 Starting storage bucket check...');
      console.log('🔗 Supabase URL:', 'https://lldlumlmvfpalcliubvr.supabase.co');
      console.log('👤 User ID:', user?.id);
      
      // First, test basic Supabase connection
      const { data: connectionTest, error: connectionError } = await supabase
        .from('profiles')
        .select('id')
        .limit(1);
      
      if (connectionError) {
        console.error('❌ Supabase connection test failed:', connectionError);
        toast({
          title: "Connection Error",
          description: `Cannot connect to database: ${connectionError.message}`,
          variant: "destructive"
        });
        return;
      }
      
      console.log('✅ Supabase connection successful');
      
      // Since storage.listBuckets() is blocked by RLS, let's test direct access to club-assets
      // which we know works elsewhere in the app
      console.log('🧪 Testing club-assets bucket access directly...');
      
      const { data: files, error: listError } = await supabase.storage
        .from('club-assets')
        .list('verification/' + (user?.id || ''), { limit: 1 });
      
      if (listError) {
        console.error('❌ Error accessing club-assets bucket:', listError);
        toast({
          title: "Storage Access Error",
          description: `Cannot access storage: ${listError.message}`,
          variant: "destructive"
        });
      } else {
        console.log('✅ Club-assets bucket access successful, files:', files);
        toast({
          title: "Storage Check",
          description: "Storage bucket is accessible and working correctly!",
          variant: "default"
        });
      }
      
    } catch (error) {
      console.error('💥 Unexpected error in checkStorageBucket:', error);
      toast({
        title: "Storage Error",
        description: `Unexpected error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive"
      });
    }
  };

  const testFileUpload = async () => {
    if (!user?.id) {
      toast({
        title: "Error",
        description: "Please log in to test uploads",
        variant: "destructive"
      });
      return;
    }

    try {
      // Create a small test file
      const testContent = 'This is a test file for verification upload testing';
      const testFile = new File([testContent], 'test.txt', { type: 'text/plain' });
      
      toast({
        title: "Testing Upload",
        description: "Attempting to upload test file...",
        variant: "default"
      });

      const testPath = await uploadFile(testFile, 'test');
      
      toast({
        title: "Upload Test Success",
        description: `Test file uploaded successfully to: ${testPath}`,
        variant: "default"
      });

      // Clean up test file
      await supabase.storage
        .from('club-assets')
        .remove([testPath]);

    } catch (error) {
      console.error('Test upload failed:', error);
      toast({
        title: "Upload Test Failed",
        description: error instanceof Error ? error.message : 'Unknown error',
        variant: "destructive"
      });
    }
  };

  const testStoragePolicies = async () => {
    if (!user?.id) {
      toast({
        title: "Error",
        description: "Please log in to test storage policies",
        variant: "destructive"
      });
      return;
    }

    try {
      toast({
        title: "Testing Storage Policies",
        description: "Testing upload, download, and delete permissions...",
        variant: "default"
      });

      // Test 1: Upload a file
      const testFile = new File(['Policy test content'], 'policy-test.txt', { type: 'text/plain' });
      
      const { data, error } = await supabase.storage
        .from('club-assets')
        .upload(`verification/${user.id}/policy-test-${Date.now()}.txt`, testFile, {
          cacheControl: '3600',
          upsert: false
        });

      if (error) {
        throw new Error(`Upload test failed: ${error.message}`);
      }

      toast({
        title: "Upload Test Passed",
        description: "File upload policy is working correctly",
        variant: "default"
      });

      // Test 2: Download the file
      const { data: downloadData, error: downloadError } = await supabase.storage
        .from('club-assets')
        .download(data.path);

      if (downloadError) {
        throw new Error(`Download test failed: ${downloadError.message}`);
      }

      toast({
        title: "Download Test Passed",
        description: "File download policy is working correctly",
        variant: "default"
      });

      // Test 3: Delete the file
      const { error: deleteError } = await supabase.storage
        .from('club-assets')
        .remove([data.path]);

      if (deleteError) {
        throw new Error(`Delete test failed: ${deleteError.message}`);
      }

      toast({
        title: "All Tests Passed!",
        description: "Storage policies are working correctly for verification files",
        variant: "default"
      });

    } catch (error) {
      console.error('Storage policy test failed:', error);
      toast({
        title: "Storage Policy Test Failed",
        description: error instanceof Error ? error.message : 'Unknown error',
        variant: "destructive"
      });
    }
  };

  // Handle verification approval
  const handleVerificationApproval = async () => {
    if (existingVerification?.status === 'approved') {
      try {
        // Update profile to verified status
        await supabase
          .from('profiles')
          .update({
            verified: true,
            updated_at: new Date().toISOString()
          })
          .eq('id', user?.id);
      } catch (error) {
        console.error('Error updating profile verification status:', error);
      }
    }
  };

  const handleInputChange = (field: keyof VerificationData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleFileChange = (type: 'student_id' | 'selfie' | 'video', file: File | null) => {
    if (file) {
      // Validate file size (5MB limit)
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Please upload files smaller than 5MB",
          variant: "destructive"
        });
        return;
      }
      
      // Validate file type
      const allowedTypes = type === 'video' 
        ? ['video/mp4', 'video/webm', 'video/quicktime']
        : ['image/jpeg', 'image/png', 'image/jpg'];
        
      if (!allowedTypes.includes(file.type)) {
        toast({
          title: "Invalid file type",
          description: type === 'video' 
            ? "Please upload MP4, WebM, or MOV videos" 
            : "Please upload JPEG or PNG images",
          variant: "destructive"
        });
        return;
      }
    }
    
    setFiles(prev => ({ ...prev, [type]: file }));
  };

  const uploadFile = async (file: File, type: string): Promise<string> => {
    if (!user?.id) {
      throw new Error('User not authenticated');
    }

    const fileExt = file.name.split('.').pop();
          const fileName = `verification/${user.id}/${type}-${Date.now()}.${fileExt}`;
    
    console.log('Uploading verification file:', { fileName, fileSize: file.size, fileType: file.type });
    
    try {
      const { data, error } = await supabase.storage
        .from('club-assets')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (error) {
        console.error('Storage upload error:', error);
        throw new Error(`Upload failed: ${error.message}`);
      }
      
      if (!data?.path) {
        throw new Error('Upload succeeded but no path returned');
      }
      
      console.log('Verification file uploaded successfully:', data.path);
      return data.path;
    } catch (uploadError) {
      console.error('Upload error details:', uploadError);
      
      // Check if it's a storage bucket issue
      if (uploadError instanceof Error && uploadError.message.includes('bucket')) {
        throw new Error('Storage bucket not configured. Please contact support.');
      }
      
      // Check if it's a permissions issue
      if (uploadError instanceof Error && uploadError.message.includes('permission')) {
        throw new Error('Permission denied. Please make sure you are logged in.');
      }
      
      // Check if it's a file size issue
      if (file.size > 10 * 1024 * 1024) { // 10MB limit
        throw new Error('File too large. Please use files under 10MB.');
      }
      
      throw uploadError;
    }
  };

  const submitStep1 = async () => {
    if (!formData.full_name || !formData.college_name || !formData.branch_major || 
        !formData.year_batch || !formData.roll_number) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields",
        variant: "destructive"
      });
      return;
    }

    try {
      setLoading(true);
      
      if (existingVerification) {
        // Update existing record if pending
        if (existingVerification.status === 'pending') {
          const { error } = await supabase
            .from('student_verifications')
            .update({
              full_name: formData.full_name,
              college_name: formData.college_name,
              branch_major: formData.branch_major,
              year_batch: formData.year_batch,
              roll_number: formData.roll_number,
              updated_at: new Date().toISOString()
            })
            .eq('user_id', user?.id);

          if (error) throw error;
        }
      } else {
        // Create new verification record
        const { error } = await supabase
          .from('student_verifications')
          .insert({
            user_id: user?.id,
            full_name: formData.full_name,
            college_name: formData.college_name,
            branch_major: formData.branch_major,
            year_batch: formData.year_batch,
            roll_number: formData.roll_number,
            status: 'pending'
          });

        // Also update the user's profile with the verification information
        if (!error) {
          await supabase
            .from('profiles')
            .update({
              full_name: formData.full_name,
              college_name: formData.college_name,
              department: formData.branch_major,
              year_of_study: parseInt(formData.year_batch) || 1,
              updated_at: new Date().toISOString()
            })
            .eq('id', user?.id);
        }

        if (error) throw error;
      }

      setStep(2);
    } catch (error) {
      console.error('Error saving verification data:', error);
      toast({
        title: "Error",
        description: "Failed to save information. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const submitStep2 = async () => {
    if (!files.student_id || !files.selfie) {
      toast({
        title: "Missing Documents",
        description: "Please upload both Student ID and Selfie",
        variant: "destructive"
      });
      return;
    }

    try {
      setLoading(true);
      
      // Upload files
      const uploadPromises = [];
      const updateData: any = {};

      if (files.student_id) {
        uploadPromises.push(
          uploadFile(files.student_id, 'student-id').then(path => {
            updateData.student_id_url = path;
          })
        );
      }

      if (files.selfie) {
        uploadPromises.push(
          uploadFile(files.selfie, 'selfie').then(path => {
            updateData.selfie_url = path;
          })
        );
      }

      if (files.video) {
        uploadPromises.push(
          uploadFile(files.video, 'video').then(path => {
            updateData.video_url = path;
          })
        );
      }

      await Promise.all(uploadPromises);

      // Update verification record with file URLs
      const { error } = await supabase
        .from('student_verifications')
        .update({
          ...updateData,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', user?.id);

      if (error) throw error;

      setStep(3);
      
      toast({
        title: "Documents Uploaded!",
        description: "Your verification is now under review. You'll be notified within 24 hours.",
      });

    } catch (error) {
      console.error('Error uploading documents:', error);
      
      let errorMessage = "Failed to upload documents. Please try again.";
      
      if (error instanceof Error) {
        if (error.message.includes('Storage bucket not configured')) {
          errorMessage = "Storage system not configured. Please contact support.";
        } else if (error.message.includes('Permission denied')) {
          errorMessage = "Permission denied. Please make sure you are logged in.";
        } else if (error.message.includes('File too large')) {
          errorMessage = "File too large. Please use files under 10MB.";
        } else if (error.message.includes('Upload failed')) {
          errorMessage = `Upload failed: ${error.message.replace('Upload failed: ', '')}`;
        } else {
          errorMessage = error.message;
        }
      }
      
      toast({
        title: "Upload Failed",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const renderStep1 = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <GraduationCap className="h-6 w-6 mr-2 text-primary" />
          Student Information
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div>
          <Label htmlFor="full_name">Full Name *</Label>
          <Input
            id="full_name"
            value={formData.full_name}
            onChange={(e) => handleInputChange('full_name', e.target.value)}
            placeholder="Enter your full name as on ID"
            className="mt-1"
          />
        </div>

        <div>
          <Label htmlFor="college_name">College/University *</Label>
          <Select value={formData.college_name} onValueChange={(value) => handleInputChange('college_name', value)}>
            <SelectTrigger className="mt-1">
              <SelectValue placeholder="Select your college" />
            </SelectTrigger>
            <SelectContent>
              {colleges.map((college) => (
                <SelectItem key={college.id} value={college.name}>
                  <div className="flex items-center">
                    <Building className="h-4 w-4 mr-2" />
                    {college.name}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="branch_major">Branch/Major *</Label>
          <Select value={formData.branch_major} onValueChange={(value) => handleInputChange('branch_major', value)}>
            <SelectTrigger className="mt-1">
              <SelectValue placeholder="Select your branch/major" />
            </SelectTrigger>
            <SelectContent>
              {BRANCHES.map((branch) => (
                <SelectItem key={branch} value={branch}>
                  {branch}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="year_batch">Year/Batch *</Label>
          <Select value={formData.year_batch} onValueChange={(value) => handleInputChange('year_batch', value)}>
            <SelectTrigger className="mt-1">
              <SelectValue placeholder="Select your year/batch" />
            </SelectTrigger>
            <SelectContent>
              {YEARS.map((year) => (
                <SelectItem key={year.value} value={year.value}>
                  {year.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="roll_number">Roll Number/Enrollment Number *</Label>
          <Input
            id="roll_number"
            value={formData.roll_number}
            onChange={(e) => handleInputChange('roll_number', e.target.value)}
            placeholder="Enter your roll/enrollment number"
            className="mt-1"
          />
        </div>

        <Button 
          onClick={submitStep1} 
          disabled={loading}
          className="w-full"
          size="lg"
        >
          {loading ? 'Saving...' : 'Continue to Document Upload'}
        </Button>
      </CardContent>
    </Card>
  );

  const renderFileUpload = (
    type: 'student_id' | 'selfie' | 'video',
    title: string,
    description: string,
    icon: React.ReactNode,
    required: boolean = true
  ) => (
    <Card className="relative">
      <CardContent className="p-6">
        <div className="flex items-start space-x-4">
          <div className="flex-shrink-0">
            {icon}
          </div>
          <div className="flex-1 space-y-3">
            <div>
              <h3 className="font-semibold flex items-center">
                {title}
                {required && <span className="text-destructive ml-1">*</span>}
              </h3>
              <p className="text-sm text-muted-foreground">{description}</p>
            </div>
            
            <div>
              <Input
                type="file"
                accept={type === 'video' ? "video/*" : "image/*"}
                onChange={(e) => handleFileChange(type, e.target.files?.[0] || null)}
                className="hidden"
                id={`${type}-upload`}
              />
              <Label
                htmlFor={`${type}-upload`}
                className="flex items-center justify-center w-full h-32 border-2 border-dashed border-border rounded-lg cursor-pointer hover:border-primary/50 transition-colors"
              >
                {files[type] ? (
                  <div className="text-center">
                    <Check className="h-8 w-8 text-success mx-auto mb-2" />
                    <p className="text-sm font-medium">{files[type]?.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {(files[type]?.size || 0 / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                ) : (
                  <div className="text-center">
                    <Upload className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm">Click to upload {type === 'video' ? 'video' : 'image'}</p>
                    <p className="text-xs text-muted-foreground">Max 5MB</p>
                  </div>
                )}
              </Label>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  const renderStep2 = () => (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Camera className="h-6 w-6 mr-2 text-primary" />
            Document Upload
          </CardTitle>
          <p className="text-muted-foreground">
            Upload clear, high-quality images of your documents. Make sure all text is readable.
          </p>
        </CardHeader>
      </Card>

      {renderFileUpload(
        'student_id',
        'Student ID Card',
        'Upload a clear photo of your student ID card (front side)',
        <FileText className="h-8 w-8 text-primary" />,
        true
      )}

      {renderFileUpload(
        'selfie',
        'Clear Selfie',
        'Upload a clear selfie photo for identity verification',
        <Camera className="h-8 w-8 text-success" />,
        true
      )}

      {renderFileUpload(
        'video',
        'Verification Video (Optional)',
        'Record a 5-second selfie video for extra security (bonus)',
        <Video className="h-8 w-8 text-primary" />,
        false
      )}

      {/* Debug Section */}
      <div className="mt-6 p-4 bg-muted/50 rounded-lg">
        <h4 className="font-semibold mb-2 text-sm">Debug Information</h4>
        <div className="space-y-2 text-xs text-muted-foreground">
          <p>User ID: {user?.id || 'Not authenticated'}</p>
          <p>Files selected: {Object.values(files).filter(Boolean).length}/3</p>
          <p>Student ID: {files.student_id ? `${files.student_id.name} (${(files.student_id.size / 1024 / 1024).toFixed(2)}MB)` : 'Not selected'}</p>
          <p>Selfie: {files.selfie ? `${files.selfie.name} (${(files.selfie.size / 1024 / 1024).toFixed(2)}MB)` : 'Not selected'}</p>
          <p>Video: {files.video ? `${files.video.name} (${(files.video.size / 1024 / 1024).toFixed(2)}MB)` : 'Not selected'}</p>
        </div>
        <div className="flex gap-2 mt-2">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={checkStorageBucket}
          >
            Test Storage Access
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={testFileUpload}
          >
            Test File Upload
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={testStoragePolicies}
          >
            Test Storage Policies
          </Button>
        </div>
      </div>

      <div className="flex space-x-4">
        <Button variant="outline" onClick={() => setStep(1)} className="flex-1">
          Back
        </Button>
        <Button 
          onClick={submitStep2} 
          disabled={loading || !files.student_id || !files.selfie}
          className="flex-1"
          size="lg"
        >
          {loading ? 'Uploading...' : 'Submit for Review'}
        </Button>
      </div>
    </div>
  );

  const renderStep3 = () => {
    const getStatusColor = (status?: string) => {
      switch (status) {
        case 'approved': return 'bg-success';
        case 'rejected': return 'bg-destructive';
        default: return 'bg-warning';
      }
    };

    const getStatusIcon = (status?: string) => {
      switch (status) {
        case 'approved': return <UserCheck className="h-6 w-6 text-success" />;
        case 'rejected': return <AlertCircle className="h-6 w-6 text-destructive" />;
        default: return <Clock className="h-6 w-6 text-warning" />;
      }
    };

    return (
      <Card>
        <CardContent className="p-8 text-center">
          <div className="mb-6">
            {getStatusIcon(existingVerification?.status)}
          </div>
          
          <h2 className="text-2xl font-bold mb-4">
            {existingVerification?.status === 'approved' && 'Verification Approved! 🎉'}
            {existingVerification?.status === 'rejected' && 'Verification Unsuccessful ❌'}
            {existingVerification?.status === 'pending' && 'Under Review 📋'}
          </h2>

          {existingVerification?.status === 'approved' && (
            <div className="space-y-4">
              <p className="text-lg text-muted-foreground">
                Welcome to Connect X! You now have full access to post, match, and join the campus community.
              </p>
              <Button onClick={() => navigate('/feed')} size="lg" className="bg-success hover:bg-success/90">
                Enter Campus Community
              </Button>
            </div>
          )}

          {existingVerification?.status === 'rejected' && (
            <div className="space-y-4">
              <p className="text-lg text-muted-foreground">
                Your verification was unsuccessful. Please re-upload valid documents to continue.
              </p>
              {existingVerification.rejection_reason && (
                <div className="p-4 bg-destructive/10 rounded-lg">
                  <p className="text-sm text-destructive">
                    <strong>Reason:</strong> {existingVerification.rejection_reason}
                  </p>
                </div>
              )}
              <Button onClick={() => setStep(1)} variant="outline">
                Resubmit Documents
              </Button>
            </div>
          )}

          {existingVerification?.status === 'pending' && (
            <div className="space-y-4">
              <p className="text-lg text-muted-foreground">
                Thanks for applying! Your student status is being verified. 
                You'll get access once approved — usually within 24 hours.
              </p>
              <Badge variant="secondary" className="text-lg px-4 py-2">
                <Clock className="h-4 w-4 mr-2" />
                Pending Review
              </Badge>
              
              <div className="mt-8 p-4 bg-muted/50 rounded-lg">
                <h3 className="font-semibold mb-2">While you wait:</h3>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>✅ Browse public discussions (read-only)</li>
                  <li>❌ No posting or messaging until verified</li>
                  <li>❌ No club joining until verified</li>
                </ul>
              </div>
              
              <Button variant="outline" onClick={() => navigate('/campus-wall')}>
                Browse Campus Forum
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    );
  };

  // Show existing verification status if user has already submitted
  if (existingVerification && (existingVerification.status === 'approved' || 
      (existingVerification.status === 'pending' && existingVerification.student_id_url))) {
    return (
      <Layout>
        <div className="container max-w-2xl mx-auto px-4 py-8">
          <div className="mb-8 text-center">
            <Shield className="h-12 w-12 mx-auto mb-4 text-primary" />
            <h1 className="text-3xl font-bold">Student Verification</h1>
          </div>
          {renderStep3()}
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container max-w-2xl mx-auto px-4 py-8">
        <div className="mb-8">
          <div className="text-center mb-6">
            <Shield className="h-12 w-12 mx-auto mb-4 text-primary" />
            <h1 className="text-3xl font-bold">Student Verification</h1>
            <p className="text-muted-foreground">Verify your student status to access all features</p>
          </div>

          {/* Progress indicator */}
          <div className="mb-8">
            <div className="flex justify-between text-sm text-muted-foreground mb-2">
              <span>Student Info</span>
              <span>Documents</span>
              <span>Review</span>
            </div>
            <Progress value={(step / 3) * 100} className="h-2" />
          </div>
        </div>

        {step === 1 && renderStep1()}
        {step === 2 && renderStep2()}
        {step === 3 && renderStep3()}
      </div>
    </Layout>
  );
};