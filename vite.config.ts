import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'
import path from 'path'
import { componentTagger } from "lovable-tagger"

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    mode === 'development' && componentTagger(),
  ].filter(Boolean),
  server: {
    host: "::",
    port: 8080,
    // Add Cloudflare tunnel hosts to allowedHosts
    allowedHosts: [
      'localhost',
      '127.0.0.1',
      '.trycloudflare.com',
      '.ngrok.io',
      '.tarslab.in'
    ],
    // Enable CORS for cross-origin requests
    cors: true,
    // Add aggressive cache headers for development
    headers: {
      'Cache-Control': 'no-cache, no-store, must-revalidate, max-age=0',
      'Pragma': 'no-cache',
      'Expires': '0',
      'X-Content-Type-Options': 'nosniff',
      'Last-Modified': new Date().toUTCString(),
      'ETag': `"${Date.now()}"`
    },
    // Force reload on file changes
    hmr: {
      overlay: true
    }
  },
  build: {
    // Set build target to es2015 for better mobile compatibility
    target: 'es2015',
    // Mobile-optimized build settings
    minify: 'esbuild', // Use esbuild instead of terser
    // Add cache-busting with content hash
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          ui: ['@radix-ui/react-dialog', '@radix-ui/react-dropdown-menu', '@radix-ui/react-tabs'],
          supabase: ['@supabase/supabase-js'],
          router: ['react-router-dom'],
          forms: ['react-hook-form', '@hookform/resolvers', 'zod'],
          utils: ['date-fns', 'fuse.js', 'string-similarity']
        },
        // Use content hash for cache-busting
        entryFileNames: 'assets/[name].[hash].js',
        chunkFileNames: 'assets/[name].[hash].js',
        assetFileNames: 'assets/[name].[hash].[ext]'
      }
    },
    // Clear output directory before building
    emptyOutDir: true,
    // Generate source maps for debugging
    sourcemap: true,
    // Increase chunk size warning limit
    chunkSizeWarningLimit: 1000
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  // Optimize for mobile devices
  optimizeDeps: {
    include: ['react', 'react-dom', 'react-router-dom']
  }
}))
