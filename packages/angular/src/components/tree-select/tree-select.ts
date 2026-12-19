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
  output,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import type { ControlValueAccessor } from "@angular/forms";
import type { FormValueControl } from "@angular/forms/signals";
import { cn } from "@algorisys/zen-ui-core/cn";
import {
  filterTree,
  isSelectable,
  pathTo,
  treeKeyTarget,
  visibleRows,
  type TreeRow,
  type TreeSelectNode,
} from "@algorisys/zen-ui-core/tree-select";
import { Icon } from "../icon/icon";
import { injectLocale } from "../locale/locale";
import { uniqueId } from "../../lib/id";
import { anchorPopup, type AnchoredPopup } from "../../lib/anchored";
import { provideValueAccessor } from "../../lib/value-accessor";
import { seedModel } from "../../lib/seed-model";

export type { TreeSelectNode };

/** The rows on screen for a query and a set of opened groups. */
function rowsFor(items: TreeSelectNode[], query: string, expanded: ReadonlySet<string>) {
  const f = filterTree(items, query);
  return { filtered: f, rows: visibleRows(f.items, new Set([...expanded, ...f.expand])) };
}

const FIELD = [
  "zen-flex zen-h-zen-control zen-items-center zen-gap-2 zen-rounded-zen-md zen-border zen-border-solid zen-border-zen-border zen-bg-zen-background zen-px-zen-control-x",
  "focus-within:zen-ring-2 focus-within:zen-ring-zen-ring focus-within:zen-ring-offset-2",
];
const ROW = "zen-flex zen-cursor-default zen-select-none zen-items-center zen-gap-1 zen-rounded-zen-sm zen-py-zen-menu-y zen-pe-2 zen-text-sm";

/**
 * TreeSelect — the Angular port of React's `<TreeSelect>`: pick one node from a
 * hierarchy (an account, an item group, a cost centre).
 *
 *   <zen-tree-select [items]="accounts" [(value)]="account" placeholder="Account" leavesOnly showPath />
 *   <zen-tree-select [items]="accounts" [formControl]="account" />  ·  [formField]
 *
 * A field you can type into; the list under it is the tree cut down to what
 * matches, every match under its (opened) ancestors. Keys: ↓ opens; ↑ ↓ move;
 * → opens a group or steps in, ← closes or steps out (when nothing is typed);
 * Enter picks (or opens a group that cannot be picked); Esc closes. Focus stays
 * in the field; the active row is announced through aria-activedescendant. The
 * tree logic is core's (`@algorisys/zen-ui-core/tree-select`).
 *
 * The list is placed against the field and moved to <body> (lib/anchored), as
 * React portals it, so a clipping ancestor cannot cut it off.
 */
@Component({
  selector: "zen-tree-select",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  providers: [provideValueAccessor(TreeSelect)],
  host: {
    "[class]": "hostClasses()",
    "[style.width]": "widthStyle()",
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
        aria-haspopup="tree"
        aria-autocomplete="list"
        autocomplete="off"
        spellcheck="false"
        [attr.id]="inputId()"
        [attr.aria-expanded]="open()"
        [attr.aria-controls]="open() ? listId : null"
        [attr.aria-activedescendant]="open() && activeRow() ? rowId(activeRow()!.node.id) : null"
        [attr.aria-invalid]="invalid() ? 'true' : null"
        [attr.aria-label]="ariaLabel() ?? null"
        [attr.aria-labelledby]="ariaLabelledby() ?? null"
        [disabled]="isDisabled()"
        [value]="open() ? query() : display()"
        [attr.placeholder]="(open() ? display() || placeholder() : placeholder()) || null"
        (input)="onInput($any($event.target).value)"
        (click)="openList()"
        (keydown)="onKeydown($event)"
        (blur)="touched.set(true); onTouched()"
        class="zen-min-w-0 zen-flex-1 zen-border-0 zen-bg-transparent zen-text-sm zen-text-zen-foreground zen-outline-none placeholder:zen-text-zen-muted-fg"
      />
      <button
        type="button"
        tabindex="-1"
        [attr.aria-label]="open() ? locale.t('common.close') : locale.t('common.open')"
        [disabled]="isDisabled()"
        (mousedown)="$event.preventDefault()"
        (click)="onChevron()"
        class="zen-flex zen-shrink-0 zen-cursor-pointer zen-items-center zen-border-0 zen-bg-transparent zen-p-0 zen-text-zen-muted-fg"
      >
        <svg zenIcon [name]="open() ? 'chevron-up' : 'chevron-down'" [size]="16"></svg>
      </button>
    </div>

    @if (open()) {
      <div
        #list
        [attr.id]="listId"
        role="tree"
        [attr.aria-label]="ariaLabel() ?? placeholder() ?? null"
        (mousedown)="$event.preventDefault()"
        class="zen-z-[var(--zen-z-overlay,50)] zen-overflow-y-auto zen-rounded-zen-md zen-border zen-border-solid zen-border-zen-border zen-bg-zen-background zen-p-1 zen-shadow-md"
      >
        @for (row of rows(); track row.node.id; let i = $index) {
          <!-- Focus stays in the field (aria-activedescendant names the row), whose keydown drives the list. -->
          <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
          <div
            [attr.id]="rowId(row.node.id)"
            role="treeitem"
            [attr.data-index]="i"
            [attr.aria-level]="row.level"
            [attr.aria-posinset]="row.posInSet"
            [attr.aria-setsize]="row.setSize"
            [attr.aria-expanded]="row.hasChildren ? row.expanded : null"
            [attr.aria-selected]="value() === row.node.id"
            [attr.aria-disabled]="row.node.disabled ? true : null"
            [class]="rowClasses(row, i)"
            [style.padding-inline-start]="'calc(' + (row.level - 1) + ' * var(--zen-space-4) + var(--zen-space-1))'"
            (mousemove)="hover(i)"
            (click)="onRowClick(row)"
          >
            <span aria-hidden="true" class="zen-flex zen-h-5 zen-w-5 zen-shrink-0 zen-items-center zen-justify-center" (click)="onChevronCell($event, row)">
              @if (row.hasChildren) {
                <svg zenIcon [name]="row.expanded ? 'chevron-down' : 'chevron-right'" [size]="14"></svg>
              }
            </span>
            @let h = highlight(row.node.label);
            <span class="zen-min-w-0 zen-flex-1 zen-truncate">{{ h[0] }}@if (h[1]) {<mark class="zen-bg-transparent zen-font-semibold zen-text-inherit">{{ h[1] }}</mark>}{{ h[2] }}</span>
            @if (value() === row.node.id) {
              <svg zenIcon name="check" [size]="14"></svg>
            }
          </div>
        } @empty {
          <div class="zen-px-2 zen-py-1.5 zen-text-sm zen-text-zen-muted-fg">{{ emptyMessage() ?? locale.t("treeSelect.noMatches") }}</div>
        }
      </div>
    }
  `,
})
export class TreeSelect implements OnInit, ControlValueAccessor, FormValueControl<string | null> {
  readonly items = input<TreeSelectNode[]>([]);
  /** Two-way `[(value)]`: the picked node's id. */
  readonly value = model<string | null>(null);
  readonly defaultValue = input<string | null>();
  readonly placeholder = input<string>();
  /** Only nodes without children can be picked; groups open and close. */
  readonly leavesOnly = input(false, { transform: booleanAttribute });
  /** The closed field shows the node's path from the root, not just its name. */
  readonly showPath = input(false, { transform: booleanAttribute });
  /** Between the path's names. Default " › ". */
  readonly pathSeparator = input<string>();
  /** Groups open when the list first opens, besides the picked node's ancestors. */
  readonly defaultExpanded = input<string[]>();
  /** Shown when nothing matches what was typed. Default "No matches". */
  readonly emptyMessage = input<string>();
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly touched = model(false);
  /** Typed `string` (not optional): signal forms bind the field name into it. */
  readonly name = input<string>("");
  /** Width of the field. Default 100%. */
  readonly width = input<number | string>();
  /** Lands on the input, so `<label for>` names it. */
  readonly id = input<string>();
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly ariaLabelledby = input<string>(undefined, { alias: "aria-labelledby" });
  readonly userClass = input<string>("", { alias: "class" });
  /** The picked node, whole — the second argument of React's `onValueChange`. */
  readonly nodeChange = output<TreeSelectNode>();

  protected readonly locale = injectLocale();
  private readonly host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>("field");
  private readonly list = viewChild<ElementRef<HTMLElement>>("list");

  protected readonly listId = uniqueId("zen-tree-select");
  protected readonly inputId = computed(() => this.id() ?? `${this.listId}-input`);
  protected readonly open = signal(false);
  protected readonly query = signal("");
  private readonly expanded = signal<ReadonlySet<string>>(new Set());
  private readonly active = signal(0);
  private readonly formDisabled = signal(false);
  /** Bumped by every placement: the list only scrolls once its height is capped. */
  private readonly placed = signal(0);
  private fromPointer = false;
  private placement: AnchoredPopup | null = null;

  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  private readonly selectedPath = computed(() => {
    const v = this.value();
    return v ? (pathTo(this.items(), v) ?? []) : [];
  });
  protected readonly display = computed(() => {
    const path = this.selectedPath();
    if (!path.length) return "";
    return this.showPath() ? path.map((n) => n.label).join(this.pathSeparator() ?? " › ") : path[path.length - 1].label;
  });
  protected readonly rows = computed(() => rowsFor(this.items(), this.query(), this.expanded()).rows);
  /** The active row, kept in range as the list changes under it. */
  private readonly activeIndex = computed(() => Math.min(this.active(), Math.max(0, this.rows().length - 1)));
  protected readonly activeRow = computed<TreeRow | undefined>(() => this.rows()[this.activeIndex()]);

  protected readonly hostClasses = computed(() => cn("zen-relative zen-block", this.userClass()));
  protected readonly widthStyle = computed(() => {
    const w = this.width();
    return typeof w === "number" ? `${w}px` : (w ?? "100%");
  });
  protected readonly fieldClasses = computed(() =>
    cn(FIELD, this.invalid() && "zen-border-zen-error", this.isDisabled() && "zen-cursor-not-allowed zen-opacity-50"),
  );

  private onChange: (v: string | null) => void = () => {};
  protected onTouched: () => void = () => {};

  constructor() {
    // The list lives in <body>, placed against the field, for as long as it is open.
    effect(() => {
      const el = this.list()?.nativeElement;
      untracked(() => {
        this.placement?.destroy();
        this.placement = el
          ? anchorPopup({ anchor: this.host, popup: el, maxHeight: 288, matchWidth: true, onPlace: () => this.placed.update((n) => n + 1) })
          : null;
      });
    });
    // Only a key moves the list to its active row (in its own scroller): hovering
    // a row makes it active, and scrolling then would slide the list under the
    // pointer onto the next row. Runs again after each placement.
    afterRenderEffect(() => {
      const list = this.list()?.nativeElement;
      const active = this.activeIndex();
      this.placed();
      if (!list) return;
      if (this.fromPointer) {
        this.fromPointer = false;
        return;
      }
      const el = list.querySelector<HTMLElement>(`[data-index="${active}"]`);
      if (!el) return;
      const top = el.offsetTop;
      const bottom = top + el.offsetHeight;
      if (top < list.scrollTop) list.scrollTop = top;
      else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
    });
    // A press outside closes it.
    const onDown = (e: PointerEvent) => {
      if (!this.open()) return;
      const t = e.target as Node;
      if (!this.host.contains(t) && !this.list()?.nativeElement.contains(t)) this.close();
    };
    document.addEventListener("pointerdown", onDown, true);
    inject(DestroyRef).onDestroy(() => {
      document.removeEventListener("pointerdown", onDown, true);
      this.placement?.destroy();
    });
  }

  ngOnInit(): void {
    // The initial set seeds it; the user owns it after.
    this.expanded.set(new Set(this.defaultExpanded() ?? []));
    const d = this.defaultValue();
    if (d != null && this.value() === null) seedModel(this.value, d);
  }

  protected rowId(nodeId: string): string {
    return `${this.listId}-${nodeId}`;
  }

  protected rowClasses(row: TreeRow, i: number): string {
    const selectable = isSelectable(row.node, this.leavesOnly());
    return cn(
      ROW,
      i === this.activeIndex() && "zen-bg-zen-muted",
      this.value() === row.node.id && "zen-font-medium zen-text-zen-primary",
      !selectable && !row.hasChildren && "zen-opacity-50",
      !selectable && row.hasChildren && "zen-text-zen-muted-fg",
    );
  }

  /** [before, match, after] for the typed query, case-insensitively. */
  protected highlight(label: string): [string, string, string] {
    const q = this.query().trim();
    if (!q) return [label, "", ""];
    const i = label.toLocaleLowerCase().indexOf(q.toLocaleLowerCase());
    if (i < 0) return [label, "", ""];
    return [label.slice(0, i), label.slice(i, i + q.length), label.slice(i + q.length)];
  }

  protected openList(): void {
    if (this.isDisabled() || this.open()) return;
    // Open on the picked node: its ancestors opened, it active.
    let next = this.expanded();
    const path = this.selectedPath();
    if (path.length > 1) {
      next = new Set([...next, ...path.slice(0, -1).map((n) => n.id)]);
      this.expanded.set(next);
    }
    this.query.set("");
    this.open.set(true);
    // Open, the field shows the query. Written now, not at the next render: a
    // key typed into the closed field lands after this handler, and must land
    // in an empty field (React re-renders before the key's default action).
    this.field().nativeElement.value = "";
    const at = rowsFor(this.items(), "", next).rows.findIndex((r) => r.node.id === this.value());
    this.active.set(at >= 0 ? at : 0);
  }

  private close(): void {
    this.open.set(false);
    this.query.set("");
  }

  private pick(node: TreeSelectNode): void {
    if (!isSelectable(node, this.leavesOnly())) return;
    this.value.set(node.id);
    this.onChange(node.id);
    this.nodeChange.emit(node);
    this.close();
  }

  private toggle(nodeId: string): void {
    const next = new Set(this.expanded());
    if (next.has(nodeId)) next.delete(nodeId);
    else next.add(nodeId);
    this.expanded.set(next);
  }

  protected onInput(q: string): void {
    this.query.set(q);
    if (!this.open()) this.open.set(true);
    // The first match that can be picked is active, not its ancestor group at
    // the top, so Enter picks what was searched for.
    const next = rowsFor(this.items(), q, this.expanded());
    const at = next.rows.findIndex((r) => next.filtered.matches.has(r.node.id) && isSelectable(r.node, this.leavesOnly()));
    this.active.set(at >= 0 ? at : 0);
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

  protected onRowClick(row: TreeRow): void {
    if (isSelectable(row.node, this.leavesOnly())) this.pick(row.node);
    else if (row.hasChildren) this.toggle(row.node.id);
  }

  protected onChevronCell(e: MouseEvent, row: TreeRow): void {
    if (!row.hasChildren) return;
    e.stopPropagation();
    this.toggle(row.node.id);
  }

  protected onKeydown(e: KeyboardEvent): void {
    if (this.isDisabled()) return;
    if (!this.open()) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp" || (e.key === "Enter" && !e.isComposing)) {
        e.preventDefault();
        this.openList();
      } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        // Typing into the closed field starts a search: it opens empty and the
        // key lands in it, rather than appending to the picked value's text.
        this.openList();
      }
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      this.close();
      return;
    }
    if (e.key === "Tab") {
      this.close();
      return;
    }
    const rows = this.rows();
    const row = rows[this.activeIndex()];
    if (e.key === "Enter") {
      e.preventDefault();
      if (!row) return;
      if (isSelectable(row.node, this.leavesOnly())) this.pick(row.node);
      else if (row.hasChildren) this.toggle(row.node.id);
      return;
    }
    // ← → are the text's while there is text to move through.
    if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && this.query()) return;
    const move = treeKeyTarget(e.key, rows, this.activeIndex());
    if (!move) return;
    e.preventDefault();
    if (move.kind === "move") this.active.set(move.index);
    else this.toggle(move.id);
  }

  /** Focus the field. */
  focus(): void {
    this.field().nativeElement.focus();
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
  setDisabledState(d: boolean): void {
    this.formDisabled.set(d);
  }
}
