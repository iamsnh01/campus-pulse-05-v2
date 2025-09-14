#!/bin/bash

echo "🧹 Clearing development cache and restarting..."

# Kill any running dev servers
echo "1️⃣ Stopping development server..."
pkill -f "npm run dev" 2>/dev/null || true
pkill -f "vite" 2>/dev/null || true

# Clear Vite cache
echo "2️⃣ Clearing Vite cache..."
rm -rf node_modules/.vite 2>/dev/null || true
rm -rf .vite 2>/dev/null || true

# Clear node_modules cache (optional, but can help)
echo "3️⃣ Clearing node modules cache..."
rm -rf node_modules/.cache 2>/dev/null || true

# Wait a moment
sleep 2

# Start fresh
echo "4️⃣ Starting development server..."
npm run dev &

echo "✅ Server restarted! Now:"
echo "   1. Hard refresh your browser (Cmd+Shift+R on Mac, Ctrl+Shift+R on Windows)"
echo "   2. Or open in a new incognito/private window"
echo "   3. Check if trending posts now show 'Top 5' instead of '10 posts'"
echo "   4. Verify the 'Test' button is gone"
