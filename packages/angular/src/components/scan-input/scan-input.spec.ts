import { ApplicationRef } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { ScanInput, type ScanSource } from "./scan-input";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** Angular has rendered everything pending (form.spec.ts's settle). */
const settle = async () => {
  await TestBed.inject(ApplicationRef).whenStable();
  await new Promise((r) => requestAnimationFrame(() => r(null)));
};

/**
 * What a wedge scanner (or a person) does, with the timing under the test's
 * control: keydowns `gap` ms apart into the field (or the focused element),
 * the characters appended as typing would, then Enter. Dispatched by hand
 * because a real-input round trip can take longer than a scanner's 35 ms gap.
 *
 * The gap is STAMPED, not slept. ScanInput tells a scanner from a person by
 * `KeyboardEvent.timeStamp` alone, so each event carries the time it is meant
 * to have arrived at. A real `sleep(2)` between dispatches stretches past the
 * 35 ms threshold on a loaded machine and turns a scan into typing — this
 * spec failed exactly that way under a full run. The burst ends at "now", so
 * the global listener's silence flush (which reads `performance.now()`) sees
 * real quiet after the last key, as it would after a real scanner.
 */
const keys = async (target: HTMLElement, text: string[], gap: number, enter = true) => {
  const field = target instanceof HTMLInputElement ? target : null;
  const count = text.length + (enter ? 1 : 0);
  const start = performance.now() - Math.max(count - 1, 0) * gap;
  let n = 0;
  const press = (key: string) => {
    const ev = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
    Object.defineProperty(ev, "timeStamp", { value: start + n++ * gap });
    target.dispatchEvent(ev);
    return ev;
  };
  for (const key of text) {
    press(key);
    if (field && key.length === 1) field.value += key;
    if (field && key === "Backspace") field.value = field.value.slice(0, -1);
  }
  return enter ? press("Enter") : null;
};
const chars = (s: string) => [...s];

const field = () => screen.getByRole("textbox") as HTMLInputElement;
const status = () => screen.getAllByRole("status")[0];

describe("ScanInput", () => {
  it("a labelled field described by its status line", async () => {
    await render(`<zen-scan-input [onScan]="noop" placeholder="WO-…" />`, {
      imports: [ScanInput],
      componentProperties: { noop: () => {} },
    });
    const box = screen.getByLabelText("Scan or type a code");
    expect(box).toBe(field());
    expect(box).toHaveAttribute("placeholder", "WO-…");
    expect(box).toHaveAttribute("autocomplete", "off");
    expect(box.getAttribute("aria-describedby")).toBe(status().id);
    expect(box).toHaveClass("zen-h-12", "zen-font-mono");
  });

  it("a burst of keys a few ms apart is a scan: onScan gets the code and 'scanner', the field clears and keeps focus", async () => {
    let settle!: () => void;
    const onScan = vi.fn((_c: string, _i: { source: ScanSource }) => new Promise<void>((r) => (settle = r)));
    await render(`<zen-scan-input [onScan]="onScan" />`, { imports: [ScanInput], componentProperties: { onScan } });
    field().focus();
    const enter = await keys(field(), chars("WO-10042"), 2);
    expect(enter!.defaultPrevented).toBe(true);
    expect(onScan).toHaveBeenCalledWith("WO-10042", { source: "scanner" });
    expect(field().value).toBe("");
    expect(field()).toHaveFocus();
    await vi.waitFor(() => expect(status()).toHaveTextContent("Checking WO-10042…"));
    settle();
    await vi.waitFor(() => expect(status()).toHaveTextContent("Scanned WO-10042"));
    expect(status()).toHaveClass("zen-text-zen-success-soft-fg");
    expect(status().querySelector("svg")).not.toBeNull();
  });

  it("keys further apart than maxGapMs are typing; so is a Backspace inside a burst", async () => {
    const onScan = vi.fn();
    await render(`<zen-scan-input [onScan]="onScan" />`, { imports: [ScanInput], componentProperties: { onScan } });
    await keys(field(), chars("LOT-77"), 60);
    expect(onScan).toHaveBeenLastCalledWith("LOT-77", { source: "keyboard" });
    await keys(field(), [...chars("LOT-78"), "Backspace", "9"], 0);
    expect(onScan).toHaveBeenLastCalledWith("LOT-79", { source: "keyboard" });
  });

  it("scanOptions change the thresholds: a 3-character code is a scan with minLength 3", async () => {
    const onScan = vi.fn();
    await render(`<zen-scan-input [onScan]="onScan" [scanOptions]="{ minLength: 3 }" />`, {
      imports: [ScanInput],
      componentProperties: { onScan },
    });
    await keys(field(), chars("A12"), 0);
    expect(onScan).toHaveBeenLastCalledWith("A12", { source: "scanner" });
  });

  it("allowTyping=false refuses a typed code without calling onScan, and accepts a scanned one", async () => {
    const onScan = vi.fn();
    await render(`<zen-scan-input [allowTyping]="false" [onScan]="onScan" />`, { imports: [ScanInput], componentProperties: { onScan } });
    await keys(field(), chars("PSN-1"), 60);
    expect(onScan).not.toHaveBeenCalled();
    await vi.waitFor(() =>
      expect(status()).toHaveTextContent("PSN-1 was typed. Scan it instead — typing is not accepted here."),
    );
    expect(field()).toHaveAttribute("aria-invalid", "true");
    expect(status()).toHaveClass("zen-text-zen-error");
    await keys(field(), chars("PSN-2"), 1);
    expect(onScan).toHaveBeenCalledWith("PSN-2", { source: "scanner" });
    await vi.waitFor(() => expect(field()).not.toHaveAttribute("aria-invalid"));
  });

  it("onScan's returned message, or a thrown error, is shown as the error", async () => {
    let mode: "msg" | "throw" = "msg";
    const onScan = async (code: string) => {
      if (mode === "throw") throw new Error(`lookup down for ${code}`);
      return `No work order called ${code}`;
    };
    await render(`<zen-scan-input [onScan]="onScan" />`, { imports: [ScanInput], componentProperties: { onScan } });
    await keys(field(), chars("WO-9"), 0);
    await vi.waitFor(() => expect(status()).toHaveTextContent("No work order called WO-9"));
    mode = "throw";
    await keys(field(), chars("WO-8"), 0);
    await vi.waitFor(() => expect(status()).toHaveTextContent("lookup down for WO-8"));
  });

  it("a later scan wins over a slower earlier lookup", async () => {
    // The lookups answer when the test says, not on a timer: a 200 ms "slow"
    // reply could otherwise land before the fast one under load (the order
    // under test silently inverted), or after the final assertion (a pass
    // that checked nothing).
    const answer = new Map<string, (r: string | void) => void>();
    const onScan = (code: string) => new Promise<string | void>((r) => answer.set(code, r));
    await render(`<zen-scan-input [onScan]="onScan" />`, { imports: [ScanInput], componentProperties: { onScan } });
    await keys(field(), chars("SLOW1"), 0);
    await keys(field(), chars("FAST2"), 0);
    answer.get("FAST2")!();
    await vi.waitFor(() => expect(status()).toHaveTextContent("Scanned FAST2"));
    answer.get("SLOW1")!("late error");
    await settle();
    expect(status()).toHaveTextContent("Scanned FAST2");
  });

  it("clearOnScan=false keeps the text; disabled submits nothing; blanks are ignored", async () => {
    const onScan = vi.fn();
    const { rerender } = await render(`<zen-scan-input [clearOnScan]="false" [disabled]="off" [onScan]="onScan" />`, {
      imports: [ScanInput],
      componentProperties: { onScan, off: false },
    });
    await keys(field(), chars("KEEP"), 0);
    expect(field().value).toBe("KEEP");
    field().value = "   ";
    await keys(field(), [], 0);
    expect(onScan).toHaveBeenCalledTimes(1);
    await rerender({ componentProperties: { onScan, off: true } });
    expect(field()).toBeDisabled();
    field().value = "";
    await keys(field(), chars("NOPE"), 0);
    expect(onScan).toHaveBeenCalledTimes(1);
  });

  it("captureGlobal catches a scan with nothing focused, prevents its Enter, and leaves other fields alone", async () => {
    const onScan = vi.fn();
    await render(`<zen-scan-input captureGlobal label="Packing station" [onScan]="onScan" /><input aria-label="other" />`, {
      imports: [ScanInput],
      componentProperties: { onScan },
    });
    expect(status()).toHaveTextContent("Ready: scan anywhere on this page");
    (document.activeElement as HTMLElement | null)?.blur();
    const enter = await keys(document.body, chars("CARTON-0193"), 2);
    expect(enter!.defaultPrevented).toBe(true);
    expect(onScan).toHaveBeenCalledWith("CARTON-0193", { source: "scanner" });

    const other = screen.getByRole("textbox", { name: "other" });
    await keys(other as HTMLInputElement, chars("TYPED-123"), 1);
    expect(onScan).toHaveBeenCalledTimes(1);
  });

  it("captureGlobal: a slow stray key never leaks into the next scan; a suffix-less scanner flushes on silence", async () => {
    const onScan = vi.fn();
    await render(`<zen-scan-input captureGlobal [scanOptions]="{ terminators: [] }" [onScan]="onScan" />`, {
      imports: [ScanInput],
      componentProperties: { onScan },
    });
    (document.activeElement as HTMLElement | null)?.blur();
    await keys(document.body, ["x"], 0, false);
    await sleep(60);
    await keys(document.body, chars("BOX-42"), 1, false);
    await vi.waitFor(() => expect(onScan).toHaveBeenCalledWith("BOX-42", { source: "scanner" }));
    expect(onScan).toHaveBeenCalledTimes(1);
  });

  it("captureGlobal stops listening when switched off or destroyed", async () => {
    const onScan = vi.fn();
    const { rerender, fixture } = await render(`<zen-scan-input [captureGlobal]="on" [onScan]="onScan" />`, {
      imports: [ScanInput],
      componentProperties: { onScan, on: true },
    });
    await rerender({ componentProperties: { onScan, on: false } });
    (document.activeElement as HTMLElement | null)?.blur();
    await keys(document.body, chars("GONE-1"), 0);
    expect(onScan).not.toHaveBeenCalled();
    await rerender({ componentProperties: { onScan, on: true } });
    fixture.destroy();
    await keys(document.body, chars("GONE-2"), 0);
    expect(onScan).not.toHaveBeenCalled();
  });

  it("real typing then Enter submits through the field", async () => {
    const onScan = vi.fn();
    await render(`<zen-scan-input [onScan]="onScan" />`, { imports: [ScanInput], componentProperties: { onScan } });
    await realUser.type(field(), "ab{Enter}");
    // The source depends on how fast the real keys arrived, so only the code is asserted.
    await vi.waitFor(() => expect(onScan).toHaveBeenCalledTimes(1), { timeout: 2000 });
    expect(onScan.mock.calls[0][0]).toBe("ab");
  });
});
