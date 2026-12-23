import http from "node:http";
import https from "node:https";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, "dist");
const indexFile = path.join(distDir, "index.html");
const port = Number(process.env.PORT || 4173);
const proxyTimeoutMs = Number(process.env.API_PROXY_TIMEOUT_MS || 60000);

const MIME_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".gif": "image/gif",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "DENY",
  "Permissions-Policy": "geolocation=(self)",
  "Content-Security-Policy":
    "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https://*.tile.openstreetmap.org; connect-src 'self';",
};

const HOP_BY_HOP_HEADERS = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
]);

function resolveUpstream() {
  const raw =
    process.env.API_PROXY_TARGET ||
    (process.env.API_UPSTREAM ? `http://${process.env.API_UPSTREAM}` : "");
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const url = new URL(withScheme);
  url.pathname = url.pathname.replace(/\/api\/?$/i, "").replace(/\/+$/, "");
  url.search = "";
  url.hash = "";
  return url;
}

const upstream = resolveUpstream();

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-store",
  });
  res.end(body);
}

function shouldProxy(pathname) {
  return (
    pathname === "/api" ||
    pathname.startsWith("/api/") ||
    pathname === "/actuator/health" ||
    pathname.startsWith("/actuator/health/") ||
    pathname === "/actuator/info"
  );
}

function proxyRequest(req, res, parsedUrl) {
  if (!upstream) {
    sendJson(res, 503, {
      error: "API proxy not configured",
      message: "Set API_PROXY_TARGET to the deployed Call Fuel backend URL.",
    });
    return;
  }

  if (req.headers["x-call-fuel-proxy"] === "1") {
    sendJson(res, 502, {
      error: "Bad Gateway",
      message: "API proxy loop detected. Point API_PROXY_TARGET to the backend API service, not the web service.",
    });
    return;
  }

  const basePath = upstream.pathname === "/" ? "" : upstream.pathname;
  const targetPath = `${basePath}${parsedUrl.pathname}${parsedUrl.search}`;
  const transport = upstream.protocol === "https:" ? https : http;

  const headers = {};
  for (const [key, value] of Object.entries(req.headers)) {
    if (value === undefined) continue;
    const lower = key.toLowerCase();
    if (HOP_BY_HOP_HEADERS.has(lower) || lower === "host") continue;
    headers[key] = value;
  }
  headers.host = upstream.host;
  headers["x-call-fuel-proxy"] = "1";
  const forwardedProto = req.headers["x-forwarded-proto"] || "http";
  headers["x-forwarded-proto"] = forwardedProto;
  if (req.headers.host) {
    headers["x-forwarded-host"] = req.headers.host;
  }

  const proxyReq = transport.request(
    {
      protocol: upstream.protocol,
      hostname: upstream.hostname,
      port: upstream.port || (upstream.protocol === "https:" ? 443 : 80),
      method: req.method,
      path: targetPath,
      headers,
      timeout: proxyTimeoutMs,
    },
    (proxyRes) => {
      const resHeaders = {};
      for (const [key, value] of Object.entries(proxyRes.headers)) {
        if (value === undefined) continue;
        if (HOP_BY_HOP_HEADERS.has(key.toLowerCase())) continue;
        resHeaders[key] = value;
      }
      resHeaders["X-Content-Type-Options"] = "nosniff";
      res.writeHead(proxyRes.statusCode || 502, resHeaders);
      proxyRes.pipe(res);
    },
  );

  proxyReq.on("timeout", () => {
    proxyReq.destroy(new Error("Upstream timeout"));
  });

  proxyReq.on("error", (err) => {
    if (res.headersSent) {
      res.end();
      return;
    }
    const isTimeout = err.message === "Upstream timeout";
    sendJson(res, isTimeout ? 504 : 502, {
      error: isTimeout ? "Gateway Timeout" : "Bad Gateway",
      message: isTimeout
        ? "Call Fuel's backend API took too long to respond. Try again shortly."
        : "Can't reach Call Fuel's backend API. Verify API_PROXY_TARGET and backend status.",
    });
  });

  req.pipe(proxyReq);
}

function serveFile(req, res, filePath, cacheControl) {
  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8", ...SECURITY_HEADERS });
      res.end("Not Found");
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
      "Content-Length": stats.size,
      "Cache-Control": cacheControl,
      ...SECURITY_HEADERS,
    });
    if (req.method === "HEAD") {
      res.end();
      return;
    }
    fs.createReadStream(filePath).pipe(res);
  });
}

const server = http.createServer((req, res) => {
  const parsedUrl = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);

  if (shouldProxy(parsedUrl.pathname)) {
    proxyRequest(req, res, parsedUrl);
    return;
  }

  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8", ...SECURITY_HEADERS });
    res.end("Method Not Allowed");
    return;
  }

  let decodedPath;
  try {
    decodedPath = decodeURIComponent(parsedUrl.pathname);
  } catch {
    res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8", ...SECURITY_HEADERS });
    res.end("Bad Request");
    return;
  }

  const relativePath = decodedPath.replace(/^\/+/, "");
  const resolved = path.resolve(distDir, relativePath);
  const insideDist = resolved === distDir || resolved.startsWith(distDir + path.sep);

  if (insideDist && relativePath) {
    fs.stat(resolved, (err, stats) => {
      if (!err && stats.isFile()) {
        const cacheControl = decodedPath.startsWith("/assets/")
          ? "public, max-age=31536000, immutable"
          : "no-cache";
        serveFile(req, res, resolved, cacheControl);
        return;
      }
      serveFile(req, res, indexFile, "no-cache");
    });
    return;
  }

  serveFile(req, res, indexFile, "no-cache");
});

server.listen(port, "0.0.0.0", () => {
  const target = upstream ? upstream.origin + (upstream.pathname === "/" ? "" : upstream.pathname) : "(not configured)";
  console.log(`Call Fuel web server listening on http://0.0.0.0:${port} (API upstream: ${target})`);
});
