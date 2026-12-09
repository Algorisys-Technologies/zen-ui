import {
  ApplicationRef,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  type OnInit,
  TemplateRef,
  computed,
  inject,
  input,
  model,
  signal,
  viewChildren,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { cn } from "@algorisys/zen-ui-core/cn";
import type { Density } from "@algorisys/zen-ui-core/density";
import { treeRowDensityClass } from "@algorisys/zen-ui-core/variants";
import type { IconName } from "@algorisys/zen-ui-core/icons";
import { Icon } from "../icon/icon";
import { arrowStep } from "../survey/radio-keys";
import { seedModel } from "../../lib/seed-model";

/** One node. React's ReactNode `label` is a string or a template given the node. */
export interface TreeNode {
  id: string;
  label: string | TemplateRef<{ $implicit: TreeNode }>;
  icon?: IconName;
  children?: TreeNode[];
  disabled?: boolean;
}

/** One visible row: the node plus where it sits. */
interface FlatNode {
  node: TreeNode;
  level: number;
  parentId: string | null;
  hasChildren: boolean;
  /** 1-based index among its siblings, and how many siblings there are. */
  posInSet: number;
  setSize: number;
}

/**
 * Depth-first walk of what is on screen — the ARIA nav order. The DOM is flat
 * (no nested role="group"), which ARIA permits only if each item carries
 * aria-level AND aria-posinset/aria-setsize, so they are computed here.
 */
function flatten(items: TreeNode[], expanded: ReadonlySet<string>, level = 1, parentId: string | null = null): FlatNode[] {
  const out: FlatNode[] = [];
  items.forEach((node, i) => {
    const hasChildren = !!node.children?.length;
    out.push({ node, level, parentId, hasChildren, posInSet: i + 1, setSize: items.length });
    if (hasChildren && expanded.has(node.id)) out.push(...flatten(node.children!, expanded, level + 1, node.id));
  });
  return out;
}

/** How long typed characters keep building one type-ahead prefix (WAI-ARIA's usual 500ms). */
const TYPEAHEAD_MS = 500;

const ROW = [
  "zen-flex zen-cursor-pointer zen-items-center zen-gap-1.5 zen-rounded-zen-sm zen-py-1 zen-pr-2",
  "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
  "hover:zen-bg-zen-muted",
];

/**
 * Tree — the Angular port of React's `<Tree>`: a hierarchical, expandable list,
 * data-driven (`items`) because WAI-ARIA tree navigation is defined over the
 * flattened VISIBLE rows.
 *
 *   <ul zenTree [items]="nodes" [defaultExpanded]="['root']" [(selected)]="sel" aria-label="Files"></ul>
 *
 * On the native `<ul>` (React renders exactly one `<ul role="tree">`), so a
 * caller's `aria-label`, `id` and `class` land where React's do.
 *
 * The ARIA tree pattern: roving tabindex (one tab stop), ↑ ↓ over visible
 * rows, → expands then descends, ← collapses then ascends (mirrored under
 * RTL), Home / End, Enter / Space select — and type-ahead, which React's lacks:
 * printable characters typed within 500ms build a prefix and focus moves to the
 * next visible row whose label starts with it (the same letter again cycles).
 */
@Component({
  selector: "ul[zenTree]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, NgTemplateOutlet],
  host: { role: "tree", "[class]": "classes()" },
  template: `
    @for (row of rows(); track row.node.id; let i = $index) {
      <li
        role="treeitem"
        class="zen-m-0"
        [attr.aria-expanded]="row.hasChildren ? isExpanded(row.node.id) : null"
        [attr.aria-selected]="currentSelected() === row.node.id"
        [attr.aria-level]="row.level"
        [attr.aria-posinset]="row.posInSet"
        [attr.aria-setsize]="row.setSize"
        [attr.aria-disabled]="row.node.disabled ? true : null"
      >
        <div
          #rowEl
          [tabindex]="activeId() === row.node.id ? 0 : -1"
          [style.padding-left]="'calc(' + (row.level - 1) + ' * 1rem + 0.25rem)'"
          [class]="rowClasses(row)"
          (keydown)="onKeydown($event, row, i)"
          (focus)="focusedId.set(row.node.id)"
          (click)="onClick(row)"
        >
          @if (row.hasChildren) {
            <svg zenIcon [name]="isExpanded(row.node.id) ? 'chevron-down' : 'chevron-right'" [size]="14" class="zen-shrink-0 zen-text-zen-muted-fg"></svg>
          } @else {
            <!-- Keep leaves aligned with their expandable siblings. -->
            <span class="zen-inline-block zen-w-3.5 zen-shrink-0"></span>
          }
          @if (row.node.icon) {
            <svg zenIcon [name]="row.node.icon" [size]="14" class="zen-shrink-0 zen-text-zen-muted-fg"></svg>
          }
          <span class="zen-truncate" data-tree-label>
            @if (isTemplate(row.node.label)) {
              <ng-container *ngTemplateOutlet="row.node.label; context: { $implicit: row.node }" />
            } @else {
              {{ row.node.label }}
            }
          </span>
        </div>
      </li>
    }
  `,
})
export class Tree implements OnInit {
  readonly items = input<TreeNode[]>([]);
  /** Two-way `[(expanded)]`; unbound, the Tree owns it (seeded by `defaultExpanded`). */
  readonly expanded = model<string[] | undefined>(undefined);
  readonly defaultExpanded = input<string[]>([]);
  /** Two-way `[(selected)]`; unbound, the Tree owns it (seeded by `defaultSelected`). */
  readonly selected = model<string | null | undefined>(undefined);
  readonly defaultSelected = input<string | null>(null);
  /** Classes for one node's row, after its own (React's `itemClassName`). */
  readonly itemClass = input<(node: TreeNode) => string | undefined | false | null>();
  /** "compact", "comfortable" (default) or "touch" (48px rows). Opt-in; ignores data-density. */
  readonly density = input<Density>();
  readonly userClass = input<string>("", { alias: "class" });

  private readonly rowEls = viewChildren<ElementRef<HTMLElement>>("rowEl");
  private readonly host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  private readonly appRef = inject(ApplicationRef);

  /** @internal The row that last had focus — the roving tab stop. */
  protected readonly focusedId = signal<string | null>(null);
  protected readonly expandedIds = computed(() => this.expanded() ?? []);
  protected readonly expandedSet = computed(() => new Set(this.expandedIds()));
  protected readonly currentSelected = computed(() => this.selected() ?? null);
  protected readonly rows = computed(() => flatten(this.items(), this.expandedSet()));
  /** Exactly one row is tabbable; with nothing focused yet, the selected one, else the first. */
  protected readonly activeId = computed(() => {
    const rows = this.rows();
    const pick = (id: string | null) => (id && rows.some((r) => r.node.id === id) ? id : null);
    return pick(this.focusedId()) ?? pick(this.currentSelected()) ?? rows[0]?.node.id ?? null;
  });
  protected readonly classes = computed(() => cn("zen-m-0 zen-list-none zen-p-0 zen-text-sm", this.userClass()));

  private typed = "";
  private typedAt = 0;
  private typedTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.typedTimer));
  }

  ngOnInit(): void {
    // The defaults seed an unbound Tree without emitting, as React's do.
    if (this.expanded() === undefined) seedModel(this.expanded, [...this.defaultExpanded()]);
    if (this.selected() === undefined) seedModel(this.selected, this.defaultSelected());
  }

  protected isTemplate(label: TreeNode["label"]): label is TemplateRef<{ $implicit: TreeNode }> {
    return label instanceof TemplateRef;
  }

  protected isExpanded(id: string): boolean {
    return this.expandedSet().has(id);
  }

  protected rowClasses(row: FlatNode): string {
    return cn(
      ROW,
      this.currentSelected() === row.node.id && "zen-bg-zen-primary-soft zen-text-zen-primary-soft-fg zen-font-medium",
      row.node.disabled && "zen-cursor-not-allowed zen-opacity-50",
      treeRowDensityClass[this.density() ?? "comfortable"],
      this.itemClass()?.(row.node),
    );
  }

  private toggle(id: string, open?: boolean): void {
    const isOpen = this.expandedSet().has(id);
    const want = open ?? !isOpen;
    if (want === isOpen) return;
    const ids = this.expandedIds();
    this.expanded.set(want ? [...ids, id] : ids.filter((x) => x !== id));
  }

  private select(id: string): void {
    this.selected.set(id);
  }

  private focusRow(index: number): void {
    const row = this.rows()[index];
    if (!row) return;
    this.focusedId.set(row.node.id);
    this.rowEls()[index]?.nativeElement.focus();
  }

  protected onClick(row: FlatNode): void {
    if (row.node.disabled) return;
    if (row.hasChildren) this.toggle(row.node.id);
    this.select(row.node.id);
  }

  protected onKeydown(e: KeyboardEvent, row: FlatNode, i: number): void {
    const rows = this.rows();
    const key = e.key;
    const step = arrowStep(key, e.currentTarget as Element);
    if (key === "ArrowDown") {
      e.preventDefault();
      this.focusRow(i + 1);
    } else if (key === "ArrowUp") {
      e.preventDefault();
      this.focusRow(i - 1);
    } else if (step === 1) {
      e.preventDefault();
      // Closed -> open; already open -> step into the first child. "Into" is ArrowLeft in RTL.
      if (row.hasChildren && !this.isExpanded(row.node.id)) this.toggle(row.node.id, true);
      else if (row.hasChildren) this.focusRow(i + 1);
    } else if (step === -1) {
      e.preventDefault();
      // Open -> close; already closed -> step out to the parent.
      if (row.hasChildren && this.isExpanded(row.node.id)) this.toggle(row.node.id, false);
      else if (row.parentId) this.focusRow(rows.findIndex((r) => r.node.id === row.parentId));
    } else if (key === "Home") {
      e.preventDefault();
      this.focusRow(0);
    } else if (key === "End") {
      e.preventDefault();
      this.focusRow(rows.length - 1);
    } else if (key === "Enter" || (key === " " && !this.typed)) {
      e.preventDefault();
      if (!row.node.disabled) this.select(row.node.id);
    } else if (key.length === 1 && key !== " " && !e.ctrlKey && !e.metaKey && !e.altKey) {
      this.typeahead(e, key, i);
    } else if (key === " ") {
      // A space inside a type-ahead prefix ("hex b") is part of it.
      this.typeahead(e, key, i);
    }
    // Render NOW, as React flushes a discrete event. A zoneless render waits a
    // task, and a key inside that window read the row elements (and this
    // handler's `row` / `i`) from BEFORE the last expand or collapse, so focus
    // landed on whatever row used to sit at that index.
    this.appRef.tick();
  }

  /**
   * WAI-ARIA tree type-ahead: focus the next visible row whose label starts
   * with what was typed. One letter repeated cycles through rows starting with
   * it; a longer prefix searches from the current row itself, so it stays put
   * while it still matches.
   */
  private typeahead(e: KeyboardEvent, key: string, from: number): void {
    e.preventDefault();
    const now = e.timeStamp || performance.now();
    this.typed = now - this.typedAt > TYPEAHEAD_MS ? key : this.typed + key;
    this.typedAt = now;
    const q = this.typed.toLocaleLowerCase();
    const repeated = q.length > 1 && [...q].every((c) => c === q[0]);
    const needle = repeated ? q[0] : q;
    const labels = this.labels();
    const n = labels.length;
    const start = needle.length === 1 ? from + 1 : from;
    for (let k = 0; k < n; k++) {
      const at = (start + k) % n;
      if (labels[at].startsWith(needle)) {
        this.focusRow(at);
        break;
      }
    }
    clearTimeout(this.typedTimer);
    this.typedTimer = setTimeout(() => (this.typed = ""), TYPEAHEAD_MS);
  }

  /** Each visible row's text as shown (a template label included), folded for matching. */
  private labels(): string[] {
    return Array.from(this.host.querySelectorAll<HTMLElement>("[data-tree-label]"), (el) =>
      (el.textContent ?? "").trim().toLocaleLowerCase(),
    );
  }
}
