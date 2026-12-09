import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  type OnInit,
  booleanAttribute,
  computed,
  input,
  model,
  output,
  signal,
  viewChild,
} from "@angular/core";
import type { ControlValueAccessor } from "@angular/forms";
import type { FormValueControl } from "@angular/forms/signals";
import { cn } from "@algorisys/zen-ui-core/cn";
import { Button } from "../button/button";
import { injectLocale } from "../locale/locale";
import { provideValueAccessor } from "../../lib/value-accessor";
import { seedModel } from "../../lib/seed-model";

export interface FileRejection {
  file: File;
  /** "size" | "type" | "max-files" */
  reason: "size" | "type" | "max-files";
  message: string;
}

const formatBytes = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
};

const matchesAccept = (file: File, accept: string | undefined): boolean => {
  if (!accept) return true;
  const tokens = accept
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return tokens.some((token) => {
    if (token.startsWith(".")) return file.name.toLowerCase().endsWith(token.toLowerCase());
    if (token.endsWith("/*")) return file.type.startsWith(token.slice(0, -1));
    return file.type === token;
  });
};

/**
 * FileUpload — the Angular port of React's `<FileUpload>`: a drag-and-drop
 * zone (role=button, Enter/Space open the picker) wrapping a native
 * `<input type="file">` that stays in the DOM, so it submits with a plain
 * `<form>` (`name`) and is announced correctly.
 *
 *   <zen-file-upload accept="image/*,.pdf" multiple [maxSize]="5 * 1024 * 1024"
 *     [(value)]="files" (error)="toast.error($event[0].message)" />
 *   <zen-file-upload [formControl]="attachments" />   ·   [formField]
 *
 * `accept` is forwarded to the input AND checked client-side (a drop does not
 * go through the picker's filter); `maxSize` rejects oversize files before
 * they reach `value`; `maxFiles` caps the count (1 unless `multiple`).
 * Rejections arrive as one batch on `(error)`.
 *
 * React's `label` ReactNode is a `[label]` content slot with the default
 * "Click to upload or drag and drop" as fallback; `helperText` is a string.
 */
@Component({
  selector: "zen-file-upload",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Button],
  providers: [provideValueAccessor(FileUpload)],
  host: {
    "[class]": "hostClasses()",
    "[attr.id]": "null",
    "[attr.name]": "null",
    "[attr.aria-label]": "null",
  },
  template: `
    <div
      role="button"
      [attr.tabindex]="isDisabled() ? -1 : 0"
      [attr.aria-disabled]="isDisabled() || null"
      [class]="zoneClasses()"
      (dragover)="onDragOver($event)"
      (dragleave)="isOver.set(false)"
      (drop)="onDrop($event)"
      (click)="onZoneClick($event)"
      (keydown)="onKeydown($event)"
      (blur)="markTouched()"
    >
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="zen-text-zen-muted-fg">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="17 8 12 3 7 8" />
        <line x1="12" y1="3" x2="12" y2="15" />
      </svg>
      <div class="zen-text-sm">
        <ng-content select="[label]"><span class="zen-font-medium">{{ locale.t("fileUpload.clickToUpload") }}</span>&ngsp;<span class="zen-text-zen-muted-fg">{{ locale.t("fileUpload.orDragAndDrop") }}</span></ng-content>
      </div>
      @if (helperText()) {
        <div class="zen-text-xs zen-text-zen-muted-fg">{{ helperText() }}</div>
      } @else if (maxSize()) {
        <div class="zen-text-xs zen-text-zen-muted-fg">{{ maxText() }}</div>
      }
      <input
        #field
        type="file"
        class="zen-sr-only"
        [attr.id]="id() ?? null"
        [attr.name]="name() || null"
        [attr.accept]="accept() ?? null"
        [attr.aria-label]="ariaLabel() ?? null"
        [multiple]="multiple()"
        [disabled]="isDisabled()"
        (change)="onInputChange($event)"
      />
    </div>

    @if (showFileList() && value().length > 0) {
      <ul class="zen-m-0 zen-flex zen-list-none zen-flex-col zen-gap-1 zen-p-0 zen-text-sm">
        @for (file of value(); track $index) {
          <li class="zen-flex zen-items-center zen-gap-3 zen-rounded-zen-sm zen-border zen-border-zen-border zen-bg-zen-background zen-px-3 zen-py-2">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="zen-text-zen-muted-fg zen-shrink-0">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
            <div class="zen-flex zen-flex-col zen-min-w-0 zen-flex-1">
              <span class="zen-truncate zen-font-medium">{{ file.name }}</span>
              <span class="zen-text-xs zen-text-zen-muted-fg">{{ bytes(file.size) }}</span>
            </div>
            <button
              zenButton
              variant="ghost"
              color="neutral"
              size="sm"
              [attr.aria-label]="locale.t('fileUpload.removeFile', { name: file.name })"
              [disabled]="isDisabled()"
              (click)="$event.stopPropagation(); removeAt($index)"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </li>
        }
      </ul>
    }
  `,
})
export class FileUpload implements OnInit, ControlValueAccessor, FormValueControl<File[]> {
  /** The selected files. Two-way: `[(value)]`. */
  readonly value = model<File[]>([]);
  /** Seeds an uncontrolled upload once; does not emit. */
  readonly defaultValue = input<File[]>();
  /** Forwarded to the input and checked client-side (`image/*`, `.pdf`, `application/pdf`). */
  readonly accept = input<string>();
  /** Max bytes per file. */
  readonly maxSize = input<number>();
  /** Max total file count. Defaults to 1 unless `multiple` is true. */
  readonly maxFiles = input<number>();
  readonly multiple = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly touched = model(false);
  /** Replaces the default "Max 5 MB per file" line. */
  readonly helperText = input<string>();
  /** Show the selected file list inline. Default true. */
  readonly showFileList = input(true, { transform: booleanAttribute });
  /** Typed `string` (not optional): signal forms bind the field name into it. Forwarded to the input. */
  readonly name = input<string>("");
  /** Forwarded to the native file input. */
  readonly id = input<string>();
  /** Forwarded to the native file input, as React spreads its input props. */
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly userClass = input<string>("", { alias: "class" });
  /** Each batch of rejected files (size / type / count). React's `onError`. */
  // eslint-disable-next-line @angular-eslint/no-output-native -- React's name (onError); nothing inside this component fires a native `error` event.
  readonly error = output<FileRejection[]>();

  protected readonly locale = injectLocale();
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>("field");
  private readonly formDisabled = signal(false);
  protected readonly isOver = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  private readonly effectiveMax = computed(() => this.maxFiles() ?? (this.multiple() ? Infinity : 1));

  protected readonly hostClasses = computed(() => cn("zen-flex zen-flex-col zen-gap-2", this.userClass()));
  protected readonly zoneClasses = computed(() =>
    cn(
      "zen-rounded-zen-md zen-border-2 zen-border-dashed zen-p-6 zen-text-center zen-transition-colors zen-cursor-pointer",
      "zen-flex zen-flex-col zen-items-center zen-justify-center zen-gap-2",
      this.isOver() ? "zen-border-zen-primary zen-bg-zen-primary-soft" : "zen-border-zen-border zen-bg-zen-muted",
      "hover:zen-bg-zen-muted",
      this.isDisabled() && "zen-opacity-50 zen-cursor-not-allowed zen-pointer-events-none",
      "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-offset-2",
    ),
  );
  protected readonly maxText = computed(() => {
    const max = this.effectiveMax();
    return this.locale.t("fileUpload.maxPerFile", {
      size: formatBytes(this.maxSize() ?? 0),
      suffix: this.multiple() && max !== Infinity ? this.locale.t("fileUpload.upToFiles", { max }) : "",
    });
  });
  protected readonly bytes = formatBytes;

  private onChange: (v: File[]) => void = () => {};
  private onTouched: () => void = () => {};

  ngOnInit(): void {
    const d = this.defaultValue();
    if (d !== undefined && this.value().length === 0) seedModel(this.value, d);
  }

  protected onDragOver(e: DragEvent): void {
    e.preventDefault();
    if (!this.isDisabled()) this.isOver.set(true);
  }

  protected onDrop(e: DragEvent): void {
    e.preventDefault();
    this.isOver.set(false);
    if (this.isDisabled()) return;
    const files = e.dataTransfer?.files;
    if (files?.length) this.validateAndSet(files);
  }

  protected onZoneClick(e: MouseEvent): void {
    // The picker's own click bubbles back here; opening it again is a no-op at best.
    if (this.isDisabled() || e.target === this.field().nativeElement) return;
    this.field().nativeElement.click();
  }

  protected onKeydown(e: KeyboardEvent): void {
    if (this.isDisabled()) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      this.field().nativeElement.click();
    }
  }

  protected onInputChange(e: Event): void {
    const input = e.target as HTMLInputElement;
    if (input.files?.length) this.validateAndSet(input.files);
    // reset so the same file can be re-selected after removal
    input.value = "";
  }

  protected markTouched(): void {
    this.touched.set(true);
    this.onTouched();
  }

  private validateAndSet(next: FileList | File[]): void {
    const maxSize = this.maxSize();
    const accept = this.accept();
    const max = this.effectiveMax();
    const rejected: FileRejection[] = [];
    const accepted: File[] = [];

    for (const f of Array.from(next)) {
      if (typeof maxSize === "number" && f.size > maxSize) {
        rejected.push({ file: f, reason: "size", message: this.locale.t("fileUpload.rejectSize", { name: f.name, size: formatBytes(maxSize) }) });
        continue;
      }
      if (!matchesAccept(f, accept)) {
        rejected.push({ file: f, reason: "type", message: this.locale.t("fileUpload.rejectType", { name: f.name }) });
        continue;
      }
      accepted.push(f);
    }

    // Combine with existing if multiple; else replace.
    let files = this.multiple() ? [...this.value(), ...accepted] : accepted.slice(0, 1);
    if (files.length > max) {
      for (const f of files.slice(max)) {
        rejected.push({ file: f, reason: "max-files", message: this.locale.t("fileUpload.rejectMaxFiles", { max, name: f.name }) });
      }
      files = files.slice(0, max);
    }

    if (rejected.length > 0) this.error.emit(rejected);
    this.commit(files);
  }

  protected removeAt(idx: number): void {
    this.commit(this.value().filter((_, i) => i !== idx));
  }

  private commit(files: File[]): void {
    // React calls onValueChange on every accepted batch, even an unchanged
    // empty one; a fresh array makes the model emit the same way.
    this.value.set(files);
    this.onChange(files);
  }

  writeValue(v: unknown): void {
    this.value.set(Array.isArray(v) ? (v as File[]) : []);
  }
  registerOnChange(fn: (v: File[]) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.formDisabled.set(d);
  }
}
