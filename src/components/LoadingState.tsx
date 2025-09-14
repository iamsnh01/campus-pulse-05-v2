import React from 'react';
import { Loader2, AlertCircle, Wifi, WifiOff } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface LoadingStateProps {
  type?: 'loading' | 'error' | 'network-error' | 'ios-error';
  title?: string;
  description?: string;
  onRetry?: () => void;
  onGoHome?: () => void;
  showSpinner?: boolean;
  className?: string;
}

export const LoadingState: React.FC<LoadingStateProps> = ({
  type = 'loading',
  title,
  description,
  onRetry,
  onGoHome,
  showSpinner = true,
  className = ''
}) => {
  const getContent = () => {
    switch (type) {
      case 'loading':
        return {
          icon: <Loader2 className="w-10 h-10 text-blue-400 animate-spin" />,
          bgColor: 'bg-blue-500/20',
          borderColor: 'border-blue-500/30',
          title: title || 'Loading...',
          description: description || 'Please wait while we process your request.',
          iconBg: 'bg-blue-500/20'
        };
      
      case 'error':
        return {
          icon: <AlertCircle className="w-10 h-10 text-red-400" />,
          bgColor: 'bg-red-500/20',
          borderColor: 'border-red-500/30',
          title: title || 'Something went wrong',
          description: description || 'We encountered an unexpected error. Please try again.',
          iconBg: 'bg-red-500/20'
        };
      
      case 'network-error':
        return {
          icon: <WifiOff className="w-10 h-10 text-orange-400" />,
          bgColor: 'bg-orange-500/20',
          borderColor: 'border-orange-500/30',
          title: title || 'Network Error',
          description: description || 'Unable to connect to the server. Please check your internet connection.',
          iconBg: 'bg-orange-500/20'
        };
      
      case 'ios-error':
        return {
          icon: <AlertCircle className="w-10 h-10 text-purple-400" />,
          bgColor: 'bg-purple-500/20',
          borderColor: 'border-purple-500/30',
          title: title || 'Navigation Error',
          description: description || 'iOS navigation was interrupted. This is common on mobile devices.',
          iconBg: 'bg-purple-500/20'
        };
      
      default:
        return {
          icon: <Loader2 className="w-10 h-10 text-blue-400 animate-spin" />,
          bgColor: 'bg-blue-500/20',
          borderColor: 'border-blue-500/30',
          title: title || 'Loading...',
          description: description || 'Please wait while we process your request.',
          iconBg: 'bg-blue-500/20'
        };
    }
  };

  const content = getContent();

  return (
    <div className={`min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center p-4 ${className}`}>
      <Card className="w-full max-w-md bg-gray-800/50 border-gray-600/50 text-white shadow-2xl">
        <CardHeader className="text-center space-y-4">
          <div className={`w-20 h-20 ${content.iconBg} rounded-full flex items-center justify-center mx-auto`}>
            {content.icon}
          </div>
          <CardTitle className="text-2xl font-bold text-white">
            {content.title}
          </CardTitle>
          <CardDescription className="text-gray-300">
            {content.description}
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-6">
          {type === 'ios-error' && (
            <div className="space-y-3 text-left bg-purple-500/10 p-4 rounded border border-purple-500/20">
              <div className="flex items-start space-x-2">
                <span className="text-purple-400 text-sm">📱</span>
                <span className="text-purple-300 text-sm">Common on iOS devices with slow connections</span>
              </div>
              <div className="flex items-start space-x-2">
                <span className="text-purple-400 text-sm">🔄</span>
                <span className="text-purple-300 text-sm">Try refreshing or waiting a moment</span>
              </div>
              <div className="flex items-start space-x-2">
                <span className="text-purple-400 text-sm">📶</span>
                <span className="text-purple-300 text-sm">Check your network connection</span>
              </div>
            </div>
          )}

          {type === 'network-error' && (
            <div className="space-y-3 text-left bg-orange-500/10 p-4 rounded border border-orange-500/20">
              <div className="flex items-start space-x-2">
                <span className="text-orange-400 text-sm">🌐</span>
                <span className="text-orange-300 text-sm">Check your internet connection</span>
              </div>
              <div className="flex items-start space-x-2">
                <span className="text-orange-400 text-sm">📶</span>
                <span className="text-orange-300 text-sm">Try switching between WiFi and mobile data</span>
              </div>
              <div className="flex items-start space-x-2">
                <span className="text-orange-400 text-sm">🔄</span>
                <span className="text-orange-300 text-sm">Refresh the page after reconnecting</span>
              </div>
            </div>
          )}

          <div className="space-y-3">
            {onRetry && (
              <Button 
                onClick={onRetry}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 transition-all duration-200 shadow-lg hover:shadow-blue-500/25"
              >
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Try Again
              </Button>
            )}
            
            {onGoHome && (
              <Button 
                onClick={onGoHome}
                variant="outline"
                className="w-full border-gray-500/30 text-gray-300 hover:bg-gray-500/20"
              >
                Go to Home
              </Button>
            )}
          </div>

          {type === 'loading' && showSpinner && (
            <div className="text-center">
              <div className="inline-flex items-center space-x-2 text-sm text-gray-400">
                <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
