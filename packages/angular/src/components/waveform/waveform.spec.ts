import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { waveformPath } from "@algorisys/zen-ui-core/media";
import { Waveform } from "./waveform";

const imports = [Waveform];
const BOX = `style="display: block; width: 600px"`;
const PEAKS = Array.from({ length: 60 }, (_, i) => (i % 10) / 10);
const pointer = (el: Element, type: string, x: number) =>
  el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: 10, pointerId: 4, button: 0 }));
const laneOf = (c: HTMLElement) => c.querySelector<HTMLElement>("[role=group]")!;
const xAt = (lane: HTMLElement, seconds: number, duration: number) => {
  const r = lane.getBoundingClientRect();
  return r.left + (seconds / duration) * r.width;
};

describe("Waveform", () => {
  it("no clip: the whole lane is one envelope over all the peaks", async () => {
    const { container } = await render(`<div ${BOX}><zen-waveform [peaks]="peaks" [duration]="90" [currentTime]="45" /></div>`, {
      imports,
      componentProperties: { peaks: PEAKS },
    });
    const lane = screen.getByRole("group", { name: "Audio waveform" });
    expect(lane).toHaveAttribute("dir", "ltr");
    expect(lane).toHaveClass("zen-h-12");
    const svg = lane.querySelector("svg")!;
    expect(svg.getAttribute("viewBox")).toBe("0 0 60 2");
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg.querySelector("path")!.getAttribute("d")).toBe(waveformPath(PEAKS));
    expect(screen.queryByRole("slider")).toBeNull();
    expect(container.querySelector<HTMLElement>(".zen-w-px")!.style.left).toBe("50%");
  });

  it("clip: three sliders with React's values; the envelope is framed to the trimmed audio", async () => {
    await render(`<div ${BOX}><zen-waveform [peaks]="peaks" [duration]="90" [audioDuration]="30" [clip]="clip" /></div>`, {
      imports,
      componentProperties: { peaks: PEAKS, clip: { offset: 20, start: 2, end: 18 } },
    });
    const body = screen.getByRole("slider", { name: "Clip position" });
    expect(body).toHaveAttribute("aria-valuenow", "20");
    expect(body).toHaveAttribute("aria-valuemin", "0");
    expect(body).toHaveAttribute("aria-valuemax", "74");
    expect(body).toHaveAttribute("aria-valuetext", "00:00:20.00");
    expect(parseFloat(body.style.left)).toBeCloseTo((20 / 90) * 100, 3);
    expect(parseFloat(body.style.width)).toBeCloseTo((16 / 90) * 100, 3);
    expect(body).toHaveClass("zen-ring-1", "zen-cursor-grab");
    const start = screen.getByRole("slider", { name: "Clip trim start" });
    expect(start).toHaveAttribute("aria-valuemin", "0");
    expect(start).toHaveAttribute("aria-valuemax", "17.9");
    expect(start).toHaveAttribute("aria-valuenow", "2");
    const end = screen.getByRole("slider", { name: "Clip trim end" });
    expect(end).toHaveAttribute("aria-valuemin", "2.1");
    expect(end).toHaveAttribute("aria-valuemax", "30");
    // 60 peaks over 30 s of audio: the 2–18 s slice is peaks 4..36.
    expect(body.querySelector("svg")!.getAttribute("viewBox")).toBe("4 0 32 2");
  });

  it("keys: the body moves, each edge trims (and only trims), Shift steps 1 s", async () => {
    const change = vi.fn();
    await render(`<zen-waveform [peaks]="peaks" [duration]="90" [audioDuration]="30" [clip]="clip" (clipChange)="change($event)" />`, {
      imports,
      componentProperties: { peaks: PEAKS, clip: { offset: 20, start: 2, end: 18 }, change },
    });
    screen.getByRole("slider", { name: "Clip position" }).focus();
    await realUser.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(change).toHaveBeenLastCalledWith({ offset: 21, start: 2, end: 18 });
    screen.getByRole("slider", { name: "Clip trim start" }).focus();
    await realUser.keyboard("{ArrowLeft}");
    expect(change).toHaveBeenCalledTimes(2);
    const left = change.mock.lastCall![0];
    expect(left.offset).toBeCloseTo(19.9);
    expect(left.start).toBeCloseTo(1.9);
    expect(left.end).toBe(18);
    screen.getByRole("slider", { name: "Clip trim end" }).focus();
    await realUser.keyboard("{ArrowRight}");
    expect(change).toHaveBeenCalledTimes(3);
    expect(change.mock.lastCall![0].end).toBeCloseTo(18.1);
  });

  it("drag the body: clipInput per move holding the grab point, one commit, and the release does not seek", async () => {
    const input = vi.fn();
    const commit = vi.fn();
    const seek = vi.fn();
    const { container } = await render(
      `<div ${BOX}><zen-waveform [peaks]="peaks" [duration]="90" [audioDuration]="30" [clip]="clip" (clipInput)="input($event)" (clipCommit)="commit($event)" (seek)="seek($event)" /></div>`,
      { imports, componentProperties: { peaks: PEAKS, clip: { offset: 20, start: 2, end: 18 }, input, commit, seek } },
    );
    const lane = laneOf(container);
    pointer(screen.getByRole("slider", { name: "Clip position" }), "pointerdown", xAt(lane, 25, 90));
    pointer(lane, "pointermove", xAt(lane, 45, 90));
    expect(input.mock.lastCall![0].offset).toBeCloseTo(40);
    await vi.waitFor(() => expect(lane.textContent).toContain("00:00:40.00 · 16.0s"));
    pointer(lane, "pointerup", xAt(lane, 45, 90));
    expect(commit).toHaveBeenCalledTimes(1);
    expect(commit.mock.calls[0][0].offset).toBeCloseTo(40);
    lane.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: xAt(lane, 45, 90) }));
    expect(seek).not.toHaveBeenCalled();
    pointer(lane, "pointerdown", xAt(lane, 80, 90));
    lane.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: xAt(lane, 80, 90) }));
    expect(seek.mock.lastCall![0]).toBeCloseTo(80, 0);
  });

  it("drag the start edge: offset and start move together, the tail stays; falls back to clipChange", async () => {
    const change = vi.fn();
    const { container } = await render(
      `<div ${BOX}><zen-waveform [peaks]="peaks" [duration]="90" [audioDuration]="30" [clip]="clip" (clipChange)="change($event)" /></div>`,
      { imports, componentProperties: { peaks: PEAKS, clip: { offset: 20, start: 2, end: 18 }, change } },
    );
    const lane = laneOf(container);
    pointer(screen.getByRole("slider", { name: "Clip trim start" }), "pointerdown", xAt(lane, 20, 90));
    pointer(lane, "pointermove", xAt(lane, 10, 90)); // only 2 s of audio before start: clamped
    const c = change.mock.lastCall![0];
    expect(c.start).toBeCloseTo(0);
    expect(c.offset).toBeCloseTo(18);
    expect(c.end).toBe(18);
  });

  it("clipClass replaces the default tint and ring; class lands on the root", async () => {
    const { container } = await render(
      `<zen-waveform class="zen-mt-4" [peaks]="peaks" [duration]="90" [clip]="clip" clipClass="zen-ring-2 zen-ring-zen-error" />`,
      { imports, componentProperties: { peaks: PEAKS, clip: { offset: 0, start: 0, end: 10 } } },
    );
    const body = screen.getByRole("slider", { name: "Clip position" });
    expect(body).toHaveClass("zen-ring-zen-error");
    expect(body).not.toHaveClass("zen-ring-1");
    expect(body.style.background).toBe("");
    expect(container.querySelector("zen-waveform")).toHaveClass("zen-flex", "zen-w-full", "zen-mt-4");
  });
});
