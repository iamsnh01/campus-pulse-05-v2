import React, { useState, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { 
  Wifi, 
  WifiOff, 
  Activity, 
  Database, 
  Clock,
  CheckCircle,
  AlertTriangle
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface ConnectionStatus {
  isOnline: boolean;
  isConnected: boolean;
  lastPing: Date | null;
  latency: number | null;
  error: string | null;
}

export default function AdminRealTimeStatus() {
  const [status, setStatus] = useState<ConnectionStatus>({
    isOnline: navigator.onLine,
    isConnected: false,
    lastPing: null,
    latency: null,
    error: null
  });

  useEffect(() => {
    // Check online status
    const handleOnline = () => setStatus(prev => ({ ...prev, isOnline: true }));
    const handleOffline = () => setStatus(prev => ({ ...prev, isOnline: false }));

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Test database connection
    const testConnection = async () => {
      const startTime = Date.now();
      try {
        const { error } = await supabase
          .from('profiles')
          .select('id')
          .limit(1);
        
        const latency = Date.now() - startTime;
        
        if (error) {
          setStatus(prev => ({
            ...prev,
            isConnected: false,
            lastPing: new Date(),
            latency,
            error: error.message
          }));
        } else {
          setStatus(prev => ({
            ...prev,
            isConnected: true,
            lastPing: new Date(),
            latency,
            error: null
          }));
        }
      } catch (err) {
        setStatus(prev => ({
          ...prev,
          isConnected: false,
          lastPing: new Date(),
          latency: Date.now() - startTime,
          error: err instanceof Error ? err.message : 'Unknown error'
        }));
      }
    };

    // Initial test
    testConnection();

    // Test connection every 30 seconds
    const interval = setInterval(testConnection, 30000);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(interval);
    };
  }, []);

  const getStatusColor = () => {
    if (!status.isOnline) return 'text-red-600';
    if (!status.isConnected) return 'text-yellow-600';
    if (status.latency && status.latency > 1000) return 'text-yellow-600';
    return 'text-green-600';
  };

  const getStatusIcon = () => {
    if (!status.isOnline) return <WifiOff className="h-4 w-4" />;
    if (!status.isConnected) return <AlertTriangle className="h-4 w-4" />;
    return <Wifi className="h-4 w-4" />;
  };

  const getStatusText = () => {
    if (!status.isOnline) return 'Offline';
    if (!status.isConnected) return 'Database Disconnected';
    if (status.latency && status.latency > 1000) return 'Slow Connection';
    return 'Connected';
  };

  return (
    <Card className="w-fit">
      <CardContent className="p-3">
        <div className="flex items-center gap-2">
          <div className={`flex items-center gap-1 ${getStatusColor()}`}>
            {getStatusIcon()}
            <span className="text-sm font-medium">{getStatusText()}</span>
          </div>
          
          {status.isConnected && status.latency && (
            <Badge variant="outline" className="text-xs">
              {status.latency}ms
            </Badge>
          )}
          
          {status.lastPing && (
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="h-3 w-3" />
              <span>{status.lastPing.toLocaleTimeString()}</span>
            </div>
          )}
        </div>
        
        {status.error && (
          <div className="mt-1 text-xs text-red-600">
            {status.error}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
