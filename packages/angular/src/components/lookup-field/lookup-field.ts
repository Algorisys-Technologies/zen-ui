import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  type OnInit,
  afterRenderEffect,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import type { ControlValueAccessor } from "@angular/forms";
import { cn } from "@algorisys/zen-ui-core/cn";
import { filterLookup, highlightRanges, queryWords } from "@algorisys/zen-ui-core/lookup";
import { Icon } from "../icon/icon";
import { injectLocale } from "../locale/locale";
import { uniqueId } from "../../lib/id";
import { isListened } from "../../lib/listened";
import { anchorPopup, type AnchoredPopup } from "../../lib/anchored";
import { provideValueAccessor } from "../../lib/value-accessor";
import { seedModel } from "../../lib/seed-model";

export interface LookupColumn<T> {
  /** Names the column; also the property read when there is no `value`. */
  key: string;
  header: string;
  /** The cell's text, shown and searched. Default: `row[key]` as text. */
  value?: (row: T) => string;
  /** A CSS grid track: "7rem", "minmax(0,2fr)". Default: an equal share. */
  width?: string;
  /** "end" for numbers. */
  align?: "start" | "end";
  /** Left out of the search (still shown). Default true. */
  searchable?: boolean;
}

const cellText = <T>(col: LookupColumn<T>, row: T): string => {
  if (col.value) return col.value(row);
  const v = (row as Record<string, unknown>)[col.key];
  return v == null ? "" : String(v);
};

/** A cell's text cut into runs, the matched ones marked. */
type Run = { text: string; mark: boolean };

const PAGE = 10;
const FIELD = [
  "zen-flex zen-h-zen-control zen-items-center zen-gap-1 zen-rounded-zen-md zen-border zen-border-solid zen-bg-zen-background zen-px-zen-control-x",
  "focus-within:zen-ring-2 focus-within:zen-ring-zen-ring focus-within:zen-ring-offset-2",
];
const ICON_BUTTON =
  "zen-flex zen-shrink-0 zen-cursor-pointer zen-items-center zen-border-0 zen-bg-transparent zen-p-0.5 zen-text-zen-muted-fg hover:zen-text-zen-foreground";

/**
 * LookupField — the Angular port of React's `<LookupField>`: pick a row from a
 * table of choices (an item, a customer, an account), seeing several facts at
 * once.
 *
 *   <zen-lookup-field
 *     [columns]="columns" [rows]="items" [rowKey]="byCode" [rowLabel]="codeAndName"
 *     [(value)]="item" (valueHelp)="openValueHelp($event)"
 *   />
 *
 * Type any part of any column, words in any order; the likeliest row comes
 * first (core's `lookup` ranking). With `onSearch` the rows come from you
 * instead, as they are typed for (debounced, the stale request aborted). The
 * chosen row comes back whole. The field never holds text that is not a row:
 * leaving it puts back the chosen row's label (or clears it, if emptied).
 *
 * Keys: ↓ opens; ↑ ↓ PageUp PageDown move; Enter picks; Tab picks the active
 * row after a search, and moves on; Esc closes, then undoes the typing; F4
 * emits `valueHelp` with what is typed (and the field shows a search button)
 * when anyone listens to it.
 */
@Component({
  selector: "zen-lookup-field",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  providers: [provideValueAccessor(LookupField)],
  host: {
    "[class]": "hostClasses()",
    "[style.width]": "width() ?? '100%'",
    "[attr.id]": "null",
    "[attr.aria-label]": "null",
    "[attr.aria-labelledby]": "null",
  },
  template: `
    <div [class]="fieldClasses()">
      <input
        #field
        type="text"
        role="combobox"
        autocomplete="off"
        spellcheck="false"
        aria-autocomplete="list"
        [attr.id]="id() ?? null"
        [attr.aria-expanded]="open()"
        [attr.aria-controls]="open() ? listId : null"
        [attr.aria-activedescendant]="open() && shown()[activeIndex()] ? rowId(activeIndex()) : null"
        [attr.aria-describedby]="statusId"
        [attr.aria-label]="ariaLabel() ?? null"
        [attr.aria-labelledby]="ariaLabelledby() ?? null"
        [attr.aria-invalid]="invalid() ? 'true' : null"
        [attr.aria-keyshortcuts]="hasValueHelp ? 'F4' : null"
        [disabled]="isDisabled()"
        [attr.placeholder]="placeholder() ?? null"
        [value]="text()"
        (input)="onInput($any($event.target).value)"
        (click)="openList()"
        (blur)="onBlur()"
        (keydown)="onKeydown($event)"
        class="zen-min-w-0 zen-flex-1 zen-border-0 zen-bg-transparent zen-text-sm zen-text-zen-foreground zen-outline-none placeholder:zen-text-zen-muted-fg"
      />
      @if (hasValueHelp) {
        <button
          type="button"
          tabindex="-1"
          [attr.aria-label]="locale.t('lookupField.searchAll')"
          [attr.title]="locale.t('lookupField.searchAll')"
          [disabled]="isDisabled()"
          (mousedown)="$event.preventDefault()"
          (click)="openValueHelp()"
          [class]="iconButton"
        >
          <svg zenIcon name="search" [size]="16"></svg>
        </button>
      }
      <button
        type="button"
        tabindex="-1"
        [attr.aria-label]="open() ? locale.t('common.close') : locale.t('common.open')"
        [disabled]="isDisabled()"
        (mousedown)="$event.preventDefault()"
        (click)="onChevron()"
        [class]="iconButton"
      >
        <svg zenIcon [name]="open() ? 'chevron-up' : 'chevron-down'" [size]="16"></svg>
      </button>
    </div>
    <span [attr.id]="statusId" class="zen-sr-only" aria-live="polite">{{ status() }}</span>

    @if (open()) {
      <div
        #list
        [attr.id]="listId"
        role="listbox"
        [attr.aria-label]="ariaLabel() ?? placeholder() ?? null"
        (mousedown)="$event.preventDefault()"
        [style.display]="'grid'"
        [style.grid-template-columns]="template()"
        [style.align-content]="'start'"
        [style.width]="listWidth() ?? 'max-content'"
        class="zen-z-[var(--zen-z-overlay,50)] zen-gap-x-3 zen-overflow-y-auto zen-rounded-zen-md zen-border zen-border-solid zen-border-zen-border zen-bg-zen-background zen-text-sm zen-shadow-md"
      >
        <div
          data-lookup-head=""
          aria-hidden="true"
          style="grid-template-columns: subgrid"
          class="zen-sticky zen-top-0 zen-z-10 zen-col-span-full zen-grid zen-border-0 zen-border-b zen-border-solid zen-border-zen-border zen-bg-zen-muted zen-px-3 zen-py-1.5 zen-text-xs zen-font-medium zen-text-zen-muted-fg"
        >
          @for (c of columns(); track c.key) {
            <div [class]="c.align === 'end' ? 'zen-truncate zen-text-end' : 'zen-truncate'">{{ c.header }}</div>
          }
        </div>
        @if (shown().length > 0 && !tooShort()) {
          <div style="grid-template-columns: subgrid" [class]="loading() ? 'zen-col-span-full zen-grid zen-py-1 zen-opacity-60' : 'zen-col-span-full zen-grid zen-py-1'">
            @for (row of shown(); track rowKey()(row); let i = $index) {
              <!-- Focus stays in the field (aria-activedescendant names the row), whose keydown drives the list. -->
              <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
              <div
                [attr.id]="rowId(i)"
                role="option"
                [attr.data-index]="i"
                [attr.aria-selected]="isChosen(row)"
                [attr.aria-label]="rowName(row)"
                style="grid-template-columns: subgrid"
                [class]="rowClasses(row, i)"
                (pointermove)="hover(i)"
                (click)="pick(row)"
              >
                @for (c of columns(); track c.key) {
                  <div [class]="c.align === 'end' ? 'zen-min-w-0 zen-truncate zen-text-end zen-tabular-nums' : 'zen-min-w-0 zen-truncate'">
                    @for (r of runs(cell(c, row)); track $index) {
                      @if (r.mark) {<mark class="zen-bg-transparent zen-font-semibold zen-text-inherit">{{ r.text }}</mark>} @else {<ng-container>{{ r.text }}</ng-container>}
                    }
                  </div>
                }
              </div>
            }
          </div>
        } @else {
          <div class="zen-col-span-full zen-px-3 zen-py-2 zen-text-zen-muted-fg">{{ status() }}</div>
        }
      </div>
    }
  `,
})
export class LookupField<T> implements OnInit, ControlValueAccessor {
  readonly columns = input<LookupColumn<T>[]>([]);
  /** The rows to search here. Ignored when `onSearch` is given. */
  readonly rows = input<T[]>();
  /** Rows from you, for what is typed: a server search. Abort on the signal; the newest query wins. */
  readonly onSearch = input<(query: string, signal: AbortSignal) => Promise<T[]>>();
  /** With onSearch: the fewest characters before searching. Default 1. */
  readonly minQueryLength = input<number | undefined, unknown>(undefined, { transform: numberAttribute });
  /** With onSearch: milliseconds to wait after typing stops. Default 200. */
  readonly debounce = input<number | undefined, unknown>(undefined, { transform: numberAttribute });
  readonly rowKey = input.required<(row: T) => string>();
  /** The closed field's text for a row. Default: its first column. */
  readonly rowLabel = input<(row: T) => string>();
  /** Two-way `[(value)]`: the chosen row, whole, or null when the field is emptied. */
  readonly value = model<T | null>(null);
  readonly defaultValue = input<T | null>();
  /** The most rows listed. Default 50. */
  readonly maxRows = input<number | undefined, unknown>(undefined, { transform: numberAttribute });
  readonly placeholder = input<string>();
  readonly emptyMessage = input<string>();
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Lands on the input, so `<label for>` names it. */
  readonly id = input<string>();
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly ariaLabelledby = input<string>(undefined, { alias: "aria-labelledby" });
  /** Width of the field. Default 100%. */
  readonly width = input<string>();
  /** Width of the table under it. Default: its content's, within the --zen-lookup-list-* tokens. */
  readonly listWidth = input<string>();
  readonly userClass = input<string>("", { alias: "class" });
  /** F4, or the search button: open the full search with what is typed. The button shows only when this is bound. */
  readonly valueHelp = output<string>();

  protected readonly locale = injectLocale();
  private readonly host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>("field");
  private readonly list = viewChild<ElementRef<HTMLElement>>("list");
  protected readonly listId = uniqueId("zen-lookup");
  protected readonly statusId = `${this.listId}-status`;
  protected readonly iconButton = ICON_BUTTON;
  protected hasValueHelp = false;

  protected readonly open = signal(false);
  private readonly query = signal("");
  /** Whether the text is the user's typing (a search), not the chosen row's label. */
  private readonly typed = signal(false);
  private readonly active = signal(0);
  private readonly remote = signal<{ rows: T[]; for: string } | null>(null);
  protected readonly loading = signal(false);
  private readonly failed = signal(false);
  private readonly formDisabled = signal(false);
  private readonly placed = signal(0);
  private fromPointer = false;
  private placement: AnchoredPopup | null = null;
  private placedHeight = "";

  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  private readonly minChars = computed(() => this.minQueryLength() ?? 1);
  private readonly asking = computed(() => typeof this.onSearch() === "function");
  protected readonly tooShort = computed(() => this.asking() && this.query().trim().length < this.minChars());
  protected readonly text = computed(() => (this.typed() ? this.query() : this.label(this.value())));
  protected readonly shown = computed<T[]>(() => {
    const max = this.maxRows() ?? 50;
    if (this.asking()) return (this.remote()?.rows ?? []).slice(0, max);
    const cols = this.columns().filter((c) => c.searchable !== false);
    return filterLookup(this.rows() ?? [], (row) => cols.map((c) => cellText(c, row)), this.typed() ? this.query() : "", max);
  });
  private readonly words = computed(() => (this.typed() ? queryWords(this.query()) : []));
  /** The active row, kept in range as the list changes under it. */
  protected readonly activeIndex = computed(() => Math.min(this.active(), Math.max(0, this.shown().length - 1)));
  protected readonly template = computed(() => this.columns().map((c) => c.width ?? "minmax(0,1fr)").join(" "));
  protected readonly status = computed(() => {
    if (!this.open()) return "";
    if (this.tooShort()) return this.locale.t("lookupField.typeMore", { count: this.minChars() });
    if (this.loading()) return this.locale.t("lookupField.searching");
    if (this.failed()) return this.locale.t("lookupField.failed");
    if (this.shown().length === 0) return this.emptyMessage() ?? this.locale.t("lookupField.noMatches");
    return this.locale.t("lookupField.results", { count: this.shown().length });
  });
  protected readonly hostClasses = computed(() => cn("zen-relative zen-block", this.userClass()));
  protected readonly fieldClasses = computed(() =>
    cn(
      FIELD,
      this.invalid() ? "zen-border-zen-error" : "zen-border-zen-border",
      this.isDisabled() && "zen-cursor-not-allowed zen-opacity-50",
    ),
  );

  private onChange: (v: T | null) => void = () => {};
  private onTouched: () => void = () => {};

  constructor() {
    // Rows asked for: debounced, and the newest query wins — the older one's
    // timer is dropped and its request aborted.
    effect((onCleanup) => {
      const open = this.open();
      const query = this.query();
      const asking = this.asking();
      const minChars = this.minChars();
      const wait = this.debounce() ?? 200;
      if (!open || !asking) return;
      untracked(() => {
        if (query.trim().length < minChars) {
          this.remote.set(null);
          this.loading.set(false);
          return;
        }
        const controller = new AbortController();
        this.loading.set(true);
        this.failed.set(false);
        const timer = setTimeout(() => {
          this.onSearch()!(query, controller.signal).then(
            (rows) => {
              if (controller.signal.aborted) return;
              this.remote.set({ rows, for: query });
              this.loading.set(false);
            },
            () => {
              if (controller.signal.aborted) return;
              this.failed.set(true);
              this.loading.set(false);
            },
          );
        }, wait);
        onCleanup(() => {
          clearTimeout(timer);
          controller.abort();
        });
      });
    });
    // The list lives in <body>, placed against the field, while open.
    effect(() => {
      const el = this.list()?.nativeElement;
      untracked(() => {
        this.placement?.destroy();
        this.placement = null;
        this.placedHeight = "";
        if (!el) return;
        this.placement = anchorPopup({
          anchor: this.host,
          popup: el,
          maxHeight: 320,
          onPlace: ({ maxHeight }) => {
            // The placement writes the field's width as the floor; the token is a floor too.
            el.style.minWidth = `max(${el.style.minWidth || "0px"}, var(--zen-lookup-list-width))`;
            // The placement keeps 8px off each edge.
            el.style.maxWidth = "min(var(--zen-lookup-list-max-width), calc(100vw - 16px))";
            // Scroll to the active row again only when the cap changes: on every
            // scroll it would pull a list being wheeled through back to it.
            const h = String(maxHeight);
            if (h === this.placedHeight) return;
            this.placedHeight = h;
            this.placed.update((n) => n + 1);
          },
        });
      });
    });
    // Only a key moves the list to its active row. The sticky header covers the
    // top of the scroller, so a row is in sight only below it.
    afterRenderEffect(() => {
      const list = this.list()?.nativeElement;
      const active = this.activeIndex();
      this.shown();
      this.placed();
      if (!list) return;
      if (this.fromPointer) {
        this.fromPointer = false;
        return;
      }
      const el = list.querySelector<HTMLElement>(`[data-index="${active}"]`);
      const head = list.querySelector<HTMLElement>("[data-lookup-head]");
      if (!el) return;
      const top = el.offsetTop - (head?.offsetHeight ?? 0);
      const bottom = el.offsetTop + el.offsetHeight;
      if (top < list.scrollTop) list.scrollTop = top;
      else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
    });
    // A press outside closes it, putting the label back.
    const onDown = (e: PointerEvent) => {
      if (!this.open()) return;
      const t = e.target as Node;
      if (!this.host.contains(t) && !this.list()?.nativeElement.contains(t)) this.revert();
    };
    document.addEventListener("pointerdown", onDown, true);
    inject(DestroyRef).onDestroy(() => {
      document.removeEventListener("pointerdown", onDown, true);
      this.placement?.destroy();
    });
  }

  ngOnInit(): void {
    // React's "was onValueHelp passed?": a template's (valueHelp) has subscribed by now.
    this.hasValueHelp = isListened(this.valueHelp);
    const d = this.defaultValue();
    if (d != null && this.value() === null) seedModel(this.value, d);
  }

  private label(row: T | null): string {
    if (!row) return "";
    const rl = this.rowLabel();
    return rl ? rl(row) : this.columns()[0] ? cellText(this.columns()[0], row) : "";
  }

  protected rowId(i: number): string {
    return `${this.listId}-r${i}`;
  }

  protected cell(c: LookupColumn<T>, row: T): string {
    return cellText(c, row);
  }

  protected rowName(row: T): string {
    return this.columns()
      .map((c) => cellText(c, row))
      .filter(Boolean)
      .join(", ");
  }

  protected isChosen(row: T): boolean {
    const v = this.value();
    return !!v && this.rowKey()(v) === this.rowKey()(row);
  }

  protected rowClasses(row: T, i: number): string {
    return cn(
      "zen-col-span-full zen-mx-1 zen-grid zen-cursor-pointer zen-items-center zen-rounded-zen-sm zen-px-2 zen-py-1.5",
      this.activeIndex() === i && "zen-bg-zen-muted",
      this.isChosen(row) && "zen-font-medium zen-text-zen-primary",
    );
  }

  protected runs(s: string): Run[] {
    const words = this.words();
    if (!words.length) return [{ text: s, mark: false }];
    const ranges = highlightRanges(s, words);
    if (!ranges.length) return [{ text: s, mark: false }];
    const out: Run[] = [];
    let at = 0;
    for (const [a, b] of ranges) {
      if (a > at) out.push({ text: s.slice(at, a), mark: false });
      out.push({ text: s.slice(a, b), mark: true });
      at = b;
    }
    if (at < s.length) out.push({ text: s.slice(at), mark: false });
    return out;
  }

  protected openList(): void {
    if (this.isDisabled() || this.open()) return;
    this.open.set(true);
    // Open on the chosen row when it is listed.
    const v = this.value();
    const key = this.rowKey();
    const at = v && !this.typed() ? this.shown().findIndex((r) => key(r) === key(v)) : -1;
    this.active.set(at >= 0 ? at : 0);
  }

  private close(): void {
    this.open.set(false);
  }

  /** Back to the chosen row's label: no text that is not a row survives. */
  private revert(): void {
    this.close();
    this.typed.set(false);
    this.query.set("");
    // Written now: the field's DOM value must not wait for the next render
    // (a blur that reverts would otherwise leave the typing in sight a frame).
    this.field().nativeElement.value = this.label(this.value());
  }

  protected pick(row: T | null): void {
    const v = this.value();
    const key = this.rowKey();
    const changed = row === null ? v !== null : !v || key(v) !== key(row);
    if (changed) {
      this.value.set(row);
      this.onChange(row);
    }
    this.revert();
  }

  private move(to: number): void {
    const n = this.shown().length;
    if (n === 0) return;
    this.active.set(Math.max(0, Math.min(n - 1, to)));
  }

  protected openValueHelp(): void {
    const q = this.typed() ? this.query() : "";
    this.revert();
    this.valueHelp.emit(q);
  }

  protected onInput(q: string): void {
    this.query.set(q);
    this.typed.set(true);
    this.active.set(0);
    if (!this.open()) this.open.set(true);
  }

  protected onBlur(): void {
    this.onTouched();
    // Emptied: cleared. Anything else typed and not picked: the label comes back.
    if (this.typed() && this.query().trim() === "") this.pick(null);
    else this.revert();
  }

  protected onChevron(): void {
    if (this.open()) this.close();
    else {
      this.openList();
      this.field().nativeElement.focus();
    }
  }

  protected hover(i: number): void {
    if (this.activeIndex() === i) return;
    this.fromPointer = true;
    this.active.set(i);
  }

  protected onKeydown(e: KeyboardEvent): void {
    if (this.isDisabled()) return;
    if (e.key === "F4" && this.hasValueHelp) {
      e.preventDefault();
      this.openValueHelp();
      return;
    }
    const open = this.open();
    const active = this.activeIndex();
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        if (!open) this.openList();
        else if (!e.altKey) this.move(active + 1);
        return;
      case "ArrowUp":
        e.preventDefault();
        if (open) this.move(active - 1);
        return;
      case "PageDown":
        if (!open) return;
        e.preventDefault();
        this.move(active + PAGE);
        return;
      case "PageUp":
        if (!open) return;
        e.preventDefault();
        this.move(active - PAGE);
        return;
      case "Enter": {
        if (!open || e.isComposing) return;
        e.preventDefault();
        const row = this.shown()[active];
        if (row) this.pick(row);
        return;
      }
      case "Tab": {
        // Typed a search and Tab: take the likeliest row, as clerks expect.
        const row = open && this.typed() && this.query().trim() ? this.shown()[active] : undefined;
        if (row) this.pick(row);
        return;
      }
      case "Escape":
        if (open || this.typed()) {
          e.preventDefault();
          if (open && this.typed() && this.query()) this.close();
          else this.revert();
        }
        return;
    }
  }

  /** Focus the field. */
  focus(): void {
    this.field().nativeElement.focus();
  }

  writeValue(v: unknown): void {
    this.value.set((v ?? null) as T | null);
  }
  registerOnChange(fn: (v: T | null) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.formDisabled.set(d);
  }
}
