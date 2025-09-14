#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Update version.json with new timestamp
const updateVersion = () => {
  const versionPath = path.join(__dirname, '..', 'public', 'version.json');
  const timestamp = Date.now();
  
  const versionData = {
    version: "1.0.0",
    buildTime: timestamp,
    forceReload: false
  };
  
  try {
    fs.writeFileSync(versionPath, JSON.stringify(versionData, null, 2));
    console.log(`✅ Version updated with timestamp: ${timestamp}`);
    console.log(`📁 Updated: ${versionPath}`);
  } catch (error) {
    console.error('❌ Failed to update version:', error);
    process.exit(1);
  }
};

// Force reload all users
const forceReload = () => {
  const versionPath = path.join(__dirname, '..', 'public', 'version.json');
  const timestamp = Date.now();
  
  const versionData = {
    version: "1.0.0",
    buildTime: timestamp,
    forceReload: true
  };
  
  try {
    fs.writeFileSync(versionPath, JSON.stringify(versionData, null, 2));
    console.log(`🚨 FORCE RELOAD triggered with timestamp: ${timestamp}`);
    console.log(`📁 Updated: ${versionPath}`);
    console.log(`⏰ All users will reload within 10 seconds!`);
  } catch (error) {
    console.error('❌ Failed to force reload:', error);
    process.exit(1);
  }
};

// Check command line arguments
const args = process.argv.slice(2);
if (args.includes('--force') || args.includes('-f')) {
  forceReload();
} else {
  updateVersion();
}