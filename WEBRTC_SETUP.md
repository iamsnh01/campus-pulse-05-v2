# 🚀 Enhanced WebRTC Setup Guide

This guide covers setting up a production-ready WebRTC calling system with proper STUN/TURN servers and encryption.

## 📋 Overview

### Components Implemented:
- ✅ **WebRTC Signaling Service** - Handles call setup coordination
- ✅ **Enhanced WebRTC Manager** - Manages call lifecycle and media
- ✅ **STUN Server Configuration** - Multiple STUN servers for NAT traversal
- ✅ **DTLS-SRTP Encryption** - Built-in WebRTC encryption
- 🔄 **TURN Server Setup** - Required for production (see setup below)
- 🔄 **Media Server Integration** - For group calls (optional)

## 🔧 Production TURN Server Setup

### Option 1: Self-Hosted TURN Server (coturn)

#### Install coturn on Ubuntu/Debian:
```bash
sudo apt-get update
sudo apt-get install coturn
```

#### Configure coturn:
```bash
# Edit /etc/turnserver.conf
sudo nano /etc/turnserver.conf
```

Add the following configuration:
```conf
# Basic configuration
listening-port=3478
tls-listening-port=5349
listening-ip=0.0.0.0

# External IP (replace with your server's public IP)
external-ip=YOUR_SERVER_PUBLIC_IP

# Authentication
use-auth-secret
static-auth-secret=YOUR_TURN_SECRET_KEY

# Realm
realm=your-domain.com

# SSL certificates (for TURNS)
cert=/path/to/your/certificate.crt
pkey=/path/to/your/private.key

# Logging
log-file=/var/log/turnserver.log
verbose

# Security
fingerprint
lt-cred-mech

# Rate limiting
max-bps=100000
bps-capacity=200000
```

#### Start coturn:
```bash
sudo systemctl enable coturn
sudo systemctl start coturn
```

#### Update your WebRTC configuration:
```typescript
// In src/services/webrtcManager.ts
const configuration: RTCConfiguration = {
  iceServers: [
    // STUN servers
    { urls: 'stun:stun.l.google.com:19302' },
    
    // Your TURN server
    {
      urls: [
        'turn:your-domain.com:3478',
        'turns:your-domain.com:5349'
      ],
      username: 'your-turn-username',
      credential: 'your-turn-password'
    }
  ],
  // ... other config
};
```

### Option 2: Cloud TURN Providers

#### Twilio STUN/TURN (Recommended for production):
```typescript
// Get credentials from Twilio API
const twilioToken = await fetch('/api/twilio-turn-credentials');
const { iceServers } = await twilioToken.json();

const configuration: RTCConfiguration = {
  iceServers: iceServers, // Twilio provides dynamic credentials
  // ... other config
};
```

#### Other providers:
- **Xirsys** - Global TURN network
- **Metered** - Pay-as-you-go TURN service
- **AWS Kinesis Video Streams** - With TURN capability

## 🔒 Security & Encryption

### DTLS-SRTP (Built-in)
WebRTC automatically uses DTLS-SRTP for media encryption:
- **DTLS** - Datagram Transport Layer Security for key exchange
- **SRTP** - Secure Real-time Transport Protocol for media
- **Automatic** - No additional configuration needed

### End-to-End Encryption (Optional)
For WhatsApp-style E2E encryption, implement additional key exchange:

```typescript
// Example using Signal Protocol
import { SignalProtocolStore } from '@privacyresearch/libsignal-protocol-typescript';

class E2EEncryption {
  private signalStore: SignalProtocolStore;
  
  async generateKeyPair() {
    // Generate identity key pair
    // Exchange keys through signaling
    // Encrypt media streams before WebRTC
  }
}
```

## 📡 Signaling Server Implementation

### Current Implementation:
- Uses **Supabase Realtime** for signaling
- Supports multiple concurrent calls
- Message queuing for reliability
- Custom events for UI integration

### Alternative Signaling Options:

#### WebSocket Server (Node.js):
```javascript
// server.js
const WebSocket = require('ws');
const wss = new WebSocket.Server({ port: 8080 });

wss.on('connection', (ws) => {
  ws.on('message', (message) => {
    const data = JSON.parse(message);
    // Relay signaling messages to other peer
    wss.clients.forEach(client => {
      if (client !== ws && client.callId === data.callId) {
        client.send(JSON.stringify(data));
      }
    });
  });
});
```

#### Socket.IO Server:
```javascript
const io = require('socket.io')(server);

io.on('connection', (socket) => {
  socket.on('join-call', (callId) => {
    socket.join(callId);
  });
  
  socket.on('signaling', (data) => {
    socket.to(data.callId).emit('signaling', data);
  });
});
```

## 🎥 Media Server Integration (Optional)

For group calls, recording, or advanced features:

### Janus WebRTC Gateway:
```bash
# Install Janus
git clone https://github.com/meetecho/janus-gateway.git
cd janus-gateway
sh autogen.sh
./configure --prefix=/opt/janus
make && sudo make install
```

### mediasoup (Node.js):
```bash
npm install mediasoup
```

```javascript
// mediasoup server setup
const mediasoup = require('mediasoup');

const worker = await mediasoup.createWorker();
const router = await worker.createRouter({
  mediaCodecs: [
    {
      kind: 'audio',
      mimeType: 'audio/opus',
      clockRate: 48000,
      channels: 2
    },
    {
      kind: 'video',
      mimeType: 'video/VP8',
      clockRate: 90000
    }
  ]
});
```

## 📊 Monitoring & Analytics

### WebRTC Stats Collection:
```typescript
async function getCallStats(peerConnection: RTCPeerConnection) {
  const stats = await peerConnection.getStats();
  
  stats.forEach(report => {
    if (report.type === 'inbound-rtp') {
      console.log('Inbound RTP:', {
        packetsReceived: report.packetsReceived,
        packetsLost: report.packetsLost,
        jitter: report.jitter
      });
    }
  });
}
```

### Call Quality Metrics:
- **Packet Loss** - Should be < 1%
- **Jitter** - Should be < 30ms
- **Round Trip Time** - Should be < 150ms
- **Bandwidth** - Monitor available vs required

## 🚀 Deployment Checklist

### Network Requirements:
- [ ] UDP ports 16384-32767 open for media
- [ ] TCP port 443 open for TURNS
- [ ] STUN server accessible (port 3478)
- [ ] TURN server configured and tested

### SSL/TLS Requirements:
- [ ] Valid SSL certificate for HTTPS
- [ ] TURNS requires SSL certificate
- [ ] WebRTC requires secure context (HTTPS/localhost)

### Testing:
- [ ] Test calls between different networks
- [ ] Test with mobile devices
- [ ] Test with symmetric NAT
- [ ] Load test with multiple concurrent calls
- [ ] Test call quality and stability

### Production Configuration:
```typescript
const productionConfig: RTCConfiguration = {
  iceServers: [
    // Primary STUN servers
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    
    // Your production TURN servers
    {
      urls: [
        'turn:turn1.yourdomain.com:3478',
        'turns:turn1.yourdomain.com:5349',
        'turn:turn2.yourdomain.com:3478',
        'turns:turn2.yourdomain.com:5349'
      ],
      username: process.env.TURN_USERNAME,
      credential: process.env.TURN_PASSWORD
    }
  ],
  iceCandidatePoolSize: 10,
  iceTransportPolicy: 'all',
  bundlePolicy: 'balanced',
  rtcpMuxPolicy: 'require'
};
```

## 🔄 Migration from Basic WebRTC

### Step 1: Update imports
```typescript
// Replace old useWebRTC
import { useEnhancedWebRTC } from '@/hooks/useEnhancedWebRTC';
```

### Step 2: Update component usage
```typescript
const {
  localStream,
  remoteStream,
  isConnected,
  toggleMute,
  toggleVideo,
  endCall
} = useEnhancedWebRTC({
  callId,
  isVideoCall,
  isIncoming,
  localUserId: user.id,
  remoteUserId: recipientId,
  onCallEnd: handleCallEnd
});
```

### Step 3: Update video element refs
```typescript
// Use provided refs from hook
<video ref={localVideoRef} autoPlay muted />
<video ref={remoteVideoRef} autoPlay />
```

## 📞 Usage Examples

### Basic Audio Call:
```typescript
const audioCall = useEnhancedWebRTC({
  callId: 'call-123',
  isVideoCall: false,
  isIncoming: false,
  localUserId: 'user-1',
  remoteUserId: 'user-2',
  onCallEnd: () => console.log('Call ended')
});
```

### Video Call with Custom Constraints:
```typescript
// Modify webrtcManager.ts for custom constraints
const constraints = {
  audio: {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true
  },
  video: {
    width: { ideal: 1920 },
    height: { ideal: 1080 },
    frameRate: { ideal: 30 }
  }
};
```

## 🐛 Troubleshooting

### Common Issues:
1. **"Permission denied"** - Check browser permissions
2. **"No ICE candidates"** - Check STUN server connectivity
3. **"Connection failed"** - Configure TURN server
4. **"Audio/video not working"** - Check device availability
5. **"One-way audio/video"** - Firewall blocking UDP

### Debug Commands:
```bash
# Test STUN server
stunclient stun.l.google.com 19302

# Test TURN server
turnutils_uclient -T -u username -w password your-turn-server.com

# Check UDP connectivity
nc -u your-server.com 3478
```

This enhanced WebRTC system provides production-ready calling with proper encryption, NAT traversal, and scalability options!
