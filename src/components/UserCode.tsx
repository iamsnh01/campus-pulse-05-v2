import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Copy, 
  Check, 
  Eye, 
  EyeOff, 
  Shield, 
  Key,
  Mail,
  Info
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { generateUserCode } from '@/lib/userCodeGenerator';

interface UserCodeProps {
  userCode: string | null;
  email: string;
  isOwnProfile: boolean;
}

export const UserCode: React.FC<UserCodeProps> = ({ 
  userCode, 
  email, 
  isOwnProfile 
}) => {
  const [copied, setCopied] = useState(false);
  const [showCode, setShowCode] = useState(false);
  const { toast } = useToast();


  // Generate unique code based on email (always generate from email for consistency)
  const uniqueCode = useMemo(() => {
    return generateUserCode(email); // Always generate from email for consistency
  }, [email]);

  const handleCopyCode = async () => {
    if (!uniqueCode) return;
    
    try {
      await navigator.clipboard.writeText(uniqueCode);
      setCopied(true);
      toast({
        title: "User Code Copied!",
        description: `Your unique code ${uniqueCode} has been copied to clipboard.`,
        duration: 3000,
      });
      
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      toast({
        title: "Copy Failed",
        description: "Failed to copy user code to clipboard.",
        variant: "destructive",
      });
    }
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(email);
      toast({
        title: "Email Copied!",
        description: "Your email has been copied to clipboard.",
        duration: 3000,
      });
    } catch (error) {
      toast({
        title: "Copy Failed",
        description: "Failed to copy email to clipboard.",
        variant: "destructive",
      });
    }
  };

  if (!isOwnProfile) {
    return null; // Don't show user code to other users
  }

  return (
    <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20 border-blue-200 dark:border-blue-800 w-full shadow-lg relative z-10">
      <CardHeader className="pb-3">
        <CardTitle className="text-blue-700 dark:text-blue-300 flex items-center gap-2 text-sm sm:text-base">
          <Shield className="h-4 w-4" />
          Your Unique Code
          <Badge variant="outline" className="text-xs bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-700">
            Private
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* User Code Display */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              User Code
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowCode(!showCode)}
              className="h-6 w-6 p-0 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            >
              {showCode ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
            </Button>
          </div>
          
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="flex-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 min-h-[40px] flex items-center">
              <div className="flex items-center gap-2 w-full">
                <Key className="h-4 w-4 text-blue-500 flex-shrink-0" />
                <span className="font-mono text-base sm:text-lg font-bold text-blue-600 dark:text-blue-400 break-all">
                  {showCode ? uniqueCode : '••••••••'}
                </span>
              </div>
            </div>
            
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopyCode}
              disabled={!uniqueCode}
              className="h-8 px-3 border-blue-200 dark:border-blue-800 hover:bg-blue-50 dark:hover:bg-blue-950/20 flex-shrink-0"
            >
              {copied ? (
                <Check className="h-3 w-3 text-green-500" />
              ) : (
                <Copy className="h-3 w-3" />
              )}
            </Button>
          </div>
        </div>

        {/* Email Display */}
        <div className="space-y-2">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Linked Email
          </span>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="flex-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 min-h-[40px] flex items-center">
              <div className="flex items-center gap-2 w-full">
                <Mail className="h-4 w-4 text-gray-500 flex-shrink-0" />
                <span className="text-sm text-gray-600 dark:text-gray-400 break-all">
                  {email}
                </span>
              </div>
            </div>
            
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopyEmail}
              className="h-8 px-3 border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 flex-shrink-0"
            >
              <Copy className="h-3 w-3" />
            </Button>
          </div>
        </div>

        {/* Info Message */}
        <div className="bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
          <div className="flex items-start gap-2">
            <Info className="h-4 w-4 text-blue-500 mt-0.5 flex-shrink-0" />
            <div className="text-xs sm:text-sm text-blue-700 dark:text-blue-300">
              <p className="font-medium mb-1">Your Unique Identity</p>
              <p className="leading-relaxed">
                This code is generated from your email address and is unique to you. 
                It's only visible to you and can be used for verification purposes.
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
