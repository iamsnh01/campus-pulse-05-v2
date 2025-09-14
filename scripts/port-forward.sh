#!/bin/bash

echo "🚀 Starting port forwarding for your ConnectX application..."
echo ""

# Check if the local server is running
if ! curl -s http://localhost:8080 > /dev/null; then
    echo "❌ Local server is not running on port 8080"
    echo "   Please start your application first with: npm run dev"
    exit 1
fi

echo "✅ Local server is running on port 8080"
echo ""

# Start cloudflared tunnel
echo "🌐 Starting Cloudflare tunnel..."
echo ""

# Start tunnel in background and capture output
cloudflared tunnel --url http://localhost:8080 > tunnel.log 2>&1 &
TUNNEL_PID=$!

# Wait for tunnel to establish
echo "⏳ Waiting for tunnel to establish..."
sleep 5

# Extract tunnel URL from log
TUNNEL_URL=$(grep -o 'https://[^[:space:]]*\.trycloudflare\.com' tunnel.log | head -1)

if [ -n "$TUNNEL_URL" ]; then
    echo ""
    echo "🎉 Tunnel established successfully!"
    echo "=================================================="
    echo "🌐 Public URL: $TUNNEL_URL"
    echo "=================================================="
    echo ""
    echo "📱 You can now access your app from any device:"
    echo "   • Main App: $TUNNEL_URL"
    echo "   • Auth Page: $TUNNEL_URL/auth"
    echo "   • Admin Panel: $TUNNEL_URL/admin/colleges"
    echo ""
    echo "🔗 Share this URL with others to test your app!"
    echo ""
    echo "⚠️  Keep this terminal open to maintain the tunnel"
    echo "   Press Ctrl+C to stop the tunnel"
    echo ""
    
    # Keep the script running
    wait $TUNNEL_PID
else
    echo "❌ Could not establish tunnel. Check tunnel.log for details"
    cat tunnel.log
    kill $TUNNEL_PID 2>/dev/null
    exit 1
fi
