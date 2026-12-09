import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  type OnDestroy,
  type OnInit,
  Renderer2,
  afterNextRender,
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
} from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import { uniqueId } from "../../lib/id";
import { seedModel } from "../../lib/seed-model";
import { injectLocale } from "../locale/locale";
import { commandScore } from "./command-score";

/** cmdk's `filter`: a score in 0..1 for an item's value against the search (0 hides it). */
export type CommandFilter = (value: string, search: string, keywords?: string[]) => number;

const ROOT = "zen-flex zen-h-full zen-w-full zen-flex-col zen-overflow-hidden zen-rounded-zen-md zen-bg-zen-background zen-text-zen-foreground";
const INPUT_WRAPPER = "zen-flex zen-items-center zen-border-b zen-border-zen-border zen-px-3";
const INPUT = [
  "zen-flex zen-h-10 zen-w-full zen-bg-transparent zen-py-3 zen-text-sm zen-outline-none",
  "placeholder:zen-text-zen-muted-fg",
  "disabled:zen-cursor-not-allowed disabled:zen-opacity-50",
];
const LIST = "zen-max-h-72 zen-overflow-y-auto zen-overflow-x-hidden";
const EMPTY = "zen-py-6 zen-text-center zen-text-sm zen-text-zen-muted-fg";
const LOADING = "zen-py-4 zen-text-center zen-text-sm zen-text-zen-muted-fg";
const GROUP = [
  "zen-overflow-hidden zen-p-1 zen-text-zen-foreground",
  "[&_[cmdk-group-heading]]:zen-px-2 [&_[cmdk-group-heading]]:zen-py-1.5 [&_[cmdk-group-heading]]:zen-text-xs [&_[cmdk-group-heading]]:zen-font-semibold [&_[cmdk-group-heading]]:zen-text-zen-muted-fg",
];
const SEPARATOR = "-zen-mx-1 zen-my-1 zen-h-px zen-bg-zen-border";
const ITEM = [
  "zen-relative zen-flex zen-cursor-default zen-select-none zen-items-center zen-gap-2 zen-rounded-zen-sm zen-px-2 zen-py-zen-menu-y zen-text-sm zen-outline-none",
  "data-[selected=true]:zen-bg-zen-muted",
  "data-[disabled=true]:zen-pointer-events-none data-[disabled=true]:zen-opacity-50",
];

/**
 * Command — the Angular port of React's Command parts (styled cmdk): a
 * command palette / autocomplete with cmdk's fuzzy filter, ranking, keyboard
 * and DOM (`cmdk-*` attributes, `aria-selected` / `data-selected` on the
 * highlighted item, `aria-activedescendant` on the input).
 *
 *   <zen-command (valueChange)="…">
 *     <zen-command-input placeholder="Search…" />
 *     <zen-command-list>
 *       <zen-command-empty>No results.</zen-command-empty>
 *       <zen-command-group heading="Recent">
 *         <zen-command-item (select)="run($event)">Calendar</zen-command-item>
 *       </zen-command-group>
 *     </zen-command-list>
 *   </zen-command>
 *
 * `value` is the HIGHLIGHTED item's value (cmdk's meaning, not a choice);
 * `(select)` on an item is the choice — click or Enter. An item's value is its
 * `value` input, else its trimmed text.
 *
 * Where cmdk unmounts an item the search filters out, the item here stays in
 * the DOM with `display: none` (projected content cannot be unmounted by the
 * part it is projected into), so it is out of layout, the accessibility tree
 * and the keyboard all the same. cmdk re-appends matches in score order; here
 * they are permuted among the slots they already hold, so Angular's own
 * anchors stay put, and the order before the search returns when it clears.
 */
@Component({
  selector: "zen-command",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "cmdk-root": "",
    tabindex: "-1",
    "[class]": "classes()",
  },
  template: `
    <label
      cmdk-label
      [attr.for]="inputId"
      [id]="labelId"
      style="position: absolute; width: 1px; height: 1px; padding: 0px; margin: -1px; overflow: hidden; clip: rect(0px, 0px, 0px, 0px); white-space: nowrap; border-width: 0px"
      >{{ label() }}</label
    >
    <ng-content />
  `,
})
export class Command implements OnInit {
  /** Accessible label for the command menu. Not shown visibly. */
  readonly label = input<string>();
  /** Set false to turn off the built-in filtering and ranking (draw the matches yourself). */
  readonly shouldFilter = input(true, { transform: booleanAttribute });
  /** Score an item against the search; cmdk's command-score by default. */
  readonly filter = input<CommandFilter>();
  /** The item highlighted at first. */
  readonly defaultValue = input<string>();
  /** The highlighted item's value; `(valueChange)` as it moves. */
  readonly value = model("");
  /** Arrow keys wrap around the ends. */
  readonly loop = input(false, { transform: booleanAttribute });
  /** The pointer does not move the highlight. */
  readonly disablePointerSelection = input(false, { transform: booleanAttribute });
  /** Ctrl+N/J/P/K move the highlight. Default true. */
  readonly vimBindings = input(true, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly classes = computed(() => cn(ROOT, this.userClass()));

  private readonly base = uniqueId("cmdk");
  /** @internal */ readonly inputId = `${this.base}-input`;
  /** @internal */ readonly labelId = `${this.base}-label`;
  /** @internal */ readonly listId = `${this.base}-list`;

  private readonly host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  private readonly renderer = inject(Renderer2);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);

  /** @internal The search text. */
  readonly search = signal("");
  private readonly items = signal<readonly CommandItem[]>([]);
  private readonly groups = signal<readonly CommandGroup[]>([]);
  private readonly byElement = new Map<Element, CommandItem>();

  /** @internal Filtering is on and there is something to filter by. */
  readonly filtering = computed(() => this.search() !== "" && this.shouldFilter());

  /** Each counted item's score against the search (cmdk leaves forceMount items out of both). */
  private readonly scores = computed(() => {
    const scores = new Map<CommandItem, number>();
    if (!this.filtering()) return scores;
    const search = this.search();
    const score = this.filter() ?? commandScore;
    for (const item of this.items()) {
      if (item.alwaysShown()) continue;
      const v = item.itemValue();
      scores.set(item, v ? score(v, search, item.keywords().map((k) => k.trim())) : 0);
    }
    return scores;
  });

  /** @internal */
  itemShown(item: CommandItem): boolean {
    if (item.alwaysShown() || !this.filtering()) return true;
    return (this.scores().get(item) ?? 0) > 0;
  }

  private groupScore(group: CommandGroup): number {
    let best = 0;
    for (const [item, s] of this.scores()) if (item.group === group) best = Math.max(best, s);
    return best;
  }

  /** @internal */
  groupShown(group: CommandGroup): boolean {
    return group.forceMount() || !this.filtering() || this.groupScore(group) > 0;
  }

  /** @internal What "No results" counts: the counted items that match (all of them with no search). */
  readonly count = computed(() => {
    const counted = this.items().filter((i) => !i.alwaysShown());
    if (!this.filtering()) return counted.length;
    const scores = this.scores();
    return counted.filter((i) => (scores.get(i) ?? 0) > 0).length;
  });

  /** @internal The highlighted item's id, for aria-activedescendant. */
  readonly selectedId = computed(() => {
    const v = this.value().trim();
    if (!v) return null;
    return this.items().find((i) => i.itemValue() === v && this.itemShown(i))?.id ?? null;
  });

  ngOnInit(): void {
    const d = this.defaultValue();
    if (d !== undefined && this.value() === "") seedModel(this.value, d.trim());
    // After a caller's own (keydown), which may preventDefault — cmdk runs
    // `onKeyDown` first and then honours it. A host listener would run first.
    const off = this.renderer.listen(this.host, "keydown", (e: KeyboardEvent) => this.onKeydown(e));
    this.destroyRef.onDestroy(() => {
      off();
      this.destroyed = true;
    });
  }

  // --- registry ---------------------------------------------------------------

  private pending = false;
  private destroyed = false;
  /** One settle after a batch of items mounts or unmounts: re-rank, and highlight the first if nothing is. */
  private schedule(): void {
    if (this.pending || this.destroyed || this.destroyRef.destroyed) return;
    this.pending = true;
    afterNextRender(
      () => {
        this.pending = false;
        this.applyOrder();
        const v = this.value().trim();
        if (!v || !this.navigable().some((i) => i.itemValue() === v)) this.selectFirst();
      },
      { injector: this.injector },
    );
  }

  /** @internal */
  registerItem(item: CommandItem): void {
    this.items.update((list) => [...list, item]);
    this.byElement.set(item.element, item);
    this.schedule();
  }

  /** @internal */
  unregisterItem(item: CommandItem): void {
    this.items.update((list) => list.filter((i) => i !== item));
    this.byElement.delete(item.element);
    if (item.itemValue() === this.value().trim()) this.schedule();
  }

  /** @internal */
  registerGroup(group: CommandGroup): void {
    this.groups.update((list) => [...list, group]);
  }

  /** @internal */
  unregisterGroup(group: CommandGroup): void {
    this.groups.update((list) => list.filter((g) => g !== group));
  }

  /** @internal The input typed: filter, re-rank, highlight the first match — all before the next key. */
  setSearch(search: string): void {
    if (search === untracked(this.search)) return;
    this.search.set(search);
    this.applyOrder();
    this.selectFirst();
  }

  /** @internal */
  setValue(value: string, fromPointer = false): void {
    if (value === this.value()) return;
    this.value.set(value);
    // Focus stays on the input while the highlight moves (cmdk).
    const active = document.activeElement;
    if (active === this.host) this.host.querySelector<HTMLElement>("[cmdk-input]")?.focus();
    if (!fromPointer) this.scrollSelectedIntoView();
  }

  // --- order ------------------------------------------------------------------

  /** Each container's children in the order they had before the search sorted them. */
  private natural: Map<Element, Element[]> | null = null;

  /** The elements ranked by score: counted items and groups. */
  private sortables(): Map<Element, number> {
    const keys = new Map<Element, number>();
    const scores = this.scores();
    for (const item of untracked(this.items)) if (!item.alwaysShown()) keys.set(item.element, scores.get(item) ?? 0);
    for (const group of untracked(this.groups)) keys.set(group.element, this.groupScore(group));
    return keys;
  }

  private applyOrder(): void {
    const keys = this.sortables();
    const parents = new Set<Element>();
    for (const el of keys.keys()) if (el.parentElement) parents.add(el.parentElement);
    if (!untracked(this.filtering)) {
      if (!this.natural) return;
      // The search cleared: back to the order the caller wrote.
      for (const [parent, before] of this.natural) {
        const kids = Array.from(parent.children).filter((k) => keys.has(k));
        const at = (k: Element) => (before.includes(k) ? before.indexOf(k) : before.length + kids.indexOf(k));
        permute(parent, kids, [...kids].sort((a, b) => at(a) - at(b)));
      }
      this.natural = null;
      return;
    }
    this.natural ??= new Map();
    for (const parent of parents) {
      const kids = Array.from(parent.children).filter((k) => keys.has(k));
      if (!this.natural.has(parent)) this.natural.set(parent, kids);
      const before = this.natural.get(parent)!;
      const at = (k: Element) => (before.includes(k) ? before.indexOf(k) : before.length + kids.indexOf(k));
      // Best first; equal scores keep the caller's order, as cmdk's stable sort does.
      permute(parent, kids, [...kids].sort((a, b) => keys.get(b)! - keys.get(a)! || at(a) - at(b)));
    }
  }

  // --- keyboard ---------------------------------------------------------------

  /** The items the highlight can land on, in DOM (display) order. */
  private navigable(): CommandItem[] {
    const out: CommandItem[] = [];
    for (const el of this.host.querySelectorAll("[cmdk-item]")) {
      const item = this.byElement.get(el);
      if (item && !item.disabled() && this.itemShown(item)) out.push(item);
    }
    return out;
  }

  private selected(): CommandItem | undefined {
    const v = this.value().trim();
    return v ? this.navigable().find((i) => i.itemValue() === v) : undefined;
  }

  private selectFirst(): void {
    this.setValue(this.navigable()[0]?.itemValue() ?? "");
  }

  private selectAt(index: number): void {
    const item = this.navigable()[index];
    if (item) this.setValue(item.itemValue());
  }

  private move(by: 1 | -1): void {
    const list = this.navigable();
    const at = list.findIndex((i) => i === this.selected());
    let next = list[at + by];
    if (this.loop()) next = at + by < 0 ? list[list.length - 1] : at + by === list.length ? list[0] : list[at + by];
    if (next) this.setValue(next.itemValue());
  }

  /** Alt+Arrow: the first item of the next / previous group, else one item. */
  private moveGroup(by: 1 | -1): void {
    const sel = this.selected();
    let group = sel?.element.closest("[cmdk-group]") ?? null;
    let target: CommandItem | undefined;
    while (group && !target) {
      group = sibling(group, by);
      target = group ? this.navigable().find((i) => group!.contains(i.element)) : undefined;
    }
    if (target) this.setValue(target.itemValue());
    else this.move(by);
  }

  private onKeydown(e: KeyboardEvent): void {
    if (e.defaultPrevented || e.isComposing || e.keyCode === 229) return;
    const down = () => {
      e.preventDefault();
      if (e.metaKey) this.selectAt(this.navigable().length - 1);
      else if (e.altKey) this.moveGroup(1);
      else this.move(1);
    };
    const up = () => {
      e.preventDefault();
      if (e.metaKey) this.selectAt(0);
      else if (e.altKey) this.moveGroup(-1);
      else this.move(-1);
    };
    switch (e.key) {
      case "n":
      case "j":
        if (this.vimBindings() && e.ctrlKey) down();
        break;
      case "ArrowDown":
        down();
        break;
      case "p":
      case "k":
        if (this.vimBindings() && e.ctrlKey) up();
        break;
      case "ArrowUp":
        up();
        break;
      case "Home":
        e.preventDefault();
        this.selectAt(0);
        break;
      case "End":
        e.preventDefault();
        this.selectAt(this.navigable().length - 1);
        break;
      case "Enter": {
        e.preventDefault();
        this.selected()?.choose();
        break;
      }
    }
  }

  private scrollSelectedIntoView(): void {
    const el = this.selected()?.element;
    if (!el) return;
    // The first item of a group brings its heading into view too.
    if (el.parentElement?.firstElementChild === el) {
      el.closest("[cmdk-group]")?.querySelector("[cmdk-group-heading]")?.scrollIntoView({ block: "nearest" });
    }
    el.scrollIntoView({ block: "nearest" });
  }
}

/** Reorder `kids` (children of `parent`) into `desired`, among the slots they hold now. */
function permute(parent: Element, kids: Element[], desired: Element[]): void {
  if (kids.every((k, i) => k === desired[i])) return;
  const marks = kids.map((k) => {
    const c = document.createComment("");
    parent.insertBefore(c, k);
    return c;
  });
  desired.forEach((k, i) => parent.insertBefore(k, marks[i]));
  for (const m of marks) m.remove();
}

function sibling(el: Element, by: 1 | -1): Element | null {
  let n = by > 0 ? el.nextElementSibling : el.previousElementSibling;
  while (n && !n.matches("[cmdk-group]")) n = by > 0 ? n.nextElementSibling : n.previousElementSibling;
  return n;
}

/**
 * The search field: cmdk's Input inside React's wrapper (magnifier, bottom
 * rule). `class` goes to the `<input>`, as React's `className`. `[(value)]`
 * is the search text.
 */
@Component({
  selector: "zen-command-input",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "cmdk-input-wrapper": "", "[attr.class]": "wrapperClass" },
  template: `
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
      [id]="root.inputId"
      [attr.aria-controls]="root.listId"
      [attr.aria-labelledby]="root.labelId"
      [attr.aria-activedescendant]="root.selectedId()"
      [attr.placeholder]="placeholder() || null"
      [disabled]="disabled()"
      [value]="value()"
      [class]="inputClass()"
      (input)="onInput($event)"
    />
  `,
})
export class CommandInput {
  /** The search text. */
  readonly value = model("");
  readonly placeholder = input<string>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly root = inject(Command);
  protected readonly wrapperClass = INPUT_WRAPPER;
  protected readonly inputClass = computed(() => cn(INPUT, this.userClass()));

  constructor() {
    // A search set from outside (`[value]`) filters as typing does.
    effect(() => {
      const v = this.value();
      untracked(() => this.root.setSearch(v));
    });
  }

  protected onInput(e: Event): void {
    const v = (e.target as HTMLInputElement).value;
    this.value.set(v);
    this.root.setSearch(v);
  }
}

/** The scrolling list of items and groups (cmdk's List): role=listbox, `--cmdk-list-height` for animating its height. */
@Component({
  selector: "zen-command-list",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "cmdk-list": "",
    role: "listbox",
    tabindex: "-1",
    "[attr.aria-activedescendant]": "root.selectedId()",
    "[attr.aria-label]": "label() ?? locale.t('command.suggestions')",
    "[id]": "root.listId",
    "[class]": "classes()",
  },
  template: `
    <div cmdk-list-sizer>
      <ng-content />
    </div>
  `,
})
export class CommandList {
  /** Accessible label for the list. Default "Suggestions". */
  readonly label = input<string>();
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly root = inject(Command);
  protected readonly locale = injectLocale();
  protected readonly classes = computed(() => cn("zen-block", LIST, this.userClass()));

  constructor() {
    const host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const sizer = host.firstElementChild as HTMLElement;
      let frame = 0;
      const ro = new ResizeObserver(() => {
        frame = requestAnimationFrame(() => host.style.setProperty("--cmdk-list-height", `${sizer.offsetHeight.toFixed(1)}px`));
      });
      ro.observe(sizer);
      destroyRef.onDestroy(() => {
        cancelAnimationFrame(frame);
        ro.disconnect();
      });
    });
  }
}

/** Shown when the search matches nothing (cmdk's Empty). A `class` replaces the default look, as React's does. */
@Component({
  selector: "zen-command-empty",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "cmdk-empty": "",
    role: "presentation",
    "[style.display]": "root.count() === 0 ? null : 'none'",
    "[class]": "classes()",
  },
  template: `<ng-content />`,
})
export class CommandEmpty {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly root = inject(Command);
  // React spreads the caller's props after its className, so a className REPLACES it.
  protected readonly classes = computed(() => cn("zen-block", this.userClass() || EMPTY));
}

/** A progress row while results load (cmdk's Loading). Render it conditionally. */
@Component({
  selector: "zen-command-loading",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "cmdk-loading": "",
    role: "progressbar",
    "aria-valuemin": "0",
    "aria-valuemax": "100",
    "[attr.aria-valuenow]": "progress() ?? null",
    "[attr.aria-label]": "label() ?? locale.t('command.loading')",
    "[class]": "classes()",
  },
  template: `
    <div aria-hidden="true">
      <ng-content />
    </div>
  `,
})
export class CommandLoading {
  /** Estimated progress, 0–100. */
  readonly progress = input<number | undefined, unknown>(undefined, {
    transform: (v: unknown) => (v === undefined || v === null || v === "" ? undefined : numberAttribute(v)),
  });
  /** Accessible label. Default "Loading…". */
  readonly label = input<string>();
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly locale = injectLocale();
  protected readonly classes = computed(() => cn("zen-block", LOADING, this.userClass()));
}

/** Items under a heading (cmdk's Group); hidden while the search matches none of them. */
@Component({
  selector: "zen-command-group",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "cmdk-group": "",
    role: "presentation",
    "[attr.data-value]": "groupValue()",
    "[attr.hidden]": "shown() ? null : ''",
    "[style.display]": "shown() ? null : 'none'",
    "[class]": "classes()",
  },
  template: `
    @if (heading()) {
      <div cmdk-group-heading aria-hidden="true" [id]="headingId">{{ heading() }}</div>
    }
    <div cmdk-group-items role="group" [attr.aria-labelledby]="heading() ? headingId : null"><ng-content /></div>
  `,
})
export class CommandGroup implements OnInit, OnDestroy {
  /** The heading drawn above the items. */
  readonly heading = input<string>();
  /** A unique value for the group, when it has no heading. */
  readonly value = input<string>();
  /** Shown whatever the search, its items with it. */
  readonly forceMount = input(false, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });

  private readonly root = inject(Command);
  /** @internal */ readonly element = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  protected readonly headingId = uniqueId("cmdk-group-heading");
  protected readonly classes = computed(() => cn("zen-block", GROUP, this.userClass()));
  protected readonly groupValue = computed(() => (this.value() ?? this.heading() ?? "").trim() || null);
  protected readonly shown = computed(() => this.root.groupShown(this));

  ngOnInit(): void {
    this.root.registerGroup(this);
  }

  ngOnDestroy(): void {
    this.root.unregisterGroup(this);
  }
}

/** A rule between items or groups (cmdk's Separator); hidden during a search unless `alwaysRender`. */
@Component({
  selector: "zen-command-separator",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "cmdk-separator": "",
    role: "separator",
    "[style.display]": "alwaysRender() || !root.search() ? null : 'none'",
    "[class]": "classes()",
  },
  template: ``,
})
export class CommandSeparator {
  readonly alwaysRender = input(false, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly root = inject(Command);
  protected readonly classes = computed(() => cn("zen-block", SEPARATOR, this.userClass()));
}

/**
 * One choice (cmdk's Item). The pointer and the arrow keys highlight it;
 * a click or Enter fires `(select)` with its value. Disabled items are
 * skipped by the keys and ignore the pointer.
 */
@Component({
  selector: "zen-command-item",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "cmdk-item": "",
    role: "option",
    "[id]": "id",
    "[attr.aria-disabled]": "disabled()",
    "[attr.aria-selected]": "selected()",
    "[attr.data-disabled]": "disabled()",
    "[attr.data-selected]": "selected()",
    "[attr.data-value]": "itemValue()",
    "[style.display]": "shown() ? null : 'none'",
    "[class]": "classes()",
    "(pointermove)": "onPointerMove()",
    "(click)": "onClick()",
  },
  template: `<ng-content />`,
})
export class CommandItem implements OnInit, OnDestroy {
  /** A unique value; defaults to the item's trimmed text. */
  readonly value = input<string>();
  /** More text the search matches. */
  readonly keywords = input<string[]>([]);
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Shown whatever the search. */
  readonly forceMount = input(false, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });
  /** Chosen, by click or Enter: the item's value. */
  // eslint-disable-next-line @angular-eslint/no-output-native -- React's (cmdk's) `onSelect`.
  readonly select = output<string>();

  private readonly root = inject(Command);
  /** @internal */ readonly group = inject(CommandGroup, { optional: true });
  /** @internal */ readonly element = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  /** @internal */ readonly id = uniqueId("cmdk-item");

  private readonly text = signal("");
  /** @internal The value the search, the highlight and `(select)` use. */
  readonly itemValue = computed(() => (this.value() ?? this.text()).trim());
  /** @internal */
  readonly alwaysShown = computed(() => this.forceMount() || !!this.group?.forceMount());
  protected readonly shown = computed(() => this.root.itemShown(this));
  protected readonly selected = computed(() => {
    const v = this.root.value().trim();
    return v !== "" && v === this.itemValue();
  });
  protected readonly classes = computed(() => cn(ITEM, this.userClass()));

  constructor() {
    const destroyRef = inject(DestroyRef);
    const read = () => this.text.set(this.element.textContent ?? "");
    read();
    afterNextRender(() => {
      read();
      // A text-valued item follows its text, as cmdk re-reads textContent each render.
      const mo = new MutationObserver(read);
      mo.observe(this.element, { childList: true, subtree: true, characterData: true });
      destroyRef.onDestroy(() => mo.disconnect());
    });
  }

  ngOnInit(): void {
    this.root.registerItem(this);
  }

  ngOnDestroy(): void {
    this.root.unregisterItem(this);
  }

  /** @internal Click or Enter: highlight it and fire `(select)`. */
  choose(): void {
    if (this.disabled()) return;
    this.root.setValue(this.itemValue(), true);
    this.select.emit(this.itemValue());
  }

  protected onPointerMove(): void {
    if (this.disabled() || this.root.disablePointerSelection()) return;
    this.root.setValue(this.itemValue(), true);
  }

  protected onClick(): void {
    this.choose();
  }
}
