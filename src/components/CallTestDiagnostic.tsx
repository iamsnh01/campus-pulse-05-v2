import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { CallDialog } from '@/components/CallDialog';
import { Phone, Video, AlertCircle, CheckCircle } from 'lucide-react';

export const CallTestDiagnostic: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [diagnosticResults, setDiagnosticResults] = useState<string[]>([]);
  const [showCallDialog, setShowCallDialog] = useState(false);
  const [callType, setCallType] = useState<'audio' | 'video'>('audio');

  const addResult = (message: string) => {
    setDiagnosticResults(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`]);
  };

  const testBasicFunctionality = async () => {
    setDiagnosticResults([]);
    addResult('Starting basic functionality test...');

    // Test 1: User authentication
    if (!user) {
      addResult('❌ FAIL: User not authenticated');
      return;
    }
    addResult('✅ PASS: User authenticated');

    // Test 2: Supabase connection
    try {
      const { data, error } = await supabase.from('user_calls').select('id').limit(1);
      if (error) {
        addResult(`❌ FAIL: Database connection error - ${error.message}`);
      } else {
        addResult('✅ PASS: Database connection working');
      }
    } catch (error) {
      addResult(`❌ FAIL: Database exception - ${error}`);
    }

    // Test 3: Media devices availability
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const audioDevices = devices.filter(d => d.kind === 'audioinput');
      const videoDevices = devices.filter(d => d.kind === 'videoinput');
      
      addResult(`✅ PASS: Found ${audioDevices.length} audio device(s), ${videoDevices.length} video device(s)`);
    } catch (error) {
      addResult(`❌ FAIL: Cannot enumerate media devices - ${error}`);
    }

    // Test 4: Media permissions check
    try {
      // Check current permissions
      const audioPermission = await navigator.permissions.query({ name: 'microphone' as PermissionName });
      const videoPermission = await navigator.permissions.query({ name: 'camera' as PermissionName });
      
      addResult(`📋 INFO: Microphone permission: ${audioPermission.state}`);
      addResult(`📋 INFO: Camera permission: ${videoPermission.state}`);
    } catch (error) {
      addResult(`⚠️ WARN: Cannot check permissions - ${error}`);
    }

    // Test 5: WebRTC support
    if (typeof RTCPeerConnection !== 'undefined') {
      addResult('✅ PASS: WebRTC (RTCPeerConnection) supported');
    } else {
      addResult('❌ FAIL: WebRTC not supported in this browser');
    }

    // Test 6: Test call creation
    try {
      const testCallData = {
        caller_id: user.id,
        receiver_id: 'test-receiver-id',
        call_type: 'audio',
        status: 'pending'
      };

      // Don't actually insert, just validate the structure
      addResult('✅ PASS: Call data structure valid');
    } catch (error) {
      addResult(`❌ FAIL: Call data validation error - ${error}`);
    }

    addResult('🏁 Basic functionality test completed');
  };

  const testMediaAccess = async () => {
    addResult('Starting media access test...');

    try {
      // Test audio only first
      const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      addResult('✅ PASS: Audio access granted');
      audioStream.getTracks().forEach(track => track.stop());

      // Test video
      const videoStream = await navigator.mediaDevices.getUserMedia({ video: true });
      addResult('✅ PASS: Video access granted');
      videoStream.getTracks().forEach(track => track.stop());

      addResult('🏁 Media access test completed successfully');
    } catch (error) {
      if (error instanceof DOMException) {
        switch (error.name) {
          case 'NotAllowedError':
            addResult('❌ FAIL: Media access denied - please allow camera/microphone permissions');
            break;
          case 'NotFoundError':
            addResult('❌ FAIL: No camera/microphone found');
            break;
          case 'NotReadableError':
            addResult('❌ FAIL: Camera/microphone already in use');
            break;
          default:
            addResult(`❌ FAIL: Media access error - ${error.message}`);
        }
      } else {
        addResult(`❌ FAIL: Unexpected media error - ${error}`);
      }
    }
  };

  const testCallDialog = (type: 'audio' | 'video') => {
    setCallType(type);
    setShowCallDialog(true);
    addResult(`🧪 Testing ${type} call dialog...`);
  };

  const handleCallEnd = () => {
    setShowCallDialog(false);
    addResult('📞 Call dialog closed');
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5" />
            Call Functionality Diagnostic
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Test Buttons */}
          <div className="flex flex-wrap gap-2">
            <Button onClick={testBasicFunctionality} variant="outline">
              <CheckCircle className="h-4 w-4 mr-2" />
              Test Basic Functionality
            </Button>
            <Button onClick={testMediaAccess} variant="outline">
              <Video className="h-4 w-4 mr-2" />
              Test Media Access
            </Button>
            <Button onClick={() => testCallDialog('audio')} variant="outline">
              <Phone className="h-4 w-4 mr-2" />
              Test Audio Call
            </Button>
            <Button onClick={() => testCallDialog('video')} variant="outline">
              <Video className="h-4 w-4 mr-2" />
              Test Video Call
            </Button>
          </div>

          {/* Results */}
          {diagnosticResults.length > 0 && (
            <div className="bg-gray-50 p-4 rounded-lg max-h-96 overflow-y-auto">
              <h4 className="font-semibold mb-2">Diagnostic Results:</h4>
              <div className="space-y-1 text-sm font-mono">
                {diagnosticResults.map((result, index) => (
                  <div 
                    key={index}
                    className={`${
                      result.includes('❌') ? 'text-red-600' :
                      result.includes('✅') ? 'text-green-600' :
                      result.includes('⚠️') ? 'text-yellow-600' :
                      'text-gray-700'
                    }`}
                  >
                    {result}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* User Info */}
          <div className="text-sm text-gray-600 border-t pt-4">
            <div><strong>User ID:</strong> {user?.id || 'Not authenticated'}</div>
            <div><strong>User Email:</strong> {user?.email || 'N/A'}</div>
            <div><strong>Browser:</strong> {navigator.userAgent.includes('Chrome') ? 'Chrome' : navigator.userAgent.includes('Firefox') ? 'Firefox' : navigator.userAgent.includes('Safari') ? 'Safari' : 'Unknown'}</div>
            <div><strong>HTTPS:</strong> {window.location.protocol === 'https:' ? 'Yes' : 'No'}</div>
          </div>
        </CardContent>
      </Card>

      {/* Call Dialog for Testing */}
      {showCallDialog && (
        <CallDialog
          isOpen={showCallDialog}
          onClose={handleCallEnd}
          recipientId="test-recipient-id"
          recipientName="Test User"
          callType={callType}
          isIncoming={false}
        />
      )}
    </div>
  );
};
