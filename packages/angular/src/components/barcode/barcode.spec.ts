import { render, screen } from "@testing-library/angular";
import { encodeBarcode, encodeQr, qrPath } from "@algorisys/zen-ui-core/barcode";
import { LocaleProvider } from "../locale/locale";
import { Barcode, QRCode } from "./barcode";

/** The bar path React draws, rebuilt here from core's widths (independent of the component). */
function expectedBars(value: string, format: "code128" | "ean13" | "code39", unit = 2, quiet = 10, h = 64): string {
  const c = encodeBarcode(value, format);
  if (!c.ok) throw new Error(c.error);
  let x = quiet;
  let d = "";
  c.widths.forEach((w, i) => {
    if (i % 2 === 0) d += `M${x * unit} 0h${w * unit}v${h}h${-w * unit}z`;
    x += w;
  });
  return d;
}

const svg = () => document.querySelector("svg")!;

describe("QRCode", () => {
  it("draws core's modules with a 4-module quiet zone, sized and named like React's", async () => {
    await render(`<zen-qr-code value="GP/26/0815" />`, { imports: [QRCode] });
    const code = encodeQr("GP/26/0815");
    if (!code.ok) throw new Error("not encodable");
    const s = screen.getByRole("img", { name: "QR code" });
    expect(s.tagName.toLowerCase()).toBe("svg");
    const n = code.size + 8;
    expect(s).toHaveAttribute("width", "128");
    expect(s).toHaveAttribute("height", "128");
    expect(s).toHaveAttribute("viewBox", `0 0 ${n} ${n}`);
    expect(s).toHaveAttribute("shape-rendering", "crispEdges");
    expect(s).toHaveAttribute("data-version", String(code.version));
    expect(s).toHaveAttribute("data-ecc", "M");
    expect(s.querySelector("rect")).toHaveAttribute("fill", "var(--zen-code-light)");
    expect(s.querySelector("rect")).toHaveAttribute("width", String(n));
    expect(s.querySelector("path")).toHaveAttribute("fill", "var(--zen-code-dark)");
    expect(s.querySelector("path")!.getAttribute("d")).toBe(qrPath(code.modules, 4));
    expect(s).toHaveClass("zen-block", "zen-shrink-0");
  });

  it("takes ecc, size, quietZone, minVersion, label and class", async () => {
    await render(`<zen-qr-code value="HELLO" ecc="H" [size]="200" [quietZone]="2" [minVersion]="5" label="Gate pass" class="zen-m-2" />`, { imports: [QRCode] });
    const code = encodeQr("HELLO", { ecc: "H", minVersion: 5 });
    if (!code.ok) throw new Error("not encodable");
    const s = screen.getByRole("img", { name: "Gate pass" });
    expect(code.version).toBe(5);
    expect(s).toHaveAttribute("data-version", "5");
    expect(s).toHaveAttribute("data-ecc", "H");
    expect(s).toHaveAttribute("width", "200");
    expect(s).toHaveAttribute("viewBox", `0 0 ${code.size + 4} ${code.size + 4}`);
    expect(s.querySelector("path")!.getAttribute("d")).toBe(qrPath(code.modules, 2));
    expect(s).toHaveClass("zen-m-2", "zen-block");
    // The caller's class is React's className on the svg, not on the host.
    expect(document.querySelector("zen-qr-code")!.getAttribute("class")).toBeNull();
  });

  it("is really drawn: the svg box is the size asked for", async () => {
    await render(`<zen-qr-code value="x" [size]="160" />`, { imports: [QRCode] });
    const r = svg().getBoundingClientRect();
    expect([r.width, r.height]).toEqual([160, 160]);
  });

  it("says why instead of drawing a code that cannot be encoded", async () => {
    await render(`<zen-qr-code [value]="v" ecc="H" />`, { componentProperties: { v: "x".repeat(4000) }, imports: [QRCode] });
    expect(svg()).toBeNull();
    const span = screen.getByRole("img");
    expect(span.tagName).toBe("SPAN");
    expect(span.getAttribute("aria-label")).toMatch(/^No QR code: too long for a QR code at level H \(4000 bytes\)$/);
    expect(span).toHaveAttribute("title", "too long for a QR code at level H (4000 bytes)");
    expect(span.style.minHeight).toBe("128px");
    expect(span).toHaveClass("zen-border-dashed", "zen-text-zen-error");
  });

  it("translates its name through the locale", async () => {
    await render(`<zen-locale-provider [messages]="m"><zen-qr-code value="x" /></zen-locale-provider>`, {
      componentProperties: { m: { "barcode.qrCode": "QR-Code" } },
      imports: [QRCode, LocaleProvider],
    });
    expect(screen.getByRole("img", { name: "QR-Code" })).toBeTruthy();
  });
});

describe("Barcode", () => {
  it("draws Code 128 bars from core's widths, quiet zone and text included", async () => {
    await render(`<zen-barcode value="ITM-0042" />`, { imports: [Barcode] });
    const c = encodeBarcode("ITM-0042", "code128");
    if (!c.ok) throw new Error("not encodable");
    const s = screen.getByRole("img", { name: "Code 128 ITM-0042" });
    const width = (c.length + 20) * 2;
    expect(s).toHaveAttribute("width", String(width));
    expect(s).toHaveAttribute("height", String(64 + 12 + 4));
    expect(s).toHaveAttribute("viewBox", `0 0 ${width} 80`);
    expect(s.querySelector("path")!.getAttribute("d")).toBe(expectedBars("ITM-0042", "code128"));
    // The first bar starts after 10 light modules.
    expect(s.querySelector("path")!.getAttribute("d")!.startsWith("M20 0h")).toBe(true);
    const text = s.querySelector("text")!;
    expect(text.textContent).toBe("ITM-0042");
    expect(text).toHaveAttribute("aria-hidden", "true");
    expect(text).toHaveAttribute("x", String(width / 2));
    expect(text).toHaveAttribute("y", String(64 + 2 + 12));
    expect(text).toHaveAttribute("font-size", "12");
    expect(text).toHaveAttribute("text-anchor", "middle");
  });

  it("adds EAN-13's check digit to the text and the name", async () => {
    await render(`<zen-barcode value="890123456789" format="ean13" />`, { imports: [Barcode] });
    const c = encodeBarcode("890123456789", "ean13");
    if (!c.ok) throw new Error("not encodable");
    expect(c.text).toHaveLength(13);
    expect(screen.getByRole("img", { name: `EAN-13 ${c.text}` })).toBeTruthy();
    expect(svg().querySelector("path")!.getAttribute("d")).toBe(expectedBars("890123456789", "ean13"));
  });

  it("scales by moduleWidth and height; showText=false drops the text and its band", async () => {
    await render(`<zen-barcode value="SI-26-0042" format="code39" [moduleWidth]="3" [height]="40" [quietZone]="5" [showText]="false" />`, { imports: [Barcode] });
    const c = encodeBarcode("SI-26-0042", "code39");
    if (!c.ok) throw new Error("not encodable");
    expect(svg()).toHaveAttribute("height", "40");
    expect(svg()).toHaveAttribute("width", String((c.length + 10) * 3));
    expect(svg().querySelector("text")).toBeNull();
    expect(svg().querySelector("path")!.getAttribute("d")).toBe(expectedBars("SI-26-0042", "code39", 3, 5, 40));
  });

  it("says why a value cannot be encoded, in place of the bars", async () => {
    await render(`<zen-barcode value="abc" format="code39" />`, { imports: [Barcode] });
    expect(svg()).toBeNull();
    const span = screen.getByRole("img");
    expect(span.getAttribute("aria-label")).toBe("No Code 39: Code 39 has no “a” (it holds 0–9, A–Z, space and - . $ / + %)");
    expect(span.style.minHeight).toBe("64px");
  });

  it("reports a wrong EAN-13 check digit with the right one", async () => {
    await render(`<zen-barcode value="4006381333932" format="ean13" />`, { imports: [Barcode] });
    expect(screen.getByRole("img").getAttribute("title")).toBe("the check digit should be 1");
  });
});
