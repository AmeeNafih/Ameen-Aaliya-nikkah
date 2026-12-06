import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const BASE_URL = "https://ameen-aaliya-nikkah.vercel.app";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
};

function startLocalServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanPath = decodeURIComponent((req.url || "/").split("?")[0]);
      const filePath = path.join(rootDir, cleanPath === "/" ? "index.html" : cleanPath);
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404);
        res.end("Not Found");
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, "127.0.0.1", () => {
      resolve({ server, localOrigin: `http://127.0.0.1:${server.address().port}` });
    });
  });
}

function getAttr(html, regex) {
  const m = html.match(regex);
  return m ? m[1] : null;
}

async function main() {
  const remoteArg = process.argv.find((a) => a.startsWith("--url="));
  const { server, localOrigin } = await startLocalServer();
  const checkOrigin = remoteArg ? remoteArg.slice("--url=".length).replace(/\/$/, "") : localOrigin;

  try {
    const html = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");

    const urlTags = {
      canonical: getAttr(html, /<link\s+rel="canonical"\s+href="([^"]+)"/i),
      "og:url": getAttr(html, /<meta\s+property="og:url"\s+content="([^"]+)"/i),
      "og:image": getAttr(html, /<meta\s+property="og:image"\s+content="([^"]+)"/i),
      "og:image:secure_url": getAttr(html, /<meta\s+property="og:image:secure_url"\s+content="([^"]+)"/i),
      "twitter:image": getAttr(html, /<meta\s+name="twitter:image"\s+content="([^"]+)"/i),
    };

    for (const [name, value] of Object.entries(urlTags)) {
      assert.ok(value, `Missing ${name}`);
      assert.ok(value.startsWith(`${BASE_URL}/`), `${name} must be absolute HTTPS under ${BASE_URL}: got ${value}`);

      const relPath = value.slice(BASE_URL.length);
      const res = await fetch(`${checkOrigin}${relPath}`);
      assert.equal(res.status, 200, `${name} (${relPath}) returned HTTP ${res.status}`);
      if (name.includes("image")) {
        const ct = res.headers.get("content-type") || "";
        assert.ok(ct.includes("image/jpeg"), `${name} content-type must be image/jpeg, got ${ct}`);
        const buf = await res.arrayBuffer();
        assert.ok(buf.byteLength < 300 * 1024, `${name} must be under 300 KB, got ${(buf.byteLength / 1024).toFixed(1)} KB`);
      }
      console.log(`PASS ${name} -> ${value} (HTTP 200)`);
    }

    const robots = getAttr(html, /<meta\s+name="robots"\s+content="([^"]+)"/i);
    assert.equal(robots, "noindex, nofollow", "robots meta must be noindex, nofollow");
    console.log(`PASS robots meta -> ${robots}`);
  } finally {
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
