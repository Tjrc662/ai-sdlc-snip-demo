#!/usr/bin/env node
'use strict';

/**
 * Snip CLI — zero npm dependencies, CommonJS, Node 18+
 *
 * Uses global fetch (Node 18+) for JSON API calls.
 * Uses built-in http/https for `snip open`: Node's native fetch returns an
 * opaque-redirect response (status 0, empty headers) when redirect:'manual'
 * is set, so the http module is the only reliable way to read Location.
 */

const { spawnSync }   = require('child_process');
const http            = require('http');
const https           = require('https');

const BASE = (process.env.SNIP_API || 'http://localhost:3000').replace(/\/$/, '');

/* ── helpers ─────────────────────────────────────────────────────────── */

function die(msg) {
  process.stderr.write(`snip: ${msg}\n`);
  process.exit(1);
}

/** fetch wrapper — exits on network error */
async function api(path, opts) {
  try {
    return await fetch(BASE + path, opts);
  } catch (err) {
    die(`cannot reach backend at ${BASE}\n  ${err.message}`);
  }
}

/**
 * Resolve a single HTTP redirect using the built-in http/https module.
 * Returns { status, location } without following the redirect.
 */
function resolveRedirect(url) {
  return new Promise((resolve, reject) => {
    const mod = url.startsWith('https:') ? https : http;
    const req = mod.get(url, (res) => {
      res.resume(); // drain body so the socket is freed
      resolve({ status: res.statusCode, location: res.headers.location || null });
    });
    req.on('error', reject);
  });
}

function isHttpUrl(str) {
  try {
    const { protocol } = new URL(str);
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}

/* ── commands ────────────────────────────────────────────────────────── */

async function cmdAdd(url) {
  if (!url) die('usage: snip add <url>');
  if (!isHttpUrl(url)) die('url must be a valid http or https URL');

  const res = await api('/api/links', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url }),
  });

  if (res.status === 400) {
    const body = await res.json().catch(() => ({}));
    die(body.error || 'bad request');
  }
  if (!res.ok) die(`server error: ${res.status}`);

  const link = await res.json();
  console.log(link.shortUrl);
}

async function cmdLs() {
  const res = await api('/api/links');
  if (!res.ok) die(`server error: ${res.status}`);

  const links = await res.json();
  if (links.length === 0) {
    console.log('No links yet.');
    return;
  }

  const codeW = Math.max(4, ...links.map((l) => l.code.length));
  const hitsW = Math.max(4, ...links.map((l) => String(l.hits).length));

  const row = (code, hits, url) =>
    `${String(code).padEnd(codeW)}  ${String(hits).padStart(hitsW)}  ${url}`;

  console.log(row('CODE', 'HITS', 'URL'));
  console.log(`${'-'.repeat(codeW)}  ${'-'.repeat(hitsW)}  ${'-'.repeat(50)}`);
  for (const l of links) console.log(row(l.code, l.hits, l.url));
}

async function cmdOpen(code) {
  if (!code) die('usage: snip open <code>');

  let result;
  try {
    result = await resolveRedirect(`${BASE}/${encodeURIComponent(code)}`);
  } catch (err) {
    die(`cannot reach backend at ${BASE}\n  ${err.message}`);
  }

  if (result.status === 404) die(`unknown code: ${code}`);
  if (!result.location)      die(`unexpected response ${result.status} for code: ${code}`);

  const target = result.location;
  let proc;
  if (process.platform === 'win32') {
    // 'start' is a CMD built-in — must route through cmd.exe
    proc = spawnSync('cmd', ['/c', 'start', '', target], { stdio: 'ignore' });
  } else if (process.platform === 'darwin') {
    proc = spawnSync('open', [target], { stdio: 'ignore' });
  } else {
    proc = spawnSync('xdg-open', [target], { stdio: 'ignore' });
  }

  if (proc.error) die(`failed to open browser: ${proc.error.message}`);
  console.log(`Opening ${target}`);
}

function usage() {
  process.stdout.write(`
snip — Snip URL shortener CLI

Usage:
  snip add <url>    Shorten a URL; prints the short link
  snip ls           List all links (code, hits, original URL)
  snip open <code>  Open a short code's target URL in your browser
  snip help         Show this help

Environment:
  SNIP_API   Backend base URL (default: http://localhost:3000)
`.trimStart());
}

/* ── entry point ─────────────────────────────────────────────────────── */

(async () => {
  const [, , cmd, arg] = process.argv;
  switch (cmd) {
    case 'add':  await cmdAdd(arg); break;
    case 'ls':   await cmdLs();     break;
    case 'open': await cmdOpen(arg); break;
    case 'help':
    default:     usage();           break;
  }
})().catch((err) => {
  process.stderr.write(`snip: ${err.message}\n`);
  process.exit(1);
});
