import { signal } from "@angular/core";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import type { MediaRange } from "@algorisys/zen-ui-core/media";
import { MediaTimeline } from "./media-timeline";

const imports = [MediaTimeline];
/** A 600px track (border included in its rect) over 120 s: 5 px per second. */
const BOX = `style="display: block; width: 600px"`;
const pointer = (el: Element, type: string, x: number) =>
  el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: 10, pointerId: 3, button: 0 }));
const trackOf = (c: HTMLElement) => c.querySelector<HTMLElement>("[role=group]")!;
const xAt = (track: HTMLElement, seconds: number, duration = 120) => {
  const r = track.getBoundingClientRect();
  return r.left + (seconds / duration) * r.width;
};
const two = (): MediaRange[] => [
  { start: 8, end: 22 },
  { start: 40, end: 65 },
];

describe("MediaTimeline", () => {
  it("a named group of range-edge sliders; partition bars are not sliders", async () => {
    const { container } = await render(`<div ${BOX}><zen-media-timeline [duration]="120" [ranges]="ranges" [activeIndex]="0" /></div>`, {
      imports,
      componentProperties: { ranges: two() },
    });
    expect(screen.getByRole("group", { name: "Media timeline" })).toHaveAttribute("dir", "ltr");
    const sliders = screen.getAllByRole("slider");
    expect(sliders.map((s) => s.getAttribute("aria-label"))).toEqual(["Range 1 start", "Range 1 end", "Range 2 start", "Range 2 end"]);
    expect(sliders[0]).toHaveAttribute("aria-valuenow", "8");
    expect(sliders[0]).toHaveAttribute("aria-valuemin", "0");
    expect(sliders[0]).toHaveAttribute("aria-valuemax", "120");
    expect(sliders[0]).toHaveAttribute("aria-valuetext", "00:00:08.00");
    expect(sliders[0]).toHaveAttribute("tabindex", "0");
    const bar = sliders[0].parentElement!;
    expect(bar).not.toHaveAttribute("role");
    expect(bar).not.toHaveAttribute("tabindex");
    // Geometry: left/width in percent of the duration; the active range takes the heavier ring.
    expect(parseFloat(bar.style.left)).toBeCloseTo((8 / 120) * 100, 3);
    expect(parseFloat(bar.style.width)).toBeCloseTo((14 / 120) * 100, 3);
    expect(bar).toHaveClass("zen-ring-2");
    expect(sliders[2].parentElement).toHaveClass("zen-ring-1");
    expect(trackOf(container)).toHaveClass("zen-h-14");
  });

  it("keys: an arrow nudges by minRangeDuration, Shift by 1 s, clamped by the neighbour", async () => {
    const change = vi.fn();
    await render(`<zen-media-timeline [duration]="120" [ranges]="ranges" (rangesChange)="change($event)" />`, {
      imports,
      componentProperties: { ranges: [{ start: 8, end: 22 }, { start: 22.5, end: 30 }], change },
    });
    const end1 = screen.getByRole("slider", { name: "Range 1 end" });
    end1.focus();
    await realUser.keyboard("{ArrowLeft}");
    expect(change).toHaveBeenLastCalledWith([{ start: 8, end: 21.9 }, { start: 22.5, end: 30 }]);
    await realUser.keyboard("{Shift>}{ArrowRight}{/Shift}");
    // 23 is past the neighbour's start less the 0.1 minimum: clamped to 22.4.
    expect(change.mock.lastCall![0][0].end).toBeCloseTo(22.4);
    expect(change).toHaveBeenCalledTimes(2);
  });

  it("two arrows before a render: the second nudges from the first, as React's demo (9.1)", async () => {
    const ranges = signal<MediaRange[]>([{ start: 8, end: 22 }]);
    const keys = (el: Element, ...ks: [string, boolean][]) =>
      ks.forEach(([key, shiftKey]) => el.dispatchEvent(new KeyboardEvent("keydown", { key, shiftKey, bubbles: true, cancelable: true })));
    await render(`<zen-media-timeline [duration]="120" [ranges]="ranges()" (rangesChange)="ranges.set($event)" />`, {
      imports,
      componentProperties: { ranges },
    });
    const start = screen.getByRole("slider", { name: "Range 1 start" });
    keys(start, ["ArrowRight", false], ["ArrowRight", true]);
    await vi.waitFor(() => expect(start).toHaveAttribute("aria-valuenow", "9.1"));
  });

  it("a caller that rejects a key edit: the next press starts from the input again", async () => {
    const keys = (el: Element, key: string) => el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    const seen = vi.fn();
    await render(`<zen-media-timeline [duration]="120" [ranges]="fixed" (rangesChange)="seen($event)" />`, {
      imports,
      componentProperties: { fixed: [{ start: 8, end: 22 }], seen },
    });
    const s2 = screen.getByRole("slider", { name: "Range 1 start" });
    keys(s2, "ArrowRight");
    await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 50)));
    keys(s2, "ArrowRight");
    expect(seen.mock.calls.map((c) => c[0][0].start)).toEqual([8.1, 8.1]);
  });

  it("drag a handle: rangesInput per move, seek under the edge, one commit on release, and the release does not seek", async () => {
    const input = vi.fn();
    const change = vi.fn();
    const commit = vi.fn();
    const seek = vi.fn();
    const active = vi.fn();
    const { container } = await render(
      `<div ${BOX}><zen-media-timeline [duration]="120" [ranges]="ranges" (rangesInput)="input($event)" (rangesChange)="change($event)"
        (rangesCommit)="commit($event)" (seek)="seek($event)" (activeIndexChange)="active($event)" /></div>`,
      { imports, componentProperties: { ranges: two(), input, change, commit, seek, active } },
    );
    const track = trackOf(container);
    const start2 = screen.getByRole("slider", { name: "Range 2 start" });
    pointer(start2, "pointerdown", xAt(track, 40));
    expect(active).toHaveBeenCalledWith(1);
    pointer(track, "pointermove", xAt(track, 30));
    pointer(track, "pointermove", xAt(track, 10)); // past range 1's end: clamped to 22.1
    expect(input).toHaveBeenCalledTimes(2);
    expect(change).not.toHaveBeenCalled();
    expect(input.mock.calls[0][0][1].start).toBeCloseTo(30);
    expect(input.mock.lastCall![0][1].start).toBeCloseTo(22.1);
    expect(seek.mock.lastCall![0]).toBeCloseTo(22.1);
    // The drag badge says where the edge is and how long the range now is.
    await vi.waitFor(() => expect(track.textContent).toContain("00:00:22.10 · 42.9s"));
    pointer(track, "pointerup", xAt(track, 10));
    expect(commit).toHaveBeenCalledTimes(1);
    expect(commit.mock.calls[0][0][1].start).toBeCloseTo(22.1);
    seek.mockClear();
    track.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: xAt(track, 10) }));
    expect(seek).not.toHaveBeenCalled();
    // …but the NEXT click seeks.
    pointer(track, "pointerdown", xAt(track, 100));
    track.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: xAt(track, 100) }));
    expect(seek.mock.lastCall![0]).toBeCloseTo(100);
  });

  it("without (rangesInput), a drag's moves go to (rangesChange) — React's onRangesInput ?? onRangesChange", async () => {
    const change = vi.fn();
    const { container } = await render(
      `<div ${BOX}><zen-media-timeline [duration]="120" [ranges]="ranges" (rangesChange)="change($event)" /></div>`,
      { imports, componentProperties: { ranges: two(), change } },
    );
    const track = trackOf(container);
    pointer(screen.getByRole("slider", { name: "Range 1 end" }), "pointerdown", xAt(track, 22));
    pointer(track, "pointermove", xAt(track, 30));
    expect(change.mock.lastCall![0][0].end).toBeCloseTo(30);
  });

  it("click seeks; double-click hands the app a time; hover shows the time", async () => {
    const seek = vi.fn();
    const dbl = vi.fn();
    const { container } = await render(
      `<div ${BOX}><zen-media-timeline [duration]="120" [ranges]="[]" (seek)="seek($event)" (trackDblClick)="dbl($event)" /></div>`,
      { imports, componentProperties: { seek, dbl } },
    );
    const track = trackOf(container);
    track.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: xAt(track, 60) }));
    expect(seek.mock.lastCall![0]).toBeCloseTo(60);
    track.dispatchEvent(new MouseEvent("dblclick", { bubbles: true, clientX: xAt(track, 30) }));
    expect(dbl.mock.lastCall![0]).toBeCloseTo(30);
    pointer(track, "pointermove", xAt(track, 90));
    await vi.waitFor(() => expect(track.textContent).toContain("00:01:30.00"));
    track.dispatchEvent(new PointerEvent("pointerleave"));
    await vi.waitFor(() => expect(track.textContent).not.toContain("00:01:30.00"));
  });

  it("the remove button exists only with (rangeRemove), only on the active range, and its click neither selects nor seeks", async () => {
    const remove = vi.fn();
    const seek = vi.fn();
    const active = vi.fn();
    await render(`<zen-media-timeline [duration]="120" [ranges]="ranges" [activeIndex]="1" (rangeRemove)="remove($event)" (seek)="seek($event)" (activeIndexChange)="active($event)" />`, {
      imports,
      componentProperties: { ranges: two(), remove, seek, active },
    });
    expect(screen.queryByRole("button", { name: "Remove range 1" })).toBeNull();
    await realUser.click(screen.getByRole("button", { name: "Remove range 2" }));
    expect(remove).toHaveBeenCalledWith(1);
    expect(seek).not.toHaveBeenCalled();
    expect(active).not.toHaveBeenCalled();
  });

  it("no (rangeRemove): no remove button", async () => {
    await render(`<zen-media-timeline [duration]="120" [ranges]="ranges" [activeIndex]="0" />`, {
      imports,
      componentProperties: { ranges: two() },
    });
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("independent: bars are sliders that move by keys and drags, edges only trim, an empty-track click deselects", async () => {
    const change = vi.fn();
    const input = vi.fn();
    const active = vi.fn();
    const seek = vi.fn();
    const { container } = await render(
      `<div ${BOX}><zen-media-timeline [duration]="30" rangeMode="independent" [ranges]="ranges" [activeIndex]="0"
        (rangesChange)="change($event)" (rangesInput)="input($event)" (activeIndexChange)="active($event)" (seek)="seek($event)" [minRangeDuration]="0.5" /></div>`,
      { imports, componentProperties: { ranges: [{ start: 2, end: 14 }, { start: 10, end: 22 }], change, input, active, seek } },
    );
    const track = trackOf(container);
    expect(track).toHaveClass("zen-h-10");
    const bar = screen.getByRole("slider", { name: "Range 1 position" });
    expect(bar).toHaveAttribute("aria-valuemax", "18");
    expect(bar).toHaveAttribute("aria-valuenow", "2");
    expect(bar.style.minWidth).toBe("4px");
    bar.focus();
    await realUser.keyboard("{ArrowRight}");
    expect(change).toHaveBeenLastCalledWith([{ start: 2.5, end: 14.5 }, { start: 10, end: 22 }]);
    // An edge's arrow trims and only trims: it must not reach the bar's own key handler.
    change.mockClear();
    screen.getByRole("slider", { name: "Range 1 end" }).focus();
    await realUser.keyboard("{ArrowLeft}");
    expect(change).toHaveBeenCalledTimes(1);
    expect(change).toHaveBeenLastCalledWith([{ start: 2, end: 13.5 }, { start: 10, end: 22 }]);
    // Body drag keeps the grab point: grabbed at 5 s (3 s into the bar), released at 15 s -> start 12.
    pointer(bar, "pointerdown", xAt(track, 5, 30));
    pointer(track, "pointermove", xAt(track, 15, 30));
    expect(input.mock.lastCall![0][0].start).toBeCloseTo(12);
    expect(input.mock.lastCall![0][0].end).toBeCloseTo(24);
    pointer(track, "pointerup", xAt(track, 15, 30));
    // Ranges overlap freely in this mode, and an empty-track click deselects AND seeks.
    active.mockClear();
    pointer(track, "pointerdown", xAt(track, 28, 30));
    track.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: xAt(track, 28, 30) }));
    expect(active).toHaveBeenCalledWith(-1);
    expect(seek.mock.lastCall![0]).toBeCloseTo(28);
  });

  it("rangeClass wins over rangeColor; rangeColor paints fill, inset ring and handles; rangeLabel as a function or a template", async () => {
    const { container } = await render(
      `<zen-media-timeline [duration]="30" rangeMode="independent" [ranges]="ranges" [activeIndex]="0" [rangeColor]="color" [rangeClass]="klass" [rangeLabel]="label" />
       <zen-media-timeline [duration]="30" [ranges]="ranges" [rangeLabel]="tpl" />
       <ng-template #tpl let-i><b>clip {{ i }}</b></ng-template>`,
      {
        imports,
        componentProperties: {
          ranges: [{ start: 2, end: 14 }, { start: 10, end: 22 }],
          color: () => "rgb(0, 128, 255)",
          klass: (i: number) => (i === 1 ? "zen-ring-2 zen-ring-zen-error" : ""),
          label: (i: number) => ["Title card", "Lower third"][i],
        },
      },
    );
    const [first, second] = [...container.querySelectorAll("zen-media-timeline")];
    const bars = [...first.querySelectorAll<HTMLElement>("[role=slider][aria-label$=position]")];
    expect(bars[0].style.boxShadow).toBe("rgb(0, 128, 255) 0px 0px 0px 2px inset");
    expect(bars[0].style.background).toContain("color-mix");
    expect(bars[0].querySelector<HTMLElement>("[aria-label='Range 1 start']")!.style.background).toBe("rgb(0, 128, 255)");
    expect(bars[1]).toHaveClass("zen-ring-zen-error");
    expect(bars[1].style.boxShadow).toBe("");
    expect(bars[1].style.background).toBe("");
    expect(first.textContent).toContain("Title card");
    expect(first.textContent).toContain("Lower third");
    expect(second.querySelectorAll("b")).toHaveLength(2);
    expect(second.textContent).toContain("clip 1");
  });

  it("thumbnails, playhead and zoom", async () => {
    const { container } = await render(
      `<div ${BOX}><zen-media-timeline class="zen-mt-2" [duration]="60" [ranges]="[]" [thumbnails]="['a.png', 'b.png', 'c.png', 'd.png']" [currentTime]="15" [zoom]="2" /></div>`,
      { imports },
    );
    const imgs = container.querySelectorAll("img");
    expect(imgs).toHaveLength(4);
    expect(imgs[0].style.width).toBe("25%");
    expect(imgs[0].parentElement).toHaveAttribute("aria-hidden", "true");
    const head = container.querySelector<HTMLElement>(".zen-w-px")!;
    expect(head.style.left).toBe("25%");
    expect(Math.round(trackOf(container).getBoundingClientRect().width)).toBe(1200);
    expect(container.querySelector("zen-media-timeline")).toHaveClass("zen-flex", "zen-mt-2");
  });
});
