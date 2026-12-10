/**
 * Preview thumbnails for the demo catalogue.
 *
 *   node scripts/gen-previews.mjs                 # every binding
 *   node scripts/gen-previews.mjs react solid     # some of them
 *
 * Each demo's Welcome page lists every component from nav.ts as a text card.
 * This renders a picture for each one so the catalogue can be scanned by eye.
 *
 * WHY GENERATED RATHER THAN DRAWN. A hand-made set is stale by the next release
 * and nobody notices, because nothing checks a picture. These come from the
 * demos themselves, so they are wrong only if the demo is wrong.
 *
 * WHAT IS CAPTURED. The FIRST `.example-preview` on the page — the live
 * rendered component, not the page heading and not the code block under it. A
 * full-page shot is the wrong crop for a card: tall, mostly whitespace, and the
 * component itself ends up a hundred pixels of it.
 *
 * WHY NOT COMMITTED. Four bindings x ~85 routes of binary would be several MB
 * in git, re-written wholesale on every regeneration. They are gitignored and
 * built on demand; `deploy.sh` regenerates them so the published site always has
 * them, and the cards degrade to text when a file is missing (see Welcome.tsx).
 * That degradation is deliberate: a missing thumbnail should cost you a picture,
 * not a broken card.
 *
 * WHY THE DEV SERVER, not the built preview. Generating from a build would mean
 * build -> generate -> build again, because the images land in public/ and are
 * only copied on the NEXT build. Running against dev breaks that loop: this
 * works from source, and any build after it picks the images up.
 */
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { mkdirSync, rmSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { byId } from "./bindings.mjs";

const BINDINGS = {
  react: { dir: "packages/react", base: "/builder", port: 5310, navKey: "to" },
  solid: { dir: "packages/solid", base: "/builder-solid", port: 5311, navKey: "path" },
  vanilla: { dir: "packages/vanilla", base: "/builder-vanilla", port: 5312, navKey: "to" },
  "web-components": { dir: "packages/web-components", base: "/builder-wc", port: 5313, navKey: "to" },
  // Not vite: its dev server comes from the registry (bindings.mjs `devServer`).
  angular: { dir: "packages/angular", base: "/builder-angular", port: 5314, navKey: "to", devServer: byId("angular").devServer },
};

// A CROP at card size, not the whole preview scaled down. Two earlier attempts
// are worth recording because both looked reasonable and neither was:
//
//   1. Shoot the full 1100px preview and let the card scale it. A Button became
//      an illegible speck — a 3.5x reduction.
//   2. Shrink the VIEWPORT to card width instead. The demo shell went to its
//      mobile layout, the sidebar became an overlay drawer, and the shot was of
//      the nav rather than the component.
//
// So: keep the desktop viewport, and clip a card-sized window anchored at the
// preview's top-left. The component is then captured at 1:1 and displayed at
// 1:1 — cropped rather than shrunk, which is legible.
//
// deviceScaleFactor 2 so it stays sharp on a retina screen; JPEG because
// Playwright writes png or jpeg only, and a UI screenshot at q72 is a fifth the
// size of the png with no visible difference.
const VIEWPORT_WIDTH = 1100;
const CLIP_W = 340;
const CLIP_H = 170;
const QUALITY = 72;

const argv = process.argv.slice(2);
const which = argv.length ? argv : Object.keys(BINDINGS);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForServer(url, tries = 120) {
  for (let i = 0; i < tries; i++) {
    try {
      if ((await fetch(url)).ok) return true;
    } catch {
      /* not up yet */
    }
    await sleep(500);
  }
  return false;
}

/** Catalogue entries only — an item without a description is not a component. */
function routesFor(binding) {
  const cfg = BINDINGS[binding];
  const src = readFileSync(join(cfg.dir, "src/nav.ts"), "utf8");
  const key = cfg.navKey;
  return [...src.matchAll(new RegExp(`\\{[^}]*?${key}: "([^"]+)"[^}]*?\\}`, "g"))]
    .filter((m) => m[0].includes("description:"))
    .map((m) => m[1]);
}

/**
 * Kill the child's whole process GROUP, retrying through ESRCH.
 *
 * `server.kill()` signals the npx wrapper and leaves the real vite process
 * holding the port. Because this script health-checks the PORT rather than the
 * process, the next run then binds nothing, talks to the orphan, and
 * screenshots stale source — which is what made three consecutive runs disagree
 * about which routes had rendered.
 *
 * The ESRCH retry is not paranoia: `detached: true` makes the child call
 * setsid() AFTER the fork, so a kill fired moments after spawn races it, throws
 * ESRCH, and reaches nobody. Same trap and same fix as dev-all.mjs.
 */
async function killGroup(child) {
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
}

/* What a SIGTERM has to clean up: the binding in progress. */
const live = { browser: null, server: null };

/*
 * SIGTERM — deploy.sh's per-binding `timeout` — STOPS the run. It used to be
 * caught by Playwright's own handler (handleSIGTERM, on by default), which
 * closed the browser and let the script carry on: the timeout read as "the
 * browser died and was relaunched", one route failed with "Target page …
 * has been closed", the run finished anyway minutes later, and deploy.sh then
 * failed on the timeout's exit code (124) — a slow run disguised as a crash.
 * Measured 2026-11-16: react took 648s against a 300s limit. The vite server
 * is a detached group, so it is killed explicitly or it outlives us holding
 * its port.
 */
process.on("SIGTERM", async () => {
  console.error("gen-previews: stopped by SIGTERM (deploy.sh's per-binding timeout?)");
  // The SERVER first: it is what holds the port, and a stranded one answers the
  // next run's health check. Closing a browser whose page has wedged can hang,
  // and the kill used to wait behind it.
  if (live.server) await killGroup(live.server);
  await live.browser?.close().catch(() => {});
  process.exit(143);
});

const slug = (route) => (route === "/" ? "_welcome" : route.replace(/^\//, "").replace(/\//g, "-"));

for (const binding of which) {
  const cfg = BINDINGS[binding];
  if (!cfg) {
    console.error(`unknown binding: ${binding}`);
    process.exit(1);
  }

  const routes = routesFor(binding);
  const outDir = join(cfg.dir, "public", "previews");
  // Wipe first: a route that was renamed would otherwise leave its old image
  // behind for ever, and a stale picture is worse than none.
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });

  const own = cfg.devServer?.(cfg.port);
  const server = spawn(own ? process.execPath : "npx", own ? [own.bin, ...own.args] : ["vite", "--config", "vite.config.demo.ts", "--port", String(cfg.port), "--strictPort"], {
    cwd: cfg.dir,
    env: { ...process.env, ...(own?.env ?? {}) },
    stdio: "ignore",
    // detached, so killGroup() below can signal the whole group. Without it the
    // real vite process outlives the npx wrapper and keeps the port.
    detached: true,
  });
  live.server = server;

  const origin = `http://localhost:${cfg.port}${cfg.base}/`;
  // `ng serve` compiles the whole app before it answers, and re-optimises its
  // deps whenever the lockfile changed — which every release's version bump
  // does. Measured 52 s alone (2026-12-10); in a deploy, after four other
  // bindings on a loaded machine, it missed the 60 s every vite server gets
  // and failed the 14.5.0 deploy. A startup budget, not a render one.
  if (!(await waitForServer(origin, own ? 300 : 120))) {
    await killGroup(server);
    throw new Error(`${binding}: dev server never came up on ${cfg.port}`);
  }

  // The browser is relaunched if it dies (measured 2026-11-06: under memory
  // pressure from other work on the machine the whole headless browser went,
  // and the next newPage() threw; this host runs earlyoom, which prefers
  // chrome-headless). A few relaunches, each reported; more is a real failure.
  // handleSIGTERM off: the handler above owns SIGTERM (see there).
  const launch = () => chromium.launch({ handleSIGTERM: false });
  let browser = await launch();
  live.browser = browser;
  let relaunches = 0;
  const liveBrowser = async () => {
    if (browser.isConnected()) return browser;
    if (++relaunches > 3) throw new Error("the browser died more than 3 times");
    browser = await launch();
    live.browser = browser;
    return browser;
  };
  const newPage = async () =>
    (await liveBrowser()).newPage({ viewport: { width: VIEWPORT_WIDTH, height: 900 }, deviceScaleFactor: 2 });
  let page = await newPage();

  // Sets: a capture abandoned at the ceiling can still finish late, and the
  // placeholder is written for the same route — counted once, listed once.
  const written = new Set();
  const unrendered = new Set();
  const failed = [];
  const fellBack = [];
  // Routes that missed the first render window and made it on the retry. Named
  // in the summary, so a route that is slow EVERY run still shows up.
  const retried = [];
  // A hard ceiling per route. `networkidle` never settles on a page that keeps
  // the network or the event loop busy, and vanilla's /skip-to-content wedged
  // the whole run there — twice, holding the deploy indefinitely rather than
  // failing it. No single route may cost more than this; on timeout the route
  // is named and the loop moves on.
  page.setDefaultTimeout(8000);
  page.setDefaultNavigationTimeout(15000);

  // A wall-clock ceiling on the WHOLE route, not just on individual Playwright
  // calls. Per-call timeouts were not enough: vanilla's /skip-to-content still
  // wedged the loop, and a hang is worse than a failure — the deploy stops with
  // no output and no exit, and reads as slowness for as long as you will wait.
  // It cost three deploy attempts before I stopped assuming it was slow.
  //
  // Racing a timer means nothing Playwright does can exceed the budget: if the
  // work never settles, the race does, the route is named, and the loop moves
  // on. The abandoned promise leaks until the browser closes, which is a fair
  // price for a run that always terminates.
  // The race leaves the losing `work` running. If it rejects AFTER the
  // ceiling (its page closed under it by a recycle), nothing awaits it and
  // Node exits on the unhandled rejection: measured 2026-11-06, two 12.7.0
  // deploys died this way ("page.$: Target page ... has been closed"), on
  // solid once and react once, under memory pressure that made a route slow.
  // A rejection within the ceiling still throws, as before.
  // 40s rather than 25: a route may now spend two render windows (the first
  // try and the retry) before it is shot. Still a hard ceiling on a wedge.
  const withCeiling = (work, ms = 40000) => {
    let over = false;
    const guarded = work.then(
      (v) => v,
      (err) => {
        if (over) return "LATE";
        throw err;
      },
    );
    return Promise.race([guarded, sleep(ms).then(() => "TIMEOUT")]).finally(() => {
      over = true;
    });
  };

  // Recycle the page every RECYCLE_EVERY routes.
  //
  // DIAGNOSED 2026-07-20, after two deploys were lost to it. vanilla's
  // /skip-to-content was blamed and is innocent: fresh, it renders in 355ms on
  // the dev server and 56ms on preview. What actually happens is that the vite
  // DEV server degrades over a long single-page crawl — a faithful replica
  // stalled at exactly the same place, route 78 of 82, having written 77 files,
  // while the identical crawl against `vite preview` sailed past it. Neither
  // the route nor its position is the cause; the accumulated dev session is.
  //
  // A fresh page resets that. It is cheaper than switching to the preview
  // server, which would put us back to build -> generate -> build.
  const RECYCLE_EVERY = 25;
  let sinceRecycle = 0;

  // Warm the dev server before the timed crawl. The first route otherwise pays
  // the app's whole cold compile inside its render window (measured: the first
  // crawled route, failed once on purpose, then blew the 40s ceiling on its
  // retry while every later one recovered in ~2s). Untimed by design, and
  // bounded only by the navigation timeout: a server that cannot serve its
  // root is a failure the first route would report anyway.
  await page.goto(`http://localhost:${cfg.port}${cfg.base}/`, { waitUntil: "domcontentloaded", timeout: 60000 }).catch(() => {});
  await page.waitForSelector(".demo-page", { timeout: 60000 }).catch(() => {});

  const stallOnce = new Set((process.env.GEN_PREVIEWS_STALL_ONCE ?? "").split(",").filter(Boolean));
  for (const route of routes) {
    if (sinceRecycle >= RECYCLE_EVERY) {
      await page.close().catch(() => {});
      page = await newPage();
      page.setDefaultTimeout(8000);
      page.setDefaultNavigationTimeout(15000);
      sinceRecycle = 0;
    }
    sinceRecycle++;
    const outcome = await withCeiling(
      (async () => {
    const url = `http://localhost:${cfg.port}${cfg.base}${route}`;
    // Wait for the demo to actually render. `networkidle` says the network went
    // quiet, not that the route mounted — and a fixed sleep is a race: the set
    // of routes that "had no rendered example" CHANGED between two runs, which
    // is what gave the race away.
    const render = async (demoMs, exampleMs) => {
      await page.goto(url, { waitUntil: "domcontentloaded" }).catch(() => {});
      await page.waitForSelector(".demo-page", { timeout: demoMs }).catch(() => {});
      await page.waitForSelector(".example-preview", { timeout: exampleMs }).catch(() => {});
      await sleep(250);
      // The same test the shot below applies: an element too small to shoot
      // is as unrendered as a missing one.
      const el = (await page.$(".example-preview")) ?? (await page.$(".demo-page"));
      const box = el ? await el.boundingBox().catch(() => null) : null;
      return !!box && box.width >= 8 && box.height >= 8;
    };
    // ONE retry before falling back to a viewport shot. Measured 2026-11-17:
    // three deploys in a row each lost 1-4 routes per binding to "did not render
    // in time", a DIFFERENT set every run (/avatar, /toast, /document-viewer,
    // /paper, …), while six standalone runs of this script over the same
    // bindings (824 captures) lost none, and every one of those routes renders
    // in 1-3s cold on the dev server. A rare transient stall, not a slow route,
    // so the second load is what fixes it; a route that fails both is real.
    //
    // GEN_PREVIEWS_STALL_ONCE=/a,/b fails the FIRST document load of the named
    // routes, so they miss the window for certain: the only way to exercise
    // this path on demand. It is how the retry was verified; nothing sets it.
    // (Aborting, not delaying: a delay can still land inside the window, and
    // then the test is as racy as the bug.)
    if (stallOnce.delete(route)) {
      await page.route("**/*", (r) => (r.request().isNavigationRequest() ? r.abort() : r.continue()), { times: 1 });
    }
    if (!(await render(6000, 3000))) {
      await page.unroute("**/*").catch(() => {});
      // 20s, not 12: React's /object (an ObjectPage, the heaviest demo) missed
      // both windows in the 13.0.0 deploy. Measured on a fresh dev server: >15s
      // on its first load (the cold compile), 4.8s on the second, 1.7s on the
      // third. 6 + 3 + 20 + 4 = 33s still fits the 40s ceiling.
      if (await render(20000, 4000)) retried.push(route);
    }
    // Fall back to the page itself when a demo renders no live example. Leaving
    // the file out instead means the card requests an image that 404s: the <img>
    // hides itself, but the browser still logs a console error, and check-site
    // fails the whole deploy on console errors at a demo's root. Three Solid
    // routes did exactly that. Every catalogue route gets a file.
    let el = await page.$(".example-preview");
    let fallback = false;
    if (!el) {
      el = await page.$(".demo-page");
      fallback = true;
    }
    // Some demos (ObjectPage) render inside their own scroller, so the element
    // can sit outside the document box until it is scrolled to.
    if (el) {
      await el.scrollIntoViewIfNeeded().catch(() => {});
      await sleep(120);
    }
    const box = el ? await el.boundingBox() : null;
    if (!box || box.width < 8 || box.height < 8) {
      // Last resort: shoot the viewport anyway. A file MUST exist for every
      // catalogue route — if one is missing the card requests it, the browser
      // logs a 404, and check-site fails the deploy on console errors at a
      // demo's root. That is not hypothetical: it blocked the 9.0.3 deploy.
      //
      // And "did it render?" is not a reliable question to build on. Three
      // consecutive runs named DIFFERENT routes as unrendered
      // (/fab,/tag-input,/phone-input, then /toast,/scroll-area,/select-dialog,
      // /value-help, then /toast,/tree), so it is dev-server timing, not
      // markup. Guaranteeing the file removes the whole class.
      unrendered.add(route);
      await page
        .screenshot({
          path: join(outDir, `${slug(route)}.jpg`),
          clip: { x: 0, y: 0, width: CLIP_W, height: CLIP_H },
          type: "jpeg",
          quality: QUALITY,
        })
        .catch((err) => failed.push(`${route}: ${String(err.message).split("\n")[0]}`));
      written.add(route);
      return "OK";
    }
    // Take the TOP of the preview at a fixed ratio rather than the whole thing:
    // a tall demo would otherwise produce a skyscraper that a card has to squash.
    const doc = await page.evaluate(() => ({
      w: document.documentElement.scrollWidth,
      h: document.documentElement.scrollHeight,
      sx: window.scrollX,
      sy: window.scrollY,
    }));
    // boundingBox() is viewport-relative; a fullPage clip is document-relative.
    const clip = {
      x: Math.max(0, box.x + doc.sx),
      y: Math.max(0, box.y + doc.sy),
      width: Math.min(CLIP_W, box.width),
      height: Math.min(CLIP_H, box.height),
    };
    // Clamp into the document, or Playwright rejects the whole shot.
    clip.width = Math.max(8, Math.min(clip.width, doc.w - clip.x));
    clip.height = Math.max(8, Math.min(clip.height, doc.h - clip.y));
    try {
      // fullPage, because `clip` is measured against the captured image: without
      // it, any preview below the fold is "outside the resulting image" and
      // throws. Page coordinates are what boundingBox() already gave us.
      await page.screenshot({
        path: join(outDir, `${slug(route)}.jpg`),
        clip,
        fullPage: true,
        type: "jpeg",
        quality: QUALITY,
      });
      written.add(route);
      if (fallback) fellBack.push(route);
    } catch (err) {
      // One awkward route must not lose the other eighty — but it is reported
      // rather than swallowed, because a missing thumbnail is invisible.
      failed.push(`${route}: ${String(err.message).split("\n")[0]}`);
    }
        return "OK";
      })(),
    ).catch((err) => {
      // The page died under the route (a renderer crash, or one killed for
      // memory: this machine runs earlyoom, which prefers chrome-headless).
      // The same rule as a failed screenshot: reported, not fatal, and the
      // route still gets a file. It used to abort every binding's previews.
      failed.push(`${route}: page failed: ${String(err?.message ?? err).split("\n")[0]}`);
      return "TIMEOUT";
    });
    if (outcome === "TIMEOUT") {
      unrendered.add(`${route} (hit the per-route ceiling)`);
      // The wedged page is not reused: the abandoned capture is still working
      // on it, and would act on the next route's page. A fresh one, now.
      await page.close().catch(() => {});
      page = await newPage();
      page.setDefaultTimeout(8000);
      page.setDefaultNavigationTimeout(15000);
      sinceRecycle = 0;
      // A FRESH page for the placeholder. Screenshotting the wedged one hangs
      // too — that is what wedged it — and the .catch() then swallowed the
      // failure, so the file was never written and the card 404'd anyway,
      // which is the exact thing this fallback exists to prevent.
      const spare = await (await liveBrowser()).newPage({ viewport: { width: CLIP_W, height: CLIP_H } });
      await spare
        .screenshot({ path: join(outDir, `${slug(route)}.jpg`), type: "jpeg", quality: QUALITY })
        .catch((err) => failed.push(`${route}: placeholder failed: ${String(err.message).split("\n")[0]}`));
      await spare.close().catch(() => {});
      written.add(route);
    }
  }

  // A hero per binding for the LANDING page's cards — a shot of the demo
  // itself, which is what a card linking to it should show. One extra
  // screenshot per binding, written to apps/landing/public so the landing build
  // picks it up the same way each demo picks up its own.
  const landingDir = join("apps", "landing", "public", "previews");
  mkdirSync(landingDir, { recursive: true });
  const heroSlug = cfg.base.replace(/^\//, "");
  const hero = await (await liveBrowser()).newPage({ viewport: { width: 1100, height: 720 }, deviceScaleFactor: 2 });
  await hero
    .goto(`http://localhost:${cfg.port}${cfg.base}/`, { waitUntil: "domcontentloaded" })
    .catch(() => {});
  await hero.waitForSelector(".demo-page", { timeout: 8000 }).catch(() => {});
  await sleep(400);
  await hero
    .screenshot({
      path: join(landingDir, `${heroSlug}.jpg`),
      clip: { x: 0, y: 0, width: 1100, height: 620 },
      type: "jpeg",
      quality: QUALITY,
    })
    .catch((err) => failed.push(`hero ${heroSlug}: ${String(err.message).split("\n")[0]}`));
  await hero.close().catch(() => {});

  await browser.close();
  await killGroup(server);
  live.browser = null;
  live.server = null;

  console.log(`${binding}: ${written.size}/${routes.length} previews -> ${outDir}  (+ landing hero)`);
  if (fellBack.length) {
    // Named, because a demo with no rendered example is worth knowing about even
    // though it now gets a picture.
    console.log(`  ${fellBack.length} had no rendered example (page used instead): ${fellBack.join(", ")}`);
  }
  if (retried.length) {
    console.log(`  ${retried.length} rendered on the retry (first load missed the window): ${retried.join(", ")}`);
  }
  // A route that rendered late AND hit the ceiling is named once, with the ceiling.
  for (const r of [...unrendered]) if (unrendered.has(`${r} (hit the per-route ceiling)`)) unrendered.delete(r);
  if (unrendered.size) {
    // Named, not silently dropped — a route that never rendered still got a
    // file, so this line is the only signal that anything was wrong.
    console.log(`  ${unrendered.size} did not render in time (viewport used): ${[...unrendered].join(", ")}`);
  }
  if (relaunches) console.log(`  the browser died and was relaunched ${relaunches} time(s)`);
  if (failed.length) {
    console.log(`  ${failed.length} FAILED:`);
    failed.slice(0, 10).forEach((f) => console.log(`    ${f}`));
  }
  if (!existsSync(outDir)) console.log("  (nothing written)");
}
