#!/usr/bin/env node
// node-pty ships a `spawn-helper` binary in its prebuilds, but on macOS/Linux
// the npm extraction sometimes drops the executable bit, which makes
// pty.spawn() fail with "posix_spawnp failed". Restore it after install.
const fs = require('fs');
const path = require('path');

const prebuilds = path.join(__dirname, '..', 'node_modules', 'node-pty', 'prebuilds');

try {
  for (const dir of fs.readdirSync(prebuilds)) {
    const helper = path.join(prebuilds, dir, 'spawn-helper');
    if (fs.existsSync(helper)) {
      fs.chmodSync(helper, 0o755);
      console.log(`✅ chmod +x ${path.relative(process.cwd(), helper)}`);
    }
  }
} catch (e) {
  // node-pty not installed yet or no prebuilds (e.g. Windows) — nothing to do.
}
