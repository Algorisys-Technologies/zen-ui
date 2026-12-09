import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  type OnInit,
  afterRenderEffect,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from "@angular/core";
import type { ControlValueAccessor } from "@angular/forms";
import type { FormValueControl } from "@angular/forms/signals";
import { cn } from "@algorisys/zen-ui-core/cn";
import { filterReasons, reasonCategories, type ReasonCode } from "@algorisys/zen-ui-core/reason-codes";
import { Search } from "../search/search";
import { injectLocale } from "../locale/locale";
import { uniqueId } from "../../lib/id";
import { provideValueAccessor } from "../../lib/value-accessor";
import { seedModel } from "../../lib/seed-model";

const chip = (on: boolean) =>
  cn(
    "zen-inline-flex zen-min-h-12 zen-items-center zen-gap-1.5 zen-rounded-zen-full zen-border zen-border-solid zen-px-4 zen-text-sm zen-font-medium zen-cursor-pointer",
    "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-offset-2",
    on
      ? "zen-border-zen-primary zen-bg-zen-primary zen-text-zen-primary-fg"
      : "zen-border-zen-border zen-bg-zen-background zen-text-zen-foreground hover:zen-bg-zen-muted",
  );

/**
 * ReasonCodePicker — the Angular port of React's `<ReasonCodePicker>`: a touch
 * grid for saying why a machine stopped or a part was scrapped.
 *
 *   <zen-reason-code-picker label="Why did Press 5 stop?" [reasons]="downtime" [(value)]="reasonId" />
 *   <zen-reason-code-picker [reasons]="scrap" [formControl]="reason" />   ·   [formField]
 *
 * Big targets (48px or more), category chips when there is more than one
 * category, and a search box once the list is longer than 12 — matching label,
 * code and description, every word in any order, ignoring case and accents
 * (core's `filterReasons`).
 *
 * A listbox, one tab stop. Arrow keys move focus (Up/Down by the row the
 * layout actually draws); Enter, Space or a tap selects. Selection does NOT
 * follow focus: choosing a reason is often what records the stop. A selected
 * reason the filter hides stays selected and is named under the grid.
 *
 * `value` is the chosen id — `null` for none (React's `undefined`), two-way and
 * the form value. React's `onChange(id, reason)` is `(change)` emitting
 * `{ id, reason }`; the search field's native change is stopped at source.
 */
@Component({
  selector: "zen-reason-code-picker",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Search],
  providers: [provideValueAccessor(ReasonCodePicker)],
  host: { "[class]": "hostClasses()" },
  template: `
    @if (showSearch()) {
      <zen-search
        size="lg"
        [(value)]="query"
        [placeholder]="locale.t('reasonCodes.search')"
        [aria-label]="locale.t('reasonCodes.search')"
        (change)="$event.stopPropagation()"
      />
    }

    @if (showChips()) {
      <div role="group" [attr.aria-label]="locale.t('reasonCodes.categories')" class="zen-flex zen-flex-wrap zen-gap-2">
        <button type="button" [attr.aria-pressed]="category() === undefined" [class]="chip(category() === undefined)" (click)="category.set(undefined)">
          {{ locale.t("reasonCodes.all") }}
        </button>
        @for (c of categories(); track c.id) {
          <button
            type="button"
            [attr.aria-pressed]="category() === c.id"
            [class]="chip(category() === c.id)"
            (click)="category.set(category() === c.id ? undefined : c.id)"
          >
            {{ c.id }}<span class="zen-tabular-nums zen-opacity-80">{{ c.count }}</span>
          </button>
        }
      </div>
    }

    <!-- eslint-disable-next-line @angular-eslint/template/interactive-supports-focus -- the keydown is delegated from the options, which carry the one tab stop (roving tabindex) -->
    <div
      #grid
      [id]="listId"
      role="listbox"
      [attr.aria-label]="label() ?? locale.t('reasonCodes.label')"
      class="zen-grid zen-gap-2"
      style="grid-template-columns: repeat(auto-fill, minmax(min(var(--zen-reason-min-width), 100%), 1fr))"
      (keydown)="onKeydown($event)"
    >
      @for (r of visible(); track r.id) {
        <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events -- the listbox's keydown turns Enter/Space on the focused option into a choice -->
        <div
          role="option"
          [attr.data-reason-id]="r.id"
          [attr.aria-selected]="selected() === r.id"
          [attr.tabindex]="stop() === r.id ? 0 : -1"
          [attr.title]="r.description ?? null"
          [class]="optionClasses(selected() === r.id)"
          (focus)="active.set(r.id)"
          (click)="choose(r)"
        >
          @if (r.code) {
            <span class="zen-font-mono zen-text-xs zen-opacity-80">{{ r.code }}</span>
          }
          <span class="zen-text-base zen-font-medium zen-leading-snug">{{ r.label }}</span>
        </div>
      }
    </div>

    @if (visible().length === 0) {
      <p class="zen-m-0 zen-text-sm zen-text-zen-muted-fg">{{ locale.t("reasonCodes.none", { query: query() }) }}</p>
    }
    @if (hiddenSelection(); as h) {
      <p class="zen-m-0 zen-text-sm zen-text-zen-foreground" role="status">
        {{ locale.t("reasonCodes.selectedHidden", { label: h.code ? h.code + " " + h.label : h.label }) }}
      </p>
    }
  `,
})
export class ReasonCodePicker<R extends ReasonCode = ReasonCode> implements OnInit, ControlValueAccessor, FormValueControl<string | null> {
  readonly reasons = input.required<R[]>();
  /** The chosen reason's id; `null` for none. Two-way: `[(value)]`. */
  readonly value = model<string | null>(null);
  /** Seeds an uncontrolled picker once; does not emit. */
  readonly defaultValue = input<string>();
  /** Names the list — the question it answers. Defaults to "Reason". */
  readonly label = input<string>();
  /** Show the search box. Defaults to on once there are more than 12 reasons. */
  readonly searchable = input<boolean | undefined, unknown>(undefined, { transform: (v: unknown) => (v === undefined ? undefined : booleanAttribute(v)) });
  /** Show category chips. Defaults to on when there is more than one category. */
  readonly showCategories = input<boolean | undefined, unknown>(undefined, { transform: (v: unknown) => (v === undefined ? undefined : booleanAttribute(v)) });
  readonly touched = model(false);
  readonly userClass = input<string>("", { alias: "class" });
  /** A reason was chosen. React's `onChange(id, reason)`. */
  // eslint-disable-next-line @angular-eslint/no-output-native -- React's name; the search field's own change event is stopped at source.
  readonly change = output<{ id: string; reason: R }>();

  protected readonly locale = injectLocale();
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly grid = viewChild.required<ElementRef<HTMLElement>>("grid");
  protected readonly listId = `${uniqueId("zen-reasons")}-list`;
  protected readonly chip = chip;
  protected readonly category = signal<string | undefined>(undefined);
  protected readonly query = signal("");
  /** The option focus last sat on. */
  protected readonly active = signal<string | undefined>(undefined);

  protected readonly selected = computed(() => this.value() ?? undefined);
  protected readonly categories = computed(() => reasonCategories(this.reasons()));
  protected readonly showChips = computed(() => this.showCategories() ?? this.categories().length > 1);
  protected readonly showSearch = computed(() => this.searchable() ?? this.reasons().length > 12);
  protected readonly visible = computed(() => filterReasons(this.reasons(), { category: this.category(), query: this.query() }));
  protected readonly hiddenSelection = computed(() => {
    const sel = this.selected();
    if (sel === undefined || this.visible().some((r) => r.id === sel)) return undefined;
    return this.reasons().find((r) => r.id === sel);
  });
  /** One tab stop: the focused option if still visible, else the selected one, else the first. */
  protected readonly stop = computed(() => {
    const visible = this.visible();
    return visible.find((r) => r.id === this.active())?.id ?? visible.find((r) => r.id === this.selected())?.id ?? visible[0]?.id;
  });
  protected readonly hostClasses = computed(() => cn("zen-flex zen-w-full zen-flex-col zen-gap-3", this.userClass()));

  private onChange: (v: string | null) => void = () => {};
  private onTouched: () => void = () => {};

  constructor() {
    // React passes aria-controls straight to the search <input>; zen-search
    // has no input for it, so it is written on the field it renders.
    afterRenderEffect(() => {
      if (!this.showSearch()) return;
      this.host.nativeElement.querySelector("input[type=search]")?.setAttribute("aria-controls", this.listId);
    });
  }

  ngOnInit(): void {
    const d = this.defaultValue();
    if (d !== undefined && this.value() === null) seedModel(this.value, d);
  }

  protected optionClasses(on: boolean): string {
    return cn(
      "zen-flex zen-min-h-14 zen-cursor-pointer zen-select-none zen-flex-col zen-justify-center zen-gap-0.5 zen-rounded-zen-md zen-border-2 zen-border-solid zen-px-3 zen-py-2",
      "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-offset-2",
      on
        ? "zen-border-zen-primary zen-bg-zen-primary-soft zen-text-zen-primary-soft-fg"
        : "zen-border-zen-border zen-bg-zen-background zen-text-zen-foreground hover:zen-bg-zen-muted",
    );
  }

  protected choose(r: R): void {
    this.value.set(r.id);
    this.onChange(r.id);
    this.touched.set(true);
    this.onTouched();
    this.change.emit({ id: r.id, reason: r });
  }

  private focusOption(id: string): void {
    this.active.set(id);
    this.grid()
      .nativeElement.querySelector<HTMLElement>(`[data-reason-id="${CSS.escape(id)}"]`)
      ?.focus();
  }

  /** How many options sit in one visual row, read from the layout. */
  private perRow(): number {
    const els = [...this.grid().nativeElement.querySelectorAll<HTMLElement>("[data-reason-id]")];
    if (els.length < 2) return 1;
    const top = els[0]!.offsetTop;
    const n = els.findIndex((e) => e.offsetTop !== top);
    return n < 0 ? els.length : n;
  }

  protected onKeydown(e: KeyboardEvent): void {
    const list = this.visible();
    const i = list.findIndex((r) => r.id === this.stop());
    if (i < 0) return;
    const rtl = getComputedStyle(this.grid().nativeElement).direction === "rtl";
    let to: number;
    if (e.key === (rtl ? "ArrowLeft" : "ArrowRight")) to = i + 1;
    else if (e.key === (rtl ? "ArrowRight" : "ArrowLeft")) to = i - 1;
    else if (e.key === "ArrowDown") to = i + this.perRow();
    else if (e.key === "ArrowUp") to = i - this.perRow();
    else if (e.key === "Home") to = 0;
    else if (e.key === "End") to = list.length - 1;
    else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      this.choose(list[i]!);
      return;
    } else return;
    e.preventDefault();
    this.focusOption(list[Math.min(list.length - 1, Math.max(0, to))]!.id);
  }

  writeValue(v: unknown): void {
    this.value.set(typeof v === "string" ? v : null);
  }
  registerOnChange(fn: (v: string | null) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
}
