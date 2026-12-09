/**
 * Serves one built demo (dist-demo/) under its base, with SPA fallback — what
 * `vite preview` does for the vite demos, for a demo that is not built with
 * vite (Angular: `ng build` has no preview command).
 *
 *   node scripts/serve-demo.mjs <dir> <base> <port>
 *   node scripts/serve-demo.mjs packages/angular /builder-angular 4173
 *
 * A request outside the base is a 404 rather than the app, so a wrong base fails
 * loudly here instead of rendering a working shell around nothing (CLAUDE.md:
 * "A wrong base fails silently in three different ways"). A missing FILE with an
 * extension is a 404 too: answering a missing .js with index.html is how a
 * broken asset path renders as a blank page with no error.
 */
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve } from "node:path";

const [dir, rawBase, port] = process.argv.slice(2);
if (!dir || !rawBase || !port) {
  console.error("usage: node scripts/serve-demo.mjs <dir> <base> <port>");
  process.exit(2);
}
const root = resolve(dir, "dist-demo");
const base = rawBase.endsWith("/") ? rawBase : `${rawBase}/`;
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
};

createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url ?? "/", "http://x").pathname);
  if (path !== base.slice(0, -1) && !path.startsWith(base)) {
    res.writeHead(404).end(`outside the base ${base}`);
    return;
  }
  const rel = normalize(path.slice(base.length)).replace(/^(\.\.[/\\])+/, "");
  let file = join(root, rel);
  const isFile = existsSync(file) && statSync(file).isFile();
  if (!isFile) {
    if (extname(rel)) {
      res.writeHead(404).end("not found");
      return;
    }
    file = join(root, "index.html");
  }
  res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" });
  createReadStream(file).pipe(res);
}).listen(Number(port), "127.0.0.1", () => console.log(`serving ${root} at http://localhost:${port}${base}`));
