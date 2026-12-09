import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { GenealogyGraph, type GenealogyNode } from "./genealogy-graph";

const imports = [GenealogyGraph];
const nodes: GenealogyNode[] = [
  { id: "COIL", label: "COIL", kind: "Steel coil" },
  { id: "LOT", label: "LOT", kind: "Blanks lot", detail: "2,400 pcs" },
  { id: "PNT", label: "PNT", kind: "Paint lot" },
  { id: "WO", label: "WO", kind: "Work order" },
  { id: "CTN", label: "CTN", kind: "Carton" },
  { id: "PAL", label: "PAL", kind: "Pallet" },
  { id: "SHP", label: "SHP", kind: "Shipment" },
];
const edges = [
  { from: "COIL", to: "LOT" },
  { from: "LOT", to: "WO" },
  { from: "PNT", to: "WO" },
  { from: "WO", to: "CTN" },
  { from: "CTN", to: "PAL" },
  { from: "PAL", to: "SHP" },
];

const paths = () => [...document.querySelectorAll<SVGPathElement>("svg path")];
const card = (id: string) => document.querySelector<HTMLElement>(`[data-node="${id}"]`)!;
const pathsReady = (n: number) => expect.poll(() => paths().length).toBe(n);

describe("GenealogyGraph", () => {
  let errors: unknown[] = [];
  const original = console.error;
  beforeEach(() => {
    errors = [];
    console.error = (...a: unknown[]) => {
      errors.push(a);
      original(...a);
    };
  });
  afterEach(() => {
    console.error = original;
    expect(errors.filter((e) => String(e).includes("NG0"))).toEqual([]);
  });

  it("columns by distance, each a named section; the focus is marked current", async () => {
    await render(`<zen-genealogy-graph [nodes]="nodes" [edges]="edges" defaultFocus="WO" />`, {
      imports,
      componentProperties: { nodes, edges },
    });
    expect(screen.getByRole("group", { name: "Trace of WO" })).toBeInTheDocument();
    const sections = [...document.querySelectorAll("section")].map((s) => s.getAttribute("aria-label"));
    expect(sections).toEqual([
      "Made from · 2 steps back",
      "Made from · 1 step back",
      "Traced item",
      "Went into · 1 step on",
      "Went into · 2 steps on",
      "Went into · 3 steps on",
    ]);
    expect(card("WO")).toHaveAttribute("aria-current", "true");
    expect(card("WO")).toHaveClass("zen-border-2", "zen-bg-zen-primary-soft");
    expect(card("LOT")).not.toHaveAttribute("aria-current");
    expect(card("LOT")).toHaveClass("zen-bg-zen-background");
  });

  it("every card's name says what it was made from and went into", async () => {
    await render(`<zen-genealogy-graph [nodes]="nodes" [edges]="edges" defaultFocus="WO" />`, {
      imports,
      componentProperties: { nodes, edges },
    });
    expect(screen.getByRole("button", { name: "Work order WO. From: LOT, PNT. Into: CTN." })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Steel coil COIL. From: nothing. Into: LOT." })).toBeInTheDocument();
  });

  it("clicking a card traces from it and emits focusChange", async () => {
    const got: string[] = [];
    await render(`<zen-genealogy-graph [nodes]="nodes" [edges]="edges" defaultFocus="WO" (focusChange)="got.push($event)" />`, {
      imports,
      componentProperties: { nodes, edges, got },
    });
    expect(got).toEqual([]); // seeding does not emit
    await realUser.click(card("COIL"));
    expect(got).toEqual(["COIL"]);
    await expect.poll(() => card("COIL").getAttribute("aria-current")).toBe("true");
  });

  it("a trace cut short says so", async () => {
    await render(`<zen-genealogy-graph [nodes]="nodes" [edges]="edges" focus="COIL" />`, {
      imports,
      componentProperties: { nodes, edges },
    });
    // COIL > LOT > WO > CTN (3 on) ; PAL and SHP are beyond.
    expect(screen.getByText("2 more further on")).toHaveClass("zen-text-zen-warning-soft-fg");
    expect(card("PAL")).toBeNull();
  });

  it("maxDepth narrows the trace; no focus falls back to the first node", async () => {
    await render(`<zen-genealogy-graph [nodes]="nodes" [edges]="edges" [maxDepth]="1" />`, {
      imports,
      componentProperties: { nodes, edges },
    });
    expect(card("COIL")).toHaveAttribute("aria-current", "true");
    expect(card("WO")).toBeNull();
    expect(screen.getByText("4 more further on")).toBeInTheDocument();
  });

  it("lines run from the facing side of each card, LTR and RTL", async () => {
    await render(`<div [attr.dir]="dir"><zen-genealogy-graph [nodes]="nodes" [edges]="edges" focus="WO" /></div>`, {
      imports,
      componentProperties: { nodes, edges, dir: "ltr" },
    });
    await pathsReady(6);
    const canvas = screen.getByRole("group").getBoundingClientRect();
    const lot = card("LOT").getBoundingClientRect();
    const wo = card("WO").getBoundingClientRect();
    const d = document.querySelector<SVGPathElement>("svg path")!.getAttribute("d")!.split(" ");
    // First edge COIL>LOT; check LOT>WO, the second.
    const d2 = paths()[1].getAttribute("d")!.split(" ").map(Number);
    expect(d[0]).toBe("M");
    expect(d2[1]).toBeCloseTo(lot.right - canvas.left, 1);
    expect(d2[8]).toBeCloseTo(wo.left - canvas.left, 1);
    expect(d2[2]).toBeCloseTo(lot.top + lot.height / 2 - canvas.top, 1);
    // The svg covers the canvas.
    const svg = document.querySelector("svg")!;
    expect(Number(svg.getAttribute("width"))).toBe(screen.getByRole("group").scrollWidth);
    expect(svg).toHaveAttribute("aria-hidden", "true");
  });

  it("re-measures when the document direction flips", async () => {
    await render(`<zen-genealogy-graph [nodes]="nodes" [edges]="edges" focus="WO" />`, {
      imports,
      componentProperties: { nodes, edges },
    });
    await pathsReady(6);
    document.documentElement.dir = "rtl";
    try {
      await expect
        .poll(() => {
          const lot = card("LOT").getBoundingClientRect();
          const canvas = screen.getByRole("group").getBoundingClientRect();
          const x1 = Number(paths()[1].getAttribute("d")!.split(" ")[1]);
          return Math.abs(x1 - (lot.left - canvas.left)) < 0.5;
        })
        .toBe(true);
    } finally {
      document.documentElement.dir = "";
    }
  });
});
