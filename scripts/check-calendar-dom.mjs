/**
 * Drives EventCalendar's demo in a real browser and asserts what the pure-logic
 * check (check-event-calendar.ts) cannot see: that a drag proposes the span it
 * shows, that a keyboard edit proposes the same thing and keeps focus, that
 * overlapping blocks are actually drawn apart, that the month's weeks are the
 * same height, that "now" is drawn in today's column, and that nothing widens
 * the page.
 *
 *   node scripts/check-calendar-dom.mjs [react|solid|vanilla|web-components|all] [--ltr|--rtl]
 *
 * Needs a demo build of each binding (`bun run build:solid`, …). Same harness
 * rules as check-schedule-dom.mjs: a binding without the route is NOT PORTED
 * (neither a pass nor a failure), every geometric check reports how many
 * things it examined, and a run that checked nothing exits non-zero.
 *
 * It reads the demo's own log line (`data-testid="cal-log"`), which the demo
 * writes from the callbacks. So "Moved Supplier call: Tue 21, 12:00" is what
 * the CALLER received, not what the component drew.
 */
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { BINDINGS } from "./bindings.mjs";
import { previewSpawn } from "./preview-spawn.mjs";

const PORTS = { react: 4350, solid: 4351, vanilla: 4352, "web-components": 4353, angular: 4354 };

const argv = process.argv.slice(2);
const DIRECTIONS = argv.includes("--ltr") ? ["ltr"] : argv.includes("--rtl") ? ["rtl"] : ["ltr", "rtl"];
const named = argv.filter((a) => !a.startsWith("--"));
const wanted = named.length === 0 ? ["solid"] : named[0] === "all" ? BINDINGS.map((b) => b.id) : named;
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
  console.log(`  ${ok ? "ok  " : "FAIL"} ${name.padEnd(66)} ${ok ? "" : `got=${JSON.stringify(got)} want=${JSON.stringify(want)}`}`);
};
const notPorted = [];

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
  const origin = `http://localhost:${port}${binding.base}/`;
  for (let i = 0; i < 80; i++) {
    try {
      if ((await fetch(origin)).ok) return { origin, stop };
    } catch {
      /* not listening yet */
    }
    await sleep(300);
  }
  stop();
  return { origin: null, stop };
};

const browser = await chromium.launch();

/** Centre of an element, or null. Selectors are evaluated inside `scope`. */
const centre = (page, selector) =>
  page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    el.scrollIntoView({ block: "center", inline: "center" });
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width, height: r.height };
  }, selector);

const box = (page, selector) =>
  page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width, height: r.height };
  }, selector);

const S1 = '[data-testid="cal-editable"]';
const ev = (id) => `${S1} [data-cal-event="${id}"] [data-cal-event-main]`;
const col = (key) => `${S1} [data-cal-col="${key}"]`;
const log = (page) => page.locator(`${S1} [data-testid="cal-log"]`).innerText();

/** Drag with real pointer events, in steps, and wait for the log to change. */
const drag = async (page, from, to, { escape = false } = {}) => {
  const before = await log(page);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  const steps = 8;
  for (let i = 1; i <= steps; i++) {
    await page.mouse.move(from.x + ((to.x - from.x) * i) / steps, from.y + ((to.y - from.y) * i) / steps);
    await sleep(16);
  }
  await sleep(60);
  if (escape) {
    await page.keyboard.press("Escape");
    await sleep(30);
  }
  await page.mouse.up();
  for (let i = 0; i < 20; i++) {
    const now = await log(page);
    if (now !== before) return now;
    await sleep(25);
  }
  return await log(page);
};

/** Open a Select-like control inside `scope` and choose the option whose text is `text`. */
async function choose(page, scope, triggerIndex, text) {
  const trigger = page.locator(`${scope} [aria-haspopup="listbox"], ${scope} [role="combobox"]`).nth(triggerIndex);
  await trigger.click();
  await sleep(150);
  await page.locator('[role="option"]').filter({ hasText: new RegExp(`^\\s*${text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*$`) }).first().click();
  await sleep(150);
}

async function checkPickers(id, origin) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`${origin}recurrence-picker`);
  await page.waitForTimeout(800);
  if ((await page.locator('[data-testid="rec-basic"]').count()) === 0) {
    notPorted.push(`${id} /recurrence-picker`);
    console.log(`\n${id}: RecurrencePicker NOT PORTED`);
  } else {
    console.log(`\n${id} RecurrencePicker`);
    const R = '[data-testid="rec-basic"]';
    const value = () => page.locator(`${R} [data-testid="rec-value"]`).innerText();
    const summary = () => page.locator(`${R} [data-recurrence-summary]`).innerText();
    t(`starts from its value`, [await value(), await summary()], ["FREQ=WEEKLY;BYDAY=TU,TH", "Every week on Tuesday and Thursday"]);
    await page.locator(`${R} button[aria-label="Monday"]`).click();
    await sleep(100);
    t(`pressing Monday adds it, in week order`, await value(), "FREQ=WEEKLY;BYDAY=MO,TU,TH");
    for (const day of ["Tuesday", "Thursday", "Monday"]) await page.locator(`${R} button[aria-label="${day}"]`).click();
    await sleep(100);
    t(`the last pressed day cannot be unpressed`, [await value(), await page.locator(`${R} button[aria-label="Monday"]`).getAttribute("aria-pressed")], ["FREQ=WEEKLY;BYDAY=MO", "true"]);
    await choose(page, R, 0, "Monthly");
    t(`monthly from a third Tuesday starts on day 21`, [await value(), await summary()], ["FREQ=MONTHLY", "Every month on day 21"]);
    await page.getByText("The third Tuesday", { exact: true }).first().click();
    await sleep(100);
    t(`'the third Tuesday' writes BYDAY=3TU`, await value(), "FREQ=MONTHLY;BYDAY=3TU");
    await page.locator(R).getByText("After", { exact: true }).click();
    await sleep(100);
    t(`ending after a count writes COUNT`, [await value(), await summary()], ["FREQ=MONTHLY;COUNT=10;BYDAY=3TU", "Every month on the third Tuesday, 10 times"]);
    {
      // Each radio group shows exactly one dot. Vanilla's indicator once stayed
      // display:flex under the hidden attribute, so every option looked chosen.
      const groups = await page.evaluate((r) => {
        const visible = (n) => !!n && n.getBoundingClientRect().width > 0 && getComputedStyle(n).display !== "none";
        return [...document.querySelectorAll(`${r} [role="radiogroup"]`)].map((g) => {
          const radios = [...g.querySelectorAll('[role="radio"], input[type="radio"]')];
          return radios.filter((x) => {
            const ind = x.querySelector?.("[data-zen-radio-indicator]");
            return ind ? visible(ind) : x.getAttribute("aria-checked") === "true" || x.checked === true;
          }).length;
        });
      }, R);
      t(`each radio group shows one choice (${groups.length} groups examined)`, groups.length >= 2 && groups.every((n) => n === 1), true);
    }
    await choose(page, R, 0, "Does not repeat");
    t(`'does not repeat' is null`, await value(), "null");

    const C = '[data-testid="rec-custom"]';
    t(`a rule it cannot show is named, not rewritten`, await page.locator(`${C} [data-recurrence-summary]`).innerText(), "Custom rule");
  }

  await page.goto(`${origin}reminder-picker`);
  await page.waitForTimeout(800);
  if ((await page.locator('[data-testid="rem-basic"]').count()) === 0) {
    notPorted.push(`${id} /reminder-picker`);
    console.log(`\n${id}: ReminderPicker NOT PORTED`);
  } else {
    console.log(`\n${id} ReminderPicker`);
    const M = '[data-testid="rem-basic"]';
    const value = () => page.locator(`${M} [data-testid="rem-value"]`).innerText();
    t(`starts from its value (${await page.locator(`${M} [data-reminder]`).count()} chips)`, await value(), "[10,1440]");
    await page.locator(`${M} button[aria-label="Remove reminder: 10 minutes before"]`).click();
    await sleep(150);
    t(`removing one keeps the rest, and focus moves to the next remove button`, [await value(), await page.evaluate(() => document.activeElement?.getAttribute("aria-label"))], ["[1440]", "Remove reminder: 1 day before"]);
    await choose(page, M, 0, "1 hour before");
    t(`adding a preset sorts it in`, await value(), "[60,1440]");
    await choose(page, M, 0, "Custom…");
    const amount = page.locator(M).getByLabel("Amount", { exact: true });
    await amount.fill("3");
    await amount.press("Tab");
    await page.locator(M).getByRole("button", { name: "Add", exact: true }).click();
    await sleep(150);
    t(`a custom 3 hours is 180 minutes`, await value(), "[60,180,1440]");
    t(`at the limit there is no Add control`, await page.locator('[data-testid="rem-max"] [aria-haspopup="listbox"], [data-testid="rem-max"] [role="combobox"]').count(), 0);
  }
  t(`${id} pickers: no runtime errors`, errors, []);
  await page.close();
}

for (const id of wanted) {
  const binding = BINDINGS.find((b) => b.id === id);
  if (!existsSync(join(binding.dir, "dist-demo", "index.html"))) {
    console.error(`\n${id}: no demo build, run its build first`);
    process.exit(1);
  }
  const { origin, stop } = await serve(binding);
  if (!origin) {
    console.error(`\n${id}: preview server never came up on ${PORTS[id]}`);
    await browser.close();
    process.exit(1);
  }

  for (const direction of DIRECTIONS) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    const errors = [];
    const sameOrigin = new URL(origin).origin;
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => {
      if (m.type() !== "error") return;
      const url = m.location()?.url ?? "";
      // Third-party font failures are not ours; a same-origin 404 is.
      if (url && !url.startsWith(sameOrigin)) return;
      errors.push(m.text());
    });
    await page.goto(`${origin}event-calendar`);
    await page.waitForTimeout(800);
    if ((await page.locator(S1).count()) === 0) {
      notPorted.push(`${id} /event-calendar`);
      console.log(`\n${id} ${direction}: NOT PORTED`);
      await page.close();
      continue;
    }
    if (direction === "rtl") {
      await page.evaluate(() => (document.documentElement.dir = "rtl"));
      await page.waitForTimeout(200);
    }
    console.log(`\n${id} ${direction}`);

    /* ---- geometry ---------------------------------------------------- */
    const geo = await page.evaluate((s1) => {
      const root = document.querySelector(s1);
      const cols = [...root.querySelectorAll("[data-cal-col]")];
      let pairs = 0;
      let overlaps = 0;
      let blocks = 0;
      for (const c of cols) {
        const rects = [...c.querySelectorAll(":scope > [data-cal-event]")].map((e) => e.getBoundingClientRect());
        blocks += rects.length;
        for (let i = 0; i < rects.length; i++)
          for (let j = i + 1; j < rects.length; j++) {
            pairs++;
            const a = rects[i];
            const b = rects[j];
            const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
            const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
            if (w > 1 && h > 1) overlaps++;
          }
      }
      const now = [...root.querySelectorAll("[data-cal-now]")];
      const nowCol = now[0]?.closest("[data-cal-col]")?.getAttribute("data-cal-col") ?? null;
      return {
        columns: cols.length,
        blocks,
        pairs,
        overlaps,
        nowLines: now.length,
        nowCol,
        cursors: root.querySelectorAll("[data-cal-cursor]").length,
        cursorTabbable: [...root.querySelectorAll("[data-cal-cursor]")].filter((c) => c.tabIndex === 0).length,
        pageOverflowX: Math.round(document.documentElement.scrollWidth - document.documentElement.clientWidth),
      };
    }, S1);
    t(`week view draws 7 columns`, geo.columns, 7);
    t(`blocks examined (${geo.blocks}) > 0, overlapping pairs examined: ${geo.pairs}`, geo.blocks > 5 && geo.pairs > 0, true);
    t(`no two blocks in a column are drawn on top of each other`, geo.overlaps, 0);
    t(`exactly one now line, in today's column`, [geo.nowLines, geo.nowCol], [1, "2026-07-21"]);
    t(`one slot cursor, one tab stop`, [geo.cursors, geo.cursorTabbable], [1, 1]);
    t(`no page-level horizontal scroll at 1440px`, geo.pageOverflowX, 0);
    await page.setViewportSize({ width: 700, height: 1000 });
    await sleep(150);
    t(`no page-level horizontal scroll at 700px`, await page.evaluate(() => Math.round(document.documentElement.scrollWidth - document.documentElement.clientWidth)), 0);
    await page.setViewportSize({ width: 1440, height: 1000 });
    await sleep(150);

    /* ---- pointer ----------------------------------------------------- */
    const hourPx = await page.evaluate((sel) => document.querySelector(sel).getBoundingClientRect().height / 24, col("2026-07-21"));
    t(`an hour is 48px by default`, Math.round(hourPx), 48);

    let a = await centre(page, ev("e3"));
    let line = await drag(page, a, { x: a.x, y: a.y + hourPx });
    t(`dragging Supplier call down an hour proposes 12:00`, /Moved Supplier call: Tue 21, 12:00/.test(line), true);

    a = await centre(page, ev("e5"));
    const fri = await box(page, col("2026-07-24"));
    line = await drag(page, a, { x: fri.x, y: a.y });
    t(`dragging Release onto Friday's column proposes Fri 24, 14:00`, /Moved Release 13\.9: Fri 24, 14:00/.test(line), true);

    const handle = await page.evaluate((s1) => {
      const h = document.querySelector(`${s1} [data-cal-event="e2"] [data-cal-resize]`);
      if (!h) return null;
      const r = h.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }, S1);
    t(`an editable block has a resize handle`, handle !== null, true);
    if (handle) {
      line = await drag(page, handle, { x: handle.x, y: handle.y + hourPx / 2 });
      t(`dragging its end down 30 minutes proposes 12:00`, /Resized Design review: Tue 21, 10:00 – Tue 21, 12:00/.test(line), true);
    }

    const mon = await box(page, col("2026-07-20"));
    const top = mon.top; // the column's top is 00:00
    line = await drag(page, { x: mon.x, y: top + 14 * hourPx + 4 }, { x: mon.x, y: top + 15.5 * hourPx - 4 });
    t(`dragging across empty Monday 14:00–15:30 selects that slot`, /Created an event: Mon 20, 14:00 – Mon 20, 15:30/.test(line), true);

    const wed = await box(page, col("2026-07-22"));
    const before = await log(page);
    await page.mouse.click(wed.x, wed.top + 16.2 * hourPx);
    await sleep(100);
    line = await log(page);
    t(`a click on empty Wednesday 16:10 selects 16:00 for an hour`, line !== before && /Wed 22, 16:00 – Wed 22, 17:00/.test(line), true);

    a = await centre(page, ev("e3"));
    const unchanged = await log(page);
    line = await drag(page, a, { x: a.x, y: a.y + 2 * hourPx }, { escape: true });
    t(`Escape during a drag proposes nothing`, line, unchanged);

    a = await centre(page, ev("e11"));
    const ro = await page.evaluate((sel) => getComputedStyle(document.querySelector(sel)).cursor, ev("e11"));
    t(`a readOnly event does not offer to move (cursor)`, ro === "grab", false);
    await page.mouse.click(a.x, a.y);
    await sleep(80);
    t(`a click on an event opens it`, await log(page), "Opened 1:1 Arun");

    {
      /* Opens on the working morning (scrollToHour 8 × 48px), in a calendar
         that was built before it was in the page. The vanilla factory once
         saved a detached scroller's 0 as the user's position and opened every
         grid at midnight. Sections 3 and 6, which no other check scrolls; every
         demo calendar is built before the page is attached. */
      const tops = await page.evaluate(() =>
        [...document.querySelectorAll(".demo-section")]
          .filter((s) => /^(3|6)\./.test(s.querySelector("h2")?.textContent ?? ""))
          .map((s) => Math.round(s.querySelector("[data-cal-scroller]")?.scrollTop ?? -1)),
      );
      // ±1px: the scroll position lands on a device pixel, not on our number.
      t(`time grids open scrolled to 08:00 (${tops.join(", ")}px; ${tops.length} examined)`, tops.length === 2 && tops.every((top) => Math.abs(top - 384) <= 1), true);
    }

    /* ---- the review's findings -------------------------------------- */
    {
      // events change in the middle of a drag (here: a task ticked by script,
      // standing in for a live feed). The drag must finish normally.
      const src = await centre(page, ev("e9"));
      await page.mouse.move(src.x, src.y);
      await page.mouse.down();
      for (let i = 1; i <= 6; i++) {
        await page.mouse.move(src.x, src.y + i * 10);
        await sleep(16);
      }
      await page.evaluate((s1) => document.querySelector(`${s1} [data-cal-event="e8"] [role="checkbox"]`).click(), S1);
      await sleep(50);
      await page.mouse.move(src.x, src.y + hourPx);
      await sleep(60);
      await page.mouse.up();
      await sleep(80);
      const said = await log(page);
      t(`a drag survives events changing under it, and proposes (${said})`, /Moved Book flights: Mon 20, 10:00/.test(said), true);
      t(`…leaving no ghost behind`, await page.locator(`${S1} [data-cal-ghost]`).count(), 0);
      const escapeArrives = await page.evaluate(() => {
        let seen = false;
        const on = () => (seen = true);
        document.addEventListener("keydown", on);
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        document.removeEventListener("keydown", on);
        return seen;
      });
      t(`…and no stale handler swallowing the page's Escape key`, escapeArrives, true);
      // put the task back as it was
      await page.evaluate((s1) => document.querySelector(`${s1} [data-cal-event="e8"] [role="checkbox"]`).click(), S1);
      await sleep(50);
    }
    {
      const src = await centre(page, ev("e2"));
      const before = await log(page);
      await page.mouse.move(src.x, src.y);
      await page.mouse.down();
      await page.mouse.move(src.x, src.y + 30, { steps: 4 });
      await sleep(40);
      await page.keyboard.press("Escape");
      await page.mouse.up();
      await sleep(80);
      t(`Escape, then release over the event, neither moves nor opens it`, await log(page), before);
    }
    {
      // A timed event of more than a day lives in the all-day strip; dragging
      // it there must preview whole days, not a full-height time ghost.
      const bar = await centre(page, `${S1} [data-cal-event="e12"] [data-cal-event-main]`);
      // Grab it inside Saturday, not at its centre (the Sat/Sun boundary).
      const sat = await box(page, `${S1} [data-cal-cell="2026-07-25"]`);
      const src = { x: sat.x, y: bar.y };
      const fri = await box(page, `${S1} [data-cal-cell="2026-07-24"]`);
      await page.mouse.move(src.x, src.y);
      await page.mouse.down();
      await page.mouse.move(fri.x, src.y, { steps: 6 });
      await sleep(80);
      const mid = await page.evaluate((s1) => ({
        ghosts: document.querySelectorAll(`${s1} [data-cal-ghost]`).length,
        lit: [...document.querySelectorAll(`${s1} [data-cal-cell]`)].filter((c) => c.className.includes("zen-bg-zen-primary-soft")).map((c) => c.getAttribute("data-cal-cell")),
      }), S1);
      await page.keyboard.press("Escape");
      await page.mouse.up();
      await sleep(50);
      const shiftDays = direction === "rtl" ? null : ["2026-07-24", "2026-07-25"];
      t(`a multi-day timed drag in the strip previews days, not a time ghost`, [mid.ghosts, shiftDays ? mid.lit : mid.lit.length], [0, shiftDays ?? 2]);
    }

    /* ---- keyboard ---------------------------------------------------- */
    await page.focus(ev("e4"));
    await page.keyboard.press("Alt+ArrowDown");
    await sleep(80);
    t(`Alt+Down on Lunch proposes 12:45`, /Moved Lunch with Priya: Tue 21, 12:45/.test(await log(page)), true);
    t(`focus stays on the event after it re-renders`, await page.evaluate(() => document.activeElement?.closest("[data-cal-event]")?.getAttribute("data-cal-event") ?? null), "e4");
    await page.keyboard.press("Alt+ArrowRight");
    await sleep(80);
    const nextDay = direction === "rtl" ? "Mon 20" : "Wed 22";
    t(`Alt+Right moves to the day drawn on the right (${nextDay})`, new RegExp(`Moved Lunch with Priya: ${nextDay}, 12:45`).test(await log(page)), true);
    await page.keyboard.press("Alt+Shift+ArrowDown");
    await sleep(80);
    t(`Alt+Shift+Down moves the end 15 minutes later`, new RegExp(`Resized Lunch with Priya: ${nextDay}, 12:45 – ${nextDay}, 14:00`).test(await log(page)), true);

    await page.focus(`${S1} [data-cal-cursor]`);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await sleep(80);
    t(`slot cursor: Down then Enter creates 08:15`, /Created an event: Tue 21, 08:15 – Tue 21, 09:15/.test(await log(page)), true);
    await page.keyboard.press("Shift+Enter");
    await sleep(80);
    t(`slot cursor: Shift+Enter creates an all-day event`, /Created an event: all day/.test(await log(page)), true);

    {
      // Paging from the keyboard must not drop focus, in a binding that
      // rebuilds its DOM on a change as much as in one that patches it.
      const next = page.locator(`${S1} [aria-label="Next"]`).first();
      await next.focus();
      await page.keyboard.press("Enter");
      await sleep(60);
      await page.keyboard.press("Enter");
      await sleep(60);
      const still = await page.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.tagName);
      const back = page.locator(`${S1} [aria-label="Previous"]`).first();
      await back.focus();
      await page.keyboard.press("Enter");
      await sleep(60);
      await page.keyboard.press("Enter");
      await sleep(60);
      t(`keyboard paging keeps focus on Next, then on Previous`, [still, await page.evaluate(() => document.activeElement?.getAttribute("aria-label"))], ["Next", "Previous"]);
    }

    /* ---- tasks ------------------------------------------------------- */
    const task = `${S1} [data-cal-event="e8"] [role="checkbox"]`;
    await page.locator(task).scrollIntoViewIfNeeded();
    await page.focus(task);
    await page.keyboard.press("Space");
    await sleep(120);
    t(`ticking a task reports it done and checks the box`, [await log(page), await page.locator(task).getAttribute("aria-checked")], ["Send invoices: done", "true"]);
    t(`…and keyboard focus stays on that checkbox`, await page.evaluate(() => [document.activeElement?.getAttribute("role"), document.activeElement?.closest("[data-cal-event]")?.getAttribute("data-cal-event")]), ["checkbox", "e8"]);

    /* ---- month ------------------------------------------------------- */
    const month = await page.evaluate(() => {
      const section = [...document.querySelectorAll(".demo-section")].find((s) => s.querySelector("h2")?.textContent?.startsWith("2."));
      const cells = [...section.querySelectorAll("[data-cal-month-cell]")];
      const heights = [...new Set(cells.map((c) => Math.round(c.getBoundingClientRect().height)))];
      return {
        cells: cells.length,
        heights,
        more: section.querySelectorAll("[data-cal-more]").length,
        tabStops: [...section.querySelectorAll("[data-cal-daynum]")].filter((b) => b.tabIndex === 0).length,
      };
    });
    t(`month: 42 cells, all the same height`, [month.cells, month.heights.length], [42, 1]);
    t(`month: a busy day shows "+N more" (${month.more})`, month.more > 0, true);
    t(`month: the day numbers are one tab stop`, month.tabStops, 1);
    const more = page.locator('.demo-section:has(h2:text-is("2. The month page")) [data-cal-more]').first();
    await more.click();
    await sleep(200);
    const listed = await page.evaluate(() => document.querySelectorAll('[role="dialog"] [data-cal-event]').length);
    t(`"+N more" opens a list of that day's events (${listed})`, listed >= 6, true);
    await page.keyboard.press("Escape");
    await sleep(100);
    const daynum = page.locator('.demo-section:has(h2:text-is("2. The month page")) [data-cal-daynum][tabindex="0"]');
    const fromKey = await daynum.evaluate((b) => b.closest("[data-cal-cell]").getAttribute("data-cal-cell"));
    await daynum.focus();
    await page.keyboard.press("ArrowRight");
    await sleep(80);
    const toKey = await page.evaluate(() => document.activeElement?.closest("[data-cal-cell]")?.getAttribute("data-cal-cell"));
    const shift = direction === "rtl" ? -1 : 1;
    const [y, m, d] = fromKey.split("-").map(Number);
    const expected = new Date(y, m - 1, d + shift);
    const key = `${expected.getFullYear()}-${String(expected.getMonth() + 1).padStart(2, "0")}-${String(expected.getDate()).padStart(2, "0")}`;
    t(`month: ArrowRight moves focus to the day drawn on the right`, toKey, key);

    /* ---- agenda ------------------------------------------------------ */
    const agenda = await page.evaluate(() => {
      const section = [...document.querySelectorAll(".demo-section")].find((s) => s.querySelector("h2")?.textContent?.startsWith("5."));
      return {
        days: section.querySelectorAll("section[aria-label]").length,
        events: section.querySelectorAll("[data-cal-event]").length,
        pressed: section.querySelector('[aria-pressed="true"]')?.textContent?.trim() ?? null,
      };
    });
    t(`with week not in views, it opens on the first view offered`, agenda.pressed, "Agenda");
    t(`agenda: days with events (${agenda.days}) and their events (${agenda.events})`, agenda.days >= 4 && agenda.events >= 10, true);

    /* ---- touch ------------------------------------------------------- */
    {
      /* A page with a touchscreen, driven through real touch events (CDP), so
         the browser makes the same scroll-or-drag decision a phone does. */
      const tp = await browser.newPage({ viewport: { width: 1440, height: 1000 }, hasTouch: true });
      await tp.goto(`${origin}event-calendar`);
      await tp.waitForTimeout(800);
      if (direction === "rtl") await tp.evaluate(() => (document.documentElement.dir = "rtl"));
      const cdp = await tp.context().newCDPSession(tp);
      const touch = async (points) => {
        const [first, ...rest] = points;
        await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: first.x, y: first.y }] });
        for (const p of rest) {
          if (p.wait) {
            await sleep(p.wait);
            continue;
          }
          await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: p.x, y: p.y }] });
          await sleep(16);
        }
        await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
        await sleep(120);
      };
      const tlog = () => tp.locator(`${S1} [data-testid="cal-log"]`).innerText();
      const hour = await tp.evaluate((sel) => document.querySelector(sel).getBoundingClientRect().height / 24, col("2026-07-21"));

      let a = await centre(tp, ev("e3"));
      const steps = (from, to, n = 6) => Array.from({ length: n }, (_, i) => ({ x: from.x + ((to.x - from.x) * (i + 1)) / n, y: from.y + ((to.y - from.y) * (i + 1)) / n }));
      await touch([a, { wait: 600 }, ...steps(a, { x: a.x, y: a.y + hour })]);
      t(`touch: a long press then a drag proposes the move`, /Moved Supplier call: Tue 21, 12:00/.test(await tlog()), true);

      a = await centre(tp, ev("e5"));
      const before = await tlog();
      await touch([a, ...steps(a, { x: a.x, y: a.y + hour * 2 }, 5)]);
      t(`touch: a quick swipe is a scroll, not a move`, await tlog(), before);

      // Let the swipe's momentum scroll settle first: a touch that stops a
      // fling is not a tap, on a phone or here.
      await sleep(1200);
      a = await centre(tp, ev("e5"));
      await touch([a]);
      t(`touch: a tap still opens the event`, await tlog(), "Opened Release 13.9");

      const wed = await box(tp, col("2026-07-22"));
      const y = wed.top + 15 * hour + 4;
      await tp.evaluate((sel) => document.querySelector(sel).scrollIntoView({ block: "nearest" }), col("2026-07-22"));
      await touch([{ x: wed.x, y }, { wait: 600 }, ...steps({ x: wed.x, y }, { x: wed.x, y: y + hour - 8 })]);
      t(`touch: a long press on empty time selects a slot`, /Created an event: Wed 22, 15:00 – Wed 22, 16:00/.test(await tlog()), true);
      await tp.close();
    }

    t(`page-level horizontal scroll after all that`, await page.evaluate(() => Math.round(document.documentElement.scrollWidth - document.documentElement.clientWidth)), 0);
    t(`no runtime errors`, errors, []);
    await page.close();

    /* ---- the pickers (once per binding; they have no direction-specific logic) */
    if (direction === DIRECTIONS[0]) await checkPickers(id, origin);
  }
  stop();
}

await browser.close();
if (notPorted.length > 0) console.log(`\nNOT PORTED (${notPorted.length}): ${notPorted.join(", ")}`);
const summary =
  checks === 0
    ? `\nNOTHING WAS CHECKED: ${notPorted.length} binding run(s) not ported, 0 assertions\n`
    : failures === 0
      ? `\nall passed: ${checks} assertions over ${wanted.length} binding(s), ${DIRECTIONS.length} direction(s)\n`
      : `\n${failures} of ${checks} FAILED\n`;
console.log(summary);
process.exit(failures === 0 && checks > 0 ? 0 : 1);
