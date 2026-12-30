import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Readable } from "node:stream";

const DIST = path.join(path.dirname(fileURLToPath(import.meta.url)), "dist");
const PORT = Number(process.env.PORT || 4173);
const GROQ_API_KEY = process.env.GROQ_API_KEY || "";
const GROQ_API_BASE = (process.env.GROQ_API_BASE || "https://api.groq.com").replace(/\/+$/, "");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".gif": "image/gif",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};

function contentType(filePath) {
  return MIME[path.extname(filePath).toLowerCase()] || "application/octet-stream";
}

function cacheControl(urlPath) {
  if (urlPath === "/sw.js" || urlPath === "/index.html" || urlPath === "/manifest.json") return "no-cache";
  if (urlPath.startsWith("/assets/") || urlPath.startsWith("/media/") || urlPath.startsWith("/icons/")) {
    return "public, max-age=31536000, immutable";
  }
  return "public, max-age=3600";
}

async function proxyGroq(req, res, url) {
  if (!GROQ_API_KEY) {
    res.writeHead(503, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ error: "GROQ_API_KEY is not configured on the server" }));
    return;
  }

  const target = GROQ_API_BASE + url.pathname.replace(/^\/api\/groq/, "") + url.search;
  const headers = new Headers();
  for (const [name, value] of Object.entries(req.headers)) {
    if (["host", "connection", "content-length", "accept-encoding", "authorization"].includes(name.toLowerCase())) continue;
    if (value !== undefined) headers.set(name, value);
  }
  headers.set("Authorization", `Bearer ${GROQ_API_KEY}`);

  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);

  try {
    const upstream = await fetch(target, {
      method: req.method,
      headers,
      body: req.method === "GET" || req.method === "HEAD" ? undefined : Buffer.concat(chunks),
      signal: AbortSignal.timeout(60_000),
    });
    const responseHeaders = {};
    for (const [name, value] of upstream.headers) {
      if (["content-encoding", "content-length", "transfer-encoding", "connection"].includes(name.toLowerCase())) continue;
      responseHeaders[name] = value;
    }
    res.writeHead(upstream.status, responseHeaders);
    if (!upstream.body) {
      res.end();
      return;
    }
    Readable.fromWeb(upstream.body).pipe(res);
  } catch (error) {
    res.writeHead(502, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ error: "Upstream Groq request failed", detail: String(error?.cause ?? error) }));
  }
}

async function serveStatic(req, res, urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    res.writeHead(400);
    res.end("Bad Request");
    return;
  }

  const filePath = path.resolve(DIST, "." + decoded);
  const insideDist = filePath === DIST || filePath.startsWith(DIST + path.sep);
  let body = null;
  if (insideDist && decoded !== "/") {
    try {
      const stat = await fs.stat(filePath);
      if (stat.isFile()) body = await fs.readFile(filePath);
    } catch {
      // Fall through to SPA fallback for extensionless routes.
    }
  }

  let status = 200;
  let resolvedPath = filePath;
  let servedPath = decoded;
  if (!body) {
    if (path.extname(decoded)) {
      res.writeHead(404);
      res.end("Not Found");
      return;
    }
    resolvedPath = path.join(DIST, "index.html");
    servedPath = "/index.html";
    status = 200;
    try {
      body = await fs.readFile(resolvedPath);
    } catch {
      res.writeHead(503, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Build output not found. Run npm run build first.");
      return;
    }
  }

  res.writeHead(status, {
    "Content-Type": contentType(resolvedPath),
    "Cache-Control": cacheControl(servedPath),
  });
  res.end(req.method === "HEAD" ? undefined : body);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  void (async () => {
    if (url.pathname === "/api/groq" || url.pathname.startsWith("/api/groq/")) {
      await proxyGroq(req, res, url);
    } else if (req.method === "GET" || req.method === "HEAD") {
      await serveStatic(req, res, url.pathname);
    } else {
      res.writeHead(405);
      res.end("Method Not Allowed");
    }
  })().catch((error) => {
    console.error("request error:", error);
    if (!res.headersSent) res.writeHead(500);
    res.end("Internal Server Error");
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Workout server listening on http://0.0.0.0:${PORT}`);
});
