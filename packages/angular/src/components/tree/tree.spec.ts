import { Component, signal } from "@angular/core";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { Tree, type TreeNode } from "./tree";

const FILES: TreeNode[] = [
  {
    id: "src",
    label: "src",
    children: [
      { id: "components", label: "components", children: [{ id: "button", label: "button.tsx" }, { id: "tree", label: "tree.tsx" }] },
      { id: "index", label: "index.ts" },
    ],
  },
  { id: "docs", label: "docs", children: [{ id: "readme", label: "readme.md" }] },
  { id: "pkg", label: "package.json" },
  { id: "lock", label: "locked", disabled: true },
];

const item = (name: string) => screen.getByRole("treeitem", { name });
const row = (name: string) => item(name).firstElementChild as HTMLElement;
const visible = () => screen.getAllByRole("treeitem").map((li) => li.textContent!.trim());

async function mount(attrs = `[defaultExpanded]="['src']"`, dir = "ltr") {
  return render(`<div dir="${dir}"><button>before</button><ul zenTree [items]="items" ${attrs} aria-label="Files"></ul></div>`, {
    imports: [Tree],
    componentProperties: { items: FILES },
  });
}

describe("Tree", () => {
  it("renders the ARIA tree: role, name, levels, posinset / setsize, expanded, disabled", async () => {
    await mount();
    expect(screen.getByRole("tree", { name: "Files" })).toBeInTheDocument();
    expect(visible()).toEqual(["src", "components", "index.ts", "docs", "package.json", "locked"]);
    expect(item("components")).toHaveAttribute("aria-level", "2");
    expect(item("components")).toHaveAttribute("aria-posinset", "1");
    expect(item("components")).toHaveAttribute("aria-setsize", "2");
    expect(item("src")).toHaveAttribute("aria-expanded", "true");
    expect(item("components")).toHaveAttribute("aria-expanded", "false");
    expect(item("package.json")).not.toHaveAttribute("aria-expanded");
    expect(item("locked")).toHaveAttribute("aria-disabled", "true");
    expect(getComputedStyle(row("components")).paddingLeft).toBe(`${parseFloat(getComputedStyle(document.documentElement).fontSize) * 1.25}px`);
  });

  it("is ONE tab stop; Tab lands on the first row, then on the selected one", async () => {
    await mount(`[defaultExpanded]="['src']" defaultSelected="index"`);
    const stops = screen.getAllByRole("treeitem").filter((li) => (li.firstElementChild as HTMLElement).tabIndex === 0);
    expect(stops).toHaveLength(1);
    screen.getByRole("button", { name: "before" }).focus();
    await realUser.tab();
    expect(row("index.ts")).toHaveFocus();
  });

  it("arrows: ↓ ↑ over visible rows, → expands then descends, ← collapses then ascends, Home / End", async () => {
    await mount();
    row("src").focus();
    await realUser.keyboard("{ArrowDown}");
    expect(row("components")).toHaveFocus();
    await realUser.keyboard("{ArrowRight}");
    expect(item("components")).toHaveAttribute("aria-expanded", "true");
    expect(row("components")).toHaveFocus();
    await realUser.keyboard("{ArrowRight}");
    expect(row("button.tsx")).toHaveFocus();
    await realUser.keyboard("{ArrowLeft}");
    expect(row("components")).toHaveFocus();
    await realUser.keyboard("{ArrowLeft}");
    expect(item("components")).toHaveAttribute("aria-expanded", "false");
    await realUser.keyboard("{End}");
    expect(row("locked")).toHaveFocus();
    await realUser.keyboard("{Home}");
    expect(row("src")).toHaveFocus();
    await realUser.keyboard("{ArrowUp}");
    expect(row("src")).toHaveFocus();
    // The roving stop follows focus.
    expect(row("src").tabIndex).toBe(0);
    expect(row("components").tabIndex).toBe(-1);
  });

  it("keys faster than a frame: → expands and ↓ lands on the new child, not on what used to sit there", async () => {
    // Back to back with no await: the expanded rows must be in the DOM before
    // the next key focuses one (React flushes a discrete event synchronously).
    await mount();
    const key = (k: string) =>
      (document.activeElement as HTMLElement).dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
    row("components").focus();
    key("ArrowRight");
    expect(item("components")).toHaveAttribute("aria-expanded", "true");
    key("ArrowDown");
    expect(row("button.tsx")).toHaveFocus();
    expect(row("button.tsx").tabIndex).toBe(0);
    key("ArrowLeft");
    key("ArrowLeft");
    expect(row("components")).toHaveFocus();
    expect(item("components")).toHaveAttribute("aria-expanded", "false");
  });

  it("mirrors → and ← under RTL", async () => {
    await mount(`[defaultExpanded]="['src']"`, "rtl");
    row("components").focus();
    await realUser.keyboard("{ArrowLeft}");
    expect(item("components")).toHaveAttribute("aria-expanded", "true");
    await realUser.keyboard("{ArrowRight}");
    expect(item("components")).toHaveAttribute("aria-expanded", "false");
    await realUser.keyboard("{ArrowRight}");
    expect(row("src")).toHaveFocus();
  });

  it("type-ahead: a letter jumps to the next row starting with it, repeated it cycles, a prefix narrows", async () => {
    await mount(`[defaultExpanded]="['src', 'components']"`);
    row("src").focus();
    await realUser.keyboard("p");
    expect(row("package.json")).toHaveFocus();
    // Wait out the prefix window, then "t" and "t" again cycle tree.tsx -> … wrap.
    await new Promise((r) => setTimeout(r, 600));
    await realUser.keyboard("i");
    expect(row("index.ts")).toHaveFocus();
    await new Promise((r) => setTimeout(r, 600));
    row("src").focus();
    await realUser.keyboard("bu");
    expect(row("button.tsx")).toHaveFocus();
    await new Promise((r) => setTimeout(r, 600));
    await realUser.keyboard("dd");
    // "d" twice: docs is the only "d" row, so it cycles back onto itself.
    expect(row("docs")).toHaveFocus();
  });

  it("type-ahead: one letter repeated cycles through rows starting with it; a prefix stays while it matches", async () => {
    const fruit: TreeNode[] = ["Apple", "Apricot", "Banana", "Avocado"].map((l) => ({ id: l, label: l }));
    await render(`<ul zenTree [items]="items" aria-label="Fruit"></ul>`, { imports: [Tree], componentProperties: { items: fruit } });
    row("Apple").focus();
    await realUser.keyboard("a");
    expect(row("Apricot")).toHaveFocus();
    await realUser.keyboard("a");
    expect(row("Avocado")).toHaveFocus();
    await realUser.keyboard("a");
    expect(row("Apple")).toHaveFocus();
    await new Promise((r) => setTimeout(r, 600));
    await realUser.keyboard("apr");
    expect(row("Apricot")).toHaveFocus();
  });

  it("Enter / Space select; disabled rows take focus but not selection; click toggles and selects", async () => {
    const changes: (string | null | undefined)[] = [];
    @Component({
      imports: [Tree],
      template: `<ul zenTree [items]="items" [defaultExpanded]="['src']" (selectedChange)="log($event)" aria-label="Files"></ul>`,
    })
    class Host {
      items = FILES;
      log = (v: string | null | undefined) => changes.push(v);
    }
    await render(Host);
    row("index.ts").focus();
    await realUser.keyboard("{Enter}");
    expect(item("index.ts")).toHaveAttribute("aria-selected", "true");
    await realUser.keyboard("{ArrowDown}");
    await realUser.keyboard(" ");
    expect(item("docs")).toHaveAttribute("aria-selected", "true");
    row("locked").focus();
    await realUser.keyboard("{Enter}");
    expect(item("locked")).toHaveAttribute("aria-selected", "false");
    await realUser.click(row("locked"));
    expect(item("locked")).toHaveAttribute("aria-selected", "false");
    await realUser.click(row("docs"));
    expect(item("docs")).toHaveAttribute("aria-expanded", "true");
    // Re-selecting the selected row changes nothing, so the model emits nothing (React calls again).
    expect(changes).toEqual(["index", "docs"]);
    expect(row("docs")).toHaveClass("zen-bg-zen-primary-soft");
  });

  it("controlled [(selected)] and [(expanded)]", async () => {
    const emitted: string[][] = [];
    @Component({
      imports: [Tree],
      template: `<ul zenTree [items]="items" [(expanded)]="exp" [(selected)]="sel" (expandedChange)="emitted.push($event!)" aria-label="Files"></ul><output>{{ sel() }}|{{ exp().join(",") }}</output>`,
    })
    class Host {
      items = FILES;
      exp = signal<string[]>(["docs"]);
      sel = signal<string | null>("readme");
      emitted = emitted;
    }
    await render(Host);
    expect(visible()).toEqual(["src", "docs", "readme.md", "package.json", "locked"]);
    expect(item("readme.md")).toHaveAttribute("aria-selected", "true");
    await realUser.click(row("src"));
    expect(screen.getByRole("status")).toHaveTextContent("src|docs,src");
    expect(emitted).toEqual([["docs", "src"]]);
  });

  it("the defaults seed an unbound Tree without emitting", async () => {
    const quiet: unknown[] = [];
    @Component({
      imports: [Tree],
      template: `<ul zenTree [items]="items" [defaultExpanded]="['src']" defaultSelected="pkg" (expandedChange)="quiet.push($event)" (selectedChange)="quiet.push($event)" aria-label="Seeded"></ul>`,
    })
    class Seeded {
      items = FILES;
      quiet = quiet;
    }
    await render(Seeded);
    expect(screen.getByRole("treeitem", { name: "package.json" })).toHaveAttribute("aria-selected", "true");
    expect(quiet).toEqual([]);
  });

  it("itemClass lands after the row's own classes; density sizes rows; class merges onto the ul", async () => {
    @Component({
      imports: [Tree],
      template: `<ul zenTree [items]="items" [defaultExpanded]="['src']" [itemClass]="itemClass" density="touch" class="zen-text-base" aria-label="Files"></ul>`,
    })
    class Host {
      items = FILES;
      itemClass = (n: TreeNode) => (n.children ? "zen-py-2 zen-font-semibold" : "zen-py-2");
    }
    await render(Host);
    expect(row("src")).toHaveClass("zen-py-2", "zen-font-semibold", "zen-min-h-12");
    expect(row("src")).not.toHaveClass("zen-py-1");
    expect(row("index.ts")).not.toHaveClass("zen-font-semibold");
    const tree = screen.getByRole("tree");
    expect(tree).toHaveClass("zen-text-base", "zen-list-none");
    expect(tree).not.toHaveClass("zen-text-sm");
  });
});
