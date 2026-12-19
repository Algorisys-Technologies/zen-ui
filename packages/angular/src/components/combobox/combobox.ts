import {
  ChangeDetectionStrategy,
  Component,
  type OnInit,
  booleanAttribute,
  computed,
  effect,
  input,
  linkedSignal,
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

export type { ComboboxOption } from "./combobox-list";

/**
 * Combobox — searchable single-select with optional async option loading.
 * The Angular port of React's Combobox (cmdk inside a Radix Popover).
 *
 *   <zen-combobox [options]="frameworks" [(value)]="picked" placeholder="Pick one" />
 *
 *   <zen-combobox [onSearch]="searchContacts" [(value)]="picked" [debounceMs]="250" />
 *
 *   <zen-combobox [options]="tags" [(value)]="tag" creatable [onCreate]="addTag" />
 *
 * ## The overlay: Popover, not the menu engine
 *
 * React's trigger is a Button with role="combobox" that opens a Popover; the
 * search INPUT inside the panel takes focus and keeps it, and the highlighted
 * row is announced through `aria-activedescendant` (cmdk). Select's menu
 * engine is built the other way round — focus moves onto each option, roving —
 * so it would have to be bent to keep focus out of the rows it manages. The
 * Popover already is React's overlay here: the same trigger ARIA
 * (aria-haspopup="dialog", aria-expanded, aria-controls, data-state), a
 * role="dialog" panel start-aligned under the trigger that flips when there is
 * no room, focus into the first tabbable (the input) on open, Escape and an
 * outside click to close, focus back to the trigger. The list itself
 * (ComboboxList) is cmdk's half: filter, rank, highlight, keyboard.
 *
 * ## Modes, as React's
 *
 *  - **Sync**: `options`, fuzzy-filtered and ranked as you type.
 *  - **Async**: `onSearch` instead — a function returning a Promise, called
 *    debounced on every keystroke (and with "" on open); a stale response is
 *    dropped. "Searching…" shows from the keystroke; until the answer lands
 *    the previous results are narrowed by label and keywords.
 *  - **Creatable**: `creatable` + `onCreate`. Typing a label no option has
 *    offers a create row. `onCreate(label)` adds it to YOUR list; return the
 *    new option and it is selected.
 *
 * React's `onValueChange(value, option)` is `[(value)]` / `(valueChange)` plus
 * `(optionChange)` for the option. Forms: ControlValueAccessor and signal
 * forms. `id` and `aria-label` land on the trigger (the control that takes
 * focus), so `<label for>` names it.
 */
@Component({
  selector: "zen-combobox",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Popover, PopoverTrigger, PopoverContent, Button, ComboboxList],
  providers: [provideValueAccessor(Combobox)],
  host: {
    style: "display: contents",
    // The trigger carries these; a static attribute would land on the host too.
    "[attr.class]": "null",
    "[attr.id]": "null",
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
        [attr.id]="id() ?? null"
        [attr.aria-label]="ariaLabel() ?? null"
        [attr.aria-describedby]="ariaDescribedby() ?? null"
        [attr.aria-invalid]="invalid() ? 'true' : null"
        [disabled]="isDisabled()"
        [class]="triggerClass()"
        [style.width]="widthCss()"
        (blur)="onBlur()"
      >
        <span style="overflow: hidden; text-overflow: ellipsis">{{ triggerLabel() }}</span>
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
          [chosen]="chosen()"
          [creatable]="creatable() && !!onCreate()"
          [createLabel]="createLabel() ?? locale.t('combobox.create')"
          (pick)="pick($event)"
          (create)="createTyped($event)"
        />
      </ng-template>
    </zen-popover>
  `,
})
export class Combobox implements OnInit, ControlValueAccessor, FormValueControl<string> {
  /** Static option list (synchronous mode). Ignored if `onSearch` is provided. */
  readonly options = input<ComboboxOption[]>();
  /** Async loader (server-driven). Called on every input change, debounced. */
  readonly onSearch = input<(query: string) => Promise<ComboboxOption[]>>();
  /** Two-way: `[(value)]`. "" when nothing is selected. */
  readonly value = model("");
  readonly defaultValue = input<string>();
  /** Text shown when no value is selected. */
  readonly placeholder = input<string>();
  /** Placeholder inside the search input. */
  readonly searchPlaceholder = input<string>();
  /** Message when the result list is empty after filtering / search. */
  readonly emptyMessage = input<string>();
  /** Async-mode: ms to wait after the last keystroke before calling onSearch. */
  readonly debounceMs = input(250, { transform: numberAttribute });
  /** Offer to create the typed text when it matches no option's label. Needs `onCreate`. */
  readonly creatable = input(false, { transform: booleanAttribute });
  /**
   * Called with the typed text when the create row is chosen. Adding the
   * option to your list is always yours. RETURN the new option and it is
   * selected; return nothing and the value is left alone.
   */
  readonly onCreate = input<(label: string) => ComboboxOption | void>();
  /** Verb on the create row — `Create "foo"`. Default "Create". */
  readonly createLabel = input<string>();
  /** Trigger width: a number is px. Defaults to 240. */
  readonly width = input<number | string>(240);
  readonly disabled = input(false, { transform: booleanAttribute });
  /** The value is not acceptable: aria-invalid on the trigger, and the error border. */
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly touched = model(false);
  /** Lands on the trigger, so `<label for>` names it. */
  readonly id = input<string>();
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  /** Points the trigger at a hint or error message (an id), as on Input. */
  readonly ariaDescribedby = input<string>(undefined, { alias: "aria-describedby" });
  readonly userClass = input<string>("", { alias: "class" });
  /** The selected option (null when cleared) — the second argument of React's `onValueChange`. */
  readonly optionChange = output<ComboboxOption | null>();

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
  private readonly allOptions = computed(() => (this.isAsync() ? this.search.results() : (this.options() ?? [])));
  protected readonly listOptions = computed(() =>
    narrowWhileSearching(this.allOptions(), this.isAsync() && this.loading(), this.query()),
  );
  protected readonly chosen = computed(() => (this.value() ? [this.value()] : []));
  private readonly selectedOption = computed(() => this.allOptions().find((o) => o.value === this.value()) ?? null);
  /**
   * The last label seen for the value, so the trigger keeps reading right when
   * the current async page does not hold it (React's lastLabelRef).
   */
  private readonly lastLabel = linkedSignal<ComboboxOption | null, string>({
    source: this.selectedOption,
    computation: (opt, prev) => opt?.label ?? prev?.value ?? "",
  });
  protected readonly triggerLabel = computed(() =>
    this.value() && this.lastLabel() ? this.lastLabel() : (this.placeholder() ?? this.locale.t("combobox.placeholder")),
  );
  protected readonly triggerClass = computed(() =>
    cn(
      "zen-justify-between zen-font-normal",
      "aria-[invalid=true]:zen-border-zen-error",
      !this.value() && "zen-text-zen-muted-fg",
      this.userClass(),
    ),
  );
  protected readonly widthCss = computed(() => widthCss(this.width()));
  protected readonly panelStyle = computed(() => {
    const w = this.width();
    return typeof w === "number" ? { width: `${w}px` } : null;
  });

  private onChangeFn: (v: string) => void = () => {};
  private onTouchedFn: () => void = () => {};

  constructor() {
    // Closing with the trigger disabled under it (a form disabling the field).
    effect(() => {
      if (this.isDisabled()) untracked(() => this.open.set(false));
    });
  }

  ngOnInit(): void {
    // defaultValue seeds an uncontrolled combobox once and does not emit (React).
    const d = this.defaultValue();
    if (d !== undefined && this.value() === "") seedModel(this.value, d);
  }

  /** @internal */
  setOpen(open: boolean): void {
    this.open.set(open && !this.isDisabled());
  }

  protected pick(o: ComboboxOption): void {
    if (o.disabled) return;
    // Choosing the selected option again clears it, as React's does.
    const next = o.value === this.value() ? "" : o.value;
    this.commit(next, next === "" ? null : (this.allOptions().find((x) => x.value === next) ?? null));
    this.setOpen(false);
  }

  protected createTyped(typed: string): void {
    const created = this.onCreate()?.(typed);
    if (created) {
      // The caller's options update has not landed yet: remember the label first.
      this.lastLabel.set(created.label);
      this.commit(created.value, created);
    }
    this.query.set("");
    this.setOpen(false);
  }

  private commit(next: string, option: ComboboxOption | null): void {
    this.value.set(next);
    this.onChangeFn(next);
    this.optionChange.emit(option);
  }

  protected onBlur(): void {
    if (this.open()) return;
    this.touched.set(true);
    this.onTouchedFn();
  }

  // ---- ControlValueAccessor --------------------------------------------------

  writeValue(v: unknown): void {
    this.value.set(typeof v === "string" ? v : "");
  }
  registerOnChange(fn: (v: string) => void): void {
    this.onChangeFn = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouchedFn = fn;
  }
  setDisabledState(d: boolean): void {
    this.formDisabled.set(d);
  }
}
