import { Component, signal } from "@angular/core";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { ChunkUploader, type ChunkMeta } from "./chunk-uploader";

const fileOf = (bytes: number, name = "rec.webm") => new File([new Uint8Array(bytes)], name, { type: "video/webm" });

/** A transport whose every call waits for the test to settle it. */
const manual = () => {
  const calls: { meta: ChunkMeta; size: number; resolve: () => void; reject: (e: Error) => void }[] = [];
  const send = (blob: Blob, meta: ChunkMeta) =>
    new Promise<void>((resolve, reject) => calls.push({ meta: { ...meta }, size: blob.size, resolve, reject }));
  return { calls, send };
};

describe("ChunkUploader", () => {
  it("with no file says so, and class reaches that paragraph", async () => {
    const { container } = await render(`<zen-chunk-uploader [uploadChunk]="send" class="zen-italic" />`, {
      imports: [ChunkUploader],
      componentProperties: { send: async () => {} },
    });
    const p = container.querySelector("p")!;
    expect(p).toHaveTextContent("No file selected.");
    expect(p).toHaveClass("zen-m-0", "zen-italic");
    expect(container.querySelector("zen-chunk-uploader")).not.toHaveAttribute("class");
  });

  it("autoStart sends chunks that tile the file in order, reports progress, completes and announces", async () => {
    const metas: { index: number; total: number; start: number; end: number; size: number }[] = [];
    const progress = vi.fn();
    const complete = vi.fn();
    const f = fileOf(250);
    await render(
      `<zen-chunk-uploader [file]="f" [uploadChunk]="send" [chunkSize]="100" (progress)="progress($event)" (complete)="complete($event)" />`,
      {
        imports: [ChunkUploader],
        componentProperties: {
          f,
          progress,
          complete,
          send: async (blob: Blob, m: ChunkMeta) => void metas.push({ index: m.index, total: m.total, start: m.start, end: m.end, size: blob.size }),
        },
      },
    );
    await vi.waitFor(() => expect(complete).toHaveBeenCalledWith(f));
    expect(metas).toEqual([
      { index: 0, total: 3, start: 0, end: 100, size: 100 },
      { index: 1, total: 3, start: 100, end: 200, size: 100 },
      { index: 2, total: 3, start: 200, end: 250, size: 50 },
    ]);
    expect(progress.mock.calls.map((c) => c[0])).toEqual([
      { percent: 33, done: 1, total: 3 },
      { percent: 67, done: 2, total: 3 },
      { percent: 100, done: 3, total: 3 },
    ]);
    await vi.waitFor(() => expect(screen.getByText("Uploaded")).toHaveAttribute("data-status", "complete"));
    expect(screen.getByText("250 B / 250 B · 3/3 chunks")).toBeInTheDocument();
    const bar = screen.getByRole("progressbar");
    expect(bar).toHaveAttribute("aria-valuenow", "100");
    expect(bar.firstElementChild).toHaveClass("zen-bg-zen-success");
    expect(document.querySelector("[aria-live=polite]")).toHaveTextContent("rec.webm uploaded");
  });

  it("autoStart=false waits for Upload; Pause stops after the chunk in flight and Resume continues from the next", async () => {
    const t = manual();
    await render(`<zen-chunk-uploader [file]="f" [uploadChunk]="send" [chunkSize]="10" [autoStart]="false" />`, {
      imports: [ChunkUploader],
      componentProperties: { f: fileOf(30), send: t.send },
    });
    expect(screen.getByText("Ready")).toBeInTheDocument();
    expect(t.calls).toHaveLength(0);
    await realUser.click(screen.getByRole("button", { name: "Upload" }));
    await vi.waitFor(() => expect(t.calls).toHaveLength(1));
    await realUser.click(screen.getByRole("button", { name: "Pause" }));
    t.calls[0].resolve();
    await vi.waitFor(() => expect(screen.getByText("Paused")).toBeInTheDocument());
    expect(t.calls).toHaveLength(1);
    expect(screen.getByText("10 B / 30 B · 1/3 chunks")).toBeInTheDocument();
    await realUser.click(screen.getByRole("button", { name: "Resume" }));
    await vi.waitFor(() => expect(t.calls).toHaveLength(2));
    expect(t.calls[1].meta.index).toBe(1);
  });

  it("a failed chunk is retried after the backoff with attempt 2", async () => {
    const t = manual();
    await render(`<zen-chunk-uploader [file]="f" [uploadChunk]="send" [chunkSize]="10" />`, {
      imports: [ChunkUploader],
      componentProperties: { f: fileOf(20), send: t.send },
    });
    await vi.waitFor(() => expect(t.calls).toHaveLength(1));
    const failedAt = performance.now();
    t.calls[0].reject(new Error("network"));
    await vi.waitFor(() => expect(t.calls).toHaveLength(2), { timeout: 3000 });
    // nextAttemptDelay(1) = 500 ms: no immediate hammering.
    expect(performance.now() - failedAt).toBeGreaterThanOrEqual(480);
    expect(t.calls[1].meta).toMatchObject({ index: 0, attempt: 2 });
  });

  it("exhausting maxAttempts stops ON the failed chunk, emits error, and Retry resumes there", async () => {
    let fail = true;
    const sent: string[] = [];
    const error = vi.fn();
    await render(`<zen-chunk-uploader [file]="f" [uploadChunk]="send" [chunkSize]="10" [maxAttempts]="1" (error)="error($event)" />`, {
      imports: [ChunkUploader],
      componentProperties: {
        f: fileOf(30),
        error,
        send: async (_b: Blob, m: ChunkMeta) => {
          sent.push(`${m.index}#${m.attempt}`);
          if (m.index === 1 && fail) throw new Error("boom");
        },
      },
    });
    await vi.waitFor(() => expect(error).toHaveBeenCalledTimes(1));
    expect(error.mock.calls[0][0].error.message).toBe("boom");
    expect(error.mock.calls[0][0].meta).toMatchObject({ index: 1, attempt: 1, total: 3 });
    expect(sent).toEqual(["0#1", "1#1"]);
    await vi.waitFor(() => expect(screen.getByText("Failed: boom")).toHaveClass("zen-text-zen-error"));
    expect(screen.getByRole("progressbar").firstElementChild).toHaveClass("zen-bg-zen-error");
    expect(document.querySelector("[aria-live=polite]")).toHaveTextContent("rec.webm failed to upload: boom");
    fail = false;
    await realUser.click(screen.getByRole("button", { name: "Retry" }));
    await vi.waitFor(() => expect(screen.getByText("Uploaded")).toBeInTheDocument());
    expect(sent).toEqual(["0#1", "1#1", "1#1", "2#1"]);
  });

  it("one drain at a time: a second start while running sends nothing twice", async () => {
    const t = manual();
    const { fixture } = await render(`<zen-chunk-uploader [file]="f" [uploadChunk]="send" [chunkSize]="10" [autoStart]="false" />`, {
      imports: [ChunkUploader],
      componentProperties: { f: fileOf(20), send: t.send },
    });
    const cmp = fixture.debugElement.children[0].componentInstance as unknown as { start(): void };
    cmp.start();
    cmp.start();
    await vi.waitFor(() => expect(t.calls).toHaveLength(1));
    t.calls[0].resolve();
    await vi.waitFor(() => expect(t.calls).toHaveLength(2));
    t.calls[1].resolve();
    await vi.waitFor(() => expect(screen.getByText("Uploaded")).toBeInTheDocument());
    expect(t.calls.map((c) => c.meta.index)).toEqual([0, 1]);
  });

  it("a new file starts again from chunk 0; showProgress=false hides the bar", async () => {
    const indexes: string[] = [];
    @Component({
      imports: [ChunkUploader],
      template: `<zen-chunk-uploader [file]="f()" [uploadChunk]="send" [chunkSize]="10" [showProgress]="false" />`,
    })
    class Host {
      f = signal(fileOf(20, "a.webm"));
      send = async (_b: Blob, m: ChunkMeta) => void indexes.push(`${m.file.name}:${m.index}`);
    }
    const { fixture } = await render(Host);
    await vi.waitFor(() => expect(screen.getByText("Uploaded")).toBeInTheDocument());
    expect(screen.queryByRole("progressbar")).toBeNull();
    fixture.componentInstance.f.set(fileOf(20, "b.webm"));
    await vi.waitFor(() => expect(indexes).toEqual(["a.webm:0", "a.webm:1", "b.webm:0", "b.webm:1"]));
  });
});
