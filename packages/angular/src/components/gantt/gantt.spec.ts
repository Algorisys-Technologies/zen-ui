import { Component, signal } from "@angular/core";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import type { GanttDependency, GanttRow } from "@algorisys/zen-ui-core/gantt";
import { Gantt, type GanttTask } from "./gantt";

const NOW = new Date(2026, 6, 21, 11, 30);
const at = (day: number) => new Date(2026, 6, day);

const PLAN: GanttTask[] = [
  {
    id: "p1",
    name: "Discovery",
    children: [
      { id: "t1", name: "Kickoff", start: at(1), end: at(3), percentComplete: 100, assignees: [{ id: "u1", name: "Rhea Iyer" }] },
      { id: "t2", name: "Research", start: at(3), end: at(10), percentComplete: 100, baselineEnd: at(8) },
    ],
  },
  {
    id: "p2",
    name: "Build",
    children: [
      { id: "t3", name: "Frontend", start: at(13), end: at(24), percentComplete: 40 },
      { id: "ms", name: "Go live", milestone: true, start: at(28) },
    ],
  },
];
const LINKS: GanttDependency[] = [
  { from: "t1", to: "t2" },
  { from: "t2", to: "t3" },
  { from: "t3", to: "ms" },
];

/** 40 parents × 20 children: far more rows than one screen. */
const BIG: GanttTask[] = Array.from({ length: 40 }, (_, w) => ({
  id: `w${w}`,
  name: `Centre ${w + 1}`,
  children: Array.from({ length: 20 }, (_, j) => ({ id: `w${w}j${j}`, name: `Job ${w}-${j}`, start: at(1 + (j % 20)), end: at(3 + (j % 20)) })),
}));

const settle = (ms = 40) => new Promise((r) => setTimeout(r, ms));
const frame = () => new Promise((r) => requestAnimationFrame(() => r(null)));
const grid = () => screen.getByRole("treegrid");
const active = () => document.activeElement?.getAttribute("data-gantt-cell") ?? document.activeElement?.tagName;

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

const plan = (extra = "", props: Record<string, unknown> = {}) =>
  render(`<zen-gantt [tasks]="tasks" [dependencies]="links" [now]="now" [defaultDate]="now" defaultView="month" ${extra} />`, {
    imports: [Gantt],
    componentProperties: { tasks: PLAN, links: LINKS, now: NOW, ...props },
  });

describe("Gantt", () => {
  it("is ONE treegrid with one tab stop, five columns, and no tabbable bar", async () => {
    await plan();
    await settle();
    const g = grid();
    expect(g).toHaveAttribute("aria-label", "Project schedule");
    expect(g).toHaveAttribute("aria-colcount", "5");
    expect(g).toHaveAttribute("aria-rowcount", String(6 + 1));
    expect(g.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
    const bars = g.querySelectorAll("[data-gantt-bar]");
    expect(bars.length).toBeGreaterThan(0);
    expect(g.querySelectorAll('[data-gantt-bar][tabindex="0"]')).toHaveLength(0);
  });

  it("every row states its level; aria-expanded only on parents", async () => {
    await plan();
    const rows = [...grid().querySelectorAll('[role="row"][aria-rowindex]')].slice(1);
    expect(rows.map((r) => r.getAttribute("aria-level"))).toEqual(["1", "2", "2", "1", "2", "2"]);
    expect(rows.map((r) => r.getAttribute("aria-expanded"))).toEqual(["true", null, null, "true", null, null]);
  });

  it("every row is the same height, from rowHeight and from density", async () => {
    await plan(`[rowHeight]="48"`);
    await settle();
    const heights = [...grid().querySelectorAll('[role="row"][aria-rowindex]')].slice(1).map((r) => r.getBoundingClientRect().height);
    expect(new Set(heights)).toEqual(new Set([48]));
  });

  it("a milestone is a diamond its arrows meet, announced as a milestone", async () => {
    await plan();
    await settle();
    const diamond = grid().querySelector<HTMLElement>("[data-gantt-milestone]")!;
    expect(diamond).not.toBeNull();
    const box = diamond.getBoundingClientRect();
    expect(Math.round(box.width)).toBe(Math.round(box.height));
    expect(diamond.querySelector(".zen-sr-only")!.textContent).toMatch(/^Milestone,/);
  });

  it("draws one connector per dependency, each with an arrowhead", async () => {
    await plan();
    await settle();
    const paths = grid().querySelectorAll("svg[aria-hidden] > g > path");
    expect(paths).toHaveLength(LINKS.length);
    expect(grid().querySelectorAll("svg[aria-hidden] > g > polygon")).toHaveLength(LINKS.length);
  });

  it("status chip and slip chip come from the derived row", async () => {
    await plan();
    const research = [...grid().querySelectorAll('[role="row"]')].find((r) => r.textContent!.includes("Research"))!;
    expect(research.textContent).toContain("Complete");
    expect(research.textContent).toContain("+2d");
  });

  it("collapsing a parent from its chevron folds its children and reports the open set", async () => {
    const changed = vi.fn();
    await plan(`(expandedChange)="changed($event)"`, { changed });
    await realUser.click(screen.getByRole("button", { name: "Collapse Discovery" }));
    await settle();
    expect(changed).toHaveBeenLastCalledWith(["p2"]);
    expect(grid()).toHaveAttribute("aria-rowcount", String(4 + 1));
    expect(screen.getByRole("button", { name: "Expand Discovery" })).toBeInTheDocument();
  });

  it("[(expanded)] drives the tree from outside", async () => {
    @Component({
      selector: "zen-test-gantt-expanded",
      imports: [Gantt],
      template: `<zen-gantt [tasks]="tasks" [now]="now" [(expanded)]="open" />`,
    })
    class Host {
      tasks = PLAN;
      now = NOW;
      open = signal<string[] | undefined>(["p2"]);
    }
    const { fixture } = await render(Host);
    expect(grid()).toHaveAttribute("aria-rowcount", String(4 + 1));
    fixture.componentInstance.open.set([]);
    await settle();
    expect(grid()).toHaveAttribute("aria-rowcount", String(2 + 1));
  });

  it("a click on a bar emits (taskClick) with the task and its derived row", async () => {
    const clicked = vi.fn<(e: { task: GanttTask; row: GanttRow<GanttTask> }) => void>();
    await plan(`(taskClick)="clicked($event)"`, { clicked });
    await settle();
    const bar = [...grid().querySelectorAll<HTMLElement>("[data-gantt-bar]")].find((b) => b.title.startsWith("Frontend"))!;
    bar.click();
    expect(clicked).toHaveBeenCalledTimes(1);
    expect(clicked.mock.calls[0][0].task.id).toBe("t3");
    expect(clicked.mock.calls[0][0].row.progress).toBe(40);
  });

  it("arrows move one cell, Home/End the row, and Enter activates", async () => {
    const clicked = vi.fn();
    await plan(`[columns]="['name']" (taskClick)="clicked($event)"`, { clicked });
    await settle();
    grid().querySelector<HTMLElement>('[data-gantt-cell="0:0"]')!.focus();
    await realUser.keyboard("{ArrowDown}{ArrowDown}");
    expect(active()).toBe("2:0");
    await realUser.keyboard("{ArrowRight}");
    expect(active()).toBe("2:1");
    await realUser.keyboard("{Home}");
    expect(active()).toBe("2:0");
    await realUser.keyboard("{Enter}");
    expect(clicked.mock.calls[0][0].task.id).toBe("t2");
    // The tab stop followed focus: still exactly one.
    expect(grid().querySelectorAll('[tabindex="0"]')).toHaveLength(1);
    expect(grid().querySelector('[tabindex="0"]')).toBe(document.activeElement);
  });

  it("on the first column, back collapses an open parent and forward reopens it", async () => {
    await plan();
    await settle();
    grid().querySelector<HTMLElement>('[data-gantt-cell="0:0"]')!.focus();
    await realUser.keyboard("{ArrowLeft}");
    await settle();
    expect(grid()).toHaveAttribute("aria-rowcount", String(4 + 1));
    await realUser.keyboard("{ArrowRight}");
    await settle();
    expect(grid()).toHaveAttribute("aria-rowcount", String(6 + 1));
    expect(active()).toBe("0:0");
  });

  it("windows the rows, and Ctrl+End focuses a row that was not mounted", async () => {
    await render(`<zen-gantt [tasks]="tasks" [now]="now" />`, { imports: [Gantt], componentProperties: { tasks: BIG, now: NOW } });
    await settle();
    const rowCount = 40 * 21;
    expect(grid()).toHaveAttribute("aria-rowcount", String(rowCount + 1));
    const mounted = grid().querySelectorAll('[role="row"][aria-rowindex]').length - 1;
    expect(mounted).toBeLessThan(rowCount / 10);
    grid().querySelector<HTMLElement>('[data-gantt-cell="0:0"]')!.focus();
    await realUser.keyboard("{Control>}{End}{/Control}");
    await settle(100);
    await frame();
    expect(document.activeElement?.getAttribute("role")).toBe("gridcell");
    expect(active()!.split(":")[0]).toBe(String(rowCount - 1));
    expect(grid().parentElement!.scrollTop).toBeGreaterThan(0);
    await realUser.keyboard("{PageUp}");
    await settle(100);
    expect(document.activeElement?.getAttribute("role")).toBe("gridcell");
  });

  it("the view buttons switch the axis and report it through [(view)]", async () => {
    const changed = vi.fn();
    await plan(`(viewChange)="changed($event)"`, { changed });
    const month = screen.getByRole("button", { name: "Month" });
    expect(month).toHaveAttribute("aria-pressed", "true");
    await realUser.click(screen.getByRole("button", { name: "Week" }));
    expect(changed).toHaveBeenCalledWith("week");
    await settle();
    expect(screen.getByRole("button", { name: "Week" })).toHaveAttribute("aria-pressed", "true");
  });

  it("fit hides Previous / Today / Next: a fit axis has nothing to move", async () => {
    await render(`<zen-gantt [tasks]="tasks" [now]="now" />`, { imports: [Gantt], componentProperties: { tasks: PLAN, now: NOW } });
    expect(screen.queryByRole("button", { name: "Next" })).toBeNull();
    expect(screen.getByRole("button", { name: "Fit" })).toHaveAttribute("aria-pressed", "true");
  });

  it("the page never scrolls sideways: the fit axis sizes to its container", async () => {
    await render(`<div style="width: 360px"><zen-gantt [tasks]="tasks" [now]="now" /></div>`, {
      imports: [Gantt],
      componentProperties: { tasks: PLAN, now: NOW },
    });
    await settle(80);
    const scroller = grid().parentElement!;
    expect(scroller.getBoundingClientRect().width).toBeLessThanOrEqual(360);
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(document.documentElement.clientWidth);
  });

  it("loading draws a status skeleton and no toolbar; empty draws the default or projected surface", async () => {
    await render(
      `<zen-gantt [tasks]="[]" loading /><zen-gantt [tasks]="[]" /><zen-gantt [tasks]="[]"><p emptyState>Nothing planned</p></zen-gantt>`,
      { imports: [Gantt] },
    );
    expect(screen.getByRole("status", { name: "Loading schedule" })).toBeInTheDocument();
    expect(screen.getByText("Nothing scheduled")).toBeInTheDocument();
    expect(screen.getByText("Nothing planned")).toBeInTheDocument();
    expect(screen.queryByRole("treegrid")).toBeNull();
    expect(screen.queryByRole("group", { name: "View" })).toBeNull();
  });

  it("class lands on the chart root; rowClass, barClass and headerClass reach their elements", async () => {
    await plan(`class="zen-max-w-xl" [rowClass]="rowClass" [barClass]="barClass" headerClass="zen-bg-zen-primary-soft"`, {
      rowClass: (t: GanttTask) => (t.children ? "zen-bg-zen-muted" : undefined),
      barClass: (t: GanttTask) => t.id === "t3" && "zen-bg-zen-accent-purple",
    });
    await settle();
    expect(grid().parentElement!.parentElement).toHaveClass("zen-max-w-xl", "zen-flex-col");
    const rows = [...grid().querySelectorAll('[role="row"][aria-rowindex]')].slice(1);
    expect(rows[0]).toHaveClass("zen-bg-zen-muted");
    expect(rows[1]).not.toHaveClass("zen-bg-zen-muted");
    const frontend = [...grid().querySelectorAll<HTMLElement>("[data-gantt-bar]")].find((b) => b.title.startsWith("Frontend"))!;
    expect(frontend).toHaveClass("zen-bg-zen-accent-purple");
    expect(grid().querySelector('[aria-rowindex="1"]')).toHaveClass("zen-bg-zen-primary-soft");
  });

  it("planned vs actual: the actual bar sits under the planned one", async () => {
    const tasks: GanttTask[] = [{ id: "a", name: "Design", start: at(6), end: at(12), actualStart: at(7), actualEnd: at(15) }];
    await render(`<zen-gantt [tasks]="tasks" [now]="now" [defaultDate]="now" defaultView="month" />`, {
      imports: [Gantt],
      componentProperties: { tasks, now: NOW },
    });
    await settle();
    const planned = grid().querySelector<HTMLElement>("[data-gantt-bar]")!.getBoundingClientRect();
    const actual = grid().querySelector<HTMLElement>("[data-gantt-actual]")!.getBoundingClientRect();
    expect(actual.top).toBeGreaterThanOrEqual(planned.bottom - 0.5);
    expect(grid().querySelector("[data-gantt-actual]")).toHaveAttribute("aria-hidden", "true");
  });

  it("legend: true builds the key from the rows", async () => {
    await plan(`[legend]="true"`);
    const legend = screen.getByRole("list", { name: "Legend" });
    expect([...legend.querySelectorAll("li")].map((li) => li.textContent!.trim())).toEqual(
      expect.arrayContaining(["Complete", "On track"]),
    );
  });
});
