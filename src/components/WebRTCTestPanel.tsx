import React, { useState, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useEnhancedWebRTC } from '@/hooks/useEnhancedWebRTC';
import { webrtcSignaling } from '@/services/webrtcSignaling';
import { 
  Phone, 
  PhoneOff, 
  Video, 
  VideoOff, 
  Mic, 
  MicOff, 
  Wifi, 
  WifiOff,
  Settings,
  TestTube
} from 'lucide-react';

export const WebRTCTestPanel: React.FC = () => {
  const { toast } = useToast();
  const [testCallId, setTestCallId] = useState<string>('');
  const [localUserId, setLocalUserId] = useState<string>('test-user-1');
  const [remoteUserId, setRemoteUserId] = useState<string>('test-user-2');
  const [callType, setCallType] = useState<'audio' | 'video'>('audio');
  const [isIncoming, setIsIncoming] = useState(false);
  const [isCallActive, setIsCallActive] = useState(false);
  const [signalingStatus, setSignalingStatus] = useState<string>('disconnected');

  const handleCallEnd = () => {
    setIsCallActive(false);
    setTestCallId('');
    toast({
      title: "Test Call Ended",
      description: "WebRTC test call has ended",
    });
  };

  // Enhanced WebRTC hook - with error handling
  let webrtcHookResult;
  try {
    webrtcHookResult = useEnhancedWebRTC({
      callId: testCallId,
      isVideoCall: callType === 'video',
      isIncoming,
      localUserId,
      remoteUserId,
      onCallEnd: handleCallEnd
    });
  } catch (error) {
    console.error('❌ Error initializing WebRTC hook:', error);
    webrtcHookResult = {
      localStream: null,
      remoteStream: null,
      isConnected: false,
      isConnecting: false,
      isMuted: false,
      isVideoEnabled: false,
      mediaError: `Hook initialization error: ${error}`,
      connectionState: null,
      localVideoRef: { current: null },
      remoteVideoRef: { current: null },
      remoteAudioRef: { current: null },
      toggleMute: () => false,
      toggleVideo: () => false,
      endCall: () => {},
      acceptCall: () => {},
      rejectCall: () => {},
      getConnectionQuality: () => Promise.resolve({})
    };
  }

  const {
    localStream,
    remoteStream,
    isConnected,
    isConnecting,
    isMuted,
    isVideoEnabled,
    mediaError,
    connectionState,
    localVideoRef,
    remoteVideoRef,
    remoteAudioRef,
    toggleMute,
    toggleVideo,
    endCall,
    acceptCall,
    rejectCall,
    getConnectionQuality
  } = webrtcHookResult;

  const startTestCall = () => {
    const callId = `test-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    setTestCallId(callId);
    setIsCallActive(true);
    setIsIncoming(false);
    
    toast({
      title: "Test Call Started",
      description: `Initiating ${callType} call with ID: ${callId}`,
    });
  };

  const simulateIncomingCall = () => {
    const callId = `test-incoming-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    setTestCallId(callId);
    setIsCallActive(true);
    setIsIncoming(true);
    
    toast({
      title: "Incoming Test Call",
      description: `Simulating incoming ${callType} call`,
    });
  };

  const testSignalingConnection = async () => {
    try {
      const isConnected = webrtcSignaling.getConnectionStatus();
      const channelCount = webrtcSignaling.getActiveChannelsCount();
      
      setSignalingStatus(isConnected ? 'connected' : 'disconnected');
      
      toast({
        title: "Signaling Test",
        description: `Status: ${isConnected ? 'Connected' : 'Disconnected'}, Channels: ${channelCount}`,
        variant: isConnected ? 'default' : 'destructive'
      });
    } catch (error) {
      console.error('Signaling test error:', error);
      toast({
        title: "Signaling Test Failed",
        description: "Error testing signaling connection",
        variant: "destructive"
      });
    }
  };

  const testConnectionQuality = async () => {
    try {
      const quality = await getConnectionQuality();
      console.log('Connection quality:', quality);
      
      toast({
        title: "Connection Quality",
        description: "Quality metrics logged to console",
      });
    } catch (error) {
      console.error('Quality test error:', error);
    }
  };

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TestTube className="h-5 w-5" />
          WebRTC Test Panel
        </CardTitle>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* Configuration Section */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <Label htmlFor="localUserId">Local User ID</Label>
            <Input
              id="localUserId"
              value={localUserId}
              onChange={(e) => setLocalUserId(e.target.value)}
              placeholder="test-user-1"
            />
          </div>
          
          <div>
            <Label htmlFor="remoteUserId">Remote User ID</Label>
            <Input
              id="remoteUserId"
              value={remoteUserId}
              onChange={(e) => setRemoteUserId(e.target.value)}
              placeholder="test-user-2"
            />
          </div>
          
          <div>
            <Label>Call Type</Label>
            <div className="flex gap-2 mt-2">
              <Button
                variant={callType === 'audio' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setCallType('audio')}
              >
                <Phone className="h-4 w-4 mr-1" />
                Audio
              </Button>
              <Button
                variant={callType === 'video' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setCallType('video')}
              >
                <Video className="h-4 w-4 mr-1" />
                Video
              </Button>
            </div>
          </div>
        </div>

        {/* Test Controls */}
        <div className="flex flex-wrap gap-4">
          <Button
            onClick={startTestCall}
            disabled={isCallActive}
            className="bg-green-600 hover:bg-green-700"
          >
            <Phone className="h-4 w-4 mr-2" />
            Start Test Call
          </Button>
          
          <Button
            onClick={simulateIncomingCall}
            disabled={isCallActive}
            variant="outline"
          >
            <Phone className="h-4 w-4 mr-2" />
            Simulate Incoming
          </Button>
          
          <Button
            onClick={testSignalingConnection}
            variant="outline"
          >
            <Settings className="h-4 w-4 mr-2" />
            Test Signaling
          </Button>
          
          <Button
            onClick={testConnectionQuality}
            variant="outline"
          >
            <Wifi className="h-4 w-4 mr-2" />
            Test Quality
          </Button>
        </div>

        {/* Status Display */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center p-3 bg-gray-100 rounded-lg">
            <div className="text-sm text-gray-600">Call Status</div>
            <Badge variant={isCallActive ? 'default' : 'secondary'}>
              {isCallActive ? 'Active' : 'Inactive'}
            </Badge>
          </div>
          
          <div className="text-center p-3 bg-gray-100 rounded-lg">
            <div className="text-sm text-gray-600">Connection</div>
            <Badge variant={isConnected ? 'default' : 'secondary'}>
              {isConnected ? 'Connected' : 'Disconnected'}
            </Badge>
          </div>
          
          <div className="text-center p-3 bg-gray-100 rounded-lg">
            <div className="text-sm text-gray-600">Signaling</div>
            <Badge variant={signalingStatus === 'connected' ? 'default' : 'secondary'}>
              {signalingStatus}
            </Badge>
          </div>
          
          <div className="text-center p-3 bg-gray-100 rounded-lg">
            <div className="text-sm text-gray-600">Call Type</div>
            <Badge variant="outline">
              {callType}
            </Badge>
          </div>
        </div>

        {/* Call Controls (when call is active) */}
        {isCallActive && (
          <div className="border rounded-lg p-4 bg-gray-50">
            <h3 className="font-semibold mb-4">Call Controls</h3>
            
            <div className="flex flex-wrap gap-4 justify-center">
              {/* Mute/Unmute */}
              <Button
                variant={isMuted ? 'destructive' : 'outline'}
                size="lg"
                onClick={toggleMute}
              >
                {isMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                <span className="ml-2">{isMuted ? 'Unmute' : 'Mute'}</span>
              </Button>

              {/* Video Toggle (only for video calls) */}
              {callType === 'video' && (
                <Button
                  variant={!isVideoEnabled ? 'destructive' : 'outline'}
                  size="lg"
                  onClick={toggleVideo}
                >
                  {isVideoEnabled ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}
                  <span className="ml-2">{isVideoEnabled ? 'Disable Video' : 'Enable Video'}</span>
                </Button>
              )}

              {/* Accept/Reject (for incoming calls) */}
              {isIncoming && (
                <>
                  <Button
                    variant="default"
                    size="lg"
                    onClick={acceptCall}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    <Phone className="h-5 w-5" />
                    <span className="ml-2">Accept</span>
                  </Button>
                  
                  <Button
                    variant="destructive"
                    size="lg"
                    onClick={rejectCall}
                  >
                    <PhoneOff className="h-5 w-5" />
                    <span className="ml-2">Reject</span>
                  </Button>
                </>
              )}

              {/* End Call */}
              <Button
                variant="destructive"
                size="lg"
                onClick={endCall}
              >
                <PhoneOff className="h-5 w-5" />
                <span className="ml-2">End Call</span>
              </Button>
            </div>
          </div>
        )}

        {/* Media Streams Display */}
        {isCallActive && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Local Stream */}
            <div className="border rounded-lg p-4">
              <h4 className="font-semibold mb-2">Local Stream</h4>
              {callType === 'video' ? (
                <video
                  ref={localVideoRef}
                  autoPlay
                  muted
                  playsInline
                  className="w-full h-48 bg-black rounded-lg object-cover"
                />
              ) : (
                <div className="w-full h-48 bg-gray-200 rounded-lg flex items-center justify-center">
                  <Mic className="h-12 w-12 text-gray-400" />
                  <span className="ml-2 text-gray-600">Audio Only</span>
                </div>
              )}
              <div className="mt-2 text-sm text-gray-600">
                Status: {localStream ? 'Active' : 'Inactive'}
              </div>
            </div>

            {/* Remote Stream */}
            <div className="border rounded-lg p-4">
              <h4 className="font-semibold mb-2">Remote Stream</h4>
              {callType === 'video' ? (
                <video
                  ref={remoteVideoRef}
                  autoPlay
                  playsInline
                  className="w-full h-48 bg-black rounded-lg object-cover"
                />
              ) : (
                <audio
                  ref={remoteAudioRef}
                  autoPlay
                  playsInline
                  className="hidden"
                />
              )}
              <div className="mt-2 text-sm text-gray-600">
                Status: {remoteStream ? 'Active' : 'Inactive'}
              </div>
            </div>
          </div>
        )}

        {/* Error Display */}
        {mediaError && (
          <div className="border border-red-200 rounded-lg p-4 bg-red-50">
            <h4 className="font-semibold text-red-800 mb-2">Media Error</h4>
            <p className="text-red-700">{mediaError}</p>
          </div>
        )}

        {/* Connection State */}
        {connectionState && (
          <div className="border rounded-lg p-4 bg-blue-50">
            <h4 className="font-semibold text-blue-800 mb-2">Connection State</h4>
            <div className="flex items-center gap-2">
              {isConnected ? (
                <Wifi className="h-5 w-5 text-green-600" />
              ) : (
                <WifiOff className="h-5 w-5 text-yellow-600" />
              )}
              <span className="text-blue-700 capitalize">{connectionState}</span>
              {isConnecting && (
                <div className="w-3 h-3 bg-blue-600 rounded-full animate-pulse"></div>
              )}
            </div>
          </div>
        )}

        {/* Debug Info */}
        <div className="border rounded-lg p-4 bg-gray-50">
          <h4 className="font-semibold mb-2">Debug Information</h4>
          <div className="text-sm text-gray-600 space-y-1">
            <div>Call ID: {testCallId || 'None'}</div>
            <div>Local User: {localUserId}</div>
            <div>Remote User: {remoteUserId}</div>
            <div>Call Type: {callType}</div>
            <div>Incoming: {isIncoming ? 'Yes' : 'No'}</div>
            <div>Active Channels: {webrtcSignaling.getActiveChannelsCount()}</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
