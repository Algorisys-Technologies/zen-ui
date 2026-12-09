import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  type OnInit,
  booleanAttribute,
  computed,
  input,
  linkedSignal,
  model,
  output,
  signal,
  viewChild,
} from "@angular/core";
import type { ControlValueAccessor } from "@angular/forms";
import type { FormValueControl } from "@angular/forms/signals";
import { cn } from "@algorisys/zen-ui-core/cn";
import { injectLocale } from "../locale/locale";
import { provideValueAccessor } from "../../lib/value-accessor";
import { seedModel } from "../../lib/seed-model";

export type SearchSize = "sm" | "md" | "lg";

const SIZES: Record<SearchSize, { field: string; pad: string; icon: string }> = {
  sm: { field: "zen-h-9 zen-text-sm", pad: "zen-ps-9 zen-pe-9", icon: "zen-left-2.5" },
  md: { field: "zen-h-zen-control zen-text-sm", pad: "zen-ps-10 zen-pe-10", icon: "zen-left-3" },
  lg: { field: "zen-h-11 zen-text-base", pad: "zen-ps-11 zen-pe-11", icon: "zen-left-3.5" },
};

/**
 * Search — the Angular port of React's `<Search>`: magnifier, a
 * `type="search"` field (role=searchbox), and a labelled clear button that
 * appears with text, empties the field, emits `clear` and returns focus.
 *
 *   <zen-search [(value)]="q" placeholder="Search components" aria-label="Search components" />
 *   <zen-search [formControl]="q" />   ·   <zen-search [formField]="f.q" />
 *
 * The host is a wrapper (React renders a <div>), so the attributes that belong
 * to the field — `id`, `name`, `placeholder`, `aria-label` — are inputs it
 * forwards to the <input>, and are removed from the host.
 */
@Component({
  selector: "zen-search",
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [provideValueAccessor(Search)],
  host: {
    "[class]": "hostClasses()",
    "[attr.id]": "null",
    "[attr.aria-label]": "null",
    "[attr.name]": "null",
    "[attr.placeholder]": "null",
  },
  template: `
    <span aria-hidden="true" [class]="iconClasses()">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></svg>
    </span>
    <input
      #field
      type="search"
      [attr.id]="id() ?? null"
      [attr.name]="name() || null"
      [attr.placeholder]="placeholder() ?? null"
      [attr.aria-label]="ariaLabel() ?? null"
      [attr.aria-invalid]="invalid() || null"
      [value]="current()"
      [disabled]="isDisabled()"
      [class]="fieldClasses()"
      (input)="setValue($any($event.target).value)"
      (blur)="touched.set(true); onTouched()"
    />
    @if (current().length > 0 && !isDisabled()) {
      <button type="button" [attr.aria-label]="clearText()" [class]="clearClasses" (click)="onClearClick()">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
      </button>
    }
  `,
})
export class Search implements OnInit, ControlValueAccessor, FormValueControl<string> {
  /** Two-way: `[(value)]`. */
  readonly value = model<string>("");
  readonly defaultValue = input<string>();
  readonly size = input<SearchSize>("md");
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly touched = model(false);
  readonly placeholder = input<string>();
  /** Typed `string` (not optional): signal forms bind the field name into it. */
  readonly name = input<string>("");
  readonly id = input<string>();
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  /** Accessible label for the clear button. Defaults to the locale's. */
  readonly clearLabel = input<string>();
  readonly userClass = input<string>("", { alias: "class" });
  /** Fired when the clear button empties the field. */
  readonly clear = output<void>();

  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>("field");
  private readonly locale = injectLocale();
  private readonly formDisabled = signal(false);
  /** What the field shows: the bound value, or what the user typed since. */
  protected readonly current = linkedSignal(() => this.value());
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly clearText = computed(() => this.clearLabel() ?? this.locale.t("search.clear"));
  protected readonly hostClasses = computed(() => cn("zen-relative zen-block zen-w-full", this.userClass()));
  protected readonly iconClasses = computed(() =>
    cn("zen-pointer-events-none zen-absolute zen-top-1/2 -zen-translate-y-1/2 zen-text-zen-muted-fg zen-flex", SIZES[this.size()].icon),
  );
  protected readonly fieldClasses = computed(() =>
    cn(
      "zen-w-full zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-background zen-py-2",
      SIZES[this.size()].field,
      SIZES[this.size()].pad,
      "placeholder:zen-text-zen-muted-fg",
      "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-offset-2",
      "disabled:zen-cursor-not-allowed disabled:zen-opacity-50",
      "[&::-webkit-search-cancel-button]:zen-appearance-none",
    ),
  );
  protected readonly clearClasses = cn(
    "zen-absolute zen-top-1/2 -zen-translate-y-1/2 zen-end-2.5 zen-p-0 zen-border-0 zen-bg-transparent zen-cursor-pointer",
    "zen-inline-flex zen-items-center zen-justify-center zen-h-5 zen-w-5 zen-rounded-zen-full",
    "zen-text-zen-muted-fg hover:zen-text-zen-foreground hover:zen-bg-zen-muted",
    "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
  );

  private onChange: (v: string) => void = () => {};
  protected onTouched: () => void = () => {};

  ngOnInit(): void {
    // defaultValue seeds an uncontrolled field once; it does not emit, as in React.
    const d = this.defaultValue();
    if (d !== undefined && this.value() === "") seedModel(this.value, d);
  }

  protected setValue(next: string): void {
    this.current.set(next);
    this.value.set(next);
    this.onChange(next);
  }

  protected onClearClick(): void {
    this.setValue("");
    this.clear.emit();
    this.field().nativeElement.focus();
  }

  /** Focus the field. */
  focus(): void {
    this.field().nativeElement.focus();
  }

  writeValue(v: unknown): void {
    const s = typeof v === "string" ? v : "";
    this.current.set(s);
    this.value.set(s);
  }
  registerOnChange(fn: (v: string) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.formDisabled.set(d);
  }
}
