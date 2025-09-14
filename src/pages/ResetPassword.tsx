import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Loader2, Lock, CheckCircle, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

export const ResetPassword = () => {
  const [loading, setLoading] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordReset, setPasswordReset] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [session, setSession] = useState<any>(null);

  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // Check if we have a session from the password reset link
    const checkSession = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (error) {
          console.error('Error getting session:', error);
          setError('Failed to verify reset link. Please try again.');
          return;
        }

        if (session) {
          setSession(session);
          console.log('Password reset session found:', session);
        } else {
          console.log('No password reset session found');
          setError('Invalid or expired reset link. Please request a new password reset.');
        }
      } catch (err) {
        console.error('Error checking session:', err);
        setError('Failed to verify reset link. Please try again.');
      }
    };

    checkSession();
  }, []);

  const handlePasswordReset = async () => {
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }

    if (!session) {
      setError('No valid reset session found. Please request a new password reset.');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      console.log('Resetting password for user:', session.user?.email);

      const { error } = await supabase.auth.updateUser({
        password: newPassword
      });

      if (error) {
        console.error('Password reset error:', error);
        setError(error.message);
        return;
      }

      console.log('Password reset successful');
      setPasswordReset(true);

      toast({
        title: "Password Reset Successful!",
        description: "Your password has been updated. You can now sign in with your new password.",
      });

      // Sign out the user after password reset
      await supabase.auth.signOut();

    } catch (err) {
      console.error('Password reset exception:', err);
      setError('Failed to reset password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleBackToSignIn = () => {
    navigate('/auth');
  };

  if (passwordReset) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center p-4">
        <Card className="w-full max-w-md bg-gray-800/50 border-gray-600/50 text-white shadow-2xl">
          <CardHeader className="text-center space-y-4">
            <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle className="w-10 h-10 text-green-400" />
            </div>
            <CardTitle className="text-2xl font-bold text-green-400">
              Password Reset Complete!
            </CardTitle>
            <CardDescription className="text-gray-300">
              Your password has been successfully updated.
            </CardDescription>
          </CardHeader>
          
          <CardContent className="space-y-6">
            <div className="text-center space-y-4">
              <p className="text-gray-300">
                You can now sign in to ConnectX with your new password.
              </p>
              
              <div className="space-y-3 text-left bg-green-500/10 p-4 rounded border border-green-500/20">
                <div className="flex items-start space-x-2">
                  <span className="text-green-400 text-sm">✅</span>
                  <span className="text-green-300 text-sm">Password updated successfully</span>
                </div>
                <div className="flex items-start space-x-2">
                  <span className="text-green-400 text-sm">🔐</span>
                  <span className="text-green-300 text-sm">New password is now active</span>
                </div>
                <div className="flex items-start space-x-2">
                  <span className="text-green-400 text-sm">📱</span>
                  <span className="text-green-300 text-sm">Ready to sign in to ConnectX</span>
                </div>
              </div>
            </div>

            <Button 
              onClick={handleBackToSignIn}
              className="w-full bg-green-600 hover:bg-green-700 text-white font-medium py-3 transition-all duration-200 shadow-lg hover:shadow-green-500/25"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Sign In to ConnectX
            </Button>

            <div className="text-center">
              <Link to="/" className="text-purple-300 hover:text-purple-200 text-sm transition-colors duration-200">
                ← Back to home
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center p-4">
      <Card className="w-full max-w-md bg-gray-800/50 border-gray-600/50 text-white shadow-2xl">
        <CardHeader className="text-center space-y-4">
          <div className="w-20 h-20 bg-purple-500/20 rounded-full flex items-center justify-center mx-auto">
            <Lock className="w-10 h-10 text-purple-400" />
          </div>
          <CardTitle className="text-2xl font-bold text-white">
            Reset Your Password
          </CardTitle>
          <CardDescription className="text-gray-300">
            {session ? 
              `Enter a new password for ${session.user?.email}` : 
              'Verifying your reset link...'
            }
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-6">
          {error && (
            <Alert variant="destructive" className="bg-red-500/20 border-red-500/50">
              <AlertDescription className="text-red-200">{error}</AlertDescription>
            </Alert>
          )}

          {session ? (
            <div className="space-y-4">
              <div>
                <Label htmlFor="new-password" className="text-white text-sm font-medium">New Password</Label>
                <Input
                  id="new-password"
                  type="password"
                  placeholder="Enter your new password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="mt-2 bg-gray-700/50 border-gray-600/50 text-white placeholder:text-gray-400 focus:border-purple-500 focus:ring-purple-500/20"
                />
                <p className="text-xs text-gray-400 mt-1">Must be at least 6 characters long</p>
              </div>
              
              <div>
                <Label htmlFor="confirm-password" className="text-white text-sm font-medium">Confirm New Password</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  placeholder="Confirm your new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="mt-2 bg-gray-700/50 border-gray-600/50 text-white placeholder:text-gray-400 focus:border-purple-500 focus:ring-purple-500/20"
                />
              </div>

              <Button 
                onClick={handlePasswordReset} 
                disabled={loading || !newPassword || !confirmPassword || newPassword !== confirmPassword}
                className="w-full bg-purple-600 hover:bg-purple-700 text-white font-medium py-3 transition-all duration-200 shadow-lg hover:shadow-purple-500/25 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : null}
                Reset Password
              </Button>

              <div className="text-center">
                <button
                  type="button"
                  onClick={handleBackToSignIn}
                  className="text-sm text-purple-400 hover:text-purple-300 transition-colors duration-200 underline-offset-2 hover:underline"
                >
                  ← Back to Sign In
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center space-y-4">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500 mx-auto"></div>
              <p className="text-gray-300">Verifying your password reset link...</p>
              
              <div className="pt-4">
                <Button
                  onClick={handleBackToSignIn}
                  variant="outline"
                  className="border-purple-500/30 text-purple-400 hover:bg-purple-500/20"
                >
                  ← Back to Sign In
                </Button>
              </div>
            </div>
          )}

          <div className="text-center pt-4">
            <Link to="/" className="text-purple-300 hover:text-purple-200 text-sm transition-colors duration-200">
              ← Back to home
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
