import { signal } from "@angular/core";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { Splitter, SplitterHandle, SplitterPanel } from "./splitter";

const imports = [Splitter, SplitterPanel, SplitterHandle];
/** A 400×200 box, so one pixel is a quarter of a percent. */
const BOX = `style="display: block; width: 400px; height: 200px"`;
const two = (attrs = "", p1 = `[min]="20"`, p2 = `[min]="30"`, handle = "") => `
  <div ${BOX}>
    <zen-splitter ${attrs}>
      <zen-splitter-panel ${p1}>Left</zen-splitter-panel>
      <zen-splitter-handle ${handle} />
      <zen-splitter-panel ${p2}>Right</zen-splitter-panel>
    </zen-splitter>
  </div>`;
const panels = (c: HTMLElement) => [...c.querySelectorAll<HTMLElement>("zen-splitter-panel")];
const widths = (c: HTMLElement) => panels(c).map((p) => Math.round(p.getBoundingClientRect().width));
const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
const pointer = (el: Element, type: string, x: number, y = 100) =>
  el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 7, button: 0 }));

describe("Splitter", () => {
  it("a WAI-ARIA separator: value is the PRECEDING panel's percent, min/max its real clamps, controls it", async () => {
    const { container } = await render(two(`[defaultSizes]="[30, 70]"`), { imports });
    const sep = screen.getByRole("separator", { name: "Resize panels" });
    expect(sep).toHaveAttribute("tabindex", "0");
    expect(sep).toHaveAttribute("aria-orientation", "vertical");
    expect(sep).toHaveAttribute("aria-valuenow", "30");
    expect(sep).toHaveAttribute("aria-valuemin", "20");
    // The right panel's min of 30 caps the left at 70.
    expect(sep).toHaveAttribute("aria-valuemax", "70");
    expect(sep.getAttribute("aria-controls")).toBe(panels(container)[0].id);
    expect(panels(container)[0].id).toBeTruthy();
    expect(widths(container)).toEqual([120, 280]);
    expect(container.querySelector("zen-splitter")).toHaveAttribute("data-orientation", "horizontal");
  });

  it("no sizes: an even split", async () => {
    const { container } = await render(two(), { imports });
    expect(widths(container)).toEqual([200, 200]);
  });

  it("keys: Arrow 1%, Shift+Arrow 10%, Home/End land on the announced bounds; each commits once", async () => {
    const commit = vi.fn();
    await render(two(`[defaultSizes]="[50, 50]" (sizesCommit)="commit($event)"`), {
      imports,
      componentProperties: { commit },
    });
    const sep = screen.getByRole("separator");
    sep.focus();
    await realUser.keyboard("{ArrowRight}");
    await vi.waitFor(() => expect(sep).toHaveAttribute("aria-valuenow", "51"));
    expect(commit).toHaveBeenLastCalledWith([51, 49]);
    await realUser.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    await vi.waitFor(() => expect(sep).toHaveAttribute("aria-valuenow", "41"));
    await realUser.keyboard("{Home}");
    await vi.waitFor(() => expect(sep).toHaveAttribute("aria-valuenow", "20"));
    await realUser.keyboard("{End}");
    await vi.waitFor(() => expect(sep).toHaveAttribute("aria-valuenow", "70"));
    expect(commit).toHaveBeenCalledTimes(4);
  });

  it("vertical: the arrows follow the axis (Up/Down), and the separator is horizontal", async () => {
    const { container } = await render(two(`orientation="vertical" [defaultSizes]="[40, 60]"`, "", ""), { imports });
    const sep = screen.getByRole("separator");
    expect(sep).toHaveAttribute("aria-orientation", "horizontal");
    sep.focus();
    await realUser.keyboard("{ArrowRight}");
    expect(sep).toHaveAttribute("aria-valuenow", "40");
    await realUser.keyboard("{ArrowDown}");
    await vi.waitFor(() => expect(sep).toHaveAttribute("aria-valuenow", "41"));
    const h = panels(container).map((p) => p.getBoundingClientRect().height);
    expect(Math.round(h[0])).toBe(82);
  });

  it("pointer drag: exact pixel deltas, batched to one frame per burst, committed once on release", async () => {
    const changed = vi.fn();
    const commit = vi.fn();
    const { container } = await render(
      two(`[defaultSizes]="[30, 70]" (sizesChange)="changed($event)" (sizesCommit)="commit($event)"`),
      { imports, componentProperties: { changed, commit } },
    );
    const sep = screen.getByRole("separator");
    const x0 = sep.getBoundingClientRect().left + 6;
    pointer(sep, "pointerdown", x0);
    expect(document.activeElement).toBe(sep);
    await vi.waitFor(() => expect(container.querySelector("zen-splitter")).toHaveAttribute("data-dragging"));
    // The resize cursor is held across the whole splitter while the drag is live.
    expect(getComputedStyle(container.querySelector("zen-splitter")!).cursor).toBe("col-resize");
    // Three moves inside one frame: one layout write.
    pointer(sep, "pointermove", x0 + 10);
    pointer(sep, "pointermove", x0 + 20);
    pointer(sep, "pointermove", x0 + 40);
    expect(changed).not.toHaveBeenCalled();
    await frame();
    await vi.waitFor(() => expect(changed).toHaveBeenCalledTimes(1));
    expect(changed).toHaveBeenLastCalledWith([40, 60]);
    await vi.waitFor(() => expect(widths(container)).toEqual([160, 240]));
    pointer(sep, "pointerup", x0 + 40);
    expect(commit).toHaveBeenCalledTimes(1);
    expect(commit).toHaveBeenLastCalledWith([40, 60]);
    await vi.waitFor(() => expect(container.querySelector("zen-splitter")).not.toHaveAttribute("data-dragging"));
  });

  it("a drag clamps at min, and a collapsible panel snaps shut past it, then reopens to at least min", async () => {
    const { container } = await render(two(`[defaultSizes]="[30, 70]"`, `[min]="20" collapsible`), { imports });
    const sep = screen.getByRole("separator");
    const x0 = sep.getBoundingClientRect().left + 6;
    pointer(sep, "pointerdown", x0);
    pointer(sep, "pointermove", x0 - 110);
    pointer(sep, "pointerup", x0 - 110);
    await vi.waitFor(() => expect(sep).toHaveAttribute("aria-valuenow", "0"));
    expect(panels(container)[0]).toHaveAttribute("data-state", "collapsed");
    const x1 = sep.getBoundingClientRect().left + 6;
    pointer(sep, "pointerdown", x1);
    pointer(sep, "pointermove", x1 + 8);
    pointer(sep, "pointerup", x1 + 8);
    await vi.waitFor(() => expect(sep).toHaveAttribute("aria-valuenow", "20"));
    expect(panels(container)[0]).toHaveAttribute("data-state", "expanded");
  });

  it("RTL: the horizontal axis mirrors — dragging left grows the preceding (right-hand) panel", async () => {
    await render(`<div dir="rtl">${two(`[defaultSizes]="[30, 70]"`)}</div>`, { imports });
    const sep = screen.getByRole("separator");
    const x0 = sep.getBoundingClientRect().left + 6;
    pointer(sep, "pointerdown", x0);
    pointer(sep, "pointermove", x0 - 40);
    pointer(sep, "pointerup", x0 - 40);
    await vi.waitFor(() => expect(sep).toHaveAttribute("aria-valuenow", "40"));
    sep.focus();
    await realUser.keyboard("{ArrowLeft}");
    await vi.waitFor(() => expect(sep).toHaveAttribute("aria-valuenow", "41"));
  });

  it("three panels: a handle moves only its two neighbours", async () => {
    const { container } = await render(
      `<div ${BOX}><zen-splitter [defaultSizes]="[25, 50, 25]">
        <zen-splitter-panel [min]="15">A</zen-splitter-panel><zen-splitter-handle />
        <zen-splitter-panel [min]="20">B</zen-splitter-panel><zen-splitter-handle label="Second" />
        <zen-splitter-panel [min]="15">C</zen-splitter-panel></zen-splitter></div>`,
      { imports },
    );
    const second = screen.getByRole("separator", { name: "Second" });
    expect(second).toHaveAttribute("aria-valuenow", "50");
    expect(second.getAttribute("aria-controls")).toBe(panels(container)[1].id);
    second.focus();
    await realUser.keyboard("{Shift>}{ArrowRight}{/Shift}");
    await vi.waitFor(() => expect(widths(container)).toEqual([100, 240, 60]));
  });

  it("[(sizes)] is controlled: the caller's array is drawn, and a key writes it back", async () => {
    const sizes = signal([60, 40]);
    const { container } = await render(two(`[(sizes)]="sizes"`), { imports, componentProperties: { sizes } });
    expect(widths(container)).toEqual([240, 160]);
    screen.getByRole("separator").focus();
    await realUser.keyboard("{ArrowLeft}");
    await vi.waitFor(() => expect(sizes()).toEqual([59, 41]));
  });

  it("disabled: out of the tab order, aria-disabled, keys and pointer do nothing", async () => {
    const changed = vi.fn();
    const { container } = await render(two(`disabled [defaultSizes]="[40, 60]" (sizesChange)="changed($event)"`), {
      imports,
      componentProperties: { changed },
    });
    const sep = screen.getByRole("separator");
    expect(sep).toHaveAttribute("tabindex", "-1");
    expect(sep).toHaveAttribute("aria-disabled", "true");
    sep.focus();
    await realUser.keyboard("{ArrowRight}");
    const x0 = sep.getBoundingClientRect().left + 6;
    pointer(sep, "pointerdown", x0);
    pointer(sep, "pointermove", x0 + 40);
    pointer(sep, "pointerup", x0 + 40);
    await frame();
    expect(changed).not.toHaveBeenCalled();
    expect(widths(container)).toEqual([160, 240]);
  });

  it("the hit area is 12px and the drawn line 1px, centred on the boundary", async () => {
    const { container } = await render(two(`[defaultSizes]="[30, 70]"`), { imports });
    const sep = screen.getByRole("separator");
    const line = sep.querySelector("span")!;
    const s = sep.getBoundingClientRect();
    const l = line.getBoundingClientRect();
    const boundary = panels(container)[1].getBoundingClientRect().left;
    expect(s.width).toBe(12);
    expect(l.width).toBe(1);
    expect(s.left + s.width / 2).toBe(boundary);
    expect(getComputedStyle(sep).cursor).toBe("col-resize");
  });
});
