import { useState, useEffect, lazy, Suspense } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { useColleges } from '@/hooks/useColleges';
import { supabase } from '@/integrations/supabase/client';
import { Loader2, GraduationCap, Shield, Users, Eye, EyeOff, Chrome } from 'lucide-react';
import { useNavigationGuard } from '@/hooks/useNavigationGuard';
import { NetworkRetry } from '@/utils/networkRetry';

export const Auth = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'signin' | 'signup' | 'forgot-password'>('signin');
  
  // Sign In form
  const [signInEmail, setSignInEmail] = useState('');
  const [signInPassword, setSignInPassword] = useState('');
  const [showSignInPassword, setShowSignInPassword] = useState(false);
  
  // Sign Up form
  const [signUpEmail, setSignUpEmail] = useState('');
  const [signUpPassword, setSignUpPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showSignUpPassword, setShowSignUpPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [college, setCollege] = useState('');
  const [collegeOther, setCollegeOther] = useState('');
  const [major, setMajor] = useState('');
  const [batch, setBatch] = useState('');
  const [gender, setGender] = useState('');
  
  // Forgot Password form
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState('');
  const [resetEmailSent, setResetEmailSent] = useState(false);
  
  // Email verification
  const [emailVerificationSent, setEmailVerificationSent] = useState(false);
  const [verificationEmail, setVerificationEmail] = useState('');
  
  // Password strength
  const [passwordStrength, setPasswordStrength] = useState({
    score: 0,
    feedback: ''
  });

  const { signIn, signUp, user, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { colleges, branches, loading: collegesLoading, fetchBranches } = useColleges();
  
  // Add navigation guard to prevent rapid navigation
  const { safeNavigate, isNavigationBlocked, getNavigationDelay } = useNavigationGuard({
    minDelay: 2000, // 2 second minimum delay between navigations
    showWarning: true
  });

  const calculatePasswordStrength = (password: string) => {
    let score = 0;
    let feedback = '';
    
    if (password.length >= 8) score += 1;
    if (/[a-z]/.test(password)) score += 1;
    if (/[A-Z]/.test(password)) score += 1;
    if (/\d/.test(password)) score += 1;
    if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?`~]/.test(password)) score += 1;
    
    if (score === 0) feedback = '';
    else if (score <= 2) feedback = 'Weak password';
    else if (score <= 3) feedback = 'Fair password';
    else if (score <= 4) feedback = 'Good password';
    else feedback = 'Strong password';
    
    setPasswordStrength({ score, feedback });
  };


  const resendVerificationEmail = async () => {
    try {
      setLoading(true);
      console.log('Resending ConnectX verification email to:', verificationEmail);
      
      const { data, error } = await supabase.auth.resend({
        type: 'signup',
        email: verificationEmail,
      });
      
      console.log('ConnectX resend response:', { data, error });
      
      if (error) {
        console.error('ConnectX resend error:', error);
        
        // Provide more specific error messages
        let errorMessage = error.message;
        if (error.message.includes('rate limit')) {
          errorMessage = "Too many requests. Please wait a few minutes before trying again.";
        } else if (error.message.includes('invalid email')) {
          errorMessage = "Please enter a valid email address.";
        } else if (error.message.includes('not found')) {
          errorMessage = "No account found with this email address.";
        }
        
        toast({
          title: "Failed to resend verification email",
          description: errorMessage,
          variant: "destructive",
        });
      } else {
        console.log('Email sent successfully:', data);
        toast({
          title: "Verification email sent!",
          description: "Please check your inbox and spam folder for the verification email.",
        });
      }
    } catch (err: any) {
      console.error('ConnectX resend exception:', err);
      toast({
        title: "Error",
        description: "Failed to send verification email. Please try again later.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (isNavigationBlocked()) {
      const delay = getNavigationDelay();
      toast({
        title: "Please wait",
        description: `Please wait ${Math.ceil(delay / 1000)} seconds before trying again.`,
        variant: "destructive",
      });
      return;
    }

    if (!forgotPasswordEmail) {
      toast({
        title: "Email Required",
        description: "Please enter your email address.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      const result = await NetworkRetry.retry(async () => {
        return await supabase.auth.resetPasswordForEmail(forgotPasswordEmail, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
      }, {
        maxRetries: 2,
        baseDelay: 1000,
        retryCondition: (error) => {
          return error?.code === -999 || 
                 error?.message?.includes('NSURLErrorDomain') ||
                 error?.message?.includes('network') ||
                 error?.message?.includes('timeout');
        }
      });

      if (!result.success || result.error) {
        const error = result.error;
        console.error('Password reset error:', error);
        toast({
          title: "Error",
          description: error?.message || "Failed to send password reset email",
          variant: "destructive",
        });
      } else {
        setResetEmailSent(true);
        toast({
          title: "Password Reset Email Sent",
          description: "Please check your email for password reset instructions.",
        });
      }
    } catch (err) {
      console.error('Password reset exception:', err);
      toast({
        title: "Error",
        description: "Failed to send password reset email. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const checkEmailConfirmationStatus = async () => {
    try {
      setLoading(true);
      console.log('Checking email confirmation status...');
      
      const { data: { user }, error } = await supabase.auth.getUser();
      
      if (error) {
        console.error('Error getting user:', error);
        toast({
          title: "Error",
          description: "Failed to check email status: " + error.message,
          variant: "destructive",
        });
        return;
      }
      
      if (user) {
        console.log('User found:', user.id);
        console.log('Email confirmed at:', user.email_confirmed_at);
        console.log('Email:', user.email);
        
        if (user.email_confirmed_at) {
          toast({
            title: "ConnectX Email Confirmed!",
            description: "Your email has been verified. Welcome to ConnectX! You can now sign in.",
          });
          setEmailVerificationSent(false);
          setActiveTab('signin');
        } else {
          toast({
            title: "ConnectX Email Not Yet Confirmed",
            description: "Please check your email and click the ConnectX verification link.",
          });
        }
      } else {
        toast({
          title: "No User Found",
          description: "Please try signing up again.",
          variant: "destructive",
        });
      }
    } catch (err) {
      console.error('Error checking email status:', err);
      toast({
        title: "Error",
        description: "Failed to check email status. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Function to manually confirm email for testing (remove in production)
  const manuallyConfirmEmail = async () => {
    try {
      setLoading(true);
      console.log('Manually confirming email...');
      
      // This is a workaround for testing - in production, users should click the email link
      const { data: { user }, error } = await supabase.auth.getUser();
      
      if (error || !user) {
        toast({
          title: "Error",
          description: "No user found. Please sign up first.",
          variant: "destructive",
        });
        return;
      }
      
      // Try to refresh the session to see if email was confirmed
      const { data: { session }, error: refreshError } = await supabase.auth.refreshSession();
      
      if (refreshError) {
        console.error('Session refresh error:', refreshError);
        toast({
          title: "Session Error",
          description: "Failed to refresh session: " + refreshError.message,
          variant: "destructive",
        });
        return;
      }
      
      if (session?.user?.email_confirmed_at) {
        toast({
          title: "Email Already Confirmed!",
          description: "Your email is already verified.",
        });
        setEmailVerificationSent(false);
        setActiveTab('signin');
      } else {
        toast({
          title: "Email Not Confirmed",
          description: "Please check your email and click the verification link. Email confirmation is required.",
        });
      }
    } catch (err) {
      console.error('Manual confirmation error:', err);
      toast({
        title: "Error",
        description: "Failed to check confirmation status. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Function to debug auth configuration
  const debugAuthConfig = async () => {
    try {
      console.log('🔍 Debugging Auth Configuration...');
      
      // Check current auth state
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      console.log('Current user:', user);
      console.log('User error:', userError);
      
      // Check session
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      console.log('Current session:', session);
      console.log('Session error:', sessionError);
      
      // Check auth state
      const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
        console.log('Auth state change:', event, session);
      });
      
      console.log('Auth subscription:', subscription);
      
      toast({
        title: "Debug Info",
        description: "Check console for auth configuration details",
        variant: "default",
      });
      
    } catch (err) {
      console.error('Debug error:', err);
      toast({
        title: "Debug Error",
        description: "Failed to debug auth configuration",
        variant: "destructive",
      });
    }
  };

  // No need for filtering since we're using a dropdown

  // Redirect if already logged in
  useEffect(() => {
    // Only redirect if user is logged in and not loading
    if (user && !authLoading) {
      console.log('Auth page: User detected, redirecting to feed...', user.id);
      // Direct redirect to feed page for logged in users
      navigate('/feed');
    }
  }, [user, authLoading, navigate]);

  const handleSignIn = async () => {
    if (isNavigationBlocked()) {
      const delay = getNavigationDelay();
      toast({
        title: "Please wait",
        description: `Please wait ${Math.ceil(delay / 1000)} seconds before trying again.`,
        variant: "destructive",
      });
      return;
    }

    // Enhanced input validation
    if (!signInEmail.trim()) {
      toast({
        title: "Email Required",
        description: "Please enter your email address.",
        variant: "destructive",
      });
      return;
    }
    
    if (!signInPassword.trim()) {
      toast({
        title: "Password Required",
        description: "Please enter your password.",
        variant: "destructive",
      });
      return;
    }
    
    // Basic email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(signInEmail)) {
      toast({
        title: "Invalid Email",
        description: "Please enter a valid email address.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    setError("");

    try {
      const result = await NetworkRetry.retry(async () => {
        return await signIn(signInEmail, signInPassword);
      }, {
        maxRetries: 2,
        baseDelay: 1000,
        retryCondition: (error) => {
          // Retry on network errors and iOS-specific errors
          return error?.code === -999 || 
                 error?.message?.includes('NSURLErrorDomain') ||
                 error?.message?.includes('network') ||
                 error?.message?.includes('timeout');
        }
      });

      // Check if the operation was successful
      if (!result.success || result.data?.error) {
        const error = result.data?.error || result.error;
        console.error('Sign in error:', error);
        
        let errorMessage = "Sign in failed. Please try again.";
        let errorTitle = "Sign In Failed";
        
        if (error?.message?.includes('Invalid login credentials')) {
          errorMessage = "Invalid email or password. Please check and try again.";
          errorTitle = "Invalid Credentials";
        } else if (error?.message?.includes('Email not confirmed')) {
          errorMessage = "Please confirm your email before signing in. Check your inbox.";
          errorTitle = "Email Not Confirmed";
          setEmailVerificationSent(true);
          setVerificationEmail(signInEmail);
        } else if (error?.message?.includes('User not found')) {
          errorMessage = "No account found with this email. Please sign up first.";
          errorTitle = "Account Not Found";
        } else if (error?.message?.includes('Too many requests')) {
          errorMessage = "Too many sign-in attempts. Please wait a moment and try again.";
          errorTitle = "Too Many Attempts";
        } else if (error?.message?.includes('Invalid email')) {
          errorMessage = "Please enter a valid email address.";
          errorTitle = "Invalid Email";
        } else {
          errorMessage = error?.message || "Sign in failed. Please try again.";
        }
        
        setError(errorMessage);
        toast({
          title: errorTitle,
          description: errorMessage,
          variant: "destructive",
        });
      } else {
        // Show success message immediately
        console.log('User signed in successfully');
        toast({
          title: "Welcome back!",
          description: "Successfully signed in to ConnectX.",
        });
        
        // Navigate to feed page after successful signin
        setTimeout(() => {
          navigate("/feed");
        }, 100);
      }
    } catch (err: any) {
      console.error("Sign in error:", err);
      setError("An unexpected error occurred. Please try again.");
      toast({
        title: "Sign In Error",
        description: "Failed to sign in. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async () => {
    if (isNavigationBlocked()) {
      const delay = getNavigationDelay();
      toast({
        title: "Please wait",
        description: `Please wait ${Math.ceil(delay / 1000)} seconds before trying again.`,
        variant: "destructive",
      });
      return;
    }

    if (!signUpEmail || !signUpPassword || !confirmPassword || !fullName || !username || !college || !major || !batch || !gender) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }

    // Check if "Other" is selected but no custom college name provided
    if (college === "Other" && !collegeOther.trim()) {
      toast({
        title: "Missing Information",
        description: "Please enter your college/university name.",
        variant: "destructive",
      });
      return;
    }

    if (signUpPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (signUpPassword.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    // Check for strong password requirements
    const hasLowerCase = /[a-z]/.test(signUpPassword);
    const hasUpperCase = /[A-Z]/.test(signUpPassword);
    const hasNumbers = /\d/.test(signUpPassword);
    const hasSpecialChar = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?`~]/.test(signUpPassword);

    if (!hasLowerCase || !hasUpperCase || !hasNumbers || !hasSpecialChar) {
      setError("Password must contain at least one lowercase letter, one uppercase letter, one number, and one special character.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      // Determine the final college value
      let finalCollege = college === "Other" ? collegeOther : college;
      let finalMajor = major;
      
      // If college is selected from dropdown, get the college name
      if (college && college !== "Other") {
        const selectedCollege = colleges.find(c => c.id === college);
        if (selectedCollege) {
          finalCollege = selectedCollege.name;
        }
      }
      
      // If major is selected from dropdown, get the branch name
      if (major && college && college !== "Other") {
        const selectedBranch = branches.find(b => b.id === major);
        if (selectedBranch) {
          finalMajor = selectedBranch.name;
        }
      }
      
      const result = await NetworkRetry.retry(async () => {
        return await signUp(signUpEmail, signUpPassword, {
          full_name: fullName,
          username: username,
          college: finalCollege,
          major: finalMajor,
          batch: batch,
          gender: gender,
        });
      }, {
        maxRetries: 2,
        baseDelay: 1000,
        retryCondition: (error) => {
          return error?.code === -999 || 
                 error?.message?.includes('NSURLErrorDomain') ||
                 error?.message?.includes('network') ||
                 error?.message?.includes('timeout');
        }
      });

      if (!result.success || result.data?.error) {
        const error = result.data?.error || result.error;
        console.error('Sign up error details:', error);
        
        let errorMessage = error?.message || 'Sign up failed';
        if (error?.message?.includes('User already registered')) {
          errorMessage = "An account with this email already exists. Please sign in instead.";
        } else if (error?.message?.includes('Invalid email')) {
          errorMessage = "Please enter a valid email address.";
        } else if (error?.message?.includes('Password should be at least') || error?.message?.includes('weak_password')) {
          errorMessage = "Password must be at least 8 characters long and contain uppercase, lowercase, numbers, and special characters.";
        } else if (error?.message?.includes('Signup is disabled')) {
          errorMessage = "Account creation is currently disabled. Please contact support.";
        } else if (error?.message?.includes('Email rate limit exceeded')) {
          errorMessage = "Too many signup attempts. Please wait a few minutes and try again.";
        }
        
        setError(errorMessage);
        toast({
          title: "Sign Up Failed",
          description: errorMessage,
          variant: "destructive",
        });
      } else {
        setEmailVerificationSent(true);
        setVerificationEmail(signUpEmail);
        
        // Check if email confirmation is required
        const { data: { user } } = await supabase.auth.getUser();
        if (user && !user.email_confirmed_at) {
          console.log('ConnectX user created, email confirmation required');
          toast({
            title: "Welcome to ConnectX!",
            description: "Please check your email to verify your account and start connecting with your campus community. Check spam folder if not found.",
          });
        } else {
          console.log('ConnectX user created and email confirmed');
          toast({
            title: "Welcome to ConnectX!",
            description: "Your account is ready! Start connecting with your campus community.",
          });
        }
      }
    } catch (err: any) {
      console.error("Sign up error:", err);
      setError("An unexpected error occurred. Please try again.");
      toast({
        title: "Sign Up Error",
        description: "Failed to create account. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const checkUserStatus = async () => {
    if (!user) return;
    
    console.log('Checking user status for:', user.id);
    
    // Always redirect to feed when user is logged in
    console.log('User logged in, redirecting to feed...');
    navigate('/feed');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-gray-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo and Title */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-purple-500 to-purple-600 rounded-full mb-4 shadow-lg">
            <span className="text-2xl font-bold text-white">X</span>
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Connect X</h1>
          <p className="text-purple-200 text-sm">Join the exclusive verified student network</p>
        </div>

        {/* Main Auth Card */}
        <Card className="bg-gray-800/50 backdrop-blur-sm border-gray-700/50 shadow-2xl">
          <CardHeader className="text-center pb-4">
            <CardTitle className="text-2xl font-semibold text-white mb-2">Welcome</CardTitle>
            <CardDescription className="text-gray-300 text-sm">
              Sign in to your account or create a new one
            </CardDescription>
          </CardHeader>
          
          <CardContent className="px-6 pb-6">
            {/* Tabs */}
            <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'signin' | 'signup' | 'forgot-password')} className="w-full">
              <TabsList className="grid w-full grid-cols-3 bg-gray-700/50 border-gray-600/50 h-10">
                <TabsTrigger 
                  value="signin" 
                  className="text-gray-300 data-[state=active]:bg-purple-600 data-[state=active]:text-white data-[state=active]:shadow-lg transition-all duration-200 text-sm font-medium flex items-center justify-center"
                >
                  Sign In
                </TabsTrigger>
                <TabsTrigger 
                  value="signup" 
                  className="text-gray-300 data-[state=active]:bg-purple-600 data-[state=active]:text-white data-[state=active]:shadow-lg transition-all duration-200 text-sm font-medium flex items-center justify-center"
                >
                  Sign Up
                </TabsTrigger>
                <TabsTrigger 
                  value="forgot-password" 
                  className="text-gray-300 data-[state=active]:bg-purple-600 data-[state=active]:text-white data-[state=active]:shadow-lg transition-all duration-200 text-sm font-medium flex items-center justify-center"
                >
                  Reset
                </TabsTrigger>
              </TabsList>

              {/* Sign In Tab */}
              <TabsContent value="signin" className="mt-6">
                <div className="space-y-5">
                  <div className="space-y-2">
                    <Label htmlFor="signin-email" className="text-white text-sm font-medium">Email</Label>
                    <Input
                      id="signin-email"
                      type="email"
                      placeholder="your.email@example.com"
                      value={signInEmail}
                      onChange={(e) => {
                        setSignInEmail(e.target.value);
                        if (error) setError(""); // Clear error when user starts typing
                      }}
                      className="bg-gray-700/50 border-gray-600/50 text-white placeholder:text-gray-400 focus:border-purple-500 focus:ring-purple-500/20 h-11"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="signin-password" className="text-white text-sm font-medium">Password</Label>
                    <div className="relative">
                      <Input
                        id="signin-password"
                        type={showSignInPassword ? "text" : "password"}
                        placeholder="Enter your password"
                        value={signInPassword}
                        onChange={(e) => {
                          setSignInPassword(e.target.value);
                          if (error) setError(""); // Clear error when user starts typing
                        }}
                        className="bg-gray-700/50 border-gray-600/50 text-white placeholder:text-gray-400 focus:border-purple-500 focus:ring-purple-500/20 h-11 pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowSignInPassword(!showSignInPassword)}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white transition-colors duration-200"
                      >
                        {showSignInPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => setActiveTab('forgot-password')}
                        className="text-sm text-purple-400 hover:text-purple-300 transition-colors duration-200 underline-offset-2 hover:underline"
                      >
                        Forgot Password?
                      </button>
                    </div>
                  </div>

                  <Button 
                    onClick={handleSignIn} 
                    disabled={loading || !signInEmail.trim() || !signInPassword.trim()}
                    className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-medium py-3 h-11 transition-all duration-200 shadow-lg hover:shadow-purple-500/25 mt-6"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
                        Signing In...
                      </>
                    ) : (
                      "Sign In"
                    )}
                  </Button>


                </div>

                {/* Feature List */}
                <div className="pt-6 border-t border-gray-600/50">
                  <div className="space-y-3">
                    <div className="flex items-center gap-3 text-sm text-gray-300">
                      <Shield className="w-4 h-4 text-purple-400" />
                      <span>Verified students only</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm text-gray-300">
                      <Users className="w-4 h-4 text-purple-400" />
                      <span>Connect with your campus</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm text-gray-300">
                      <GraduationCap className="w-4 h-4 text-purple-400" />
                      <span>Academic networking platform</span>
                    </div>
                  </div>
                </div>
              </TabsContent>

              {/* Sign Up Tab */}
              <TabsContent value="signup" className="mt-6">
                <div className="space-y-5">
                  <div className="space-y-2">
                    <Label htmlFor="signup-fullname" className="text-white text-sm font-medium">Full Name</Label>
                    <Input
                      id="signup-fullname"
                      type="text"
                      placeholder="Enter your full name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="bg-gray-700/50 border-gray-600/50 text-white placeholder:text-gray-400 focus:border-purple-500 focus:ring-purple-500/20 h-11"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="signup-username" className="text-white text-sm font-medium">Username</Label>
                    <Input
                      id="signup-username"
                      type="text"
                      placeholder="Choose a username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="bg-gray-700/50 border-gray-600/50 text-white placeholder:text-gray-400 focus:border-purple-500 focus:ring-purple-500/20 h-11"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="signup-gender" className="text-white text-sm font-medium">Gender *</Label>
                    <Select value={gender} onValueChange={setGender}>
                      <SelectTrigger className="bg-gray-700/50 border-gray-600/50 text-white focus:border-purple-500 focus:ring-purple-500/20 h-11">
                        <SelectValue placeholder="Select your gender" />
                      </SelectTrigger>
                      <SelectContent className="bg-gray-800 border-gray-700">
                        <SelectItem value="male" className="text-white hover:bg-gray-700">Male</SelectItem>
                        <SelectItem value="female" className="text-white hover:bg-gray-700">Female</SelectItem>
                        <SelectItem value="other" className="text-white hover:bg-gray-700">Other</SelectItem>
                        <SelectItem value="prefer-not-to-say" className="text-white hover:bg-gray-700">Prefer not to say</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="signup-college" className="text-white text-sm font-medium">College / University *</Label>
                    <Select 
                      value={college} 
                      onValueChange={(value) => {
                        setCollege(value);
                        if (value !== "Other") {
                          fetchBranches(value);
                        }
                      }}
                    >
                      <SelectTrigger className="bg-gray-700/50 border-gray-600/50 text-white focus:border-purple-500 focus:ring-purple-500/20 h-11">
                        <SelectValue placeholder="Select your college/university" />
                      </SelectTrigger>
                      <SelectContent className="bg-gray-800 border-gray-700 max-h-60">
                        {collegesLoading ? (
                          <SelectItem value="loading" disabled className="text-white">
                            Loading colleges...
                          </SelectItem>
                        ) : (
                          <>
                            {colleges.map((collegeOption) => (
                              <SelectItem 
                                key={collegeOption.id} 
                                value={collegeOption.id} 
                                className="text-white hover:bg-gray-700"
                              >
                                {collegeOption.name}
                                {collegeOption.city && ` - ${collegeOption.city}`}
                              </SelectItem>
                            ))}
                            <SelectItem value="Other" className="text-white hover:bg-gray-700">
                              Other (Please specify)
                            </SelectItem>
                          </>
                        )}
                      </SelectContent>
                    </Select>
                    {college === "Other" && (
                      <Input
                        id="signup-college-other"
                        type="text"
                        placeholder="Enter your college/university name"
                        value={collegeOther}
                        onChange={(e) => setCollegeOther(e.target.value)}
                        className="bg-gray-700/50 border-gray-600/50 text-white placeholder:text-gray-400 focus:border-purple-500 focus:ring-purple-500/20 h-11"
                      />
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="signup-major" className="text-white text-sm font-medium">Branch / Field of Study *</Label>
                    {college && college !== "Other" ? (
                      <Select value={major} onValueChange={setMajor}>
                        <SelectTrigger className="bg-gray-700/50 border-gray-600/50 text-white focus:border-purple-500 focus:ring-purple-500/20 h-11">
                          <SelectValue placeholder="Select your branch" />
                        </SelectTrigger>
                        <SelectContent className="bg-gray-800 border-gray-700 max-h-60">
                          {branches.length > 0 ? (
                            branches.map((branch) => (
                              <SelectItem 
                                key={branch.id} 
                                value={branch.id} 
                                className="text-white hover:bg-gray-700"
                              >
                                {branch.name}
                                {branch.short_name && ` (${branch.short_name})`}
                              </SelectItem>
                            ))
                          ) : (
                            <SelectItem value="no-branches" disabled className="text-white">
                              No branches available for this college
                            </SelectItem>
                          )}
                        </SelectContent>
                      </Select>
                    ) : college === "Other" ? (
                      <Input
                        id="signup-major"
                        type="text"
                        placeholder="e.g., Computer Science and Engineering"
                        value={major}
                        onChange={(e) => setMajor(e.target.value)}
                        className="bg-gray-700/50 border-gray-600/50 text-white placeholder:text-gray-400 focus:border-purple-500 focus:ring-purple-500/20 h-11"
                      />
                    ) : (
                      <div className="p-3 bg-gray-700/30 border border-gray-600/50 rounded-md">
                        <p className="text-gray-400 text-sm">Please select a college first to see available branches</p>
                      </div>
                    )}
                    {college && college !== "Other" && branches.length === 0 && (
                      <div className="mt-1">
                        <span className="text-xs text-yellow-400">No branches configured for this college. Please contact admin.</span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="signup-batch" className="text-white text-sm font-medium">Year</Label>
                    <Select value={batch} onValueChange={setBatch}>
                      <SelectTrigger className="bg-gray-700/50 border-gray-600/50 text-white focus:border-purple-500 focus:ring-purple-500/20 h-11">
                        <SelectValue placeholder="Select your year" />
                      </SelectTrigger>
                      <SelectContent className="bg-gray-800 border-gray-700">
                        <SelectItem value="1" className="text-white hover:bg-gray-700">1st Year</SelectItem>
                        <SelectItem value="2" className="text-white hover:bg-gray-700">2nd Year</SelectItem>
                        <SelectItem value="3" className="text-white hover:bg-gray-700">3rd Year</SelectItem>
                        <SelectItem value="4" className="text-white hover:bg-gray-700">4th Year</SelectItem>
                        <SelectItem value="5" className="text-white hover:bg-gray-700">5th Year</SelectItem>
                        <SelectItem value="graduate" className="text-white hover:bg-gray-700">Graduate</SelectItem>
                        <SelectItem value="postgraduate" className="text-white hover:bg-gray-700">Postgraduate</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="signup-email" className="text-white text-sm font-medium">Email</Label>
                    <Input
                      id="signup-email"
                      type="email"
                      placeholder="your.email@example.com"
                      value={signUpEmail}
                      onChange={(e) => setSignUpEmail(e.target.value)}
                      className="bg-gray-700/50 border-gray-600/50 text-white placeholder:text-gray-400 focus:border-purple-500 focus:ring-purple-500/20 h-11"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="signup-password" className="text-white text-sm font-medium">Password</Label>
                    <div className="relative">
                      <Input
                        id="signup-password"
                        type={showSignUpPassword ? "text" : "password"}
                        placeholder="Create a strong password"
                        value={signUpPassword}
                        onChange={(e) => {
                          setSignUpPassword(e.target.value);
                          calculatePasswordStrength(e.target.value);
                        }}
                        className="bg-gray-700/50 border-gray-600/50 text-white placeholder:text-gray-400 focus:border-purple-500 focus:ring-purple-500/20 h-11 pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowSignUpPassword(!showSignUpPassword)}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white transition-colors duration-200"
                      >
                        {showSignUpPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                    {signUpPassword && (
                      <div className="mt-2 space-y-1">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-gray-700/30 rounded-full h-2">
                            <div 
                              className={`h-2 rounded-full transition-all duration-300 ${
                                passwordStrength.score <= 2 ? 'bg-red-500' :
                                passwordStrength.score <= 3 ? 'bg-yellow-500' :
                                passwordStrength.score <= 4 ? 'bg-blue-500' : 'bg-green-500'
                              }`}
                              style={{ width: `${(passwordStrength.score / 5) * 100}%` }}
                            />
                          </div>
                          <span className={`text-xs font-medium ${
                            passwordStrength.score <= 2 ? 'text-red-400' :
                            passwordStrength.score <= 3 ? 'text-yellow-400' :
                            passwordStrength.score <= 4 ? 'text-blue-400' : 'text-green-400'
                          }`}>
                            {passwordStrength.feedback}
                          </span>
                        </div>
                        <div className="text-xs text-gray-400">
                          Password must contain: uppercase, lowercase, numbers, and special characters
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="confirm-password" className="text-white text-sm font-medium">Confirm Password</Label>
                    <div className="relative">
                      <Input
                        id="confirm-password"
                        type={showConfirmPassword ? "text" : "password"}
                        placeholder="Confirm your password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="bg-gray-700/50 border-gray-600/50 text-white placeholder:text-gray-400 focus:border-purple-500 focus:ring-purple-500/20 h-11 pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white transition-colors duration-200"
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <Button 
                    onClick={handleSignUp} 
                    disabled={loading || !signUpEmail || !signUpPassword || !fullName || !username || !gender || !college || !major || !batch || !confirmPassword || (college === "Other" && !collegeOther.trim())}
                    className="w-full bg-purple-600 hover:bg-purple-700 text-white font-medium py-3 h-11 transition-all duration-200 shadow-lg hover:shadow-purple-500/25 mt-6"
                  >
                    {loading ? (
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    ) : null}
                    Create Account
                  </Button>
                </div>
              </TabsContent>

              {/* Forgot Password Tab */}
              <TabsContent value="forgot-password" className="mt-6">
                <div className="space-y-5">
                  {!resetEmailSent ? (
                    <>
                      <div className="text-center mb-6">
                        <h3 className="text-lg font-semibold text-white mb-2">Reset Your Password</h3>
                        <p className="text-gray-300 text-sm">
                          Enter your email address and we'll send you a link to reset your password.
                        </p>
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="forgot-password-email" className="text-white text-sm font-medium">Email</Label>
                        <Input
                          id="forgot-password-email"
                          type="email"
                          placeholder="your.email@example.com"
                          value={forgotPasswordEmail}
                          onChange={(e) => setForgotPasswordEmail(e.target.value)}
                          className="bg-gray-700/50 border-gray-600/50 text-white placeholder:text-gray-400 focus:border-purple-500 focus:ring-purple-500/20 h-11"
                        />
                      </div>

                      <Button 
                        onClick={handleForgotPassword} 
                        disabled={loading || !forgotPasswordEmail}
                        className="w-full bg-purple-600 hover:bg-purple-700 text-white font-medium py-3 h-11 transition-all duration-200 shadow-lg hover:shadow-purple-500/25 mt-6"
                      >
                        {loading ? (
                          <Loader2 className="w-4 h-4 animate-spin mr-2" />
                        ) : null}
                        Send Reset Email
                      </Button>

                      <div className="text-center pt-2">
                        <button
                          type="button"
                          onClick={() => setActiveTab('signin')}
                          className="text-sm text-purple-400 hover:text-purple-300 transition-colors duration-200 underline-offset-2 hover:underline"
                        >
                          ← Back to Sign In
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="text-center p-4 bg-green-500/20 border border-green-500/30 rounded-lg">
                      <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-3">
                        <svg className="w-8 h-8 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                        </svg>
                      </div>
                      <h3 className="text-lg font-semibold text-green-400 mb-2">
                        Password Reset Email Sent!
                      </h3>
                      <p className="text-green-300 text-sm mb-3">
                        We've sent a password reset link to:
                      </p>
                      <p className="text-white font-mono text-sm bg-green-500/20 px-3 py-2 rounded mb-4">
                        {forgotPasswordEmail}
                      </p>
                      <div className="space-y-3 text-left bg-green-500/10 p-3 rounded border border-green-500/20">
                        <div className="flex items-start space-x-2">
                          <span className="text-green-400 text-sm">1.</span>
                          <span className="text-green-300 text-sm">Check your email inbox (and spam folder)</span>
                        </div>
                        <div className="flex items-start space-x-2">
                          <span className="text-green-400 text-sm">2.</span>
                          <span className="text-green-300 text-sm">Click the password reset link in the email</span>
                        </div>
                        <div className="flex items-start space-x-2">
                          <span className="text-green-400 text-sm">3.</span>
                          <span className="text-green-300 text-sm">Create a new password and sign in</span>
                        </div>
                      </div>
                      <div className="mt-4">
                        <Button
                          onClick={() => {
                            setResetEmailSent(false);
                            setForgotPasswordEmail('');
                            setActiveTab('signin');
                          }}
                          variant="outline"
                          size="sm"
                          className="border-green-500/30 text-green-400 hover:bg-green-500/20"
                        >
                          ← Back to Sign In
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </TabsContent>
            </Tabs>

            {/* Error Display */}
            {error && (
              <Alert variant="destructive" className="bg-red-500/20 border-red-500/50">
                <AlertDescription className="text-red-200">{error}</AlertDescription>
              </Alert>
            )}

            {/* Email Verification Message */}
            {emailVerificationSent && (
              <div className="mt-6 p-4 bg-green-500/20 border border-green-500/30 rounded-lg">
                <div className="text-center">
                  <div className="w-12 h-12 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-3">
                    <svg className="w-6 h-6 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-semibold text-green-400 mb-2">
                    Welcome to ConnectX!
                  </h3>
                  <p className="text-green-300 text-sm mb-3">
                    We've sent a verification email to:
                  </p>
                  <p className="text-white font-mono text-sm bg-green-500/20 px-3 py-2 rounded mb-4 break-all">
                    {verificationEmail}
                  </p>
                  <div className="space-y-2 text-left bg-green-500/10 p-3 rounded border border-green-500/20 mb-4">
                    <div className="flex items-start space-x-2">
                      <span className="text-green-400 text-sm">1.</span>
                      <span className="text-green-300 text-sm">Check your email inbox (and spam folder)</span>
                    </div>
                    <div className="flex items-start space-x-2">
                      <span className="text-green-400 text-sm">2.</span>
                      <span className="text-green-300 text-sm">Click the verification link in the email</span>
                    </div>
                    <div className="flex items-start space-x-2">
                      <span className="text-green-400 text-sm">3.</span>
                      <span className="text-green-300 text-sm">Return here to sign in</span>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <Button
                      onClick={resendVerificationEmail}
                      className="w-full bg-green-500 hover:bg-green-600 text-white"
                      disabled={loading}
                    >
                      {loading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Sending...
                        </>
                      ) : (
                        'Resend Email'
                      )}
                    </Button>
                    <Button
                      onClick={() => setEmailVerificationSent(false)}
                      variant="outline"
                      className="w-full border-green-500/30 text-green-400 hover:bg-green-500/20"
                    >
                      Back to Sign Up
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* Back to Home Link */}
            <div className="text-center pt-4">
              <Link to="/" className="text-purple-300 hover:text-purple-200 text-sm transition-colors duration-200">
                ← Back to home
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};