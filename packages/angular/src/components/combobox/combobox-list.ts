import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  type TemplateRef,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  linkedSignal,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { uniqueId } from "../../lib/id";
import { injectLocale } from "../locale/locale";
import { commandScore } from "./command-score";

/** One choice in a Combobox or MultiCombobox. */
export interface ComboboxOption {
  value: string;
  label: string;
  /**
   * Rich row content, rendered INSTEAD of `label` — React's ReactNode is a
   * template here, given the option as `$implicit`.
   *
   * `label` stays the string: it is what the filter matches, what the trigger
   * shows once a value is picked, and what `creatable` compares against. This
   * is only what the row looks like — a second line of metadata, a highlighted
   * match, an avatar beside the name.
   */
  content?: TemplateRef<{ $implicit: ComboboxOption }>;
  /** Optional extra text used by the fuzzy match. */
  keywords?: string[];
  disabled?: boolean;
}

/** A row the highlight can land on: an option, or the create row (option null). */
interface Row {
  key: string;
  id: string;
  option: ComboboxOption | null;
  disabled: boolean;
}

const ROOT = "zen-flex zen-h-full zen-w-full zen-flex-col zen-overflow-hidden zen-rounded-zen-md zen-bg-zen-background zen-text-zen-foreground";
const INPUT =
  "zen-flex zen-h-10 zen-w-full zen-bg-transparent zen-py-3 zen-text-sm zen-outline-none placeholder:zen-text-zen-muted-fg disabled:zen-cursor-not-allowed disabled:zen-opacity-50";
const GROUP =
  "zen-overflow-hidden zen-p-1 zen-text-zen-foreground [&_[cmdk-group-heading]]:zen-px-2 [&_[cmdk-group-heading]]:zen-py-1.5 [&_[cmdk-group-heading]]:zen-text-xs [&_[cmdk-group-heading]]:zen-font-semibold [&_[cmdk-group-heading]]:zen-text-zen-muted-fg";
const ITEM =
  "zen-relative zen-flex zen-cursor-default zen-select-none zen-items-center zen-gap-2 zen-rounded-zen-sm zen-px-2 zen-py-zen-menu-y zen-text-sm zen-outline-none data-[selected=true]:zen-bg-zen-muted data-[disabled=true]:zen-pointer-events-none data-[disabled=true]:zen-opacity-50";

/**
 * The search box and option list inside a Combobox / MultiCombobox panel —
 * what React gets from cmdk's Command, Command.Input, Command.List, …, with
 * cmdk's DOM (`cmdk-*` attributes, the same classes React's Command parts
 * add) and behaviour, measured on React's demo:
 *
 *  - Focus STAYS in the input; the highlighted row is `data-selected="true"`
 *    and `aria-selected="true"` (cmdk's aria-selected is the highlight, not
 *    the chosen value) and the input's `aria-activedescendant` names it.
 *  - Arrow keys move it without wrapping, Home / End jump, Ctrl+N/J/P/K are
 *    cmdk's vim aliases, Enter chooses; disabled rows are skipped. The pointer
 *    moves it too.
 *  - Typing filters by cmdk's fuzzy score over the value, label and keywords
 *    and ranks the matches (groups by their best row); the highlight returns
 *    to the first row on every keystroke. With `shouldFilter` off (async mode)
 *    rows are drawn as given.
 *  - "No results" shows when nothing is drawn; a loader row while `loading`.
 *
 * Internal: not exported from the package.
 */
@Component({
  selector: "zen-combobox-list",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  host: { style: "display: contents" },
  template: `
    <div cmdk-root tabindex="-1" [class]="rootClass" (keydown)="onKeydown($event)">
      <label
        cmdk-label
        [attr.for]="inputId"
        [id]="labelId"
        style="position: absolute; width: 1px; height: 1px; padding: 0px; margin: -1px; overflow: hidden; clip: rect(0px, 0px, 0px, 0px); white-space: nowrap; border-width: 0px"
      ></label>
      <div cmdk-input-wrapper class="zen-flex zen-items-center zen-border-b zen-border-zen-border zen-px-3">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="zen-mr-2 zen-shrink-0 zen-opacity-50" aria-hidden="true"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
        <input
          cmdk-input
          autocomplete="off"
          autocorrect="off"
          spellcheck="false"
          aria-autocomplete="list"
          role="combobox"
          aria-expanded="true"
          type="text"
          [id]="inputId"
          [attr.aria-controls]="listId"
          [attr.aria-labelledby]="labelId"
          [attr.aria-activedescendant]="activeRow()?.id ?? null"
          [value]="query()"
          [attr.placeholder]="placeholder() || null"
          [class]="inputClass"
          (input)="onInput($event)"
        />
      </div>
      <div cmdk-list role="listbox" tabindex="-1" [attr.aria-label]="locale.t('command.suggestions')" class="zen-max-h-72 zen-overflow-y-auto zen-overflow-x-hidden" [id]="listId">
        <div cmdk-list-sizer>
          @if (loading()) {
            <div
              cmdk-loading
              role="progressbar"
              aria-valuemin="0"
              aria-valuemax="100"
              class="zen-py-4 zen-text-center zen-text-sm zen-text-zen-muted-fg"
              [attr.aria-label]="loadingLabel()"
            >
              <div aria-hidden="true">{{ loadingText() }}</div>
            </div>
          } @else if (count() === 0) {
            <div cmdk-empty role="presentation" class="zen-py-6 zen-text-center zen-text-sm zen-text-zen-muted-fg">{{ emptyMessage() }}</div>
          }
          @for (group of groups(); track group.kind) {
            <div cmdk-group role="presentation" data-value="undefined" [class]="groupClass" [hidden]="group.rows.length === 0">
              <div cmdk-group-items role="group">
                @for (row of group.rows; track row.key) {
                  <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -- options are never focused (aria-activedescendant, as cmdk): cmdk's keyboard lives on the input (focus never leaves it): Enter there chooses the highlighted row -->
                  <div
                    cmdk-item
                    role="option"
                    [id]="row.id"
                    [attr.aria-disabled]="row.disabled"
                    [attr.aria-selected]="row.key === activeKey()"
                    [attr.data-disabled]="row.disabled"
                    [attr.data-selected]="row.key === activeKey()"
                    [attr.data-value]="row.option ? row.option.value : createValue()"
                    [class]="itemClass"
                    (pointermove)="onPointerMove(row)"
                    (click)="choose(row)"
                  >
                    @if (row.option; as o) {
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="margin-right: 6px" [style.opacity]="chosen().includes(o.value) ? 1 : 0"><polyline points="20 6 9 17 4 12" /></svg>
                      <!-- One line: a row's text is exactly its label, as React's. -->
                      <span style="flex: 1 1 0%">@if (o.content) {<ng-container [ngTemplateOutlet]="o.content" [ngTemplateOutletContext]="{ $implicit: o }" />} @else {<ng-container>{{ o.label }}</ng-container>}</span>
                    } @else {
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="margin-right: 6px"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
                      <span style="flex: 1 1 0%">{{ createText() }}</span>
                    }
                  </div>
                }
              </div>
            </div>
          }
        </div>
      </div>
      <ng-content />
    </div>
  `,
})
export class ComboboxList {
  /** The options to draw (already narrowed, in async mode, by the caller). */
  readonly options = input<ComboboxOption[]>([]);
  /** Filter and rank by the typed text (cmdk's `shouldFilter`); off in async mode. */
  readonly shouldFilter = input(true, { transform: booleanAttribute });
  readonly query = model("");
  readonly placeholder = input("");
  readonly emptyMessage = input("");
  readonly loading = input(false, { transform: booleanAttribute });
  readonly loadingText = input("");
  readonly loadingLabel = input("");
  /** The values marked with a tick. */
  readonly chosen = input<readonly string[]>([]);
  /** Offer a create row for typed text no option's label matches. */
  readonly creatable = input(false, { transform: booleanAttribute });
  /** The create row's verb — `Create "foo"`. */
  readonly createLabel = input("");

  readonly pick = output<ComboboxOption>();
  /** The create row was chosen, with the typed (trimmed) text. */
  readonly create = output<string>();

  protected readonly rootClass = ROOT;
  protected readonly inputClass = INPUT;
  protected readonly groupClass = GROUP;
  protected readonly itemClass = ITEM;

  private readonly base = uniqueId("zen-combobox");
  protected readonly inputId = `${this.base}-input`;
  protected readonly labelId = `${this.base}-label`;
  protected readonly listId = `${this.base}-list`;

  protected readonly locale = injectLocale();
  private readonly host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  private readonly injector = inject(Injector);

  /** The query, trimmed — what the create row offers. */
  private readonly typed = computed(() => this.query().trim());
  protected readonly createValue = computed(() => `__create__${this.typed()}`);
  /**
   * The create row's text, or null for none. Computed HERE from the list's own
   * query, not handed down: an input would lag one render behind the
   * keystroke, and Enter right after typing would find no create row.
   * Compared against the LABEL: the user types what they read.
   */
  protected readonly createText = computed(() => {
    const typed = this.typed();
    if (!this.creatable() || typed === "") return null;
    const lower = typed.toLowerCase();
    if (this.options().some((o) => o.label.trim().toLowerCase() === lower)) return null;
    return this.locale.t("combobox.createOption", { verb: this.createLabel(), text: typed });
  });

  /** Groups in display order: the options, then the create row — unless the create row ranks higher. */
  protected readonly groups = computed(() => {
    const q = this.query();
    const filtering = this.shouldFilter() && q !== "";
    const indexed = this.options().map((option, i) => ({ option, i }));
    let shown = indexed;
    let best = 0;
    if (filtering) {
      const scored = indexed
        .map((x) => ({ ...x, score: commandScore(x.option.value, q, [x.option.label, ...(x.option.keywords ?? [])]) }))
        .filter((x) => x.score > 0);
      // Array.prototype.sort is stable: equal scores keep the caller's order, as cmdk's do.
      scored.sort((a, b) => b.score - a.score);
      best = scored.reduce((m, x) => Math.max(m, x.score), 0);
      shown = scored;
    }
    const options = {
      kind: "options",
      rows: shown.map(({ option, i }): Row => ({
        key: `o:${option.value}`,
        id: `${this.base}-option-${i}`,
        option,
        disabled: !!option.disabled,
      })),
    };
    const text = this.createText();
    if (text === null) return [options];
    const typed = this.typed();
    const createScore = filtering ? commandScore(this.createValue(), q, [typed]) : 0;
    const create = {
      kind: "create",
      rows: filtering && createScore === 0 ? [] : [{ key: "create", id: `${this.base}-create`, option: null, disabled: false }],
    };
    return filtering && createScore > best ? [create, options] : [options, create];
  });

  /** Everything drawn, disabled rows included — cmdk's count for "No results". */
  protected readonly count = computed(() => this.groups().reduce((n, g) => n + g.rows.length, 0));
  /** The rows the highlight can reach, in display order. */
  private readonly rows = computed(() => this.groups().flatMap((g) => g.rows.filter((r) => !r.disabled)));

  /**
   * The highlighted row. A new query puts it back on the first row (cmdk); so
   * does a list that no longer has it (async results landing). Derived, not
   * set by an effect: Enter right after a keystroke must see the new list's
   * first row, before any render (measured: Playwright's type-then-Enter beat
   * an effect and chose nothing).
   */
  protected readonly activeKey = linkedSignal<{ rows: Row[]; query: string }, string | null>({
    source: () => ({ rows: this.rows(), query: this.query() }),
    computation: (src, prev) =>
      prev && prev.source.query === src.query && src.rows.some((r) => r.key === prev.value)
        ? prev.value
        : (src.rows[0]?.key ?? null),
  });
  protected readonly activeRow = computed(() => this.rows().find((r) => r.key === this.activeKey()) ?? null);

  constructor() {
    // A new query scrolls the list back to its (new) first row.
    let lastQuery: string | null = null;
    effect(() => {
      const q = this.query();
      if (lastQuery !== null && q !== lastQuery) {
        afterNextRender(() => this.scrollActiveIntoView(), { injector: this.injector });
      }
      lastQuery = q;
    });
  }

  protected onInput(e: Event): void {
    this.query.set((e.target as HTMLInputElement).value);
  }

  protected onPointerMove(row: Row): void {
    if (!row.disabled) this.activeKey.set(row.key);
  }

  protected choose(row: Row): void {
    if (row.disabled) return;
    if (row.option) this.pick.emit(row.option);
    else this.create.emit(this.typed());
  }

  protected onKeydown(e: KeyboardEvent): void {
    if (e.isComposing || e.keyCode === 229) return;
    const vim = e.ctrlKey && !e.altKey && !e.metaKey;
    switch (e.key) {
      case "n":
      case "j":
        if (vim) this.move(e, 1);
        break;
      case "p":
      case "k":
        if (vim) this.move(e, -1);
        break;
      case "ArrowDown":
        if (e.metaKey) this.jump(e, "last");
        else if (e.altKey) this.moveGroup(e, 1);
        else this.move(e, 1);
        break;
      case "ArrowUp":
        if (e.metaKey) this.jump(e, "first");
        else if (e.altKey) this.moveGroup(e, -1);
        else this.move(e, -1);
        break;
      case "Home":
        this.jump(e, "first");
        break;
      case "End":
        this.jump(e, "last");
        break;
      case "Tab":
        this.loopTab(e);
        break;
      case "Enter": {
        e.preventDefault();
        const row = this.activeRow();
        if (row) this.choose(row);
        break;
      }
    }
  }

  private setActive(row: Row | undefined): void {
    if (!row) return;
    this.activeKey.set(row.key);
    this.scrollActiveIntoView();
  }

  /** One row on; cmdk's default does not wrap. */
  private move(e: KeyboardEvent, by: 1 | -1): void {
    e.preventDefault();
    const rows = this.rows();
    const i = rows.findIndex((r) => r.key === this.activeKey());
    this.setActive(rows[Math.min(rows.length - 1, Math.max(0, i + by))]);
  }

  private jump(e: KeyboardEvent, to: "first" | "last"): void {
    e.preventDefault();
    const rows = this.rows();
    this.setActive(to === "first" ? rows[0] : rows[rows.length - 1]);
  }

  /** Alt+Arrow: the first row of the next / previous group (cmdk). */
  private moveGroup(e: KeyboardEvent, by: 1 | -1): void {
    e.preventDefault();
    const groups = this.groups().map((g) => g.rows.filter((r) => !r.disabled)).filter((g) => g.length > 0);
    const at = groups.findIndex((g) => g.some((r) => r.key === this.activeKey()));
    const next = groups[at + by];
    if (next) this.setActive(next[0]);
    else this.move(e, by);
  }

  /**
   * Tab cycles inside the panel — the input, then MultiCombobox's Clear all —
   * as Radix's PopoverContent does (its FocusScope loops even when not modal;
   * measured on React's demo). The Popover here lets focus leave instead.
   */
  private loopTab(e: KeyboardEvent): void {
    const stops = Array.from(this.host.querySelectorAll<HTMLElement>("input, button")).filter(
      (el) => !(el as HTMLInputElement | HTMLButtonElement).disabled,
    );
    if (stops.length === 0) return;
    const first = stops[0];
    const last = stops[stops.length - 1];
    const at = document.activeElement;
    if (e.shiftKey && (at === first || !stops.includes(at as HTMLElement))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (at === last || !stops.includes(at as HTMLElement))) {
      e.preventDefault();
      first.focus();
    }
  }

  private scrollActiveIntoView(): void {
    const id = this.activeRow()?.id;
    if (!id) return;
    this.host.querySelector<HTMLElement>(`#${CSS.escape(id)}`)?.scrollIntoView({ block: "nearest" });
  }
}
