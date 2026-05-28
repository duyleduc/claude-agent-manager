#!/usr/bin/env node
// Native modules (better-sqlite3, node-pty) compile against a specific Node
// ABI. Electron uses a different ABI than system Node, so after every
// `npm install` we re-build them against Electron's headers — but only if
// Electron is actually installed (skip on CI, fresh clones without devDeps,
// or anyone running `npm install --production`).
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const electronPkg = path.join(__dirname, '..', 'node_modules', 'electron', 'package.json');

if (!fs.existsSync(electronPkg)) {
  console.log('ℹ️  Electron not installed — skipping native rebuild.');
  process.exit(0);
}

try {
  console.log('🔨 Rebuilding native modules for Electron...');
  execSync('npx --no-install electron-rebuild', {
    stdio: 'inherit',
    cwd: path.join(__dirname, '..')
  });
  // electron-rebuild can re-extract node-pty prebuilds and drop the helper
  // exec bit, so put it back.
  execSync(`node "${path.join(__dirname, 'fix-pty-perms.js')}"`, { stdio: 'inherit' });
} catch (e) {
  console.error('⚠️  electron-rebuild failed. Run `npm run electron:rebuild` manually.');
  // Don't fail npm install — web mode (npm run start:web) still works.
  process.exit(0);
}
