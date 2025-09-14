import { memo } from 'react';
import { Button } from '@/components/ui/button';
import { Chrome } from 'lucide-react';

interface OptimizedAuthProps {
  loading: boolean;
  onGoogleSignIn: () => void;
}

export const OptimizedAuth = memo(({ loading, onGoogleSignIn }: OptimizedAuthProps) => {
  return (
    <>
      <div className="relative my-4 sm:my-6">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-gray-600/50"></div>
        </div>
        <div className="relative flex justify-center text-xs sm:text-sm">
          <span className="bg-gray-800 px-3 sm:px-4 text-gray-400">Or continue with</span>
        </div>
      </div>

      <Button
        onClick={onGoogleSignIn}
        disabled={loading}
        type="button"
        variant="outline"
        className="w-full border-gray-600/50 hover:bg-gray-700/50 text-white font-medium py-2.5 sm:py-3 h-10 sm:h-11 transition-all duration-200 text-sm sm:text-base"
      >
        <Chrome className="w-4 h-4 sm:w-5 sm:h-5 mr-2" />
        Sign in with Google
      </Button>
    </>
  );
});

OptimizedAuth.displayName = 'OptimizedAuth';