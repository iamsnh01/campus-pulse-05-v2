# CI/CD Pipeline Setup

This document explains the CI/CD pipeline setup for the ConnectX application.

## 🚀 Overview

The CI/CD pipeline includes:
- **GitHub Actions** for automated testing and deployment
- **Docker** for containerized deployment
- **Vercel** for hosting
- **Security scanning** and **notifications**

## 📋 Prerequisites

### GitHub Secrets Required

Add these secrets to your GitHub repository (Settings > Secrets and variables > Actions):

```
VERCEL_TOKEN=your_vercel_token
VERCEL_ORG_ID=your_vercel_org_id
VERCEL_PROJECT_ID=your_vercel_project_id
```

### How to Get Vercel Credentials

1. **Install Vercel CLI:**
   ```bash
   npm i -g vercel
   ```

2. **Login to Vercel:**
   ```bash
   vercel login
   ```

3. **Get your tokens:**
   ```bash
   vercel whoami
   ```

4. **Link your project:**
   ```bash
   vercel link
   ```

## 🔄 Pipeline Flow

### 1. Lint and Build
- Runs on every push to `main` and `develop` branches
- Installs dependencies
- Runs linting (if available)
- Builds the application
- Uploads build artifacts

### 2. Security Scan
- Runs npm audit
- Checks for security vulnerabilities
- Fails on moderate or higher severity issues

### 3. Deployment
- **Staging:** Deploys to Vercel when pushing to `develop` branch
- **Production:** Deploys to Vercel when pushing to `main` branch

### 4. Notifications
- Sends success/failure notifications
- Logs deployment details

## 🐳 Docker Deployment

### Local Development
```bash
# Start development environment
docker-compose up frontend-dev

# Access at http://localhost:3000
```

### Production Build
```bash
# Build and run production container
docker-compose up frontend

# Access at http://localhost:80
```

### Manual Deployment
```bash
# Run deployment script
./scripts/deploy.sh
```

## 🔧 Configuration Files

### GitHub Actions
- `.github/workflows/ci-cd.yml` - Main CI/CD pipeline

### Vercel
- `vercel.json` - Vercel deployment configuration

### Docker
- `Dockerfile` - Production container
- `Dockerfile.dev` - Development container
- `docker-compose.yml` - Multi-container setup
- `nginx.conf` - Nginx configuration
- `.dockerignore` - Files to exclude from Docker builds

## 🛠️ Manual Setup

### 1. Enable GitHub Actions
- Go to your GitHub repository
- Navigate to Actions tab
- Enable GitHub Actions

### 2. Set Up Environments
- Go to Settings > Environments
- Create `staging` and `production` environments
- Add required secrets

### 3. Configure Branch Protection
- Go to Settings > Branches
- Add rule for `main` branch
- Require status checks to pass before merging

## 📊 Monitoring

### GitHub Actions Dashboard
- View pipeline runs in the Actions tab
- Check logs for debugging
- Monitor deployment status

### Vercel Dashboard
- Monitor application performance
- View deployment logs
- Check analytics

## 🔒 Security

### Environment Variables
- Never commit sensitive data
- Use GitHub Secrets for all credentials
- Rotate tokens regularly

### Security Scanning
- npm audit runs on every build
- Snyk integration available (optional)
- Automated vulnerability detection

## 🚨 Troubleshooting

### Common Issues

1. **Build Fails**
   - Check Node.js version compatibility
   - Verify all dependencies are installed
   - Review build logs for errors

2. **Deployment Fails**
   - Verify Vercel credentials
   - Check environment variables
   - Review Vercel deployment logs

3. **Security Scan Fails**
   - Update vulnerable dependencies
   - Review security audit report
   - Consider using `npm audit fix`

### Debug Commands

```bash
# Test build locally
npm run build

# Run security audit
npm audit

# Test Docker build
docker build -t connectx .

# Check GitHub Actions locally
act -j lint-and-build
```

## 📈 Best Practices

1. **Branch Strategy**
   - Use `develop` for testing
   - Use `main` for production
   - Create feature branches for new features

2. **Commit Messages**
   - Use conventional commits
   - Include ticket numbers
   - Write descriptive messages

3. **Testing**
   - Write unit tests
   - Add integration tests
   - Test before deploying

4. **Monitoring**
   - Set up error tracking
   - Monitor performance
   - Track user analytics

## 🔄 Rollback

### Automatic Rollback
- Vercel provides automatic rollback on failed deployments
- Previous version remains active until new deployment succeeds

### Manual Rollback
```bash
# Revert to previous commit
git revert HEAD

# Force push to trigger new deployment
git push --force origin main
```

## 📞 Support

For issues with the CI/CD pipeline:
1. Check GitHub Actions logs
2. Review Vercel deployment logs
3. Contact the development team
4. Create an issue in the repository

---

**Last Updated:** August 2024
**Version:** 1.0.0 