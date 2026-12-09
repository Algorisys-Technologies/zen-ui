import { ChangeDetectionStrategy, Component, computed, signal } from "@angular/core";
import { Tree, type TreeNode } from "../components/tree/tree";
import { CodeExample } from "./demo-helpers";

/** Plain folder/file hierarchy — the shape most trees have. */
const FILES: TreeNode[] = [
  {
    id: "src",
    label: "src",
    children: [
      {
        id: "components",
        label: "components",
        children: [
          { id: "button.tsx", label: "button.tsx" },
          { id: "tree.tsx", label: "tree.tsx" },
        ],
      },
      { id: "index.ts", label: "index.ts" },
    ],
  },
  { id: "docs", label: "docs", children: [{ id: "readme.md", label: "readme.md" }] },
  { id: "package.json", label: "package.json" },
];

/** The same tree, with an icon on every node. */
const ICON_FILES: TreeNode[] = [
  {
    id: "src",
    label: "src",
    icon: "folder",
    children: [
      {
        id: "components",
        label: "components",
        icon: "folder",
        children: [
          { id: "button.tsx", label: "button.tsx", icon: "file" },
          { id: "tree.tsx", label: "tree.tsx", icon: "file" },
        ],
      },
      { id: "index.ts", label: "index.ts", icon: "file" },
    ],
  },
  { id: "cog", label: "settings.json", icon: "cog" },
  { id: "readme", label: "README.md", icon: "draft" },
];

const DISABLED: TreeNode[] = [
  {
    id: "reports",
    label: "Reports",
    icon: "folder",
    children: [
      { id: "q1", label: "Q1 — published", icon: "file" },
      { id: "q2", label: "Q2 — published", icon: "file" },
      { id: "q3", label: "Q3 — embargoed", icon: "lock", disabled: true },
    ],
  },
  { id: "archive", label: "Archive — no access", icon: "lock", disabled: true },
];

const DEEP: TreeNode[] = [
  {
    id: "l1",
    label: "Level 1",
    icon: "folder",
    children: [
      {
        id: "l2",
        label: "Level 2",
        icon: "folder",
        children: [
          {
            id: "l3",
            label: "Level 3",
            icon: "folder",
            children: [
              {
                id: "l4",
                label: "Level 4",
                icon: "folder",
                children: [
                  {
                    id: "l5",
                    label: "Level 5",
                    icon: "folder",
                    children: [{ id: "l6", label: "Level 6 — a leaf", icon: "file" }],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
];

const PANEL = "min-width: 260px; padding: 0.5rem; border: 1px solid var(--zen-color-border); border-radius: var(--zen-radius-md)";

const CODE = {
  basic: `items: TreeNode[] = [
  {
    id: "src",
    label: "src",
    children: [
      { id: "index.ts", label: "index.ts" },
    ],
  },
  { id: "package.json", label: "package.json" },
];

<ul zenTree [items]="items" [defaultExpanded]="['src']" aria-label="Project files"></ul>`,
  icons: `items: TreeNode[] = [
  { id: "src", label: "src", icon: "folder", children: [...] },
  { id: "cog", label: "settings.json", icon: "cog" },
];

<ul zenTree [items]="items" [defaultExpanded]="['src']" aria-label="Files"></ul>`,
  selection: `selected = signal<string | null>("tree.tsx");

<ul zenTree
  [items]="items"
  [defaultExpanded]="['src', 'components']"
  [(selected)]="selected"
  aria-label="Project files"
></ul>`,
  expansion: `expanded = signal<string[]>(["src"]);

<ul zenTree
  [items]="items"
  [(expanded)]="expanded"
  defaultSelected="index.ts"
  aria-label="Project files"
></ul>`,
  disabled: `items: TreeNode[] = [
  {
    id: "reports",
    label: "Reports",
    icon: "folder",
    children: [
      { id: "q3", label: "Q3 — embargoed", icon: "lock", disabled: true },
    ],
  },
  { id: "archive", label: "Archive — no access", icon: "lock", disabled: true },
];`,
  deep: `<ul zenTree
  [items]="deepItems"
  [defaultExpanded]="['l1', 'l2', 'l3', 'l4', 'l5']"
  aria-label="Deep tree"
></ul>`,
  keyboard: `// No configuration — the ARIA tree pattern is built in.
<ul zenTree [items]="items" [defaultExpanded]="['src']" aria-label="Project files"></ul>

// ArrowDown  next visible row (may be a nephew several levels up)
// ArrowUp    previous visible row
// ArrowRight closed -> open; already open -> first child
// ArrowLeft  open -> close; already closed -> parent
// Home/End   first / last visible row
// Enter, Spc select
// a–z        type-ahead: the next row whose label starts with what you type`,
  styling: `itemClass = (n: TreeNode) => cn("zen-py-2", n.children && "zen-font-semibold");

<ul zenTree [items]="items" [itemClass]="itemClass"></ul>`,
  density: `<ul zenTree [items]="items" density="compact"></ul>
<ul zenTree [items]="items" density="touch"></ul>`,
};

/** Tree demo — the same sections and examples as React's demos/tree.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Tree, CodeExample],
  template: `
    <div class="demo-page">
      <h1>Tree</h1>
      <p class="lede">
        Hierarchical, expandable list. Data-driven via <code>items</code> rather than compound — WAI-ARIA tree
        navigation is defined over the flattened <em>visible</em> node list, so the keyboard model needs the whole tree
        anyway. Implements the ARIA tree pattern: one tab stop (roving tabindex), Arrow up/down over visible rows, Right
        to expand-or-descend, Left to collapse-or-ascend, Home/End, Enter/Space to select, and type-ahead.
      </p>

      <section class="demo-section">
        <h2>1. Basic — uncontrolled</h2>
        <zen-code-example
          title="defaultExpanded seeds the open nodes; the Tree owns the rest"
          description="Click a parent row to expand or collapse it."
          [code]="code.basic"
        >
          <div [style]="panel">
            <ul zenTree [items]="files" [defaultExpanded]="['src']" aria-label="Project files"></ul>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Icons</h2>
        <zen-code-example title="Any IconName from the zen-ui set, per node" [code]="code.icons">
          <div [style]="panel">
            <ul zenTree [items]="iconFiles" [defaultExpanded]="['src']" aria-label="Files with icons"></ul>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Controlled selection</h2>
        <zen-code-example
          [title]="selected() ? 'selected: ' + selected() : 'nothing selected'"
          description="Bind [(selected)] to own the selection."
          [code]="code.selection"
        >
          <div [style]="panel">
            <ul zenTree [items]="files" [defaultExpanded]="['src', 'components']" [(selected)]="selected" aria-label="Controlled selection"></ul>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Controlled expansion</h2>
        <zen-code-example [title]="expandedTitle()" description="Bind [(expanded)] to own which nodes are open." [code]="code.expansion">
          <div [style]="panel">
            <ul zenTree [items]="files" [(expanded)]="expanded" defaultSelected="index.ts" aria-label="Controlled expansion"></ul>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Disabled nodes</h2>
        <zen-code-example
          title="disabled: true — not selectable, still reachable by keyboard"
          description="A disabled row gets aria-disabled and ignores clicks. Keyboard focus still lands on it, which is what the ARIA pattern asks for."
          [code]="code.disabled"
        >
          <div [style]="panel">
            <ul zenTree [items]="disabledItems" [defaultExpanded]="['reports']" aria-label="Reports"></ul>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Deep nesting</h2>
        <zen-code-example
          title="Indent is computed per level — depth is unbounded"
          description="Each row carries aria-level / aria-posinset / aria-setsize, so the flat DOM still reads correctly to assistive tech."
          [code]="code.deep"
        >
          <div [style]="panel">
            <ul zenTree [items]="deep" [defaultExpanded]="['l1', 'l2', 'l3', 'l4', 'l5']" aria-label="Deep tree"></ul>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>7. Keyboard navigation</h2>
        <zen-code-example
          title="Tab into the tree, then drive it from the keyboard"
          description="↓/↑ move over visible rows · → expands, then descends · ← collapses, then ascends · Home/End jump to the ends · Enter/Space select · type a letter to jump to the next row starting with it."
          [code]="code.keyboard"
        >
          <div [style]="panel">
            <ul zenTree [items]="iconFiles" [defaultExpanded]="['src', 'components']" aria-label="Keyboard demo"></ul>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>8. Styling rows</h2>
        <zen-code-example
          title="itemClass"
          description="Classes for one node's row, applied after its own so a caller's padding or colour wins: here roomier rows, and folders in semibold."
          [code]="code.styling"
        >
          <div [style]="panel" data-testid="tree-styled">
            <ul zenTree [items]="files" [defaultExpanded]="['src']" aria-label="Styled tree" [itemClass]="styled"></ul>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>9. Density</h2>
        <zen-code-example
          title='density="compact" | "comfortable" | "touch"'
          description="compact: tighter rows for a long hierarchy. touch: 48px rows to tap. Opt-in, per component: it does not follow data-density, so a page that already sets that sees nothing move here. comfortable is the default and is the size it always was."
          [code]="code.density"
        >
          <div class="zen-flex zen-flex-wrap zen-gap-6">
            <div [style]="panel" data-testid="tree-compact">
              <ul zenTree [items]="files" [defaultExpanded]="['src']" aria-label="Compact tree" density="compact"></ul>
            </div>
            <div [style]="panel" data-testid="tree-touch">
              <ul zenTree [items]="files" [defaultExpanded]="['src']" aria-label="Touch tree" density="touch"></ul>
            </div>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class TreeDemo {
  protected readonly code = CODE;
  protected readonly panel = PANEL;
  protected readonly files = FILES;
  protected readonly iconFiles = ICON_FILES;
  protected readonly disabledItems = DISABLED;
  protected readonly deep = DEEP;
  protected readonly selected = signal<string | null | undefined>("tree.tsx");
  protected readonly expanded = signal<string[] | undefined>(["src"]);
  protected readonly expandedTitle = computed(() => `expanded: [${(this.expanded() ?? []).map((e) => `"${e}"`).join(", ")}]`);
  protected readonly styled = (n: TreeNode) => (n.children ? "zen-py-2 zen-font-semibold" : "zen-py-2");
}
