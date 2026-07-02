# Snip — URL Shortener

One backend, two clients. A tiny URL shortener demonstrating a **branch-per-layer**
architecture: each project layer lives on its own isolated git branch and is wired
into this superproject as a submodule.

```
Browser / CLI client
        │
        │  HTTP (REST JSON + open CORS)
        ▼
  Bun server  ──►  in-memory Map  ──►  6-char base62 code
```

---

## Layers

| Submodule | Branch | Tech | Entry point |
|-----------|--------|------|-------------|
| `backend/` | `backend` | [Bun](https://bun.sh), zero npm deps | `server.js` |
| `frontend/` | `frontend` | Angular 19 SPA | `src/app/app.component.ts` |
| `cli/` | `cli` | Node 18+, zero npm deps, CommonJS | `cli.js` |
| `bundle/` | `bundle` | **Generated** — assembled by `scripts/build-bundle.mjs` | `server.js` |

---

## Bundle (Release) Branch

The `bundle` branch is **generated output** — do not hand-edit it. It is assembled
from the three source branches by running:

```sh
node scripts/build-bundle.mjs          # build + commit locally
node scripts/build-bundle.mjs --push   # also push bundle branch + main
```

The script (zero npm deps, cross-platform):

1. Updates `backend`, `frontend`, `cli` submodules to their branch tips
2. Runs `npm install` + `ng build` in `frontend/`; fails loudly if `index.html` is missing
3. Assembles `bundle/`: `server.js`, `cli.js`, `public/` (frontend build), `.env`
   (`PUBLIC_DIR=./public`), `package.json`, `Dockerfile`, `.dockerignore`, `railway.json`
4. Commits inside `bundle/` and bumps submodule pointers in the superproject —
   both guarded so the script is a **safe no-op** when nothing has changed

---

## API Contract

The backend exposes three routes (all responses include `Access-Control-Allow-Origin: *`):

| Method | Path | Request body | Success | Error |
|--------|------|-------------|---------|-------|
| `POST` | `/api/links` | `{ "url": "https://…" }` | `201 { code, url, shortUrl, hits, createdAt }` | `400 { error }` on invalid/non-http(s) URL |
| `GET` | `/api/links` | — | `200` array of link objects (same shape) | — |
| `GET` | `/:code` | — | `302` → original URL; increments `hits` | `404` if unknown code |

`shortUrl` is built from `BASE_URL` env var (see backend README for full env reference).

---

## Repository Layout

```
(superproject — main branch)
├── backend/          ← git submodule → backend branch
│   ├── server.js
│   └── package.json
├── frontend/         ← git submodule → frontend branch
│   ├── src/app/
│   ├── design.md     (design token reference)
│   └── angular.json
├── cli/              ← git submodule → cli branch
│   ├── cli.js
│   ├── snip / snip.cmd / snip.ps1
│   └── package.json
├── .gitmodules
└── README.md         (this file)
```

Each submodule is a **full, independent git repository**. Cloning or working on one
layer requires no knowledge of the others.

---

## Cloning

> **Important:** a plain `git clone` leaves all submodule folders empty.

Always clone with `--recurse-submodules`:

```sh
git clone --recurse-submodules https://github.com/Tjrc662/ai-sdlc-snip-demo.git
cd ai-sdlc-snip-demo
```

If you already cloned without the flag:

```sh
git submodule update --init --recursive
```

---

## Running

### 1 · Backend

Requires [Bun](https://bun.sh) (`curl -fsSL https://bun.sh/install | bash`).

```sh
cd backend
bun start
# Snip listening  port=3000  BASE_URL=http://localhost:3000
```

Key environment variables:

| Variable | Default | Notes |
|----------|---------|-------|
| `PORT` | `3000` | Listening port |
| `BASE_URL` | `http://localhost:{PORT}` | Origin used in `shortUrl` values |
| `RAILWAY_PUBLIC_DOMAIN` | — | Fallback: `https://$RAILWAY_PUBLIC_DOMAIN` |
| `PUBLIC_DIR` | — | Serve static files; `/` → `index.html`; a file wins over a short code |

### 2 · Frontend (browser UI)

Requires Node.js 18+ and the Angular CLI.

```sh
cd frontend
npm install
npx ng serve          # dev server at http://localhost:4200
```

Or build and serve the production bundle from the backend:

```sh
# inside frontend/
npx ng build

# inside backend/ — point PUBLIC_DIR at the Angular output
PUBLIC_DIR=../frontend/dist/snip-frontend/browser bun start
```

The UI talks to `http://localhost:3000` by default. Change `API` in
`src/app/links.service.ts` for a different host.

### 3 · CLI

Requires Node.js 18+.

```sh
cd cli
npm link              # installs 'snip' globally (or use node cli.js directly)

snip add https://example.com/some/very/long/path
# http://localhost:3000/aB3xYz

snip ls
# CODE    HITS  URL
# ------  ----  --------
# aB3xYz     1  https://example.com/some/very/long/path

snip open aB3xYz      # opens the original URL in your OS browser
```

Override the backend URL:

```sh
SNIP_API=https://your-deployed-backend.railway.app node cli/cli.js ls
```

---

## Submodule Update Workflow

Each submodule is its own repo. The superproject stores a **pointer** (commit SHA)
to a specific state of each submodule — it does not store the files themselves.

### Making a change inside a submodule

```sh
# 1. Enter the submodule and work normally
cd backend
# … edit server.js …
git add server.js
git commit -m "feat: add rate limiting"
git push origin backend

# 2. Back in the superproject, advance the pointer to the new commit
cd ..
git submodule update --remote backend
git add backend
git commit -m "chore: bump backend submodule"
git push
```

### Pulling all upstream submodule updates at once

```sh
git submodule update --remote --merge
git add backend frontend cli
git commit -m "chore: sync all submodules"
git push
```

### After someone else updates the superproject

```sh
git pull
git submodule update --init --recursive
```

---

## Design

The frontend's visual language is documented in `frontend/design.md` — a
compact design-token reference (colors, gradients, typography, spacing, radii,
glow effects, and a Snip-element mapping) that can be pasted into any future
styling prompt.
