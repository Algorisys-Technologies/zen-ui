import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import type { GanttCalendar, GanttDependency } from "@algorisys/zen-ui-core/gantt";
import { PRODUCTION_DRAG_TYPE, type ProductionProposal } from "@algorisys/zen-ui-core/reschedule";
import { ProductionSchedule, type ProductionOperation, type ProductionResource } from "./production-schedule";

const NOW = new Date(2026, 6, 21, 10, 30);
const on = (day: number, h: number, m = 0) => new Date(2026, 6, day, h, m);
const SHIFT = [
  { from: 6 * 60, to: 12 * 60 },
  { from: 13 * 60, to: 17 * 60 },
];
const PLANT: GanttCalendar = { week: [[], SHIFT, SHIFT, SHIFT, SHIFT, SHIFT, []] };

const CELLS: ProductionResource[] = [
  { id: "mach", name: "Machining", children: [{ id: "cnc3", name: "CNC-3" }, { id: "cnc4", name: "CNC-4", capacity: 2 }] },
  { id: "insp", name: "Inspection" },
];
const JOBS: ProductionOperation[] = [
  { id: "j1", resourceId: "cnc3", name: "Housing", order: "WO-1", start: on(20, 6), setupMinutes: 45, runMinutes: 240, percentComplete: 100 },
  { id: "j2", resourceId: "cnc3", name: "Bracket", order: "WO-2", start: on(20, 13), runMinutes: 120 },
  { id: "j3", resourceId: "insp", name: "CMM", order: "WO-1", start: on(21, 8), runMinutes: 120 },
];
const ROUTING: GanttDependency[] = [
  { from: "j1", to: "j2" },
  { from: "j2", to: "j3" },
];
/** Three jobs at once on a ONE-operator machine. */
const SQUEEZED: ProductionResource[] = [{ id: "cnc3", name: "CNC-3" }];
const SQUEEZED_JOBS: ProductionOperation[] = [
  { id: "s1", resourceId: "cnc3", name: "A", start: on(20, 6), runMinutes: 480 },
  { id: "s2", resourceId: "cnc3", name: "B", start: on(20, 8), runMinutes: 300 },
  { id: "s3", resourceId: "cnc3", name: "C", start: on(20, 9), runMinutes: 240 },
];

const settle = (ms = 40) => new Promise((r) => setTimeout(r, ms));
const frame = () => new Promise((r) => requestAnimationFrame(() => r(null)));
const grid = () => screen.getByRole("treegrid");
const barNamed = (name: string) =>
  [...grid().querySelectorAll<HTMLElement>("[data-gantt-bar]")].find((b) => b.title.startsWith(name))!;

let ngErrors: string[] = [];
const realError = console.error;
beforeEach(() => {
  ngErrors = [];
  console.error = (...args: unknown[]) => {
    if (args.some((a) => String(a).includes("NG0"))) ngErrors.push(args.map(String).join(" "));
    realError(...args);
  };
});
afterEach(() => {
  console.error = realError;
  expect(ngErrors).toEqual([]);
});

const schedule = (extra = "", props: Record<string, unknown> = {}) =>
  render(
    `<zen-production-schedule [resources]="cells" [operations]="jobs" [dependencies]="routing" [calendar]="plant" [now]="now" ${extra} />`,
    { imports: [ProductionSchedule], componentProperties: { cells: CELLS, jobs: JOBS, routing: ROUTING, plant: PLANT, now: NOW, ...props } },
  );

/** A pointer gesture on a bar, as the browser delivers it: down, moves, up. */
async function drag(bar: HTMLElement, dx: number) {
  const box = bar.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const opts = { bubbles: true, pointerId: 7, button: 0, isPrimary: true, clientY: y };
  bar.dispatchEvent(new PointerEvent("pointerdown", { ...opts, clientX: x }));
  const steps = 6;
  for (let i = 1; i <= steps; i++) bar.dispatchEvent(new PointerEvent("pointermove", { ...opts, clientX: x + (dx * i) / steps }));
  await frame();
  await settle();
  const during = bar.style.translate;
  bar.dispatchEvent(new PointerEvent("pointerup", { ...opts, clientX: x + dx }));
  await settle();
  return during;
}

describe("ProductionSchedule", () => {
  it("is ONE treegrid of resources: six columns, one tab stop, no tabbable bar", async () => {
    await schedule();
    await settle();
    expect(grid()).toHaveAttribute("aria-label", "Production schedule");
    expect(grid()).toHaveAttribute("aria-colcount", "6");
    expect(grid()).toHaveAttribute("aria-rowcount", String(4 + 1));
    expect(grid().querySelectorAll('[tabindex="0"]')).toHaveLength(1);
    expect(grid().querySelectorAll("[data-gantt-bar]")).toHaveLength(3);
    expect(grid().querySelectorAll('[data-gantt-bar][tabindex="0"]')).toHaveLength(0);
  });

  it("overlapping work is packed into lanes, every row the same height, and the overload named", async () => {
    await render(`<zen-production-schedule [resources]="r" [operations]="o" [now]="now" defaultView="day" [defaultDate]="day" />`, {
      imports: [ProductionSchedule],
      componentProperties: { r: SQUEEZED, o: SQUEEZED_JOBS, now: NOW, day: on(20, 0) },
    });
    await settle();
    const tops = new Set([...grid().querySelectorAll<HTMLElement>("[data-gantt-bar]")].map((b) => b.style.top));
    expect(tops.size).toBe(3);
    const row = grid().querySelector<HTMLElement>('[aria-rowindex="2"]')!;
    const lastBar = [...row.querySelectorAll<HTMLElement>("[data-gantt-bar]")].map((b) => b.getBoundingClientRect().bottom);
    expect(Math.max(...lastBar)).toBeLessThanOrEqual(row.getBoundingClientRect().bottom);
    expect(screen.getByRole("img", { name: "Over capacity" })).toBeInTheDocument();
  });

  it("a changeover is its own hatched block at the head of the bar", async () => {
    await schedule();
    await settle();
    const hatch = barNamed("Housing").querySelector<HTMLElement>('[style*="repeating-linear-gradient"]');
    expect(hatch).not.toBeNull();
    expect(parseFloat(hatch!.style.width)).toBeGreaterThan(0);
    expect(barNamed("Housing").title).toContain("incl. changeover");
  });

  it("the load strip is a footer OUTSIDE the treegrid, one bucket per axis column", async () => {
    await schedule();
    await settle();
    const strip = grid().parentElement!.lastElementChild!;
    expect(strip).not.toBe(grid());
    expect(strip.getAttribute("role")).toBeNull();
    expect(strip.textContent).toContain("Load");
  });

  it("showLoad=false drops the strip", async () => {
    await schedule(`[showLoad]="false"`);
    await settle();
    expect(grid().parentElement!.lastElementChild).toBe(grid());
  });

  it("routing arrows: one per link", async () => {
    await schedule();
    await settle();
    expect(grid().querySelectorAll("svg[aria-hidden] > g > path")).toHaveLength(ROUTING.length);
  });

  it("bars are NOT movable unless (reschedule) is bound", async () => {
    await schedule();
    await settle();
    expect(grid().querySelectorAll("[data-gantt-movable]")).toHaveLength(0);
  });

  it("Alt+Arrow proposes a move an hour later; canReschedule withholds the affordance", async () => {
    const proposed = vi.fn<(p: ProductionProposal) => void>();
    await schedule(`(reschedule)="proposed($event)" [canReschedule]="can"`, {
      proposed,
      can: (op: ProductionOperation) => op.resourceId !== "insp",
    });
    await settle();
    expect(grid().querySelectorAll("[data-gantt-movable]")).toHaveLength(2);
    expect(barNamed("CMM")).not.toHaveAttribute("data-gantt-movable");
    barNamed("Bracket").focus();
    await realUser.keyboard("{Alt>}{ArrowRight}{/Alt}");
    expect(proposed).toHaveBeenCalledTimes(1);
    const p = proposed.mock.calls[0][0];
    expect(p.cascade[0].operationId).toBe("j2");
    expect(p.cascade[0].to.start.getTime()).toBe(on(20, 14).getTime());
    // The component changed nothing: the caller owns the outcome.
    expect(barNamed("Bracket").title).toContain("20 Jul 13:00");
  });

  it("a drag past 3px proposes a move and the bar follows; a 2px twitch is a click", async () => {
    const proposed = vi.fn();
    const clicked = vi.fn();
    await schedule(`(reschedule)="proposed($event)" (operationClick)="clicked($event)"`, { proposed, clicked });
    await settle();
    const during = await drag(barNamed("Bracket"), 90);
    expect(during).toBe("90px");
    expect(proposed).toHaveBeenCalledTimes(1);
    expect(clicked).not.toHaveBeenCalled();
    expect(barNamed("Bracket").style.translate).toBe("");

    await drag(barNamed("Bracket"), 2);
    expect(proposed).toHaveBeenCalledTimes(1);
    expect(clicked).toHaveBeenCalledTimes(1);
    expect(clicked.mock.calls[0][0].operation.id).toBe("j2");
  });

  it("Escape cancels a drag in progress", async () => {
    const proposed = vi.fn();
    await schedule(`(reschedule)="proposed($event)"`, { proposed });
    await settle();
    const bar = barNamed("Bracket");
    const box = bar.getBoundingClientRect();
    const opts = { bubbles: true, pointerId: 3, button: 0, clientY: box.top + 2 };
    bar.dispatchEvent(new PointerEvent("pointerdown", { ...opts, clientX: box.left + 2 }));
    bar.dispatchEvent(new PointerEvent("pointermove", { ...opts, clientX: box.left + 60 }));
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    bar.dispatchEvent(new PointerEvent("pointerup", { ...opts, clientX: box.left + 60 }));
    await settle();
    expect(proposed).not.toHaveBeenCalled();
  });

  it("a click on a non-movable bar emits (operationClick) with the operation and its row", async () => {
    const clicked = vi.fn();
    await schedule(`(operationClick)="clicked($event)"`, { clicked });
    await settle();
    barNamed("CMM").click();
    expect(clicked.mock.calls[0][0].operation.id).toBe("j3");
    expect(clicked.mock.calls[0][0].row.resource.id).toBe("insp");
  });

  it("no drop targets while (place) is unbound", async () => {
    await schedule();
    await settle();
    expect(grid().querySelectorAll("[data-drop-target]")).toHaveLength(0);
  });

  it("drop targets exist only on leaf rows while (place) is bound, and a drop proposes a snapped start", async () => {
    const placed = vi.fn();
    await schedule(`(place)="placed($event)"`, { placed });
    await settle();
    const targets = grid().querySelectorAll<HTMLElement>("[data-drop-target]");
    expect(targets).toHaveLength(3); // cnc3, cnc4, insp — not the Machining parent
    const target = targets[0];
    const box = target.getBoundingClientRect();
    const data = new DataTransfer();
    data.setData(PRODUCTION_DRAG_TYPE, "b1");
    target.dispatchEvent(new DragEvent("dragover", { bubbles: true, cancelable: true, dataTransfer: data, clientX: box.left + box.width / 2 }));
    target.dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: data, clientX: box.left + box.width / 2 }));
    expect(placed).toHaveBeenCalledTimes(1);
    const at = placed.mock.calls[0][0];
    expect(at.operationId).toBe("b1");
    expect(at.resourceId).toBe("cnc3");
    expect(at.start.getMinutes() % 15).toBe(0);
  });

  it("showCriticalPath adds the float reading and rings the critical work", async () => {
    await schedule(`showCriticalPath [columns]="['resource', 'float']"`);
    await settle();
    expect(screen.getByRole("columnheader", { name: "Float" })).toBeInTheDocument();
    expect(grid().querySelectorAll("[data-gantt-bar].zen-ring-zen-warning").length).toBeGreaterThan(0);
  });

  it("collapsing a parent carries its work on the parent's row", async () => {
    const changed = vi.fn();
    await schedule(`(expandedChange)="changed($event)"`, { changed });
    await realUser.click(screen.getByRole("button", { name: "Collapse Machining" }));
    await settle();
    expect(changed).toHaveBeenLastCalledWith([]);
    expect(grid()).toHaveAttribute("aria-rowcount", String(2 + 1));
    const machining = grid().querySelector('[aria-rowindex="2"]')!;
    expect(machining.querySelectorAll("[data-gantt-bar]")).toHaveLength(2);
  });

  it("loading and empty draw no grid and no toolbar", async () => {
    await render(
      `<zen-production-schedule [resources]="[]" [operations]="[]" loading />
       <zen-production-schedule [resources]="[]" [operations]="[]" />`,
      { imports: [ProductionSchedule] },
    );
    expect(screen.getByRole("status", { name: "Loading production schedule" })).toBeInTheDocument();
    expect(screen.getByText("No resources")).toBeInTheDocument();
    expect(screen.queryByRole("treegrid")).toBeNull();
  });

  it("rowClass, barClass and barAccent reach their elements", async () => {
    await schedule(`[rowClass]="rowClass" [barClass]="barClass" [barAccent]="accent"`, {
      rowClass: (r: ProductionResource) => (r.id === "insp" ? "zen-bg-zen-warning-soft" : undefined),
      barClass: (op: ProductionOperation) => op.order === "WO-2" && "zen-bg-zen-accent-light-blue",
      accent: () => "rgb(1, 2, 3)",
    });
    await settle();
    expect(grid().querySelector('[aria-rowindex="5"]')).toHaveClass("zen-bg-zen-warning-soft");
    expect(barNamed("Bracket").querySelector(".zen-bg-zen-accent-light-blue")).not.toBeNull();
    expect(barNamed("CMM").querySelector<HTMLElement>("[data-production-accent]")!.style.backgroundColor).toBe("rgb(1, 2, 3)");
  });
});
