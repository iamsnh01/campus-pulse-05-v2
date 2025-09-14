# Campus Pulse - Deployment Guide

## 🚀 Quick Deployment Options

### 1. GitHub Pages (Recommended)
The repository is configured for automatic deployment to GitHub Pages via GitHub Actions.

**Setup:**
1. Go to repository Settings → Pages
2. Source: GitHub Actions
3. The workflow will automatically deploy on every push to `main` branch

**URL:** `https://iamsnh01.github.io/campus-pulse-05/`

### 2. Vercel Deployment
1. Connect your GitHub repository to Vercel
2. Vercel will automatically detect the Vite configuration
3. No additional environment variables needed (Supabase credentials are hardcoded)

### 3. Netlify Deployment
1. Connect your GitHub repository to Netlify
2. Build command: `npm run build`
3. Publish directory: `dist`
4. No additional configuration needed

## 🔧 Build Configuration

### Local Development
```bash
npm install
npm run dev
```

### Production Build
```bash
npm run build
```

### Build Output
- **Directory:** `dist/`
- **Entry Point:** `dist/index.html`
- **Assets:** Optimized and chunked for better performance

## 📦 Build Optimizations

### Chunk Splitting
The build is optimized with manual chunks:
- `vendor`: React core libraries
- `ui`: Radix UI components
- `supabase`: Supabase client
- `router`: React Router
- `forms`: Form handling libraries
- `utils`: Utility libraries

### Performance
- **Target:** ES2015 for better mobile compatibility
- **Minification:** esbuild for faster builds
- **Source Maps:** Enabled for debugging
- **Cache Busting:** Content hashes for all assets

## 🛠️ Configuration Files

### Vercel (`vercel.json`)
```json
{
  "version": 2,
  "builds": [
    {
      "src": "package.json",
      "use": "@vercel/static-build",
      "config": {
        "distDir": "dist"
      }
    }
  ],
  "routes": [
    {
      "src": "/(.*)",
      "dest": "/index.html"
    }
  ]
}
```

### GitHub Actions (`.github/workflows/ci-cd.yml`)
- Automatic build and deployment on push to `main`
- Linting and security checks
- GitHub Pages deployment

## 🔍 Troubleshooting

### Build Issues
1. **Large chunks warning:** This is normal for a complex app. The main chunk contains the application logic.
2. **Memory issues:** Increase Node.js memory limit: `NODE_OPTIONS="--max-old-space-size=4096"`

### Deployment Issues
1. **Environment variables:** Not needed - Supabase credentials are hardcoded
2. **Build failures:** Check Node.js version (requires 18+)
3. **Routing issues:** Ensure SPA routing is configured (all routes → index.html)

## 📱 Features Included

- ✅ Responsive design (mobile, tablet, desktop)
- ✅ Real-time messaging with Supabase
- ✅ College management system
- ✅ Club management features
- ✅ Admin panel with permissions
- ✅ Authentication system
- ✅ Search functionality
- ✅ Notifications system
- ✅ Modern UI with Tailwind CSS

## 🌐 Live Application

Once deployed, the application will be available at:
- **GitHub Pages:** `https://iamsnh01.github.io/campus-pulse-05/`
- **Vercel:** `https://campus-pulse-05.vercel.app/` (if deployed to Vercel)
- **Netlify:** `https://campus-pulse-05.netlify.app/` (if deployed to Netlify)

## 📞 Support

For deployment issues or questions, check:
1. GitHub Actions logs for build errors
2. Browser console for runtime errors
3. Network tab for API connectivity issues
