/**
 * Visual check harness.
 *
 * Boots a demo's preview server and screenshots routes, so a change can be
 * verified by looking at it rather than by trusting that the build passed.
 * Building green says nothing about whether a panel is clipped or a switch
 * landed on the wrong side — both real bugs this repo shipped.
 *
 *   node scripts/visual-check.mjs react                 # all routes
 *   node scripts/visual-check.mjs solid bound-fields notifications-inbox
 *   node scripts/visual-check.mjs both --theme dark
 *   node scripts/visual-check.mjs react --dir rtl        # right-to-left audit
 *
 * Shots land in .visual/<binding>/<route>.png. Pair routes across bindings to
 * eyeball parity.
 */
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { BINDINGS as REGISTRY } from "./bindings.mjs";

// From the registry, so a new binding is checked here without an edit. This was
// a hand-kept copy of four bindings.
const BINDINGS = Object.fromEntries(REGISTRY.map((b) => [b.id, { ...b }]));

const argv = process.argv.slice(2);
const which = argv[0] === "both" ? Object.keys(BINDINGS) : [argv[0] ?? "react"];
const themeIdx = argv.indexOf("--theme");
const theme = themeIdx > -1 ? argv[themeIdx + 1] : "default";
const dirIdx = argv.indexOf("--dir");
const dir = dirIdx > -1 ? argv[dirIdx + 1] : "ltr";
// Flag VALUES are positional, so they have to be excluded by index rather than
// by value — a route legitimately named "rtl" or "dark" would otherwise vanish.
const flagValueIdx = new Set([themeIdx, themeIdx + 1, dirIdx, dirIdx + 1].filter((i) => i > 0));
const routes = argv
  .slice(1)
  .filter((a, i) => !a.startsWith("--") && !flagValueIdx.has(i + 1));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// The port is whatever the OS hands out, never a fixed number: with a fixed
// one, another session's preview already on it answered the health check and
// this script screenshotted THAT build while reporting on yours (measured
// 2026-11-05, three times in one night). --strictPort made our own server
// exit quietly, which nothing noticed.
const freePort = () =>
  new Promise((ok, fail) => {
    const s = createServer();
    s.on("error", fail);
    s.listen(0, "127.0.0.1", () => {
      const { port } = s.address();
      s.close(() => ok(port));
    });
  });

// npx -> vite is two processes; killing npx alone left vite serving after the
// script exited. Kill the group (the ESRCH retry is dev-all.mjs's: setsid()
// runs after the fork, so an early kill can find no group yet).
const killGroup = async (child) => {
  for (let i = 0; i < 20; i++) {
    if (child.exitCode !== null || child.signalCode) return;
    try {
      process.kill(-child.pid, "SIGTERM");
      return;
    } catch (err) {
      if (err.code !== "ESRCH") return;
      await sleep(50);
    }
  }
};

async function waitForServer(url, tries = 60) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url);
      if (r.ok) return true;
    } catch {
      /* not up yet */
    }
    await sleep(500);
  }
  return false;
}

/** Route list comes from the binding's nav.ts — the single source of truth. */
async function routesFor(binding) {
  const navPath = join(process.cwd(), BINDINGS[binding].dir, "src/nav.ts");
  const src = await import("node:fs").then((fs) => fs.readFileSync(navPath, "utf8"));
  // nav.ts uses `to` in most bindings, `path` in Solid — the registry says which.
  const key = BINDINGS[binding].navKey;
  return [...src.matchAll(new RegExp(`${key}: "([^"]+)"`, "g"))].map((m) => m[1]);
}

for (const binding of which) {
  const cfg = BINDINGS[binding];
  // dist-demo, not dist: the demo build moved there in ed0fcc9 so it would stop
  // clobbering the published library. Checking the old path meant this guard
  // fired on a correctly-built demo and passed on a missing one.
  if (!existsSync(join(cfg.dir, "dist-demo", "index.html"))) {
    console.error(`${binding}: no demo build — run \`npm run build\` in ${cfg.dir} first`);
    process.exit(1);
  }

  cfg.port = await freePort();
  // A demo not built with vite names its own preview server (bindings.mjs).
  const own = cfg.previewServer?.(cfg.port);
  const server = own
    ? spawn(process.execPath, [own.bin, ...own.args], { cwd: join(cfg.dir, own.cwd ?? "."), stdio: "ignore", detached: true })
    : spawn(
        "npx",
        ["vite", "preview", "--config", "vite.config.demo.ts", "--port", String(cfg.port), "--strictPort"],
        { cwd: cfg.dir, stdio: "ignore", detached: true },
      );

  const origin = `http://localhost:${cfg.port}${cfg.base}/`;
  // Something answering is not enough: it must be OUR server, still running.
  if (!(await waitForServer(origin)) || server.exitCode !== null) {
    await killGroup(server);
    throw new Error(`${binding}: preview server never came up on ${cfg.port}`);
  }

  const targets = routes.length ? routes.map((r) => (r.startsWith("/") ? r : `/${r}`)) : await routesFor(binding);
  const outDir = join(".visual", binding);
  mkdirSync(outDir, { recursive: true });

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const failures = [];

  // Surface render-time crashes: a blank page still screenshots "fine".
  page.on("pageerror", (e) => failures.push(`${page.url()} :: ${e.message}`));
  // Some demos break a resource ON PURPOSE — the Avatar fallback section is only
  // demonstrating anything if its image genuinely fails. Reporting those as
  // runtime errors is a false positive, and a harness that cries wolf is one
  // people stop reading. The filename carries the intent so this stays honest:
  // anything else that 404s is still a real failure.
  // Chrome's message for a failed request is just "Failed to load resource: …
  // 404" — the URL is in the message's LOCATION, not its text — so both have to
  // be checked or the filter silently never matches.
  const DELIBERATE = /deliberately-missing/;
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    const text = m.text();
    if (DELIBERATE.test(text) || DELIBERATE.test(m.location()?.url ?? "")) return;
    failures.push(`${page.url()} :: console: ${text.slice(0, 120)}`);
  });

  for (const route of targets) {
    const url = `http://localhost:${cfg.port}${cfg.base}${route}`;
    await page.goto(url, { waitUntil: "networkidle" });
    await page.evaluate(
      ([t, d]) => {
        document.documentElement.setAttribute("data-theme", t);
        document.documentElement.setAttribute("dir", d);
      },
      [theme, dir],
    );
    await sleep(250);
    const base = route === "/" ? "_welcome" : route.replace(/^\//, "").replace(/\//g, "-");
    // RTL shots get their own suffix so they never clobber the LTR baseline —
    // the whole point is comparing the two.
    const name = dir === "ltr" ? base : `${base}.${dir}`;
    await page.screenshot({ path: join(outDir, `${name}.png`), fullPage: true });
  }

  await browser.close();
  await killGroup(server);

  console.log(`${binding}: ${targets.length} routes (${dir}, ${theme}) -> ${outDir}/`);
  if (failures.length) {
    console.log(`  ${failures.length} runtime error(s):`);
    [...new Set(failures)].slice(0, 12).forEach((f) => console.log(`    ${f}`));
  } else {
    console.log("  no runtime errors");
  }
}
