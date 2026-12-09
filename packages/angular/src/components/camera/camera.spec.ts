import { signal } from "@angular/core";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { Camera } from "./camera";

/**
 * Camera paths are driven by a FAKE stream: a canvas whose left half is red and
 * right half blue, through `captureStream()`, handed back by a stubbed
 * getUserMedia. Deterministic, no permission prompt, no device.
 */
function fakeStream(): { stream: MediaStream; stop: () => void } {
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 240;
  const ctx = canvas.getContext("2d")!;
  const paint = () => {
    ctx.fillStyle = "rgb(255, 0, 0)";
    ctx.fillRect(0, 0, 160, 240);
    ctx.fillStyle = "rgb(0, 0, 255)";
    ctx.fillRect(160, 0, 160, 240);
  };
  paint();
  const timer = setInterval(paint, 30);
  return { stream: canvas.captureStream(30), stop: () => clearInterval(timer) };
}

const pixelOf = async (dataUrl: string, x: number, y: number) => {
  const img = new Image();
  img.src = dataUrl;
  await img.decode();
  const c = document.createElement("canvas");
  c.width = img.width;
  c.height = img.height;
  const ctx = c.getContext("2d")!;
  ctx.drawImage(img, 0, 0);
  return { rgb: [...ctx.getImageData(x, y, 1, 1).data.slice(0, 3)], width: img.width, height: img.height };
};

describe("Camera", () => {
  let fake: ReturnType<typeof fakeStream>;
  let gum: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    fake = fakeStream();
    gum = vi.fn(async () => fake.stream);
    vi.spyOn(navigator.mediaDevices, "getUserMedia").mockImplementation(gum as never);
  });
  afterEach(() => {
    fake.stop();
    vi.restoreAllMocks();
  });

  it("asks for video only, at the given size and facing; says 'Loading camera…' until the stream plays", async () => {
    let resolve!: (s: MediaStream) => void;
    gum.mockImplementationOnce(() => new Promise<MediaStream>((r) => (resolve = r)));
    const { container } = await render(`<zen-camera [width]="320" [height]="240" />`, { imports: [Camera] });
    expect(gum).toHaveBeenCalledWith({ audio: false, video: { facingMode: "user", width: 320, height: 240 } });
    const loading = await screen.findByText("Loading camera…");
    expect(loading.getBoundingClientRect().width).toBe(320);
    expect(loading.getBoundingClientRect().height).toBe(240);
    const video = container.querySelector("video")!;
    expect(getComputedStyle(video).display).toBe("none");
    resolve(fake.stream);
    await vi.waitFor(() => expect(screen.queryByText("Loading camera…")).toBeNull());
    expect(video.srcObject).toBe(fake.stream);
    expect(video.muted).toBe(true);
    expect(video).toHaveAttribute("width", "320");
    expect(video.style.transform).toBe("scaleX(-1)");
    expect(screen.getByRole("button", { name: "Capture" })).toBeInTheDocument();
  });

  it("capture: a data URL of the displayed width, mirrored as the preview is", async () => {
    const shot = vi.fn();
    const { container } = await render(`<zen-camera [width]="320" [height]="240" (capture)="shot($event)" />`, {
      imports: [Camera],
      componentProperties: { shot },
    });
    const video = container.querySelector("video")!;
    await vi.waitFor(() => expect(video.videoWidth).toBe(320), { timeout: 3000 });
    await realUser.click(screen.getByRole("button", { name: "Capture" }));
    expect(shot).toHaveBeenCalledTimes(1);
    const url = shot.mock.calls[0][0] as string;
    expect(url.startsWith("data:image/jpeg")).toBe(true);
    const px = await pixelOf(url, 20, 120);
    expect(px.width).toBe(Math.round(video.clientWidth));
    // Mirrored: the stream's blue right half is on the left of the shot.
    expect(px.rgb[2]).toBeGreaterThan(200);
    expect(px.rgb[0]).toBeLessThan(60);
  });

  it("mirrored=false and png: the shot is the stream as it is", async () => {
    const shot = vi.fn();
    const { container } = await render(
      `<zen-camera [width]="320" [height]="240" [mirrored]="false" screenshotFormat="image/png" (capture)="shot($event)" />`,
      { imports: [Camera], componentProperties: { shot } },
    );
    const video = container.querySelector("video")!;
    expect(video.style.transform).toBe("");
    await vi.waitFor(() => expect(video.videoWidth).toBe(320), { timeout: 3000 });
    await realUser.click(screen.getByRole("button"));
    const url = shot.mock.calls[0][0] as string;
    expect(url.startsWith("data:image/png")).toBe(true);
    expect((await pixelOf(url, 20, 120)).rgb).toEqual([255, 0, 0]);
  });

  it("a click before the stream has a frame captures nothing (react-webcam's null screenshot)", async () => {
    gum.mockImplementationOnce(() => new Promise<MediaStream>(() => {}));
    const shot = vi.fn();
    await render(`<zen-camera (capture)="shot($event)" />`, { imports: [Camera], componentProperties: { shot } });
    await realUser.click(screen.getByRole("button", { name: "Capture" }));
    expect(shot).not.toHaveBeenCalled();
  });

  it("permission denied is said in the video's place, as an alert", async () => {
    gum.mockImplementationOnce(async () => {
      throw new DOMException("denied", "NotAllowedError");
    });
    await render(`<zen-camera [width]="300" [height]="200" />`, { imports: [Camera] });
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Camera permission denied.");
    expect(alert.getBoundingClientRect().width).toBe(300);
  });

  it("no camera: NotFoundError says so", async () => {
    gum.mockImplementationOnce(async () => {
      throw new DOMException("none", "NotFoundError");
    });
    await render(`<zen-camera />`, { imports: [Camera] });
    expect(await screen.findByRole("alert")).toHaveTextContent("No camera device was found.");
  });

  it("changing facingMode restarts the stream and stops the old tracks; destroy stops the rest", async () => {
    const facing = signal<"user" | "environment">("user");
    const first = fake.stream;
    const second = fakeStream();
    gum.mockImplementationOnce(async () => first).mockImplementationOnce(async () => second.stream);
    const { fixture } = await render(`<zen-camera [facingMode]="facing()" />`, { imports: [Camera], componentProperties: { facing } });
    await vi.waitFor(() => expect(gum).toHaveBeenCalledTimes(1));
    await vi.waitFor(() => expect(screen.queryByText("Loading camera…")).toBeNull());
    facing.set("environment");
    fixture.detectChanges();
    await vi.waitFor(() => expect(gum).toHaveBeenCalledTimes(2));
    expect(gum.mock.calls[1][0].video.facingMode).toBe("environment");
    expect(first.getTracks().every((t) => t.readyState === "ended")).toBe(true);
    await vi.waitFor(() => expect(fixture.nativeElement.querySelector("video").srcObject).toBe(second.stream));
    fixture.destroy();
    expect(second.stream.getTracks().every((t) => t.readyState === "ended")).toBe(true);
    second.stop();
  });

  it("captureLabel slot replaces the word; class lands on the root", async () => {
    const { container } = await render(`<zen-camera class="zen-mt-2"><span captureLabel>Take photo</span></zen-camera>`, { imports: [Camera] });
    expect(screen.getByRole("button", { name: "Take photo" })).toBeInTheDocument();
    expect(container.querySelector("zen-camera")).toHaveClass("zen-flex", "zen-flex-col", "zen-items-center", "zen-gap-3", "zen-mt-2");
  });
});
