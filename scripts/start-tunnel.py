#!/usr/bin/env python3

import subprocess
import time
import sys
import os

def start_cloudflare_tunnel():
    """Start Cloudflare tunnel for port forwarding"""
    print("🚀 Starting Cloudflare tunnel for port 8080...")
    print("")
    
    try:
        # Start cloudflared tunnel
        process = subprocess.Popen(
            ['cloudflared', 'tunnel', '--url', 'http://localhost:8080'],
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            universal_newlines=True,
            bufsize=1
        )
        
        print("⏳ Waiting for tunnel to establish...")
        print("")
        
        # Read output line by line to find the tunnel URL
        tunnel_url = None
        for line in iter(process.stdout.readline, ''):
            print(line.strip())
            
            # Look for the tunnel URL in the output
            if 'trycloudflare.com' in line:
                tunnel_url = line.strip()
                break
            elif 'https://' in line and 'cloudflare' in line:
                tunnel_url = line.strip()
                break
        
        if tunnel_url:
            print("")
            print("🎉 Tunnel established successfully!")
            print("=" * 50)
            print(f"🌐 Public URL: {tunnel_url}")
            print("=" * 50)
            print("")
            print("📱 You can now access your app from any device using this URL:")
            print(f"   {tunnel_url}")
            print("")
            print("🔗 Available endpoints:")
            print(f"   • Main App: {tunnel_url}")
            print(f"   • Auth Page: {tunnel_url}/auth")
            print(f"   • Admin Panel: {tunnel_url}/admin/colleges")
            print("")
            print("⚠️  Keep this terminal open to maintain the tunnel")
            print("   Press Ctrl+C to stop the tunnel")
            print("")
            
            # Keep the process running
            try:
                process.wait()
            except KeyboardInterrupt:
                print("\n🛑 Stopping tunnel...")
                process.terminate()
                print("✅ Tunnel stopped")
        else:
            print("❌ Could not establish tunnel. Please check your internet connection.")
            
    except FileNotFoundError:
        print("❌ cloudflared not found. Please install it first:")
        print("   brew install cloudflared")
    except Exception as e:
        print(f"❌ Error starting tunnel: {e}")

if __name__ == "__main__":
    start_cloudflare_tunnel()
