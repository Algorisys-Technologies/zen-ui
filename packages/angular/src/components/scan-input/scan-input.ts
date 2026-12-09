import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  effect,
  input,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import { classifyEntry, createScanBuffer, type KeyAt, type ScanOptions } from "@algorisys/zen-ui-core/scan";
import { cn } from "@algorisys/zen-ui-core/cn";
import { Icon } from "../icon/icon";
import { injectLocale } from "../locale/locale";
import { uniqueId } from "../../lib/id";

export type ScanSource = "scanner" | "keyboard";

type Status =
  | { kind: "idle" }
  | { kind: "checking"; code: string }
  | { kind: "accepted"; code: string }
  | { kind: "error"; message: string };

const isEditable = (el: EventTarget | null) =>
  el instanceof HTMLElement &&
  (el.isContentEditable || el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement);

/**
 * ScanInput — the Angular port of React's `<ScanInput>`: a field for a USB
 * ("keyboard wedge") barcode scanner, which types like a keyboard.
 *
 *   <zen-scan-input [onScan]="check" />
 *   check = async (code: string, { source }: { source: ScanSource }) => {
 *     const wo = await api.workOrder(code);
 *     if (!wo) return `No work order ${code}`;   // shown as the error
 *   };
 *
 * Enter submits whatever is in the field, and `source` says whether a scanner
 * or a person put it there — judged by the keydown timestamps (core/scan's
 * `classifyEntry`: every gap within `maxGapMs`, at least `minLength`
 * characters, no Backspace). `allowTyping=false` refuses typed codes.
 *
 * `onScan` is an INPUT, not an output: it returns the verdict (an error
 * message, a promise of one, or nothing for accepted), which an output cannot.
 * A later scan wins over a slower earlier lookup.
 *
 * `captureGlobal` also catches scans made while focus is NOT in any editable
 * field (a capture-phase document listener and core's `createScanBuffer`).
 *
 * Not a form control: the field is uncontrolled on purpose, as in React — the
 * key timings and the text are read together at Enter.
 */
@Component({
  selector: "zen-scan-input",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  host: { "[class]": "hostClasses()" },
  template: `
    <label [attr.for]="fieldId" class="zen-text-sm zen-font-medium zen-text-zen-foreground">{{ label() ?? locale.t("scan.label") }}</label>
    <div class="zen-relative">
      <span class="zen-pointer-events-none zen-absolute zen-inset-y-0 zen-start-3 zen-flex zen-items-center zen-text-zen-muted-fg" aria-hidden="true">
        <svg zenIcon name="scan-barcode" [size]="20"></svg>
      </span>
      <input
        #field
        [id]="fieldId"
        type="text"
        inputmode="text"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        [disabled]="disabled()"
        [attr.placeholder]="placeholder() ?? null"
        [attr.aria-invalid]="status().kind === 'error' ? 'true' : null"
        [attr.aria-describedby]="statusId"
        [class]="fieldClasses"
        (keydown)="onKeydown($event)"
        (input)="onInput()"
      />
    </div>
    <p [id]="statusId" role="status" [class]="statusClasses()">
      @if (status().kind === "accepted") {
        <svg zenIcon name="check" [size]="16"></svg>
      }
      @if (status().kind === "error") {
        <svg zenIcon name="error" [size]="16"></svg>
      }{{ line() }}</p>
  `,
})
export class ScanInput {
  /** Checks a code. Return an error message (or a promise of one) to refuse it; nothing accepts it. */
  readonly onScan = input.required<(code: string, info: { source: ScanSource }) => string | void | Promise<string | void>>();
  /** Shown above the field. Defaults to "Scan or type a code". */
  readonly label = input<string>();
  readonly placeholder = input<string>();
  /** Refuse codes that were typed rather than scanned. Default true (typing allowed). */
  readonly allowTyping = input(true, { transform: booleanAttribute });
  /** Also catch scans made while focus is not in any field. */
  readonly captureGlobal = input(false, { transform: booleanAttribute });
  /** Timing thresholds and terminators; see core/scan. */
  readonly scanOptions = input<Partial<ScanOptions>>();
  /** Clear the field after a submission. Default true. */
  readonly clearOnScan = input(true, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly locale = injectLocale();
  protected readonly fieldId = uniqueId("zen-scan");
  protected readonly statusId = `${this.fieldId}-status`;
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>("field");
  protected readonly status = signal<Status>({ kind: "idle" });
  private keys: KeyAt[] = [];
  private seq = 0;

  protected readonly hostClasses = computed(() => cn("zen-flex zen-w-full zen-flex-col zen-gap-1.5", this.userClass()));
  protected readonly fieldClasses = cn(
    "zen-flex zen-h-12 zen-w-full zen-rounded-zen-md zen-border zen-border-solid zen-border-zen-border zen-bg-zen-background zen-ps-11 zen-pe-3 zen-font-mono zen-text-lg",
    "placeholder:zen-font-sans placeholder:zen-text-base placeholder:zen-text-zen-muted-fg",
    "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-offset-2",
    "disabled:zen-cursor-not-allowed disabled:zen-opacity-50",
    "aria-[invalid=true]:zen-border-zen-error",
  );
  protected readonly statusClasses = computed(() => {
    const kind = this.status().kind;
    return cn(
      "zen-m-0 zen-flex zen-min-h-5 zen-items-center zen-gap-1.5 zen-text-sm",
      kind === "error" ? "zen-font-medium zen-text-zen-error" : kind === "accepted" ? "zen-text-zen-success-soft-fg" : "zen-text-zen-muted-fg",
    );
  });
  protected readonly line = computed(() => {
    const s = this.status();
    if (s.kind === "checking") return this.locale.t("scan.checking", { code: s.code });
    if (s.kind === "accepted") return this.locale.t("scan.accepted", { code: s.code });
    if (s.kind === "error") return s.message;
    return this.captureGlobal() ? this.locale.t("scan.listening") : "";
  });

  constructor() {
    effect((onCleanup) => {
      if (!this.captureGlobal()) return;
      // Read when capture starts, as React and Solid do: the buffer is built once.
      const options = untracked(() => this.scanOptions());
      const buffer = createScanBuffer(options);
      let flushTimer: ReturnType<typeof setTimeout> | undefined;
      const gap = options?.maxGapMs ?? 35;
      const onDocKey = (e: KeyboardEvent) => {
        if (e.defaultPrevented || isEditable(e.target)) return;
        const code = buffer.push(e.key, e.timeStamp);
        clearTimeout(flushTimer);
        if (code) {
          e.preventDefault(); // the Enter that ended a scan must not also click a focused button
          void this.submit(code, "scanner");
        } else if (buffer.pending()) {
          flushTimer = setTimeout(() => {
            const late = buffer.flush(performance.now());
            if (late) void this.submit(late, "scanner");
          }, gap + 15);
        }
      };
      document.addEventListener("keydown", onDocKey, true);
      onCleanup(() => {
        document.removeEventListener("keydown", onDocKey, true);
        clearTimeout(flushTimer);
      });
    });
  }

  protected onKeydown(e: KeyboardEvent): void {
    if (e.key === "Enter") {
      e.preventDefault();
      const source = classifyEntry(this.keys, this.scanOptions());
      this.keys = [];
      void this.submit(this.field().nativeElement.value, source);
      return;
    }
    this.keys.push({ key: e.key, at: e.timeStamp });
  }

  /** A field emptied by hand starts a fresh timing record. */
  protected onInput(): void {
    if (this.field().nativeElement.value === "") this.keys = [];
  }

  private async submit(raw: string, source: ScanSource): Promise<void> {
    const code = raw.trim();
    if (!code || this.disabled()) return;
    if (this.clearOnScan()) this.field().nativeElement.value = "";
    if (source === "keyboard" && !this.allowTyping()) {
      this.status.set({ kind: "error", message: this.locale.t("scan.typed", { code }) });
      return;
    }
    // A later scan wins: a slow lookup finishing after a newer one must not
    // overwrite its result.
    const mine = ++this.seq;
    this.status.set({ kind: "checking", code });
    let error: string | void;
    try {
      error = await this.onScan()(code, { source });
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
    if (mine !== this.seq) return;
    this.status.set(error ? { kind: "error", message: error } : { kind: "accepted", code });
  }
}
