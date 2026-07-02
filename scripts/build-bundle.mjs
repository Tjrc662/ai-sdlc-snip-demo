#!/usr/bin/env node
/**
 * scripts/build-bundle.mjs
 *
 * Assembles the "bundle" release branch from the three source submodules.
 * Zero npm dependencies. Works on Windows, macOS, Linux, and in CI.
 *
 * Usage:
 *   node scripts/build-bundle.mjs           # build + local commit, no push
 *   node scripts/build-bundle.mjs --push    # also push bundle branch + main
 */

import { execSync }                                   from 'node:child_process';
import { cpSync, existsSync, readdirSync,
         rmSync, writeFileSync }                      from 'node:fs';
import { homedir }                                    from 'node:os';
import { dirname, join }                              from 'node:path';
import { fileURLToPath }                              from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT      = join(__dirname, '..');
const WIN       = process.platform === 'win32';
const PUSH      = process.argv.includes('--push');

// ── Augment PATH with well-known tool directories (no-op in CI) ──────────────
if (WIN) {
  const candidates = [
    'C:\\Program Files\\Git\\cmd',
    'C:\\Program Files\\nodejs',
    join(homedir(), '.bun', 'bin'),
  ].filter(existsSync);
  if (candidates.length) {
    process.env.PATH = [...candidates, process.env.PATH].join(';');
  }
}

// ── helpers ───────────────────────────────────────────────────────────────────

function run(cmd, opts = {}) {
  console.log(`  $ ${cmd}`);
  execSync(cmd, { stdio: 'inherit', shell: true, ...opts });
}

/** Returns true when the git index has staged changes vs HEAD (or initial commit). */
function hasStagedChanges(cwd) {
  try {
    // exit 0  → index matches HEAD (nothing staged)
    execSync('git diff --cached --quiet', { cwd, stdio: 'pipe' });
    return false;
  } catch {
    return true; // non-zero exit → staged changes exist
  }
}

// Locate npm next to the running node binary — reliable on all platforms
const NODE_DIR = dirname(process.execPath);
const NPM      = join(NODE_DIR, WIN ? 'npm.cmd' : 'npm');

// Angular CLI from the frontend's own node_modules (no global install needed)
const FRONTEND = join(ROOT, 'frontend');
const NG       = join(FRONTEND, 'node_modules', '.bin', WIN ? 'ng.cmd' : 'ng');

// ── Step 1  Update source submodules to their branch tips ─────────────────────

console.log('\n══ Step 1  submodule update ═══════════════════════════════════');
run('git submodule update --init --remote backend frontend cli', { cwd: ROOT });

// ── Step 2  Build frontend ────────────────────────────────────────────────────

console.log('\n══ Step 2  frontend build ══════════════════════════════════════');
run(`"${NPM}" install`, { cwd: FRONTEND });

if (!existsSync(NG)) {
  throw new Error(`Angular CLI not found at:\n  ${NG}\nRun: cd frontend && npm install`);
}
run(`"${NG}" build`, { cwd: FRONTEND });

const BROWSER_DIST = join(FRONTEND, 'dist', 'snip-frontend', 'browser');
const INDEX_HTML   = join(BROWSER_DIST, 'index.html');
if (!existsSync(INDEX_HTML)) {
  throw new Error(`ng build succeeded but index.html is missing:\n  ${INDEX_HTML}`);
}
console.log(`  ✓ ${INDEX_HTML}`);

// ── Step 3  Assemble bundle/ ──────────────────────────────────────────────────

const BUNDLE = join(ROOT, 'bundle');

console.log('\n══ Step 3  assemble bundle/ ════════════════════════════════════');

// Wipe everything except the .git folder so stale files never linger
for (const entry of readdirSync(BUNDLE)) {
  if (entry === '.git') continue;
  rmSync(join(BUNDLE, entry), { recursive: true, force: true });
}

// Source scripts
cpSync(join(ROOT, 'backend', 'server.js'), join(BUNDLE, 'server.js'));
cpSync(join(ROOT, 'cli',     'cli.js'),    join(BUNDLE, 'cli.js'));

// Frontend build output → public/
cpSync(BROWSER_DIST, join(BUNDLE, 'public'), { recursive: true });

// .env  — Bun auto-loads this at startup; switches server into serve-UI mode
writeFileSync(join(BUNDLE, '.env'), 'PUBLIC_DIR=./public\n');

// package.json  — deliberately NO "type" field so cli.js runs under plain node
writeFileSync(join(BUNDLE, 'package.json'), JSON.stringify({
  name:    'snip-bundle',
  version: '1.0.0',
  scripts: { start: 'bun server.js' },
}, null, 2) + '\n');

// Dockerfile
writeFileSync(join(BUNDLE, 'Dockerfile'), [
  'FROM oven/bun:1-alpine',
  'WORKDIR /app',
  'COPY . .',
  'ENV PORT=3000',
  'EXPOSE 3000',
  'CMD ["bun", "server.js"]',
  '',
].join('\n'));

// .dockerignore
writeFileSync(join(BUNDLE, '.dockerignore'), [
  '.git',
  '*.md',
  'Dockerfile',
  '.dockerignore',
  'railway.json',
  '',
].join('\n'));

// railway.json  — tells Railway to use the Dockerfile builder
writeFileSync(join(BUNDLE, 'railway.json'), JSON.stringify({
  $schema: 'https://railway.app/railway.schema.json',
  build:   { builder: 'DOCKERFILE' },
  deploy:  { startCommand: 'bun server.js' },
}, null, 2) + '\n');

console.log('  ✓ bundle/ assembled');

// ── Step 4  Commit inside bundle/ ────────────────────────────────────────────

console.log('\n══ Step 4  commit bundle/ ══════════════════════════════════════');

run('git add .', { cwd: BUNDLE });

if (hasStagedChanges(BUNDLE)) {
  const stamp = new Date().toISOString().slice(0, 10);
  run(`git commit -m "chore: release ${stamp}"`, { cwd: BUNDLE });
  console.log('  ✓ committed bundle/');
} else {
  console.log('  bundle/: nothing to commit');
}

if (PUSH) {
  // Submodule checkouts are often detached — push explicitly to the branch name
  run('git push origin HEAD:bundle', { cwd: BUNDLE });
  console.log('  ✓ pushed bundle branch');
}

// ── Step 5  Bump submodule pointers in superproject ───────────────────────────

console.log('\n══ Step 5  superproject pointer bump ═══════════════════════════');

run('git add backend frontend cli bundle', { cwd: ROOT });

if (hasStagedChanges(ROOT)) {
  run('git commit -m "chore: bump submodule pointers"', { cwd: ROOT });
  console.log('  ✓ committed superproject');
} else {
  console.log('  superproject: nothing to commit');
}

if (PUSH) {
  run('git push origin main', { cwd: ROOT });
  console.log('  ✓ pushed main branch');
}

console.log('\n✓ build-bundle.mjs complete\n');
