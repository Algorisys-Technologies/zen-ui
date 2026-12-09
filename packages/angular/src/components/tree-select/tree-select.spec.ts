import { Component, signal } from "@angular/core";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { TreeSelect, type TreeSelectNode } from "./tree-select";

const n = (id: string, label: string, children?: TreeSelectNode[]): TreeSelectNode => ({ id, label, ...(children ? { children } : {}) });
const ACCOUNTS: TreeSelectNode[] = [
  n("assets", "Assets", [
    n("current", "Current Assets", [n("cash", "Cash"), n("bank", "Bank Accounts", [n("hdfc", "HDFC Current A/c"), n("sbi", "SBI Savings A/c")])]),
    n("fixed", "Fixed Assets", [n("plant", "Plant & Machinery")]),
  ]),
  n("liabilities", "Liabilities", [n("loans", "Loans", [n("cc", "Cash Credit")])]),
  n("income", "Income", [n("sales", "Sales")]),
];

const combo = () => screen.getByRole("combobox");
const tree = () => screen.getByRole("tree");
const item = (name: string) => screen.getByRole("treeitem", { name });
const active = () => document.getElementById(combo().getAttribute("aria-activedescendant") ?? "");

describe("TreeSelect", () => {
  it("is a combobox whose id / aria-label land on the input, not the host; the list portals to <body>", async () => {
    const { container } = await render(`<zen-tree-select [items]="items" id="acct" aria-label="Account" placeholder="Pick" />`, {
      imports: [TreeSelect],
      componentProperties: { items: ACCOUNTS },
    });
    const input = combo();
    expect(input).toHaveAttribute("id", "acct");
    expect(input).toHaveAttribute("aria-haspopup", "tree");
    expect(input).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByRole("combobox", { name: "Account" })).toBe(input);
    const host = container.querySelector("zen-tree-select")!;
    expect(host).not.toHaveAttribute("id");
    expect(host).not.toHaveAttribute("aria-label");
    await realUser.click(input);
    expect(input).toHaveAttribute("aria-expanded", "true");
    expect(tree().parentElement).toBe(document.body);
    expect(input.getAttribute("aria-controls")).toBe(tree().id);
    expect(tree()).toHaveAttribute("aria-label", "Account");
  });

  it("keys: ↓ opens, ↑ ↓ move, → opens then steps in, ← closes then steps out, Enter picks, Esc closes", async () => {
    const picked: string[] = [];
    await render(`<zen-tree-select [items]="items" aria-label="Account" (valueChange)="picked.push($event!)" />`, {
      imports: [TreeSelect],
      componentProperties: { items: ACCOUNTS, picked },
    });
    combo().focus();
    await realUser.keyboard("{ArrowDown}");
    expect(active()).toHaveTextContent("Assets");
    await realUser.keyboard("{ArrowRight}");
    expect(item("Assets")).toHaveAttribute("aria-expanded", "true");
    await realUser.keyboard("{ArrowRight}");
    expect(active()).toHaveTextContent("Current Assets");
    await realUser.keyboard("{ArrowRight}{ArrowRight}");
    expect(active()).toHaveTextContent("Cash");
    expect(active()).toHaveAttribute("aria-level", "3");
    await realUser.keyboard("{ArrowLeft}");
    expect(active()).toHaveTextContent("Current Assets");
    await realUser.keyboard("{ArrowLeft}");
    expect(item("Current Assets")).toHaveAttribute("aria-expanded", "false");
    await realUser.keyboard("{ArrowDown}{Enter}");
    expect(picked).toEqual(["fixed"]);
    expect(combo()).toHaveValue("Fixed Assets");
    expect(combo()).toHaveAttribute("aria-expanded", "false");
    expect(combo()).toHaveFocus();
    await realUser.keyboard("{ArrowDown}");
    expect(active()).toHaveTextContent("Fixed Assets");
    await realUser.keyboard("{Escape}");
    expect(screen.queryByRole("tree")).toBeNull();
  });

  it("typing filters: matches under their opened ancestors, the first pickable match active; leavesOnly groups only open", async () => {
    const picked: string[] = [];
    await render(`<zen-tree-select [items]="items" aria-label="Account" leavesOnly showPath (valueChange)="picked.push($event!)" />`, {
      imports: [TreeSelect],
      componentProperties: { items: ACCOUNTS, picked },
    });
    combo().focus();
    await realUser.keyboard("cash");
    const rows = screen.getAllByRole("treeitem").map((r) => r.textContent!.trim());
    expect(rows).toEqual(["Assets", "Current Assets", "Cash", "Liabilities", "Loans", "Cash Credit"]);
    expect(active()).toHaveTextContent("Cash");
    expect(item("Cash").querySelector("mark")).toHaveTextContent("Cash");
    await realUser.keyboard("{Enter}");
    expect(picked).toEqual(["cash"]);
    expect(combo()).toHaveValue("Assets › Current Assets › Cash");
    // A group cannot be picked: clicking it toggles it.
    await realUser.click(combo());
    await realUser.click(item("Liabilities"));
    expect(item("Liabilities")).toHaveAttribute("aria-expanded", "true");
    expect(picked).toEqual(["cash"]);
    // Reopening on the picked node opens its ancestors and makes it active.
    await realUser.keyboard("{Escape}");
    await realUser.keyboard("{ArrowDown}");
    expect(active()).toHaveTextContent("Cash");
    expect(item("Cash")).toHaveAttribute("aria-selected", "true");
  });

  it("an empty search shows emptyMessage; a press outside closes", async () => {
    await render(`<button>outside</button><zen-tree-select [items]="items" aria-label="Account" emptyMessage="Nothing here" />`, {
      imports: [TreeSelect],
      componentProperties: { items: ACCOUNTS },
    });
    combo().focus();
    await realUser.keyboard("zzz");
    expect(screen.getByText("Nothing here")).toBeInTheDocument();
    await realUser.click(screen.getByRole("button", { name: "outside" }));
    expect(screen.queryByRole("tree")).toBeNull();
  });

  it("defaultValue seeds without emitting; [(value)] two-way; reactive forms round-trip and disable", async () => {
    const quiet: unknown[] = [];
    await render(`<zen-tree-select [items]="items" aria-label="Seeded" defaultValue="sales" (valueChange)="quiet.push($event)" />`, {
      imports: [TreeSelect],
      componentProperties: { items: ACCOUNTS, quiet },
    });
    expect(combo()).toHaveValue("Sales");
    expect(quiet).toEqual([]);
  });

  it("[(value)] two-way and a reactive FormControl", async () => {
    @Component({
      imports: [TreeSelect, ReactiveFormsModule],
      template: `<zen-tree-select [items]="items" aria-label="A" [(value)]="v" /><output>{{ v() }}</output>
        <zen-tree-select [items]="items" aria-label="B" [formControl]="control" />`,
    })
    class Host {
      items = ACCOUNTS;
      v = signal<string | null>("cc");
      control = new FormControl<string | null>("plant");
    }
    const { fixture } = await render(Host);
    const [a, b] = screen.getAllByRole("combobox");
    expect(a).toHaveValue("Cash Credit");
    expect(b).toHaveValue("Plant & Machinery");
    a.focus();
    await realUser.keyboard("sales{Enter}");
    expect(screen.getByRole("status")).toHaveTextContent("sales");
    b.focus();
    await realUser.keyboard("income{Enter}");
    expect(fixture.componentInstance.control.value).toBe("income");
    b.blur();
    fixture.componentInstance.control.disable();
    await vi.waitFor(() => expect(b).toBeDisabled());
  });

  it("invalid marks aria-invalid and the error border; width sizes the host", async () => {
    const { container } = await render(`<zen-tree-select [items]="items" aria-label="X" invalid [width]="240" />`, {
      imports: [TreeSelect],
      componentProperties: { items: ACCOUNTS },
    });
    expect(combo()).toHaveAttribute("aria-invalid", "true");
    expect(combo().parentElement).toHaveClass("zen-border-zen-error");
    expect((container.querySelector("zen-tree-select") as HTMLElement).getBoundingClientRect().width).toBe(240);
  });
});
