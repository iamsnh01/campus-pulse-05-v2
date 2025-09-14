import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { supabase } from '@/integrations/supabase/client';
import { Check, X, AlertCircle, Wifi, WifiOff } from 'lucide-react';

export const CallDebugPanel = () => {
  const [debugInfo, setDebugInfo] = useState({
    userAuthenticated: false,
    userId: '',
    webSocketStatus: 'disconnected',
    edgeFunctionStatus: 'unknown',
    databaseStatus: 'unknown',
    mediaPermissions: {
      audio: 'unknown',
      video: 'unknown'
    }
  });

  useEffect(() => {
    checkSystemStatus();
  }, []);

  const checkSystemStatus = async () => {
    // Check authentication
    const { data: { user } } = await supabase.auth.getUser();
    
    // Check database connection
    let dbStatus = 'unknown';
    try {
      const { error } = await supabase.from('user_calls').select('id').limit(1);
      dbStatus = error ? 'error' : 'connected';
    } catch {
      dbStatus = 'error';
    }

    // Check media permissions
    let audioStatus = 'unknown';
    let videoStatus = 'unknown';
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      audioStatus = 'granted';
      stream.getTracks().forEach(track => track.stop());
    } catch {
      audioStatus = 'denied';
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      videoStatus = 'granted';
      stream.getTracks().forEach(track => track.stop());
    } catch {
      videoStatus = 'denied';
    }

    setDebugInfo({
      userAuthenticated: !!user,
      userId: user?.id || '',
      webSocketStatus: 'disconnected',
      edgeFunctionStatus: 'unknown',
      databaseStatus: dbStatus,
      mediaPermissions: {
        audio: audioStatus,
        video: videoStatus
      }
    });
  };

  const testEdgeFunction = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('webrtc-signaling', {
        body: { action: 'get-turn-credentials' }
      });

      if (error) throw error;
      
      setDebugInfo(prev => ({
        ...prev,
        edgeFunctionStatus: 'working'
      }));

      alert('Edge function working! ICE servers: ' + JSON.stringify(data.iceServers?.length || 0));
    } catch (error) {
      console.error('Edge function test failed:', error);
      setDebugInfo(prev => ({
        ...prev,
        edgeFunctionStatus: 'error'
      }));
      alert('Edge function failed: ' + error.message);
    }
  };

  const testWebSocket = () => {
    try {
      const ws = new WebSocket('wss://lldlumlmvfpalcliubvr.functions.supabase.co/functions/v1/webrtc-signaling');
      
      ws.onopen = () => {
        setDebugInfo(prev => ({
          ...prev,
          webSocketStatus: 'connected'
        }));
        ws.send(JSON.stringify({ type: 'register', userId: debugInfo.userId }));
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        setDebugInfo(prev => ({
          ...prev,
          webSocketStatus: 'error'
        }));
      };

      ws.onclose = () => {
        setDebugInfo(prev => ({
          ...prev,
          webSocketStatus: 'disconnected'
        }));
      };

      setTimeout(() => {
        ws.close();
      }, 5000);
    } catch (error) {
      console.error('WebSocket test failed:', error);
      setDebugInfo(prev => ({
        ...prev,
        webSocketStatus: 'error'
      }));
    }
  };

  const testCallCreation = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        alert('Not authenticated');
        return;
      }

      const callId = crypto.randomUUID();
      const { data, error } = await supabase
        .from('user_calls')
        .insert({
          id: callId,
          caller_id: user.id,
          receiver_id: user.id, // Self call for testing
          call_type: 'audio',
          status: 'testing'
        })
        .select()
        .single();

      if (error) {
        alert('Call creation failed: ' + error.message);
        console.error('Call creation error:', error);
      } else {
        alert('Call created successfully: ' + data.id);
        
        // Clean up test call
        await supabase.from('user_calls').delete().eq('id', data.id);
      }
    } catch (error) {
      console.error('Test call creation failed:', error);
      alert('Test failed: ' + error.message);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'connected':
      case 'granted':
      case 'working':
        return <Check className="h-4 w-4 text-green-500" />;
      case 'error':
      case 'denied':
        return <X className="h-4 w-4 text-red-500" />;
      default:
        return <AlertCircle className="h-4 w-4 text-yellow-500" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const variant = status === 'connected' || status === 'granted' || status === 'working' 
      ? 'default' 
      : status === 'error' || status === 'denied' 
      ? 'destructive' 
      : 'secondary';
    
    return <Badge variant={variant}>{status}</Badge>;
  };

  return (
    <Card className="fixed bottom-4 right-4 w-96 z-50">
      <CardHeader>
        <CardTitle className="text-sm font-medium">Call System Debug Panel</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Authentication Status */}
        <div className="flex items-center justify-between">
          <span className="text-sm">Authentication</span>
          <div className="flex items-center gap-2">
            {getStatusIcon(debugInfo.userAuthenticated ? 'connected' : 'error')}
            {getStatusBadge(debugInfo.userAuthenticated ? 'authenticated' : 'not authenticated')}
          </div>
        </div>

        {/* Database Status */}
        <div className="flex items-center justify-between">
          <span className="text-sm">Database</span>
          <div className="flex items-center gap-2">
            {getStatusIcon(debugInfo.databaseStatus)}
            {getStatusBadge(debugInfo.databaseStatus)}
          </div>
        </div>

        {/* Edge Function Status */}
        <div className="flex items-center justify-between">
          <span className="text-sm">Edge Function</span>
          <div className="flex items-center gap-2">
            {getStatusIcon(debugInfo.edgeFunctionStatus)}
            {getStatusBadge(debugInfo.edgeFunctionStatus)}
          </div>
        </div>

        {/* WebSocket Status */}
        <div className="flex items-center justify-between">
          <span className="text-sm">WebSocket</span>
          <div className="flex items-center gap-2">
            {debugInfo.webSocketStatus === 'connected' ? (
              <Wifi className="h-4 w-4 text-green-500" />
            ) : (
              <WifiOff className="h-4 w-4 text-red-500" />
            )}
            {getStatusBadge(debugInfo.webSocketStatus)}
          </div>
        </div>

        {/* Media Permissions */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm">Audio Permission</span>
            <div className="flex items-center gap-2">
              {getStatusIcon(debugInfo.mediaPermissions.audio)}
              {getStatusBadge(debugInfo.mediaPermissions.audio)}
            </div>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm">Video Permission</span>
            <div className="flex items-center gap-2">
              {getStatusIcon(debugInfo.mediaPermissions.video)}
              {getStatusBadge(debugInfo.mediaPermissions.video)}
            </div>
          </div>
        </div>

        {/* Test Actions */}
        <div className="pt-4 border-t space-y-2">
          <Button 
            onClick={testEdgeFunction} 
            size="sm" 
            className="w-full"
            variant="outline"
          >
            Test Edge Function
          </Button>
          <Button 
            onClick={testWebSocket} 
            size="sm" 
            className="w-full"
            variant="outline"
          >
            Test WebSocket Connection
          </Button>
          <Button 
            onClick={testCallCreation} 
            size="sm" 
            className="w-full"
            variant="outline"
          >
            Test Call Creation
          </Button>
          <Button 
            onClick={checkSystemStatus} 
            size="sm" 
            className="w-full"
            variant="secondary"
          >
            Refresh Status
          </Button>
        </div>

        {debugInfo.userId && (
          <Alert className="mt-4">
            <AlertDescription className="text-xs font-mono">
              User ID: {debugInfo.userId}
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
};