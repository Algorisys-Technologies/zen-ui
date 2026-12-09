import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import type { StateSegment, StateSegmentInput } from "@algorisys/zen-ui-core/state-timeline";
import { StateTimeline } from "./state-timeline";

const imports = [StateTimeline];
const H = 3_600_000;
const M = 60_000;
const S = 1_000;
const FROM = Date.UTC(2026, 10, 13, 6, 0);
const TO = FROM + 8 * H;
const NOW = FROM + 6.5 * H;
const at = (h: number, m = 0, s = 0) => FROM + h * H + m * M + s * S;
const press4: StateSegmentInput[] = [
  { id: "p1", state: "setup", start: at(0), end: at(0, 25), label: "Changeover to SKU 4471" },
  { id: "p2", state: "running", start: at(0, 25), end: at(1, 52) },
  { id: "p3", state: "stopped", start: at(1, 52), end: at(1, 52, 40) },
  { id: "p4", state: "running", start: at(1, 52, 40), end: at(2, 40) },
  { id: "p5", state: "fault", start: at(2, 40), end: at(3, 5), label: "Hydraulic pressure low" },
  { id: "p6", state: "running", start: at(3, 5), end: at(4, 10) },
  { id: "p7", state: "running", start: at(4, 45), end: at(5, 30) },
  { id: "p8", state: "waiting", start: at(5, 30), end: at(5, 48), label: "Starved: no blanks" },
  { id: "p9", state: "running", start: at(5, 48), end: null },
];
const events = [
  { id: "e1", at: at(0, 25), label: "Batch 1 started" },
  { id: "e2", at: at(3, 30), label: "QC sign-off, batch 1" },
];
const props = { from: FROM, to: TO, now: NOW, press4, events };
const strip = () => document.querySelector<HTMLElement>(".zen-overflow-hidden.zen-bg-zen-muted")!;

describe("StateTimeline", () => {
  it("a group named by its totals; a picture when nobody listens for clicks", async () => {
    await render(
      `<zen-state-timeline label="Press 4" [from]="from" [to]="to" [now]="now" [segments]="press4" timeZone="UTC" />`,
      { imports, componentProperties: props },
    );
    const group = screen.getByRole("group");
    expect(group.getAttribute("aria-label")).toMatch(/^Press 4, 06:00 (AM )?to 14:00|^Press 4, 06:00 AM to 02:00 PM/);
    expect(group.getAttribute("aria-label")).toContain("Running 4h 46m, Stopped 40s, Fault 25m, Waiting 18m, Setup 25m, No data 35m");
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    expect(strip().querySelectorAll("[data-tone]")).toHaveLength(10);
  });

  it("each stretch is as wide as its duration; a hole is hatched no data; a 40 s stop keeps 2px", async () => {
    await render(
      `<zen-state-timeline label="Press 4" [from]="from" [to]="to" [now]="now" [segments]="press4" timeZone="UTC" />`,
      { imports, componentProperties: props },
    );
    const segs = [...strip().querySelectorAll<HTMLElement>("[data-tone]")];
    expect(parseFloat(segs[0].style.width)).toBeCloseTo((25 / 480) * 100, 4);
    expect(segs[0]).toHaveClass("zen-bg-zen-state-setup");
    const hole = segs.find((s) => s.dataset["tone"] === "unknown")!;
    expect(hole.style.backgroundImage).toContain("repeating-linear-gradient");
    expect(parseFloat(hole.style.insetInlineStart)).toBeCloseTo((250 / 480) * 100, 4);
    const stop = segs[2];
    expect(stop.dataset["tone"]).toBe("down");
    expect(stop.getBoundingClientRect().width).toBeGreaterThanOrEqual(2);
    // Nothing after now: the open segment ends at 12:30, and the now line sits there.
    const last = segs.at(-1)!;
    expect(parseFloat(last.style.insetInlineStart) + parseFloat(last.style.width)).toBeCloseTo(81.25, 4);
    const nowLine = strip().querySelector<HTMLElement>(".zen-w-px")!;
    expect(nowLine.style.insetInlineStart).toBe("81.25%");
  });

  it("events: diamonds on the strip and a list for screen readers", async () => {
    await render(
      `<zen-state-timeline label="Press 4" [from]="from" [to]="to" [now]="now" [segments]="press4" [events]="events" timeZone="UTC" />`,
      { imports, componentProperties: props },
    );
    const list = screen.getByRole("list", { name: "Events" });
    expect(list).toHaveClass("zen-sr-only");
    expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual([
      expect.stringMatching(/Batch 1 started$/),
      expect.stringMatching(/QC sign-off, batch 1$/),
    ]);
    expect(document.querySelectorAll(".zen-rotate-45")).toHaveLength(2);
  });

  it("(segmentClick) makes the clickable segments buttons in one tab stop, walked by arrows", async () => {
    const picked: StateSegment[] = [];
    await render(
      `<zen-state-timeline label="Press 4" [from]="from" [to]="to" [now]="now" [segments]="press4" timeZone="UTC"
         [isSegmentClickable]="down" (segmentClick)="picked.push($event)" />`,
      { imports, componentProperties: { ...props, picked, down: (s: StateSegment) => s.tone === "down" } },
    );
    const buttons = screen.getAllByRole("button");
    expect(buttons.map((b) => b.dataset["segmentId"])).toEqual(["p3", "p5", "p8"]);
    expect(buttons.map((b) => b.tabIndex)).toEqual([0, -1, -1]);
    expect(buttons[1]).toHaveAccessibleName(/^Hydraulic pressure low, /);
    buttons[0].focus();
    await realUser.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(buttons[1]);
    expect(buttons.map((b) => b.tabIndex)).toEqual([-1, 0, -1]);
    await realUser.keyboard("{End}");
    expect(document.activeElement).toBe(buttons[2]);
    await realUser.keyboard("{Home}");
    expect(document.activeElement).toBe(buttons[0]);
    await realUser.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(buttons[0]);
    await realUser.keyboard("{Enter}");
    expect(picked.map((s) => s.id)).toEqual(["p3"]);
    expect(picked[0].durationMs).toBe(40_000);
  });

  it("selectedId is pressed and raised, and is the tab stop", async () => {
    await render(
      `<zen-state-timeline label="Press 4" [from]="from" [to]="to" [now]="now" [segments]="press4" selectedId="p5" (segmentClick)="0" />`,
      { imports, componentProperties: props },
    );
    const selected = document.querySelector<HTMLElement>('[data-segment-id="p5"]')!;
    expect(selected).toHaveAttribute("aria-pressed", "true");
    expect(selected).toHaveClass("zen-ring-zen-foreground", "zen-z-10");
    expect(selected.tabIndex).toBe(0);
    expect(document.querySelector('[data-segment-id="p2"]')).toHaveAttribute("aria-pressed", "false");
    // The default picks every segment but the hole.
    expect(screen.getAllByRole("button")).toHaveLength(9);
  });

  it("in RTL the arrows follow time leftwards", async () => {
    await render(
      `<div dir="rtl"><zen-state-timeline label="P" [from]="from" [to]="to" [now]="now" [segments]="press4" (segmentClick)="0" /></div>`,
      { imports, componentProperties: props },
    );
    const buttons = screen.getAllByRole("button");
    buttons[0].focus();
    await realUser.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(buttons[1]);
  });

  it("size and hideAxis; ticks are timezone-aligned", async () => {
    await render(
      `<zen-state-timeline label="P" size="sm" hideAxis [from]="from" [to]="to" [now]="now" [segments]="press4" />
       <zen-state-timeline label="Q" [from]="from" [to]="to" [now]="now" [segments]="press4" timeZone="Asia/Kolkata" />`,
      { imports, componentProperties: props },
    );
    const [p, q] = [...document.querySelectorAll("zen-state-timeline")];
    expect(p.querySelector(".zen-h-3")).not.toBeNull();
    expect(p.querySelector(".zen-h-4")).toBeNull();
    const ticks = [...q.querySelectorAll<HTMLElement>(".zen-h-4 > span")];
    expect(ticks.length).toBeGreaterThan(1);
    // On the hour in India is half past in UTC: the first tick is 30 minutes in.
    expect(parseFloat(ticks[0].style.insetInlineStart)).toBeCloseTo((30 / 480) * 100, 4);
  });
});
