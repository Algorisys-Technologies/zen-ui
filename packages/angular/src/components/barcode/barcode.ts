import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input, numberAttribute } from "@angular/core";
import {
  encodeBarcode,
  encodeQr,
  qrPath,
  type BarcodeFormat,
  type QrEcc,
  type CodeError as CodeErrorResult,
} from "@algorisys/zen-ui-core/barcode";
import { cn } from "@algorisys/zen-ui-core/cn";
import { injectLocale, type MessageKey } from "../locale/locale";

export type { BarcodeFormat, QrEcc };

const CODE = "zen-block zen-shrink-0";
const ERROR =
  "zen-inline-flex zen-max-w-full zen-items-center zen-justify-center zen-rounded-zen-sm zen-border zen-border-dashed zen-border-zen-error zen-p-2 zen-text-center zen-text-xs zen-text-zen-error";

const FORMAT_NAME: Record<BarcodeFormat, string> = { code128: "Code 128", ean13: "EAN-13", code39: "Code 39" };

/** What a code that cannot be drawn shows instead: core's reason, in the catalogue's words. */
interface ErrorView {
  text: string;
  message: string;
}

function errorView(locale: ReturnType<typeof injectLocale>, m: CodeErrorResult, what: string): ErrorView {
  // The catalogue's sentence for core's error code; core's English when it has none.
  const message = m.code ? locale.t(`barcode.error.${m.code}` as MessageKey, m.values) : m.error;
  return { message, text: locale.t("barcode.noCode", { what, message }) };
}

/**
 * QRCode — the Angular port of React's `<QRCode>`: a QR code drawn as SVG, for
 * screens and for print (the e-invoice's signed QR, a gate pass).
 *
 *   <zen-qr-code [value]="signedQr" ecc="M" [size]="160" label="e-invoice QR" />
 *
 * The encoding is core's (`@algorisys/zen-ui-core/barcode`, decoded by an
 * independent reader in check:barcode), so the same value draws the same
 * modules in every binding. Dark on light whatever the theme
 * (`--zen-code-dark` / `--zen-code-light`), the quiet zone is part of the
 * drawing, and a value that cannot be encoded shows why in place of the code.
 *
 * The host is `display: contents`; React's root (the `<svg>`, or the error
 * `<span>`) is rendered inside it and takes `class`, as React's `className`.
 */
@Component({
  selector: "zen-qr-code",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents", "[attr.class]": "null" },
  template: `
    @let c = code();
    @if (c.ok) {
      <svg
        role="img"
        [attr.aria-label]="label() ?? locale.t('barcode.qrCode')"
        [attr.data-version]="c.version"
        [attr.data-ecc]="c.ecc"
        [attr.width]="size()"
        [attr.height]="size()"
        [attr.viewBox]="'0 0 ' + n() + ' ' + n()"
        shape-rendering="crispEdges"
        [attr.class]="svgClass()"
      >
        <rect [attr.width]="n()" [attr.height]="n()" fill="var(--zen-code-light)" />
        <path [attr.d]="path()" fill="var(--zen-code-dark)" />
      </svg>
    } @else {
      @let e = error()!;
      <span role="img" [attr.aria-label]="e.text" [attr.title]="e.message" [style.min-height.px]="size()" [attr.class]="errorClass()">{{ e.text }}</span>
    }
  `,
})
export class QRCode {
  readonly value = input.required<string>();
  /** Error correction: L 7%, M 15% (default), Q 25%, H 30% of the code can be damaged or covered. */
  readonly ecc = input<QrEcc>();
  /** Width and height in px, quiet zone included. Default 128. */
  readonly size = input(128, { transform: numberAttribute });
  /** Light modules round the code. Default 4, the standard's minimum. */
  readonly quietZone = input(4, { transform: numberAttribute });
  /** The smallest version (a fixed size on a printed form). */
  readonly minVersion = input<number | undefined, unknown>(undefined, {
    transform: (v: unknown) => (v === undefined || v === null || v === "" ? undefined : numberAttribute(v)),
  });
  /** What it is, for assistive tech: "e-invoice QR". Default "QR code". */
  readonly label = input<string>();
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly locale = injectLocale();
  protected readonly code = computed(() => encodeQr(this.value(), { ecc: this.ecc(), minVersion: this.minVersion() }));
  protected readonly n = computed(() => {
    const c = this.code();
    return c.ok ? c.size + this.quietZone() * 2 : 0;
  });
  protected readonly path = computed(() => {
    const c = this.code();
    return c.ok ? qrPath(c.modules, this.quietZone()) : "";
  });
  protected readonly error = computed(() => {
    const c = this.code();
    return c.ok ? null : errorView(this.locale, c, this.locale.t("barcode.qrCode"));
  });
  protected readonly svgClass = computed(() => cn(CODE, this.userClass()));
  protected readonly errorClass = computed(() => cn(ERROR, this.userClass()));
}

/**
 * Barcode — the Angular port of React's `<Barcode>`: Code 128 (any ASCII),
 * EAN-13 (the check digit added to 12 digits, checked on 13) and Code 39,
 * drawn as one SVG path with the value printed under the bars.
 *
 *   <zen-barcode value="ITM-0042" />
 *   <zen-barcode value="400638133393" format="ean13" />
 *
 * The bars are core's widths in modules, scaled by `moduleWidth`; 10 light
 * modules either side are the quiet zone. Same host contract as QRCode.
 */
@Component({
  selector: "zen-barcode",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents", "[attr.class]": "null" },
  template: `
    @let c = code();
    @if (c.ok) {
      @let g = geometry();
      <svg
        role="img"
        [attr.aria-label]="label() ?? formatName() + ' ' + c.text"
        [attr.width]="g.width"
        [attr.height]="g.height"
        [attr.viewBox]="'0 0 ' + g.width + ' ' + g.height"
        shape-rendering="crispEdges"
        [attr.class]="svgClass()"
      >
        <rect [attr.width]="g.width" [attr.height]="g.height" fill="var(--zen-code-light)" />
        <path [attr.d]="g.d" fill="var(--zen-code-dark)" />
        @if (showText()) {
          <text
            [attr.x]="g.width / 2"
            [attr.y]="height() + moduleWidth() + g.textSize"
            text-anchor="middle"
            [attr.font-size]="g.textSize"
            font-family="var(--zen-font-mono)"
            fill="var(--zen-code-dark)"
            aria-hidden="true"
          >{{ c.text }}</text>
        }
      </svg>
    } @else {
      @let e = error()!;
      <span role="img" [attr.aria-label]="e.text" [attr.title]="e.message" [style.min-height.px]="height()" [attr.class]="errorClass()">{{ e.text }}</span>
    }
  `,
})
export class Barcode {
  readonly value = input.required<string>();
  /** Default "code128" (any ASCII). "ean13": 12 digits (the check digit is added) or 13. "code39": 0–9, A–Z, space, - . $ / + %. */
  readonly format = input<BarcodeFormat>("code128");
  /** Height of the bars in px. Default 64. */
  readonly height = input(64, { transform: numberAttribute });
  /** Width of the narrowest bar in px. Default 2. Print at 1 px and many scanners miss it. */
  readonly moduleWidth = input(2, { transform: numberAttribute });
  /** The value printed under the bars. Default true. */
  readonly showText = input(true, { transform: booleanAttribute });
  /** Light modules either side. Default 10. */
  readonly quietZone = input(10, { transform: numberAttribute });
  /** What it is, for assistive tech. Default: the format and the value. */
  readonly label = input<string>();
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly locale = injectLocale();
  protected readonly code = computed(() => encodeBarcode(this.value(), this.format()));
  protected readonly formatName = computed(() => FORMAT_NAME[this.format()]);
  protected readonly geometry = computed(() => {
    const c = this.code();
    const unit = this.moduleWidth();
    const quiet = this.quietZone();
    const barHeight = this.height();
    if (!c.ok) return { width: 0, height: 0, textSize: 0, d: "" };
    const textSize = Math.max(10, unit * 6);
    const width = (c.length + quiet * 2) * unit;
    const height = barHeight + (this.showText() ? textSize + unit * 2 : 0);
    // Bars as one path: each dark run a rectangle, in module units scaled by `unit`.
    let x = quiet;
    let d = "";
    c.widths.forEach((w, i) => {
      if (i % 2 === 0) d += `M${x * unit} 0h${w * unit}v${barHeight}h${-w * unit}z`;
      x += w;
    });
    return { width, height, textSize, d };
  });
  protected readonly error = computed(() => {
    const c = this.code();
    return c.ok ? null : errorView(this.locale, c, this.formatName());
  });
  protected readonly svgClass = computed(() => cn(CODE, this.userClass()));
  protected readonly errorClass = computed(() => cn(ERROR, this.userClass()));
}
