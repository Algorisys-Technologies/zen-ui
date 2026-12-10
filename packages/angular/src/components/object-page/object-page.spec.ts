import { ChangeDetectionStrategy, Component, TemplateRef, computed, signal, viewChild } from "@angular/core";
import { render, screen, waitFor, within } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { ObjectPageLayout, type ObjectPageSection } from "./object-page";

const settle = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

const body = (n: number, label: string) =>
  Array.from({ length: n }, (_, i) => `${label} line ${i + 1}`).join(" · ");

/** Five sections of uneven height; contents are strings (a ReactNode may be text). */
const sections = (p = ""): ObjectPageSection[] => [
  { id: `${p}general`, title: "General", content: body(40, "General") },
  { id: `${p}items`, title: "Items", content: body(60, "Items") },
  { id: `${p}delivery`, title: "Delivery", content: body(30, "Delivery") },
  {
    id: `${p}partners`,
    title: "Partners",
    subSections: [
      { id: `${p}partners-sold`, title: "Sold-to", content: "Nordwind" },
      { id: `${p}partners-ship`, title: "Ship-to", content: "Oslo" },
    ],
  },
  { id: `${p}billing`, title: "Billing", content: "Net 30" },
];

const frame = (attrs = "", inner = "") => `
  <div style="height: 420px; width: 360px">
    <zen-object-page-layout data-testid="op" title="SO-4711" [sections]="sections" (selectedSectionChange)="log.push($event)" ${attrs}>${inner}</zen-object-page-layout>
  </div>`;

async function mount(attrs = "", inner = "", props: Record<string, unknown> = {}) {
  const log: string[] = [];
  const r = await render(frame(attrs, inner), {
    imports: [ObjectPageLayout],
    componentProperties: { sections: sections(), log, ...props },
  });
  await settle();
  r.detectChanges();
  await settle();
  return { log, ...r };
}

const nav = () => screen.getByRole("navigation", { name: "Object page sections" });
const anchor = (name: string) => within(nav()).getByRole("button", { name });
const current = () => within(nav()).getAllByRole("button").find((b) => b.getAttribute("aria-current") === "true")?.textContent?.trim();
const scroller = () => nav().parentElement!;
const section = (id: string) => document.getElementById(id)!;

/** The gap between a section's top and the bar's bottom, in px. */
const offBar = (id: string) => Math.abs(section(id).getBoundingClientRect().top - nav().getBoundingClientRect().bottom);

/**
 * Waits for a (smooth) scroll to ARRIVE at `id`, then to stop moving.
 *
 * Waiting for "two samples 50 ms apart agree" alone was a race: on a loaded
 * machine the smooth scroll had not started by the second sample, so 0 === 0
 * read as settled and the assertions ran against the page before the scroll.
 * The arrival is the condition; the quiet after it (scroll position unchanged
 * across consecutive frames, then the spy's mute released — on arrival, see
 * core's scroll-settle.ts) is what makes the reported section final.
 */
async function scrollSettled(id: string) {
  await vi.waitFor(() => expect(offBar(id)).toBeLessThanOrEqual(1), { timeout: 5000 });
  let last = -1;
  for (let i = 0; i < 60; i++) {
    await settle();
    const top = scroller().scrollTop;
    if (top === last) break;
    last = top;
  }
  // Room for the spy's re-read after the mute releases (an observer callback,
  // a frame or two); a slow machine only lengthens it.
  await new Promise((r) => setTimeout(r, 200));
  await settle();
}

describe("ObjectPageLayout", () => {
  it("title bar, scroller, a sticky nav of section anchors, and labelled sections", async () => {
    await mount("", `<span data-testid="status">Open</span>`);
    const op = screen.getByTestId("op");
    expect(op).toHaveClass("zen-flex", "zen-h-full", "zen-flex-col", "zen-overflow-hidden");
    expect(op).not.toHaveAttribute("title");
    expect(screen.getByRole("heading", { level: 2, name: "SO-4711" })).toBeInTheDocument();
    // Trailing content sits in the title bar, outside the scroller.
    expect(scroller().contains(screen.getByTestId("status"))).toBe(false);
    expect(within(nav()).getAllByRole("button").map((b) => b.textContent!.trim())).toEqual(["General", "Items", "Delivery", "Partners", "Billing"]);
    expect(current()).toBe("General");
    expect(getComputedStyle(nav()).position).toBe("sticky");
    expect(screen.getByRole("region", { name: "General" })).toBe(section("general"));
    expect(screen.getByRole("heading", { level: 3, name: "Partners" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 4, name: "Sold-to" })).toBeInTheDocument();
    expect(section("partners-sold")).toHaveAttribute("aria-labelledby", "partners-sold-title");
  });

  it("clicking an anchor scrolls that section to just under the bar and reports it once", async () => {
    const { log } = await mount();
    await realUser.click(anchor("Delivery"));
    await scrollSettled("delivery");
    expect(current()).toBe("Delivery");
    expect(offBar("delivery")).toBeLessThanOrEqual(1);
    // The bar stuck to the top of the scroller.
    expect(Math.abs(nav().getBoundingClientRect().top - scroller().getBoundingClientRect().top)).toBeLessThanOrEqual(1);
    expect(log).toEqual(["delivery"]);
  });

  it("scrolling by hand moves the current anchor (scroll-spy) and reports it", async () => {
    const { log } = await mount();
    const s = scroller();
    const target = section("items").offsetTop - nav().offsetHeight + 5;
    s.scrollTop = target;
    await waitFor(() => expect(current()).toBe("Items"), { timeout: 3000 });
    expect(log.at(-1)).toBe("items");
    s.scrollTop = 0;
    await waitFor(() => expect(current()).toBe("General"), { timeout: 3000 });
  });

  it("the last section is reachable: at max scroll it is current", async () => {
    await mount();
    const s = scroller();
    s.scrollTop = s.scrollHeight;
    await waitFor(() => expect(current()).toBe("Billing"), { timeout: 3000 });
    await realUser.click(anchor("Billing"));
    await scrollSettled("billing");
    expect(offBar("billing")).toBeLessThanOrEqual(1);
  });

  it("the bar is one tab stop with arrows, Home/End; Enter navigates", async () => {
    await mount();
    const buttons = within(nav()).getAllByRole("button");
    expect(buttons.map((b) => b.tabIndex)).toEqual([0, -1, -1, -1, -1]);
    buttons[0]!.focus();
    await realUser.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(anchor("Items"));
    await realUser.keyboard("{End}");
    expect(document.activeElement).toBe(anchor("Billing"));
    await realUser.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(anchor("General"));
    await realUser.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(anchor("Billing"));
    await realUser.keyboard("{Home}{ArrowRight}{ArrowRight}");
    expect(document.activeElement).toBe(anchor("Delivery"));
    expect(current()).toBe("General");
    await realUser.keyboard("{Enter}");
    await scrollSettled("delivery");
    expect(current()).toBe("Delivery");
    expect(within(nav()).getAllByRole("button").filter((b) => b.tabIndex === 0)).toEqual([anchor("Delivery")]);
  });

  it("defaultSelectedSectionId starts scrolled there, without reporting", async () => {
    const { log } = await mount(`defaultSelectedSectionId="delivery"`);
    await scrollSettled("delivery");
    expect(current()).toBe("Delivery");
    expect(offBar("delivery")).toBeLessThanOrEqual(1);
    expect(log).toEqual([]);
  });

  it("controlled selectedSectionId is a command: setting it scrolls there", async () => {
    const sel = signal("general");
    const { log, detectChanges } = await mount(`[selectedSectionId]="sel()"`, "", { sel });
    sel.set("partners");
    detectChanges();
    await scrollSettled("partners");
    expect(current()).toBe("Partners");
    expect(offBar("partners")).toBeLessThanOrEqual(1);
    // The command is not echoed back as a change.
    expect(log.filter((x) => x === "partners")).toEqual([]);
  });

  it("headingLevel=1: title h1, sections h2, sub-sections h3", async () => {
    await mount(`[headingLevel]="1"`);
    expect(screen.getByRole("heading", { level: 1, name: "SO-4711" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Items" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: "Ship-to" })).toBeInTheDocument();
  });

  it("showAnchorBar=false: no nav, sections still labelled regions; anchorBarLabel renames it", async () => {
    await mount(`[showAnchorBar]="false"`);
    expect(screen.queryByRole("navigation")).toBeNull();
    expect(screen.getByRole("region", { name: "Billing" })).toBeInTheDocument();
  });

  it("anchorBarLabel names the landmark", async () => {
    await mount(`anchorBarLabel="Abschnitte"`);
    expect(screen.getByRole("navigation", { name: "Abschnitte" })).toBeInTheDocument();
  });

  it("no title and no trailing content: no title bar", async () => {
    const log: string[] = [];
    await render(`<div style="height: 300px"><zen-object-page-layout data-testid="op" [sections]="sections" /></div>`, {
      imports: [ObjectPageLayout],
      componentProperties: { sections: sections(), log },
    });
    await settle();
    const op = screen.getByTestId("op");
    const shown = [...op.children].filter((c) => getComputedStyle(c).display !== "none");
    expect(shown).toHaveLength(1);
  });

  it("the header slot scrolls away inside the scroller", async () => {
    await mount("", `<div header data-testid="hdr" style="height: 120px">Object header</div>`);
    const hdr = screen.getByTestId("hdr");
    expect(scroller().contains(hdr)).toBe(true);
    expect(hdr.compareDocumentPosition(nav()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("section content may be a template", async () => {
    @Component({
      changeDetection: ChangeDetectionStrategy.OnPush,
      imports: [ObjectPageLayout],
      template: `
        <ng-template #general><button type="button">Edit general</button></ng-template>
        <ng-template #sold><em>Nordwind GmbH</em></ng-template>
        <div style="height: 300px"><zen-object-page-layout title="T" [sections]="secs()" /></div>
      `,
    })
    class Host {
      readonly general = viewChild<TemplateRef<unknown>>("general");
      readonly sold = viewChild<TemplateRef<unknown>>("sold");
      readonly secs = computed<ObjectPageSection[]>(() => [
        { id: "tg", title: "General", content: this.general() },
        { id: "tp", title: "Partners", subSections: [{ id: "tps", title: "Sold-to", content: this.sold()! }] },
      ]);
    }
    await render(Host);
    await settle();
    expect(within(screen.getByRole("region", { name: "General" })).getByRole("button", { name: "Edit general" })).toBeInTheDocument();
    expect(screen.getByText("Nordwind GmbH").tagName).toBe("EM");
  });
});
