import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { TreeSelect, type TreeSelectNode } from "../components/tree-select/tree-select";
import { CodeExample } from "./demo-helpers";

const n = (id: string, label: string, children?: TreeSelectNode[]): TreeSelectNode => ({ id, label, ...(children ? { children } : {}) });

/** A small chart of accounts. "Cash" sits under two parents, as it does in a real one. */
const ACCOUNTS: TreeSelectNode[] = [
  n("assets", "Assets", [
    n("current", "Current Assets", [
      n("cash", "Cash"),
      n("bank", "Bank Accounts", [n("hdfc", "HDFC Current A/c"), n("sbi", "SBI Savings A/c")]),
      n("debtors", "Sundry Debtors"),
      n("stock", "Stock in Hand"),
    ]),
    n("fixed", "Fixed Assets", [n("plant", "Plant & Machinery"), n("furniture", "Furniture & Fixtures"), n("vehicles", "Vehicles")]),
  ]),
  n("liabilities", "Liabilities", [
    n("current-l", "Current Liabilities", [n("creditors", "Sundry Creditors"), n("gst", "GST Payable"), n("tds", "TDS Payable")]),
    n("loans", "Loans", [n("cc", "Cash Credit"), n("term", "Term Loan")]),
  ]),
  n("income", "Income", [n("sales", "Sales"), n("interest", "Interest Received")]),
  n("expenses", "Expenses", [n("rent", "Rent"), n("salaries", "Salaries"), n("power", "Power & Fuel")]),
];

const ITEM_GROUPS: TreeSelectNode[] = [
  n("all", "All Item Groups", [
    n("raw", "Raw Material", [n("steel", "Steel"), n("polymers", "Polymers")]),
    n("fg", "Finished Goods", [n("pumps", "Pumps"), n("valves", "Valves")]),
    n("consumables", "Consumables"),
  ]),
];

const CODE = {
  account: `<label for="account">Account</label>
<zen-tree-select
  id="account"
  [items]="accounts"
  [(value)]="account"
  placeholder="Pick an account"
  leavesOnly
  showPath
/>`,
  groups: `<zen-tree-select [items]="itemGroups" [(value)]="group"
  placeholder="Item group" aria-label="Item group" [invalid]="!group()" />`,
};

/** TreeSelect demo — the same sections and examples as React's demos/tree-select.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TreeSelect, CodeExample],
  template: `
    <div class="demo-page">
      <h1>TreeSelect</h1>
      <p class="lede">
        Pick one node from a hierarchy: an account, an item group, a cost centre, a warehouse. Type to search: every match
        shows under its ancestors, so “Cash” and “Cash Credit” read as the different accounts they are.
      </p>

      <section class="demo-section">
        <h2>1. An account, from the chart of accounts</h2>
        <zen-code-example
          title="leavesOnly and showPath"
          description="Only ledger accounts (the leaves) can be picked; the groups open and close. The closed field shows the whole path. Click it or press ↓, then use the arrows: → opens a group, ← closes it or goes up. Or type: “cash” shows both kinds of cash in their places."
          [code]="code.account"
        >
          <div class="zen-flex zen-w-full zen-max-w-md zen-flex-col zen-gap-1.5" data-testid="accounts">
            <label for="ts-account" class="zen-text-sm zen-font-medium">Account</label>
            <zen-tree-select id="ts-account" [items]="accounts" [(value)]="account" placeholder="Pick an account" leavesOnly showPath />
            <p class="zen-m-0 zen-text-xs zen-text-zen-muted-fg">
              Value: <span data-testid="account-value">{{ account() ?? "none" }}</span>
            </p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Groups can be picked too; invalid</h2>
        <zen-code-example
          title="An item group, any level"
          description="Without leavesOnly every node can be picked, a group included. invalid marks it aria-invalid with the error border."
          [code]="code.groups"
        >
          <div class="zen-w-full zen-max-w-xs" data-testid="groups">
            <zen-tree-select
              [items]="itemGroups"
              [(value)]="group"
              placeholder="Item group"
              aria-label="Item group"
              [defaultExpanded]="['all']"
              [invalid]="!group()"
            />
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class TreeSelectDemo {
  protected readonly code = CODE;
  protected readonly accounts = ACCOUNTS;
  protected readonly itemGroups = ITEM_GROUPS;
  protected readonly account = signal<string | null>("hdfc");
  protected readonly group = signal<string | null>(null);
}
