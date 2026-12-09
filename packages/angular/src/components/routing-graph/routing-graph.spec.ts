import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import type { RoutingLink } from "@algorisys/zen-ui-core/routing";
import { RoutingGraph, type RoutingStep } from "./routing-graph";

const imports = [RoutingGraph];
const steps: RoutingStep[] = [
  { id: "cut", label: "Laser cut", detail: "Laser 2" },
  { id: "bend", label: "Bend", detail: "Press brake 1" },
  { id: "drill", label: "Drill", detail: "Drill 3" },
  { id: "deburr", label: "Deburr", detail: "Bench" },
  { id: "weld", label: "Weld", detail: "Weld cell A" },
  { id: "pack", label: "Pack" },
];
const links: RoutingLink[] = [
  { from: "cut", to: "bend" },
  { from: "cut", to: "drill" },
  { from: "drill", to: "deburr" },
  { from: "bend", to: "weld" },
  { from: "deburr", to: "weld" },
  { from: "weld", to: "pack" },
];

const card = (id: string) => document.querySelector<HTMLElement>(`[data-step="${id}"]`)!;
const paths = () => [...document.querySelectorAll<SVGPathElement>("svg > path")];
const columnsOf = () =>
  [...screen.getByRole("group").querySelectorAll(":scope > div")].map((c) =>
    [...c.querySelectorAll("[data-step]")].map((b) => b.getAttribute("data-step")),
  );

describe("RoutingGraph", () => {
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

  it("laid out by longest path; every step names its status and neighbours", async () => {
    await render(`<zen-routing-graph [steps]="steps" [links]="links" />`, { imports, componentProperties: { steps, links } });
    expect(screen.getByRole("group", { name: "Routing" })).toBeInTheDocument();
    expect(columnsOf()).toEqual([["cut"], ["bend", "drill"], ["deburr"], ["weld"], ["pack"]]);
    expect(card("weld")).toHaveAccessibleName("Weld, Not started. Runs after: Bend, Deburr. Then: Pack.");
    expect(card("cut")).toHaveAccessibleName("Laser cut, Not started. Runs after: nothing. Then: Bend, Drill.");
    expect(card("cut")).toHaveAttribute("aria-pressed", "false");
    expect(card("pack").textContent).toContain("Not started");
    expect(card("cut").textContent).toContain("Laser 2");
  });

  it("status colours the card; done and blocked carry an icon", async () => {
    const withStatus = steps.map((s, i) => ({ ...s, detail: undefined, status: (["done", "active", "blocked", "skipped", "pending", "pending"] as const)[i] }));
    await render(`<zen-routing-graph [steps]="steps" [links]="links" />`, { imports, componentProperties: { steps: withStatus, links } });
    expect(card("cut")).toHaveClass("zen-border-zen-success", "zen-bg-zen-success-soft");
    expect(card("cut").querySelector("svg")).not.toBeNull();
    expect(card("bend")).toHaveClass("zen-border-zen-primary", "zen-bg-zen-primary-soft");
    expect(card("drill")).toHaveClass("zen-border-zen-error");
    expect(card("drill").querySelector("svg")).not.toBeNull();
    expect(card("deburr")).toHaveClass("zen-border-dashed", "zen-bg-zen-muted");
    expect(card("weld")).toHaveClass("zen-bg-zen-background");
    expect(card("weld").querySelector("svg")).toBeNull();
    expect(card("bend")).toHaveAccessibleName(/^Bend, In progress\./);
  });

  it("select a step: pressed, a ring, its panel; again to deselect; (select) reports both", async () => {
    const got: (string | undefined)[] = [];
    await render(`<zen-routing-graph [steps]="steps" [links]="links" (select)="got.push($event)" />`, {
      imports,
      componentProperties: { steps, links, got },
    });
    await realUser.click(card("weld"));
    await expect.poll(() => card("weld").getAttribute("aria-pressed")).toBe("true");
    expect(card("weld")).toHaveClass("zen-ring-2", "zen-ring-zen-foreground");
    const panel = screen.getByRole("region", { name: "Weld" });
    expect(panel.textContent).toContain("Bend");
    expect(panel.textContent).toContain("Deburr");
    expect(panel.textContent).toContain("Pack");
    // Read-only: no remove buttons, no picker.
    expect(panel.querySelectorAll("button")).toHaveLength(0);
    expect(panel.querySelector("select")).toBeNull();
    await realUser.click(card("weld"));
    await expect.poll(() => screen.queryByRole("region")).toBeNull();
    expect(got).toEqual(["weld", undefined]);
  });

  it("Tab to a step and Enter selects it", async () => {
    await render(`<zen-routing-graph [steps]="steps" [links]="links" />`, { imports, componentProperties: { steps, links } });
    await realUser.tab();
    expect(card("cut")).toHaveFocus();
    await realUser.keyboard("{Enter}");
    await expect.poll(() => card("cut").getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("region", { name: "Laser cut" }).textContent).toContain("A starting step");
  });

  it("editable: the picker never offers a step that would close a loop; add and remove emit", async () => {
    const got: RoutingLink[][] = [];
    await render(`<zen-routing-graph [steps]="steps" [links]="links" (linksChange)="got.push($event)" />`, {
      imports,
      componentProperties: { steps, links, got },
    });
    await realUser.click(card("deburr"));
    const select = await screen.findByRole("combobox", { name: "Add a step this runs after" });
    const offered = [...select.querySelectorAll("option")].map((o) => o.value);
    // Itself, what comes after it (weld, pack) and drill (already linked) are refused.
    expect(offered).toEqual(["", "cut", "bend"]);
    const add = screen.getByRole("button", { name: "Add" });
    expect(add).toBeDisabled();
    await realUser.selectOptions(select, "bend");
    await expect.poll(() => add.hasAttribute("disabled")).toBe(false);
    await realUser.click(add);
    expect(got.at(-1)).toEqual([...links, { from: "bend", to: "deburr" }]);
    await expect.poll(() => (select as HTMLSelectElement).value).toBe("");

    await realUser.click(screen.getByRole("button", { name: "Remove: Deburr runs after Drill" }));
    expect(got.at(-1)).toEqual(links.filter((l) => !(l.from === "drill" && l.to === "deburr")));
  });

  it("no links: the chain is implicit, dashed, and the first edit writes it out", async () => {
    const got: RoutingLink[][] = [];
    const four = steps.slice(0, 4);
    await render(`<zen-routing-graph [steps]="steps" [links]="[]" (linksChange)="got.push($event)" />`, {
      imports,
      componentProperties: { steps: four, got },
    });
    expect(screen.getByText(/No links yet/)).toBeInTheDocument();
    expect(columnsOf()).toEqual([["cut"], ["bend"], ["drill"], ["deburr"]]);
    await expect.poll(() => paths().length).toBe(3);
    expect(paths().every((p) => p.getAttribute("stroke-dasharray") === "5 4")).toBe(true);
    await realUser.click(card("deburr"));
    await realUser.selectOptions(await screen.findByRole("combobox"), "cut");
    await realUser.click(screen.getByRole("button", { name: "Add" }));
    expect(got).toEqual([
      [
        { from: "cut", to: "bend" },
        { from: "bend", to: "drill" },
        { from: "drill", to: "deburr" },
        { from: "cut", to: "deburr" },
      ],
    ]);
  });

  it("arrows: each line ends 6px short of the card it points at, with a marker", async () => {
    await render(`<zen-routing-graph [steps]="steps" [links]="links" />`, { imports, componentProperties: { steps, links } });
    await expect.poll(() => paths().length).toBe(6);
    const canvas = screen.getByRole("group").getBoundingClientRect();
    const cut = card("cut").getBoundingClientRect();
    const bend = card("bend").getBoundingClientRect();
    const d = paths()[0].getAttribute("d")!.split(" ");
    expect(Number(d[1])).toBeCloseTo(cut.right - canvas.left, 1);
    expect(Number(d[8])).toBeCloseTo(bend.left - 6 - canvas.left, 1);
    const marker = document.querySelector("marker")!;
    expect(paths()[0].getAttribute("marker-end")).toBe(`url(#${marker.id})`);
  });

  it("no link skips a column: no headroom", async () => {
    const chain = links.filter((l) => l.from !== "bend");
    await render(`<zen-routing-graph [steps]="steps" [links]="links" />`, { imports, componentProperties: { steps, links: chain } });
    expect(screen.getByRole("group")).not.toHaveClass("zen-pt-10");
    await expect.poll(() => paths().length).toBe(5);
    expect(paths().some((p) => p.getAttribute("d")!.includes(" L "))).toBe(false);
  });

  it("a link skipping a column goes over the top, with headroom", async () => {
    const skip = [...links, { from: "cut", to: "weld" }];
    await render(`<zen-routing-graph [steps]="steps" [links]="links" />`, { imports, componentProperties: { steps, links: skip } });
    expect(screen.getByRole("group")).toHaveClass("zen-pt-10");
    await expect.poll(() => paths().length).toBe(7);
    // bend > weld and cut > weld both skip a column: one lane each, 6px apart.
    const over = paths().filter((p) => p.getAttribute("d")!.includes(" L "));
    // M x1 y1 C x1+r y1 x1+r y x1+2r y L …
    expect(over.map((p) => Number(p.getAttribute("d")!.split(" ")[7]))).toEqual([6, 12]);
    const d = over[0].getAttribute("d")!.split(" ").map(Number);
    expect(d[4] - d[1]).toBe(18); // r = 18 in LTR
  });

  it("RTL: steps run right to left, lines leave from the left side, lanes bend the other way", async () => {
    const skip = [...links, { from: "cut", to: "weld" }];
    await render(`<div dir="rtl"><zen-routing-graph [steps]="steps" [links]="links" /></div>`, {
      imports,
      componentProperties: { steps, links: skip },
    });
    await expect.poll(() => paths().length).toBe(7);
    const canvas = screen.getByRole("group").getBoundingClientRect();
    const cut = card("cut").getBoundingClientRect();
    const bend = card("bend").getBoundingClientRect();
    expect(cut.left).toBeGreaterThan(bend.left);
    const d = paths()[0].getAttribute("d")!.split(" ").map(Number);
    expect(d[1]).toBeCloseTo(cut.left - canvas.left, 1);
    expect(d[8]).toBeCloseTo(bend.right + 6 - canvas.left, 1);
    const over = paths().filter((p) => p.getAttribute("d")!.includes(" L "));
    const o = over[0].getAttribute("d")!.split(" ").map(Number);
    expect(o[4] - o[1]).toBe(-18);
  });
});
