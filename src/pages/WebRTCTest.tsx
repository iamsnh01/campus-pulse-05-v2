import React from 'react';
import { WebRTCTestPanel } from '@/components/WebRTCTestPanel';
import { CallTestDiagnostic } from '@/components/CallTestDiagnostic';
import { Layout } from '@/components/ui/layout';

const WebRTCTest: React.FC = () => {
  return (
    <Layout>
      <div className="container mx-auto py-8 px-4">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            WebRTC Testing & Development
          </h1>
          <p className="text-gray-600">
            Test the enhanced WebRTC calling functionality with this comprehensive test panel.
          </p>
        </div>
        
        <div className="space-y-8">
          <CallTestDiagnostic />
          
          <WebRTCTestPanel />
        </div>
        
        <div className="mt-8 p-6 bg-blue-50 rounded-lg border border-blue-200">
          <h2 className="text-xl font-semibold text-blue-900 mb-3">
            🧪 Testing Instructions
          </h2>
          <div className="text-blue-800 space-y-2">
            <p><strong>1. Basic Test:</strong> Click "Start Test Call" to initiate a test call</p>
            <p><strong>2. Incoming Call:</strong> Click "Simulate Incoming" to test incoming call handling</p>
            <p><strong>3. Signaling Test:</strong> Click "Test Signaling" to verify real-time communication</p>
            <p><strong>4. Media Controls:</strong> Use mute/video toggle buttons during active calls</p>
            <p><strong>5. Console Logs:</strong> Check browser console for detailed WebRTC logs</p>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default WebRTCTest;
