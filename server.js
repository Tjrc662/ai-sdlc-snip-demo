import { resolve, relative, isAbsolute } from "node:path";

const PORT = parseInt(process.env.PORT ?? "3000", 10);
const BASE_URL =
  process.env.BASE_URL ??
  (process.env.RAILWAY_PUBLIC_DOMAIN
    ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}`
    : `http://localhost:${PORT}`);
const PUBLIC_DIR = process.env.PUBLIC_DIR ?? null;

/** @type {Map<string, {code:string,url:string,shortUrl:string,hits:number,createdAt:string}>} */
const links = new Map();

const BASE62 =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

function generateCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(bytes, (b) => BASE62[b % 62]).join("");
}

function isHttpUrl(str) {
  try {
    const { protocol } = new URL(str);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

async function serveStatic(pathname) {
  if (!PUBLIC_DIR) return null;
  const absRoot = resolve(PUBLIC_DIR);
  const rel = pathname === "/" ? "index.html" : pathname.slice(1);
  const absFile = resolve(absRoot, rel);
  // Path-traversal guard: resolved path must stay inside PUBLIC_DIR
  const rel2 = relative(absRoot, absFile);
  if (rel2.startsWith("..") || isAbsolute(rel2)) return null;
  const file = Bun.file(absFile);
  return (await file.exists()) ? new Response(file, { headers: CORS }) : null;
}

Bun.serve({
  port: PORT,

  async fetch(req) {
    const { pathname } = new URL(req.url);
    const method = req.method.toUpperCase();

    // ── CORS preflight ──────────────────────────────────────────────────
    if (method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS });
    }

    // ── POST /api/links ─────────────────────────────────────────────────
    if (method === "POST" && pathname === "/api/links") {
      let body;
      try {
        body = await req.json();
      } catch {
        return Response.json(
          { error: "Invalid JSON" },
          { status: 400, headers: CORS }
        );
      }
      if (!isHttpUrl(body?.url)) {
        return Response.json(
          { error: "url must be a valid http(s) URL" },
          { status: 400, headers: CORS }
        );
      }
      let code;
      do {
        code = generateCode();
      } while (links.has(code));
      const link = {
        code,
        url: body.url,
        shortUrl: `${BASE_URL}/${code}`,
        hits: 0,
        createdAt: new Date().toISOString(),
      };
      links.set(code, link);
      return Response.json(link, { status: 201, headers: CORS });
    }

    // ── GET /api/links ──────────────────────────────────────────────────
    if (method === "GET" && pathname === "/api/links") {
      return Response.json([...links.values()], { headers: CORS });
    }

    // ── GET: static files take priority over short codes ────────────────
    if (method === "GET") {
      const staticRes = await serveStatic(pathname);
      if (staticRes) return staticRes;

      if (pathname.length > 1) {
        const link = links.get(pathname.slice(1));
        if (link) {
          link.hits++;
          return new Response(null, {
            status: 302,
            headers: { ...CORS, Location: link.url },
          });
        }
      }
    }

    return new Response("Not Found", { status: 404, headers: CORS });
  },
});

console.log(`Snip listening  port=${PORT}  BASE_URL=${BASE_URL}`);
