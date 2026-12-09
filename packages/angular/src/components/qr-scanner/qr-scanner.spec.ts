import { signal } from "@angular/core";
import { render, screen } from "@testing-library/angular";
import { QRScanner, type QRScannerScan } from "./qr-scanner";

/**
 * Camera paths use a FAKE stream (a painted canvas through `captureStream()`)
 * from a stubbed getUserMedia, and the detector is stubbed both ways:
 * `BarcodeDetector` removed (Firefox's case, and Linux Chromium's) and replaced
 * by a fake class (the native path). No device, no permission prompt.
 */
function fakeStream(): { stream: MediaStream; stop: () => void } {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  let n = 0;
  const paint = () => {
    ctx.fillStyle = `rgb(${n++ % 255}, 0, 0)`;
    ctx.fillRect(0, 0, 64, 64);
  };
  paint();
  const timer = setInterval(paint, 30);
  return { stream: canvas.captureStream(30), stop: () => clearInterval(timer) };
}

const imports = [QRScanner];

describe("QRScanner", () => {
  let fake: ReturnType<typeof fakeStream>;
  let gum: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    fake = fakeStream();
    gum = vi.fn(async () => fake.stream);
    vi.spyOn(navigator.mediaDevices, "getUserMedia").mockImplementation(gum as never);
    vi.stubGlobal("BarcodeDetector", undefined);
  });
  afterEach(() => {
    fake.stop();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("no BarcodeDetector and no decode: says so, and never opens the camera", async () => {
    const { container } = await render(`<zen-qr-scanner />`, { imports });
    expect(await screen.findByText(/does not support the BarcodeDetector API/)).toBeInTheDocument();
    expect(container.querySelector("code")).toHaveTextContent("decode");
    expect(gum).not.toHaveBeenCalled();
    expect(container.querySelector("video")).toHaveClass("zen-invisible");
    expect(container.querySelector("svg")).toBeNull();
  });

  it("a decode function: scans from the live video, deduped inside cooldownMs", async () => {
    const scans: QRScannerScan[] = [];
    const decode = vi.fn(async (v: HTMLVideoElement) => {
      expect(v).toBeInstanceOf(HTMLVideoElement);
      return { rawValue: "GATE-42", format: "qr_code" };
    });
    const { container } = await render(`<zen-qr-scanner [decode]="decode" (scan)="scans.push($event)" />`, {
      imports,
      componentProperties: { decode, scans },
    });
    expect(gum).toHaveBeenCalledWith({ video: { facingMode: "environment" }, audio: false });
    await vi.waitFor(() => expect(decode.mock.calls.length).toBeGreaterThan(3), { timeout: 3000 });
    expect(scans).toEqual([{ rawValue: "GATE-42", format: "qr_code" }]);
    // The idle words are out of the DOM while the camera shows (a hidden-class toggle lost to zen-flex).
    expect(container.textContent).not.toContain("Scanner idle.");
    // A scan re-rendering the parent does not restart the camera (React's demo did, ~100 times).
    expect(gum).toHaveBeenCalledTimes(1);
    const video = container.querySelector("video")!;
    expect(video).not.toHaveClass("zen-invisible");
    expect(video.srcObject).toBe(fake.stream);
    expect(video.muted).toBe(true);
    // The viewfinder: four corner brackets, decorative.
    const svg = container.querySelector("svg")!;
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg.querySelectorAll("path")).toHaveLength(4);
  });

  it("cooldownMs 0: every frame's scan is reported", async () => {
    const scan = vi.fn();
    await render(`<zen-qr-scanner [decode]="decode" [cooldownMs]="0" (scan)="scan($event)" />`, {
      imports,
      componentProperties: { decode: async () => ({ rawValue: "X" }), scan },
    });
    await vi.waitFor(() => expect(scan.mock.calls.length).toBeGreaterThan(2), { timeout: 3000 });
  });

  it("native BarcodeDetector: built with the formats, its first result is emitted with format and corners", async () => {
    const made: unknown[] = [];
    class FakeDetector {
      constructor(opts: unknown) {
        made.push(opts);
      }
      async detect() {
        return [{ rawValue: "8901234567890", format: "ean_13", cornerPoints: [{ x: 1, y: 2 }], boundingBox: new DOMRectReadOnly() }];
      }
    }
    vi.stubGlobal("BarcodeDetector", FakeDetector);
    const scan = vi.fn();
    await render(`<zen-qr-scanner [formats]="formats" (scan)="scan($event)" />`, {
      imports,
      componentProperties: { formats: ["qr_code", "ean_13"], scan },
    });
    await vi.waitFor(() => expect(scan).toHaveBeenCalled(), { timeout: 3000 });
    expect(made).toEqual([{ formats: ["qr_code", "ean_13"] }]);
    expect(scan.mock.calls[0][0]).toEqual({ rawValue: "8901234567890", format: "ean_13", cornerPoints: [{ x: 1, y: 2 }] });
  });

  it("permission denied: the blocked message and (error)", async () => {
    gum.mockImplementationOnce(async () => {
      throw new DOMException("no", "NotAllowedError");
    });
    const error = vi.fn();
    await render(`<zen-qr-scanner [decode]="decode" (error)="error($event)" />`, {
      imports,
      componentProperties: { decode: async () => null, error },
    });
    expect(await screen.findByText(/Camera access was blocked/)).toBeInTheDocument();
    expect(error.mock.calls[0][0].name).toBe("NotAllowedError");
  });

  it("no camera: NotFoundError says so", async () => {
    gum.mockImplementationOnce(async () => {
      throw new DOMException("none", "NotFoundError");
    });
    await render(`<zen-qr-scanner [decode]="decode" />`, { imports, componentProperties: { decode: async () => null } });
    expect(await screen.findByText("No camera was found on this device.")).toBeInTheDocument();
  });

  it("'Starting camera…' while getUserMedia is pending", async () => {
    gum.mockImplementationOnce(() => new Promise<MediaStream>(() => {}));
    await render(`<zen-qr-scanner [decode]="decode" />`, { imports, componentProperties: { decode: async () => null } });
    expect(await screen.findByText("Starting camera…")).toBeInTheDocument();
  });

  it("paused: no camera, the idle message; un-pausing starts it, pausing again stops every track", async () => {
    const paused = signal(true);
    const { fixture } = await render(`<zen-qr-scanner [decode]="decode" [paused]="paused()" />`, {
      imports,
      componentProperties: { decode: async () => null, paused },
    });
    expect(await screen.findByText("Scanner idle.")).toBeInTheDocument();
    expect(gum).not.toHaveBeenCalled();
    paused.set(false);
    fixture.detectChanges();
    await vi.waitFor(() => expect(gum).toHaveBeenCalledTimes(1));
    await vi.waitFor(() => expect(fixture.nativeElement.querySelector("video").srcObject).toBe(fake.stream));
    paused.set(true);
    fixture.detectChanges();
    await vi.waitFor(() => expect(fake.stream.getTracks().every((t) => t.readyState === "ended")).toBe(true));
    expect(fixture.nativeElement.querySelector("video").srcObject).toBeNull();
  });

  it("destroy stops the camera", async () => {
    const { fixture } = await render(`<zen-qr-scanner [decode]="decode" />`, { imports, componentProperties: { decode: async () => null } });
    await vi.waitFor(() => expect(fixture.nativeElement.querySelector("video").srcObject).toBe(fake.stream));
    fixture.destroy();
    expect(fake.stream.getTracks().every((t) => t.readyState === "ended")).toBe(true);
  });

  it("fallback slot, aspect ratio, aria-label on the video, class on the root, hideViewfinder", async () => {
    const { container } = await render(
      `<zen-qr-scanner class="zen-w-64" [aspectRatio]="1.5" aria-label="Scan a gate pass"><p fallback>Use the keypad instead.</p></zen-qr-scanner>
       <zen-qr-scanner hideViewfinder [decode]="decode" />`,
      { imports, componentProperties: { decode: async () => null } },
    );
    const [a, b] = [...container.querySelectorAll<HTMLElement>("zen-qr-scanner")];
    expect(a.textContent).toContain("Use the keypad instead.");
    expect(a.textContent).not.toContain("BarcodeDetector");
    expect(a.style.aspectRatio).toBe("1.5 / 1");
    expect(a).not.toHaveAttribute("aria-label");
    expect(a.querySelector("video")).toHaveAttribute("aria-label", "Scan a gate pass");
    expect(a).toHaveClass("zen-relative", "zen-overflow-hidden", "zen-w-64");
    const r = a.getBoundingClientRect();
    expect(Math.round(r.width / r.height * 10) / 10).toBe(1.5);
    expect(b.querySelector("video")).toHaveAttribute("aria-label", "QR scanner camera view");
    await vi.waitFor(() => expect(b.querySelector("video")).not.toHaveClass("zen-invisible"));
    expect(b.querySelector("svg")).toBeNull();
  });
});

