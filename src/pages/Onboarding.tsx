import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { 
  Upload, 
  Camera, 
  Mail, 
  User, 
  GraduationCap,
  Shield,
  CheckCircle,
  ArrowRight,
  ArrowLeft,
  Github,
  Instagram,
  AlertCircle,
  Zap
} from 'lucide-react';
import verificationImage from '@/assets/verification-image.jpg';

const steps = [
  { id: 1, title: 'Identity Verification', description: 'Upload student ID & face verification' },
  { id: 2, title: 'Email Verification', description: 'Verify your .edu email address' },
  { id: 3, title: 'Profile Setup', description: 'Complete your profile information' },
  { id: 4, title: 'Interests & Skills', description: 'Tell us about your passions' },
  { id: 5, title: 'Social Connections', description: 'Link your social accounts (optional)' }
];

const interests = [
  'Artificial Intelligence', 'Web Development', 'Mobile Apps', 'Data Science',
  'Cybersecurity', 'Blockchain', 'Game Development', 'UI/UX Design',
  'Entrepreneurship', 'Research', 'Music Production', 'Photography',
  'Marketing', 'Finance', 'Consulting', 'Non-Profit'
];

const skills = [
  'React', 'Python', 'JavaScript', 'Machine Learning', 'Figma',
  'Node.js', 'SQL', 'Adobe Creative Suite', 'Swift', 'Kotlin',
  'AWS', 'Docker', 'Git', 'Unity', 'TensorFlow'
];

export const Onboarding = () => {
  const [currentStep, setCurrentStep] = useState(1);
  const { toast } = useToast();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [formData, setFormData] = useState({
    // Step 1
    idCardFile: null as File | null,
    faceVerified: false,
    
    // Step 2
    email: '',
    emailVerified: false,
    
    // Step 3
    firstName: '',
    lastName: '',
    university: '',
    graduationYear: '',
    major: '',
    bio: '',
    
    // Step 4
    selectedInterests: [] as string[],
    selectedSkills: [] as string[],
    
    // Step 5
    githubUrl: '',
    instagramUrl: '',
    linkedinUrl: ''
  });

  // Progress and navigation handlers
  const progress = (currentStep / steps.length) * 100;

  const handleNext = () => {
    if (currentStep < steps.length) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrev = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const toggleInterest = (interest: string) => {
    setFormData(prev => ({
      ...prev,
      selectedInterests: prev.selectedInterests.includes(interest)
        ? prev.selectedInterests.filter(i => i !== interest)
        : [...prev.selectedInterests, interest]
    }));
  };

  const toggleSkill = (skill: string) => {
    setFormData(prev => ({
      ...prev,
      selectedSkills: prev.selectedSkills.includes(skill)
        ? prev.selectedSkills.filter(s => s !== skill)
        : [...prev.selectedSkills, skill]
    }));
  };

  const handleComplete = async () => {
    if (!user) return;

    try {
      // Update user profile with onboarding data
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: `${formData.firstName} ${formData.lastName}`.trim(),
          university: formData.university,
          major: formData.major,
          graduation_year: formData.graduationYear ? parseInt(formData.graduationYear) : null,
          bio: formData.bio,
          username: formData.email.split('@')[0] // Generate username from email
        })
        .eq('id', user.id);

      if (error) throw error;

      toast({
        title: "Welcome to Connect X!",
        description: "Your profile has been set up successfully. Welcome to the community!",
      });
      
      // Redirect to main app
      setTimeout(() => {
        navigate('/feed');
      }, 1500);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to complete onboarding. Please try again.",
        variant: "destructive"
      });
    }
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-6">
            <div className="text-center mb-8">
              <img 
                src={verificationImage} 
                alt="Verification process" 
                className="w-48 h-32 object-cover rounded-lg mx-auto mb-4"
              />
              <h2 className="text-2xl font-bold mb-2">Identity Verification</h2>
              <p className="text-muted-foreground">
                Upload your student ID and complete face verification to ensure authenticity
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <Label htmlFor="id-upload">Student ID Card</Label>
                <label 
                  htmlFor="id-upload" 
                  className="mt-2 border-2 border-dashed border-muted rounded-lg p-8 text-center hover:border-primary transition-colors cursor-pointer block"
                >
                  <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <div className="space-y-2">
                    <p className="text-sm font-medium">Drop your student ID here, or click to browse</p>
                    <p className="text-xs text-muted-foreground">PNG, JPG up to 10MB</p>
                  </div>
                  <input
                    id="id-upload"
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setFormData(prev => ({ ...prev, idCardFile: file }));
                      }
                    }}
                  />
                </label>
                {formData.idCardFile && (
                  <div className="mt-2 flex items-center text-sm text-success">
                    <CheckCircle className="h-4 w-4 mr-2" />
                    ID Card uploaded successfully
                  </div>
                )}
              </div>

              <div>
                <Label>Face Verification</Label>
                <div className="mt-2 p-4 border rounded-lg">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <Camera className="h-8 w-8 text-primary" />
                      <div>
                        <p className="font-medium">Complete face verification</p>
                        <p className="text-sm text-muted-foreground">Take a selfie to match with your ID</p>
                      </div>
                    </div>
                    <Button 
                      variant="outline"
                      onClick={() => setFormData(prev => ({ ...prev, faceVerified: true }))}
                      disabled={!formData.idCardFile || formData.faceVerified}
                    >
                      <Camera className="h-4 w-4 mr-2" />
                      {formData.faceVerified ? 'Verified' : 'Start Verification'}
                    </Button>
                  </div>
                  
                  {!formData.idCardFile && (
                    <div className="mt-3 flex items-center text-sm text-warning">
                      <AlertCircle className="h-4 w-4 mr-2" />
                      Please upload your student ID first
                    </div>
                  )}
                  
                  {formData.faceVerified && (
                    <div className="mt-3 flex items-center text-sm text-success">
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Face verification completed successfully
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-6">
            <div className="text-center mb-8">
              <Mail className="h-16 w-16 mx-auto mb-4 text-primary" />
              <h2 className="text-2xl font-bold mb-2">Email Verification</h2>
              <p className="text-muted-foreground">
                Verify your university email to confirm your student status
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <Label htmlFor="email">University Email (.edu)</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="your.name@university.edu"
                  value={formData.email}
                  onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                  className="mt-1"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Must be an official university email ending in .edu
                </p>
              </div>

              {formData.email && (
                <div className="p-4 border rounded-lg bg-accent/50">
                  <div className="flex items-start space-x-3">
                    <AlertCircle className="h-5 w-5 text-warning mt-0.5" />
                    <div>
                      <p className="font-medium text-sm">Verification Email Sent</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Check your email and click the verification link to continue
                      </p>
                    </div>
                  </div>
                <Button 
                  size="sm" 
                  className="mt-3"
                  onClick={() => setFormData(prev => ({ ...prev, emailVerified: true }))}
                >
                  ✅ Verify Email (Demo)
                </Button>
                </div>
              )}

              {formData.emailVerified && (
                <div className="flex items-center text-sm text-success">
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Email verified successfully
                </div>
              )}
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-6">
            <div className="text-center mb-8">
              <User className="h-16 w-16 mx-auto mb-4 text-primary" />
              <h2 className="text-2xl font-bold mb-2">Complete Your Profile</h2>
              <p className="text-muted-foreground">
                Help others connect with you by sharing your academic information
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="firstName">First Name</Label>
                <Input
                  id="firstName"
                  value={formData.firstName}
                  onChange={(e) => setFormData(prev => ({ ...prev, firstName: e.target.value }))}
                  placeholder="John"
                />
              </div>
              <div>
                <Label htmlFor="lastName">Last Name</Label>
                <Input
                  id="lastName"
                  value={formData.lastName}
                  onChange={(e) => setFormData(prev => ({ ...prev, lastName: e.target.value }))}
                  placeholder="Doe"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="university">College</Label>
                <Input
                  id="university"
                  value={formData.university}
                  onChange={(e) => setFormData(prev => ({ ...prev, university: e.target.value }))}
                  placeholder="Massachusetts Institute of Technology"
                />
              </div>
              <div>
                <Label htmlFor="graduationYear">Graduation Year</Label>
                <Input
                  id="graduationYear"
                  value={formData.graduationYear}
                  onChange={(e) => setFormData(prev => ({ ...prev, graduationYear: e.target.value }))}
                  placeholder="2025"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="major">Major / Field of Study</Label>
              <Input
                id="major"
                value={formData.major}
                onChange={(e) => setFormData(prev => ({ ...prev, major: e.target.value }))}
                placeholder="Computer Science"
              />
            </div>

            <div>
              <Label htmlFor="bio">Bio (Optional)</Label>
              <Textarea
                id="bio"
                value={formData.bio}
                onChange={(e) => setFormData(prev => ({ ...prev, bio: e.target.value }))}
                placeholder="Tell us about yourself, your goals, and what you're passionate about..."
                                      className="min-h-24"
              />
            </div>
          </div>
        );

      case 4:
        return (
          <div className="space-y-6">
            <div className="text-center mb-8">
              <Zap className="h-16 w-16 mx-auto mb-4 text-primary" />
              <h2 className="text-2xl font-bold mb-2">Interests & Skills</h2>
              <p className="text-muted-foreground">
                Select your interests and skills to help us match you with like-minded peers
              </p>
            </div>

            <div>
              <Label className="text-base font-semibold">Interests</Label>
              <p className="text-sm text-muted-foreground mb-3">Choose at least 3 interests</p>
              <div className="flex flex-wrap gap-2">
                {interests.map((interest) => (
                  <Badge
                    key={interest}
                    variant={formData.selectedInterests.includes(interest) ? "default" : "outline"}
                    className="cursor-pointer hover:scale-105 transition-transform"
                    onClick={() => toggleInterest(interest)}
                  >
                    {interest}
                  </Badge>
                ))}
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Selected: {formData.selectedInterests.length} interests
              </p>
            </div>

            <div>
              <Label className="text-base font-semibold">Technical Skills</Label>
              <p className="text-sm text-muted-foreground mb-3">Select your technical skills and tools</p>
              <div className="flex flex-wrap gap-2">
                {skills.map((skill) => (
                  <Badge
                    key={skill}
                    variant={formData.selectedSkills.includes(skill) ? "secondary" : "outline"}
                    className="cursor-pointer hover:scale-105 transition-transform"
                    onClick={() => toggleSkill(skill)}
                  >
                    {skill}
                  </Badge>
                ))}
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Selected: {formData.selectedSkills.length} skills
              </p>
            </div>
          </div>
        );

      case 5:
        return (
          <div className="space-y-6">
            <div className="text-center mb-8">
              <div className="flex justify-center space-x-4 mb-4">
                <Github className="h-8 w-8 text-primary" />
                <Instagram className="h-8 w-8 text-primary" />
              </div>
              <h2 className="text-2xl font-bold mb-2">Connect Your Socials</h2>
              <p className="text-muted-foreground">
                Link your social accounts to showcase your work and personality (optional)
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <Label htmlFor="github" className="flex items-center">
                  <Github className="h-4 w-4 mr-2" />
                  GitHub Profile
                </Label>
                <Input
                  id="github"
                  value={formData.githubUrl}
                  onChange={(e) => setFormData(prev => ({ ...prev, githubUrl: e.target.value }))}
                  placeholder="https://github.com/yourusername"
                />
              </div>

              <div>
                <Label htmlFor="instagram" className="flex items-center">
                  <Instagram className="h-4 w-4 mr-2" />
                  Instagram
                </Label>
                <Input
                  id="instagram"
                  value={formData.instagramUrl}
                  onChange={(e) => setFormData(prev => ({ ...prev, instagramUrl: e.target.value }))}
                  placeholder="@yourusername"
                />
              </div>

              <div>
                <Label htmlFor="linkedin" className="flex items-center">
                  <User className="h-4 w-4 mr-2" />
                  LinkedIn
                </Label>
                <Input
                  id="linkedin"
                  value={formData.linkedinUrl}
                  onChange={(e) => setFormData(prev => ({ ...prev, linkedinUrl: e.target.value }))}
                  placeholder="https://linkedin.com/in/yourprofile"
                />
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  const isStepValid = () => {
    switch (currentStep) {
      case 1:
        return formData.idCardFile; // Just need ID upload, face verification is optional
      case 2:
        return formData.email; // Just need email, verification simulation
      case 3:
        return formData.firstName && formData.lastName; // Just need basic info
      case 4:
        return true; // Interests are optional
      case 5:
        return true; // Social connections are optional
      default:
        return false;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-secondary flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold mb-2">Join Connect X</h1>
          <p className="text-muted-foreground">Complete verification to access the exclusive student network</p>
        </div>

        {/* Progress */}
        <div className="mb-8">
          <div className="flex justify-between text-sm text-muted-foreground mb-2">
            <span>Step {currentStep} of {steps.length}</span>
            <span>{Math.round(progress)}% complete</span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        {/* Steps */}
        <div className="flex justify-between mb-8 overflow-x-auto">
          {steps.map((step) => (
            <div key={step.id} className="flex flex-col items-center min-w-0 flex-1">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium mb-2 ${
                step.id <= currentStep ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
              }`}>
                {step.id < currentStep ? <CheckCircle className="h-4 w-4" /> : step.id}
              </div>
              <p className="text-xs text-center">{step.title}</p>
            </div>
          ))}
        </div>

        {/* Main Content */}
        <Card>
          <CardContent className="p-8">
            {renderStep()}
          </CardContent>
        </Card>

        {/* Navigation */}
        <div className="flex justify-between mt-6">
          <Button
            variant="outline"
            onClick={handlePrev}
            disabled={currentStep === 1}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Previous
          </Button>

          {currentStep === steps.length ? (
            <Button 
              className="bg-success hover:bg-success/90"
              onClick={handleComplete}
            >
              <Shield className="h-4 w-4 mr-2" />
              Complete Verification
            </Button>
          ) : (
            <Button 
              onClick={handleNext}
              disabled={!isStepValid()}
            >
              Next
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};