import {
  ChangeDetectionStrategy,
  Component,
  type OnInit,
  booleanAttribute,
  computed,
  effect,
  input,
  model,
  numberAttribute,
  output,
  signal,
  untracked,
} from "@angular/core";
import type { ControlValueAccessor } from "@angular/forms";
import type { FormValueControl } from "@angular/forms/signals";
import { cn } from "@algorisys/zen-ui-core/cn";
import { Button } from "../button/button";
import { injectLocale } from "../locale/locale";
import { Popover, PopoverContent, PopoverTrigger } from "../popover/popover";
import { provideValueAccessor } from "../../lib/value-accessor";
import { seedModel } from "../../lib/seed-model";
import { ComboboxList, type ComboboxOption } from "./combobox-list";
import { asyncSearch, narrowWhileSearching, widthCss } from "./search";

const CHIP = [
  "zen-inline-flex zen-items-center zen-gap-1 zen-px-1.5 zen-py-0.5",
  "zen-text-xs zen-font-medium",
  "zen-rounded-zen-sm zen-bg-zen-primary-soft zen-text-zen-primary-soft-fg",
  "zen-max-w-[10rem]",
];
const CHIP_REMOVE = [
  "zen-inline-flex zen-items-center zen-justify-center",
  "zen-h-3.5 zen-w-3.5 zen-rounded-zen-full zen-bg-transparent zen-border-0 zen-cursor-pointer",
  "zen-text-current zen-opacity-70 hover:zen-opacity-100 hover:zen-bg-black/10",
  "focus-visible:zen-outline-none focus-visible:zen-ring-1 focus-visible:zen-ring-zen-ring",
];
const CLEAR_ALL = [
  "zen-w-full zen-text-start zen-text-xs zen-px-2 zen-py-1 zen-rounded-zen-sm",
  "zen-text-zen-muted-fg hover:zen-text-zen-foreground hover:zen-bg-zen-muted",
  "zen-bg-transparent zen-border-0 zen-cursor-pointer",
  "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
];

/**
 * MultiCombobox — the multi-select sibling of Combobox. Selected values render
 * as removable chips inside the trigger (up to `maxDisplayed`, then "+N more");
 * choosing an option in the panel toggles it and the panel STAYS open, so
 * several can be picked in a row. A "Clear all" button sits under the list
 * while anything is selected.
 *
 *   <zen-multi-combobox [options]="roles" [(value)]="picked" placeholder="Pick roles" />
 *
 * Same overlay, list, async and creatable machinery as Combobox (see there);
 * returning the new option from `onCreate` APPENDS it to the selection. Chips
 * keep their labels when the async result page rotates away from them (a label
 * cache, as React's). A chip's ✕ is a `<span role="button">` — a real button
 * cannot nest in the trigger button — that removes the value on click, Enter or
 * Space without opening the panel.
 *
 * React's `onValueChange(values, options)` is `[(value)]` / `(valueChange)`
 * plus `(optionsChange)` for the options. Forms: ControlValueAccessor and
 * signal forms (a `string[]` value).
 */
@Component({
  selector: "zen-multi-combobox",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Popover, PopoverTrigger, PopoverContent, Button, ComboboxList],
  providers: [provideValueAccessor(MultiCombobox)],
  host: {
    style: "display: contents",
    "[attr.class]": "null",
    "[attr.aria-label]": "null",
    "[attr.aria-describedby]": "null",
  },
  template: `
    <zen-popover [open]="open()" (openChange)="setOpen(!!$event)">
      <!-- eslint-disable-next-line @angular-eslint/template/role-has-required-aria -- zenPopoverTrigger binds aria-expanded and aria-controls on this element; the rule reads only the template -->
      <button role="combobox"
        zenButton
        zenPopoverTrigger
        variant="outline"
        color="neutral"
        [attr.aria-label]="ariaLabel() ?? null"
        [attr.aria-describedby]="ariaDescribedby() ?? null"
        [disabled]="isDisabled()"
        [class]="triggerClass()"
        [style.min-width]="widthCss()"
        (blur)="onBlur()"
      >
        <span class="zen-flex zen-flex-wrap zen-items-center zen-gap-1 zen-flex-1 zen-min-w-0">
          @if (value().length === 0) {<ng-container>{{ placeholder() ?? locale.t("combobox.placeholder") }}</ng-container>} @else {
            @for (chip of chips(); track chip.value) {
              <span [class]="chipClass">
                <span class="zen-truncate">{{ chip.label }}</span>
                <span
                  role="button"
                  tabindex="0"
                  [attr.aria-label]="locale.t('combobox.remove', { label: chip.label })"
                  [class]="chipRemoveClass"
                  (click)="removeFromChip($event, chip.value)"
                  (keydown)="onChipKeydown($event, chip.value)"
                  (pointerdown)="$event.stopPropagation()"
                >
                  <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                </span>
              </span>
            }
            @if (overflow() > 0) {
              <span class="zen-text-xs zen-text-zen-muted-fg zen-ml-0.5">{{ locale.t("multiCombobox.more", { count: overflow() }) }}</span>
            }
          }
        </span>
        <svg iconRight width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9" /></svg>
      </button>
      <ng-template zenPopoverContent align="start" panelClass="zen-p-0" [panelStyle]="panelStyle()">
        <zen-combobox-list
          [options]="listOptions()"
          [shouldFilter]="!isAsync()"
          [(query)]="query"
          [placeholder]="searchPlaceholder() ?? locale.t('combobox.searchPlaceholder')"
          [emptyMessage]="emptyMessage() ?? locale.t('combobox.noResults')"
          [loading]="isAsync() && loading()"
          [loadingText]="locale.t('combobox.searching')"
          [loadingLabel]="locale.t('combobox.loading')"
          [chosen]="value()"
          [creatable]="creatable() && !!onCreate()"
          [createLabel]="createLabel() ?? locale.t('combobox.create')"
          (pick)="toggle($event)"
          (create)="createTyped($event)"
        >
          @if (showClearAll() && value().length > 0) {
            <div class="zen-border-t zen-border-zen-border zen-p-1">
              <button type="button" [class]="clearAllClass" (click)="update([])">{{ locale.t("multiCombobox.clearAll", { count: value().length }) }}</button>
            </div>
          }
        </zen-combobox-list>
      </ng-template>
    </zen-popover>
  `,
})
export class MultiCombobox implements OnInit, ControlValueAccessor, FormValueControl<string[]> {
  readonly options = input<ComboboxOption[]>();
  /** Async loader (server-driven). Called on every input change, debounced. */
  readonly onSearch = input<(query: string) => Promise<ComboboxOption[]>>();
  /** Two-way: `[(value)]`. */
  readonly value = model<string[]>([]);
  readonly defaultValue = input<string[]>();
  readonly placeholder = input<string>();
  readonly searchPlaceholder = input<string>();
  readonly emptyMessage = input<string>();
  readonly debounceMs = input(250, { transform: numberAttribute });
  /** Offer to create the typed text when it matches no option's label. Needs `onCreate`. */
  readonly creatable = input(false, { transform: booleanAttribute });
  /** Adding the option to your list is yours; RETURN it and it is appended to the selection. */
  readonly onCreate = input<(label: string) => ComboboxOption | void>();
  /** Verb on the create row — `Create "foo"`. Default "Create". */
  readonly createLabel = input<string>();
  /** Trigger minimum width: a number is px. Defaults to 240. */
  readonly width = input<number | string>(240);
  /** How many chips show in the trigger before collapsing into "+N more". Default 3. */
  readonly maxDisplayed = input(3, { transform: numberAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly touched = model(false);
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  /** Points the trigger at a hint or error message (an id), as on Input. */
  readonly ariaDescribedby = input<string>(undefined, { alias: "aria-describedby" });
  readonly userClass = input<string>("", { alias: "class" });
  /** A "Clear all" button inside the panel while anything is selected. Default true. */
  readonly showClearAll = input(true, { transform: booleanAttribute });
  /** The selected options — the second argument of React's `onValueChange`. */
  readonly optionsChange = output<ComboboxOption[]>();

  protected readonly locale = injectLocale();
  protected readonly open = signal(false);
  protected readonly query = signal("");
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly isAsync = computed(() => typeof this.onSearch() === "function");

  private readonly search = asyncSearch({
    fetch: this.onSearch,
    open: this.open,
    query: this.query,
    debounceMs: this.debounceMs,
  });
  protected readonly loading = this.search.loading;
  /** Every label seen, so a chip keeps its label after the async page moves on. */
  private readonly labels = new Map<string, string>();
  private readonly allOptions = computed(() => {
    const list = this.isAsync() ? this.search.results() : (this.options() ?? []);
    for (const o of list) this.labels.set(o.value, o.label);
    return list;
  });
  protected readonly listOptions = computed(() =>
    narrowWhileSearching(this.allOptions(), this.isAsync() && this.loading(), this.query()),
  );
  protected readonly chips = computed(() =>
    this.value()
      .slice(0, Math.max(0, this.maxDisplayed()))
      .map((v) => ({ value: v, label: this.labelFor(v) })),
  );
  protected readonly overflow = computed(() => this.value().length - this.chips().length);
  protected readonly triggerClass = computed(() =>
    cn(
      "zen-justify-between zen-font-normal zen-text-start zen-min-h-10 zen-h-auto zen-py-1.5",
      this.value().length === 0 && "zen-text-zen-muted-fg",
      this.userClass(),
    ),
  );
  protected readonly widthCss = computed(() => widthCss(this.width()));
  protected readonly panelStyle = computed(() => {
    const w = this.width();
    return typeof w === "number" ? { width: `${w}px` } : null;
  });

  protected readonly chipClass = cn(CHIP);
  protected readonly chipRemoveClass = cn(CHIP_REMOVE);
  protected readonly clearAllClass = cn(CLEAR_ALL);

  private onChangeFn: (v: string[]) => void = () => {};
  private onTouchedFn: () => void = () => {};

  constructor() {
    effect(() => {
      if (this.isDisabled()) untracked(() => this.open.set(false));
    });
  }

  ngOnInit(): void {
    const d = this.defaultValue();
    if (d !== undefined && this.value().length === 0) seedModel(this.value, d);
  }

  /** @internal */
  setOpen(open: boolean): void {
    this.open.set(open && !this.isDisabled());
  }

  /** The current options first, then the cache, then the raw value. */
  private labelFor(v: string): string {
    return this.allOptions().find((o) => o.value === v)?.label ?? this.labels.get(v) ?? v;
  }

  protected toggle(o: ComboboxOption): void {
    if (o.disabled) return;
    const current = this.value();
    // The panel stays open: several are usually picked in a row.
    this.update(current.includes(o.value) ? current.filter((x) => x !== o.value) : [...current, o.value]);
  }

  protected createTyped(typed: string): void {
    const created = this.onCreate()?.(typed);
    if (created) {
      // Before the caller's options update lands, the chip would read the raw value.
      this.labels.set(created.value, created.label);
      if (!this.value().includes(created.value)) this.update([...this.value(), created.value]);
    }
    this.query.set("");
  }

  protected removeFromChip(e: Event, v: string): void {
    // The chip lives inside the trigger: its click must not toggle the panel.
    e.stopPropagation();
    this.update(this.value().filter((x) => x !== v));
  }

  protected onChipKeydown(e: KeyboardEvent, v: string): void {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    this.removeFromChip(e, v);
  }

  protected update(next: string[]): void {
    this.value.set(next);
    this.onChangeFn(next);
    const all = this.allOptions();
    this.optionsChange.emit(next.map((v) => all.find((o) => o.value === v) ?? { value: v, label: this.labelFor(v) }));
  }

  protected onBlur(): void {
    if (this.open()) return;
    this.touched.set(true);
    this.onTouchedFn();
  }

  // ---- ControlValueAccessor --------------------------------------------------

  writeValue(v: unknown): void {
    this.value.set(Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
  }
  registerOnChange(fn: (v: string[]) => void): void {
    this.onChangeFn = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouchedFn = fn;
  }
  setDisabledState(d: boolean): void {
    this.formDisabled.set(d);
  }
}
