/**
 * Accessibility behaviour, measured in a browser: Slider's spoken value,
 * a tooltip reached by keyboard out of view, and the sidebar rail's names.
 *
 *   node scripts/check-a11y-dom.mjs              # react
 *   node scripts/check-a11y-dom.mjs solid
 *   node scripts/check-a11y-dom.mjs all
 *
 * Needs each binding's demo BUILT (`bun run build:<binding>`); it serves the
 * build the way check:table-dom does. Not in `bun run check`, which runs with
 * no build and no browser.
 *
 *  - Slider "Spoken values": the thumb's aria-valuetext is the word for its
 *    value ("Sometimes"), and follows the arrow keys ("Often"). Without
 *    getAriaValueText a screen reader read the bare number.
 *  - Tooltip "Reached by keyboard, out of view": Tab into a scrolling box whose
 *    trigger sits below the fold. Focus scrolls it into view, and the browser
 *    reports that scroll after the tooltip opens: a frame later with instant
 *    scrolling, as ~40 events with `scroll-behavior: smooth`. React's and
 *    Solid's tips closed on it; Angular's never closed on a container scroll
 *    at all. Run both ways, cold and warm (straight after another tip, when
 *    the libraries open with no delay). A real scroll afterwards must still
 *    close it, so the fix cannot be "never close"; and a tip opened by HOVER,
 *    with focus held elsewhere out of view, must close on the first scroll.
 *    vanilla and web-components follow their trigger instead of closing.
 *  - Sidebar "Names on the rail": on the rail a row with `tooltip` names
 *    itself on focus and hover, a SidebarMenuSub's tooltip gives way to its
 *    flyout, and expanded there is no tooltip at all.
 *
 * A binding whose demo lacks a section is reported NOT PORTED and counts as
 * neither a pass nor a failure; if nothing at all was checked it exits non-zero.
 */
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { BINDINGS } from "./bindings.mjs";
import { previewSpawn } from "./preview-spawn.mjs";

const PORTS = { react: 4370, solid: 4371, vanilla: 4372, "web-components": 4373, angular: 4374 };

const named = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const wanted = named.length === 0 ? ["react"] : named[0] === "all" ? BINDINGS.map((b) => b.id) : named;
const unknown = wanted.filter((id) => !BINDINGS.some((b) => b.id === id));
if (unknown.length > 0) {
  console.error(`unknown binding(s): ${unknown.join(", ")}; known: ${BINDINGS.map((b) => b.id).join(", ")}, or "all"`);
  process.exit(1);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failures = 0;
let checks = 0;
const t = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  checks += 1;
  if (!ok) failures += 1;
  console.log(`  ${ok ? "ok  " : "FAIL"} ${name.padEnd(68)} ${ok ? "" : `got=${JSON.stringify(got)} want=${JSON.stringify(want)}`}`);
};
const notPorted = [];

/**
 * Bindings whose tooltip deliberately does not close on a scroll: vanilla's
 * bubble follows its trigger instead. The "a real scroll closes it" assertion
 * is replaced by "it is still next to its trigger" for these.
 */
const TOOLTIP_FOLLOWS_SCROLL = new Set(["vanilla", "web-components"]);

const serve = async (binding) => {
  const port = PORTS[binding.id];
  const { cmd, args, cwd } = previewSpawn(binding, port);
  const server = spawn(cmd, args, { cwd, stdio: "ignore", detached: true });
  const stop = () => {
    try {
      process.kill(-server.pid, "SIGTERM");
    } catch {
      /* already gone */
    }
  };
  const origin = `http://localhost:${port}${binding.base}`;
  for (let i = 0; i < 80; i++) {
    try {
      if ((await fetch(`${origin}/`)).ok) return { origin, stop };
    } catch {
      /* not listening yet */
    }
    await sleep(300);
  }
  stop();
  return { origin: null, stop };
};

let ported = new Set();
let bindingId = "";
const navRoutes = (binding) =>
  new Set([...readFileSync(join(binding.dir, "src/nav.ts"), "utf8").matchAll(binding.navRe)].map((m) => m[1]));

/** The demo section whose h2 starts with `title`, or null. */
const section = async (page, title) => {
  const sec = page.locator("section", { has: page.locator("h2", { hasText: title }) }).first();
  return (await sec.count()) ? sec : null;
};

/**
 * Whether a tooltip saying `text` is open. Every binding renders an element
 * with role="tooltip" while open (Radix's is a visually hidden copy of the
 * content; the visible bubble carries no role) and removes it, or marks it
 * closed, when it shuts.
 */
const tipOpen = (page, text) =>
  page.evaluate(
    (text) =>
      [...document.querySelectorAll('[role="tooltip"]')].some(
        (el) =>
          (el.textContent ?? "").includes(text) &&
          !el.closest("[data-closed]") &&
          el.closest('[data-state="closed"]') === null &&
          getComputedStyle(el).display !== "none" &&
          getComputedStyle(el).visibility !== "hidden",
      ),
    text,
  );

/** Moves focus away from everything and waits out any close animation and skip-delay window. */
const reset = async (page) => {
  await page.evaluate(() => {
    const a = document.activeElement;
    if (a instanceof HTMLElement) a.blur();
  });
  await page.mouse.move(1, 1);
  await sleep(900);
};

const slider = async (page, origin) => {
  if (!ported.has("/slider")) return false;
  await page.goto(`${origin}/slider`);
  await page.waitForSelector('[role="slider"]');
  const sec = await section(page, "Spoken values");
  if (!sec) return false;
  const thumb = sec.getByRole("slider").first();
  console.log("  -- slider: spoken values");
  t("the thumb's aria-valuetext is the word for its value", await thumb.getAttribute("aria-valuetext"), "Sometimes");
  t("…and its aria-valuenow is still the number", await thumb.getAttribute("aria-valuenow"), "3");
  await thumb.focus();
  await page.keyboard.press("ArrowRight");
  await sleep(100);
  t("ArrowRight: the text follows the value", await thumb.getAttribute("aria-valuetext"), "Often");
  await page.keyboard.press("Home");
  await sleep(100);
  t("Home: the first step's word", await thumb.getAttribute("aria-valuetext"), "Never");
  return true;
};

const tooltip = async (page, origin) => {
  if (!ported.has("/tooltip")) return false;
  await page.goto(`${origin}/tooltip`);
  const sec = await section(page, "Reached by keyboard, out of view");
  if (!sec) return false;
  const box = sec.getByRole("region", { name: "Scrolling list" });
  const below = sec.getByRole("button", { name: "Below the fold" });
  const warm = sec.getByRole("button", { name: "Warm up" });
  /** Puts focus on the box at the top of its scroll, without scrolling anything. */
  const atBoxTop = () =>
    box.evaluate((b) => {
      // Instant even on a smooth box: a plain scrollTop = 0 would animate,
      // and the Tab would land mid-flight.
      b.scrollTo({ top: 0, behavior: "instant" });
      b.focus({ preventScroll: true });
    });
  const tipText = "Still open after the scroll.";
  // Instant scrolling (the default): the focus scroll's event arrives a frame
  // after the tip opens. Smooth: focus() only starts the scroll, which runs on
  // for ~40 events after the open. Apps set smooth; the demo site does too.
  for (const behavior of ["auto", "smooth"]) {
    console.log(`  -- tooltip: reached by keyboard, out of view (scroll-behavior: ${behavior})`);
    await box.evaluate((b, v) => (b.style.scrollBehavior = v), behavior);

    // Cold: no tip has been shown recently, so any open delay applies.
    await reset(page);
    await atBoxTop();
    await box.evaluate((b) => {
      b.__events = 0;
      b.onscroll = () => (b.__events += 1);
    });
    await page.keyboard.press("Tab");
    await sleep(1300);
    // Proof the case is the one named: a smooth scroll is many events.
    const events = await box.evaluate((b) => b.__events);
    t(`${behavior}: the focus scroll was ${behavior === "smooth" ? "animated (> 3 scroll events)" : "one jump (1-2 events)"}`,
      behavior === "smooth" ? events > 3 : events >= 1 && events <= 2, true);
    const focused = await page.evaluate(() => document.activeElement?.textContent?.trim());
    t(`${behavior}: Tab from the box lands on the trigger below the fold`, focused, "Below the fold");
    t(`${behavior}: …and scrolled the box to bring it into view`, (await box.evaluate((b) => b.scrollTop)) > 0, true);
    t(`${behavior}, cold: its tooltip is open after the focus scroll`, await tipOpen(page, tipText), true);

    // A real scroll after the focus scroll: the content moved under the tip.
    await box.evaluate((b) => (b.scrollTop = Math.max(0, b.scrollTop - 40)));
    await sleep(700);
    if (TOOLTIP_FOLLOWS_SCROLL.has(bindingId)) {
      const gap = await page.evaluate(() => {
        const tip = [...document.querySelectorAll('[role="tooltip"]')].find((el) => (el.textContent ?? "").includes("Still open"));
        const trig = [...document.querySelectorAll("button")].find((b) => b.textContent?.trim() === "Below the fold");
        if (!tip || !trig) return null;
        const a = tip.getBoundingClientRect();
        const b = trig.getBoundingClientRect();
        return Math.round(Math.min(Math.abs(a.bottom - b.top), Math.abs(b.bottom - a.top)));
      });
      t(`${behavior}: a real scroll: the tip follows its trigger (vanilla does not close)`, gap !== null && gap < 24, true);
    } else {
      t(`${behavior}: a real scroll after it still closes the tip`, await tipOpen(page, tipText), false);
    }

    // Warm: straight after another tip, when Kobalte and Radix open at once.
    await reset(page);
    await warm.focus();
    await sleep(1200);
    t(`${behavior}: warm-up tip opens on focus`, await tipOpen(page, "Opened first."), true);
    await atBoxTop();
    await page.keyboard.press("Tab");
    await sleep(1300);
    t(`${behavior}, warm: the next tip, out of view, stays open after the focus scroll`, await tipOpen(page, tipText), true);
    t(`${behavior}: …on the trigger that has focus`, await below.evaluate((b) => b === document.activeElement), true);
  }
  await box.evaluate((b) => (b.style.scrollBehavior = ""));

  // Opened by HOVER while something else, out of view, has focus (a field
  // the user tabbed to, then scrolled away from). Only a focus open of the
  // tip's own trigger is watched, so the first real scroll closes the tip as
  // the library always did. Watching whatever had focus took that scroll for
  // the focus scroll still to come, and left the tip standing.
  // Only the bindings that close on scroll watch a focus scroll; a tip that
  // follows its trigger has nothing to get wrong here (and closes anyway, on
  // the pointerleave of a trigger scrolled out from under the pointer).
  if (TOOLTIP_FOLLOWS_SCROLL.has(bindingId)) return true;
  console.log("  -- tooltip: opened by hover, focus elsewhere");
  await reset(page);
  await below.scrollIntoViewIfNeeded();
  await sleep(300);
  const away = await page.evaluate(() => {
    const out = [...document.querySelectorAll("a[href], button, [tabindex='0']")].find((el) => {
      const r = el.getBoundingClientRect();
      return r.height > 0 && (r.bottom < 0 || r.top > innerHeight);
    });
    if (!(out instanceof HTMLElement)) return null;
    out.focus({ preventScroll: true });
    return document.activeElement === out;
  });
  t("hover: focus sits on an element out of view", away, true);
  await below.hover();
  await sleep(1300);
  t("hover: the tip opens", await tipOpen(page, tipText), true);
  t("hover: …and the focus is not on the trigger", await below.evaluate((b) => b !== document.activeElement), true);
  await box.evaluate((b) => (b.scrollTop = Math.max(0, b.scrollTop - 40)));
  await sleep(700);
  t("hover: the first real scroll closes it", await tipOpen(page, tipText), false);
  await page.mouse.move(1, 1);
  return true;
};

const sidebar = async (page, origin) => {
  if (!ported.has("/sidebar")) return false;
  await page.goto(`${origin}/sidebar`);
  const sec = await section(page, "Names on the rail");
  if (!sec) return false;
  const aside = sec.locator("[data-collapsed], aside").first();
  console.log("  -- sidebar: names on the rail");
  await sec.scrollIntoViewIfNeeded();
  t("the demo starts on the rail", await sec.locator("[data-collapsed]").count() > 0, true);
  await reset(page);
  const row = (name) => sec.getByRole("button", { name, exact: true }).or(sec.getByRole("link", { name, exact: true })).first();
  await row("Dashboard").focus();
  await sleep(900);
  t("rail: focusing a row shows its name", await tipOpen(page, "Dashboard"), true);
  await reset(page);
  await row("Team").hover();
  await sleep(1100);
  t("rail: hovering a row shows its name", await tipOpen(page, "Team"), true);
  await reset(page);
  await row("Reports").focus();
  await sleep(900);
  t("rail: a SidebarMenuSub row names itself too", await tipOpen(page, "Reports"), true);
  await page.keyboard.press("Enter");
  await sleep(700);
  const flyoutLink = page.getByRole("dialog").getByRole("link", { name: "Sales", exact: true });
  t("…and gives way to its flyout", [await tipOpen(page, "Reports"), (await flyoutLink.count()) > 0 && (await flyoutLink.first().isVisible())], [false, true]);
  await page.keyboard.press("Escape");
  await reset(page);

  // Expanded: the label is visible, so there is no tooltip.
  await sec.getByRole("button", { name: /toggle sidebar/i }).first().click();
  await page.waitForFunction(
    (el) => !el.closest("section").querySelector("[data-collapsed]") && !el.closest("section").querySelector("[data-transitioning]"),
    await aside.elementHandle(),
    { timeout: 5000 },
  ).catch(() => {});
  await sleep(300);
  t("expanded: the sidebar left the rail", await sec.locator("[data-collapsed]").count(), 0);
  await reset(page);
  await row("Dashboard").focus();
  await sleep(900);
  t("expanded: focusing a row shows no tooltip", await tipOpen(page, "Dashboard"), false);
  await row("Team").hover();
  await sleep(1100);
  t("expanded: hovering shows none either", await tipOpen(page, "Team"), false);
  return true;
};

const browser = await chromium.launch();
for (const id of wanted) {
  const binding = BINDINGS.find((b) => b.id === id);
  console.log(`\n${id}`);
  ported = navRoutes(binding);
  bindingId = id;
  const { origin, stop } = await serve(binding);
  if (!origin) {
    console.log(`  FAIL preview server never came up (build the demo first: bun run build:${id === "react" ? "" : id})`);
    failures += 1;
    continue;
  }
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    for (const [name, run] of [["Slider spoken values", slider], ["Tooltip out of view", tooltip], ["Sidebar rail names", sidebar]]) {
      let done;
      try {
        done = await run(page, origin);
      } catch (e) {
        // A section that throws is a failure, not the end of the run.
        t(`${name}: ran to the end`, String(e).split("\n")[0], "no error");
        done = true;
      }
      if (!done) {
        notPorted.push(`${id} ${name}`);
        console.log(`  NOT PORTED ${name}`);
      }
    }
    t(`${id}: no page errors`, errors, []);
    await page.close();
  } finally {
    stop();
  }
}
await browser.close();

if (notPorted.length) console.log(`\nnot ported (neither pass nor fail): ${notPorted.join(", ")}`);
if (checks <= wanted.length) {
  console.log("\nnothing was checked: every section was missing");
  process.exit(1);
}
console.log(failures ? `\n${failures} of ${checks} FAILED` : `\nall passed — ${checks} assertions over ${wanted.length} binding(s)`);
process.exit(failures ? 1 : 0);
