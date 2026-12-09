import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { fitScale } from "@algorisys/zen-ui-core/document";
import { PDF_BASE64, SAMPLE_PDF } from "../../demos/document-viewer-samples";
import { DocumentViewer } from "./document-viewer";
import { readPdfInfo } from "./pdf-info";

const imports = [DocumentViewer];
const IMAGE =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200"><rect width="400" height="200" fill="#fff"/></svg>`);
const pdfBytes = () => Uint8Array.from(atob(PDF_BASE64), (c) => c.charCodeAt(0));

const frame = () => document.querySelector("iframe") as HTMLIFrameElement | null;
const pct = () => document.querySelector("[aria-live]")!.textContent!.trim();
const pcts = () => [...document.querySelectorAll("[aria-live]")].map((e) => e.textContent!.trim());
const btn = (name: string) => screen.getByRole("button", { name });

/** A PDF whose page tree lives only inside a Flate-compressed object stream (PDF 1.5+). */
async function compressedPdf(): Promise<Uint8Array> {
  const inner = new TextEncoder().encode("<< /Type /Pages /Count 3 /Kids [] >> << /Type /Page /MediaBox [0 0 612 792] >>");
  const z = new Uint8Array(await new Response(new Blob([inner]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer());
  const head = new TextEncoder().encode(`%PDF-1.5\n1 0 obj\n<< /Type /ObjStm /N 2 /First 0 /Filter /FlateDecode /Length ${z.length} >>\nstream\n`);
  const tail = new TextEncoder().encode("\nendstream\nendobj\n%%EOF\n");
  const out = new Uint8Array(head.length + z.length + tail.length);
  out.set(head, 0);
  out.set(z, head.length);
  out.set(tail, head.length + z.length);
  return out;
}

describe("DocumentViewer", () => {
  it("an image: React's toolbar, zoom by 1.25 per press with the percentage announced, sized not scaled", async () => {
    await render(`<zen-document-viewer [src]="src" name="grn.svg" height="20rem" />`, { imports, componentProperties: { src: IMAGE } });
    const img = screen.getByRole("img", { name: "grn.svg" }) as HTMLImageElement;
    await expect.poll(() => img.style.width).toBe("400px");
    expect(screen.getByText("grn.svg")).toHaveClass("zen-truncate");
    expect(pct()).toBe("100%");
    await realUser.click(btn("Zoom in"));
    await expect.poll(pct).toBe("125%");
    expect(img.style.width).toBe("500px");
    await realUser.click(btn("Zoom out"));
    await realUser.click(btn("Zoom out"));
    await expect.poll(pct).toBe("80%");
    expect(img.style.width).toBe("320px");
    expect(screen.queryByRole("button", { name: "Next page" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Download" })).toBeNull();
    expect(img.parentElement!.style.height).toBe("20rem");
  });

  it("zoom buttons disable at minZoom / maxZoom rather than going quietly dead", async () => {
    await render(`<zen-document-viewer [src]="src" [defaultZoom]="3.9" [minZoom]="0.5" [maxZoom]="4" />`, { imports, componentProperties: { src: IMAGE } });
    expect(pct()).toBe("390%");
    await realUser.click(btn("Zoom in"));
    await expect.poll(pct).toBe("400%");
    expect(btn("Zoom in")).toBeDisabled();
    expect(btn("Zoom out")).not.toBeDisabled();
  });

  it("rotate turns a quarter at a time; Fit computes core's fitScale against the scroller less its padding", async () => {
    await render(`<div style="width: 360px"><zen-document-viewer [src]="src" height="300px" /></div>`, { imports, componentProperties: { src: IMAGE } });
    const img = screen.getByRole("img") as HTMLImageElement;
    await expect.poll(() => img.style.width).toBe("400px");
    await realUser.click(btn("Rotate 90 degrees"));
    await expect.poll(() => img.style.transform).toBe("rotate(90deg)");
    await realUser.click(btn("Fit"));
    const scroller = img.parentElement!;
    const want = fitScale({ width: 400, height: 200 }, { width: scroller.clientWidth - 32, height: scroller.clientHeight - 32 }, "contain", 90);
    await expect.poll(pct).toBe(`${Math.round(want * 100)}%`);
  });

  it("a PDF: page count read from the file, '1 / 2', page buttons; the browser's viewer framed at React's size", async () => {
    await render(`<zen-document-viewer [src]="src" name="invoice-8842.pdf" />`, { imports, componentProperties: { src: SAMPLE_PDF } });
    await expect.poll(() => screen.queryByText("1 / 2")).not.toBeNull();
    const f = frame()!;
    expect(f.getAttribute("src")).toMatch(/^blob:.*#page=1&zoom=75&toolbar=0&navpanes=0$/);
    expect(f).toHaveAttribute("title", "invoice-8842.pdf");
    expect(btn("Previous page")).toBeDisabled();
    await realUser.click(btn("Next page"));
    await expect.poll(() => frame()?.getAttribute("src")).toMatch(/#page=2&zoom=75&/);
    expect(screen.getByText("2 / 2")).toBeInTheDocument();
    expect(btn("Next page")).toBeDisabled();
    await realUser.click(btn("Zoom in"));
    await expect.poll(() => frame()?.getAttribute("src")).toMatch(/#page=2&zoom=93\.75&/);
  });

  it("Fit on a PDF uses the MediaBox (540x760 points) as React's uses pdf.js's page size", async () => {
    await render(`<div style="width: 400px"><zen-document-viewer [src]="src" height="400px" fit="width" /></div>`, {
      imports,
      componentProperties: { src: SAMPLE_PDF },
    });
    await expect.poll(() => screen.queryByText("1 / 2")).not.toBeNull();
    await realUser.click(btn("Fit"));
    const scroller = document.querySelector("[data-pdf-frame]")!.parentElement!;
    const want = fitScale({ width: 540, height: 760 }, { width: scroller.clientWidth - 32, height: scroller.clientHeight - 32 }, "width", 0);
    await expect.poll(pct).toBe(`${Math.round(want * 100)}%`);
  });

  it("rotating a PDF turns the frame and swaps its sides", async () => {
    await render(`<div style="width: 400px"><zen-document-viewer [src]="src" height="300px" /></div>`, { imports, componentProperties: { src: SAMPLE_PDF } });
    await expect.poll(() => frame()?.style.width).toBe("366px");
    expect(frame()!.style.height).toBe("268px");
    await realUser.click(btn("Rotate 90 degrees"));
    await expect.poll(() => frame()?.style.width).toBe("268px");
    expect(frame()!.style.height).toBe("366px");
    expect(frame()!.style.transform).toBe("translate(-50%, -50%) rotate(90deg)");
  });

  it("a Blob is read where it is; an unreadable file is an error in words", async () => {
    const { fixture } = await render(`<zen-document-viewer [src]="src" />`, {
      imports,
      componentProperties: { src: new Blob([pdfBytes() as BlobPart], { type: "application/pdf" }) as Blob | string },
    });
    await expect.poll(() => screen.queryByText("1 / 2")).not.toBeNull();
    fixture.componentInstance.src = new Blob(["not a pdf"], { type: "application/pdf" });
    fixture.detectChanges();
    await expect.poll(() => screen.queryByText("Could not open this PDF.")).not.toBeNull();
    expect(frame()).toBeNull();
  });

  it("reads the page tree from plain dictionaries and from a compressed object stream", async () => {
    expect(await readPdfInfo(pdfBytes())).toEqual({ pages: 2, size: { width: 540, height: 760 } });
    expect(await readPdfInfo(await compressedPdf())).toEqual({ pages: 3, size: { width: 612, height: 792 } });
  });

  it("download: present only when listened to; it hands back the src and the name", async () => {
    const got: unknown[] = [];
    await render(
      `<zen-document-viewer [src]="src" name="grn.svg" (download)="got.push($event)" />
       <zen-document-viewer [src]="src" name="other.svg" />`,
      { imports, componentProperties: { src: IMAGE, got } },
    );
    expect(screen.getAllByRole("button", { name: "Download" })).toHaveLength(1);
    await realUser.click(btn("Download"));
    expect(got).toEqual([{ src: IMAGE, name: "grn.svg" }]);
  });

  it("an unknown kind is a state: the words, and the download escape hatch; toolbar=false drops the bar", async () => {
    await render(
      `<zen-document-viewer src="/exports/ledger.zip" name="ledger.zip" (download)="noop()" />
       <zen-document-viewer [src]="img" [toolbar]="false" height="12rem" />`,
      { imports, componentProperties: { img: IMAGE, noop: () => undefined } },
    );
    expect(screen.getByText("No preview for this file type.")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Download" })).toHaveLength(2);
    expect(screen.getAllByRole("button", { name: "Zoom in" })).toHaveLength(1);
  });

  it("controlled zoom: [(zoom)] drives it and hears each press; defaultZoom seeds without an emit", async () => {
    const seen: (number | undefined)[] = [];
    const { fixture } = await render(
      `<zen-document-viewer [src]="src" [(zoom)]="zoom" (zoomChange)="seen.push($event)" />
       <zen-document-viewer [src]="src" [defaultZoom]="0.5" (zoomChange)="seen.push($event)" />`,
      { imports, componentProperties: { src: IMAGE, zoom: 0.75 as number | undefined, seen } },
    );
    expect(pcts()).toEqual(["75%", "50%"]);
    expect(seen).toEqual([]);
    await realUser.click(screen.getAllByRole("button", { name: "Zoom in" })[0]);
    await expect.poll(() => fixture.componentInstance.zoom).toBe(0.9375);
    expect(seen).toEqual([0.9375]);
    fixture.componentInstance.zoom = 2;
    fixture.detectChanges();
    await expect.poll(pct).toBe("200%");
  });

  it("a new src resets an uncontrolled zoom (resetOnSrcChange), and leaves a controlled one", async () => {
    const { fixture } = await render(
      `<zen-document-viewer [src]="src" />
       <zen-document-viewer [src]="src" [zoom]="1.5" />`,
      { imports, componentProperties: { src: IMAGE } },
    );
    await realUser.click(screen.getAllByRole("button", { name: "Zoom in" })[0]);
    await expect.poll(pcts).toEqual(["125%", "150%"]);
    fixture.componentInstance.src = IMAGE + "%20";
    fixture.detectChanges();
    await expect.poll(pcts).toEqual(["100%", "150%"]);
  });
});
