import { render, screen } from "@testing-library/angular";
import { DiffView } from "./diff-view";

const imports = [DiffView];
const BEFORE = { status: "pending", amount: 1200, currency: "EUR", vendor: "Rotterdam Freight BV", reference: null };
const AFTER = { status: "approved", amount: 1250, currency: "EUR", vendor: "Rotterdam Freight BV", reference: "PO-4417" };

const rowsOf = (root: ParentNode = document) =>
  [...root.querySelectorAll("tbody tr")].map((tr) => [...tr.children].map((c) => c.textContent!.replace(/\s+/g, " ").trim()));

describe("DiffView", () => {
  it("a table: Field / Before / After column headers, one row header per changed field", async () => {
    await render(`<zen-diff-view [before]="b" [after]="a" />`, { imports, componentProperties: { b: BEFORE, a: AFTER } });
    const table = screen.getByRole("table");
    expect(screen.getAllByRole("columnheader").map((h) => h.textContent!.trim())).toEqual(["Field", "Before", "After"]);
    expect(screen.getAllByRole("rowheader").map((h) => h.textContent!.trim())).toEqual(["status", "amount", "reference"]);
    expect(rowsOf(table)).toEqual([
      ["status", "pending", "approved"],
      ["amount", "1200", "1250"],
      ["reference", "null", "PO-4417"],
    ]);
  });

  it("a replaced value is struck through; null is the literal word in italics; after is coloured by kind", async () => {
    await render(`<zen-diff-view [before]="b" [after]="a" />`, { imports, componentProperties: { b: BEFORE, a: AFTER } });
    const [status, , reference] = screen.getAllByRole("row").slice(1);
    expect(status.children[1].querySelector("span")).toHaveClass("zen-line-through");
    expect(status.children[2]).toHaveClass("zen-text-zen-foreground", "zen-px-3", "zen-py-2", "zen-align-top");
    const nul = reference.children[1].querySelector(".zen-italic")!;
    expect(nul.textContent).toBe("null");
  });

  it("added and removed: a dash hidden from AT plus the words 'not set'", async () => {
    await render(`<zen-diff-view [before]="b" [after]="a" />`, {
      imports,
      componentProperties: { b: { note: "chase vendor", tag: "urgent", ref: null }, a: { note: null, owner: "R. Iyer" } },
    });
    expect(rowsOf()).toEqual([
      ["note", "chase vendor", "null"],
      ["tag", "urgent", "—not set"],
      ["ref", "null", "—not set"],
      ["owner", "—not set", "R. Iyer"],
    ]);
    const dash = screen.getAllByText("—")[0];
    expect(dash).toHaveAttribute("aria-hidden", "true");
    expect(screen.getAllByText("not set")[0]).toHaveClass("zen-sr-only");
    const owner = screen.getAllByRole("row").at(-1)!;
    expect(owner.children[2]).toHaveClass("zen-text-zen-success");
  });

  it("changedOnly=false keeps unchanged rows, not struck through", async () => {
    await render(`<zen-diff-view [before]="b" [after]="a" [changedOnly]="false" />`, { imports, componentProperties: { b: BEFORE, a: AFTER } });
    expect(screen.getAllByRole("rowheader")).toHaveLength(5);
    const currency = screen.getByRole("rowheader", { name: "currency" }).parentElement!;
    expect(currency.children[1].querySelector("span")).not.toHaveClass("zen-line-through");
    expect(currency.children[2]).toHaveClass("zen-text-zen-muted-fg");
  });

  it("keys select and order; labels rename; format as a function and as a template", async () => {
    await render(
      `<ng-template #fmt let-v let-k="key"><b data-k>{{ k }}={{ v }}</b></ng-template>
       <zen-diff-view [before]="b" [after]="a" [keys]="['amount','status']" [labels]="{ amount: 'Amount (EUR)' }" [format]="f" />
       <zen-diff-view data-testid="t" [before]="b" [after]="a" [keys]="['amount']" [format]="fmt" />`,
      { imports, componentProperties: { b: BEFORE, a: AFTER, f: (v: unknown, k: string) => (k === "amount" ? `€${v}` : String(v)) } },
    );
    const [first, second] = screen.getAllByRole("table");
    expect(rowsOf(first)).toEqual([
      ["Amount (EUR)", "€1200", "€1250"],
      ["status", "pending", "approved"],
    ]);
    expect([...second.querySelectorAll("[data-k]")].map((b) => b.textContent)).toEqual(["amount=1200", "amount=1250"]);
  });

  it("strings in: JSON parsed, arrays and prose shown whole, empty means absent on that side", async () => {
    await render(
      `<zen-diff-view before='{"status":"pending","qty":40}' after='{"status":"approved","qty":42}' />
       <zen-diff-view before="" [after]="arr" />
       <zen-diff-view before="awaiting gate clearance" after="cancelled by operator" />`,
      { imports, componentProperties: { arr: '[{"code":"E12"}]' } },
    );
    expect(rowsOf(screen.getByRole("table"))).toEqual([
      ["status", "pending", "approved"],
      ["qty", "40", "42"],
    ]);
    const pres = [...document.querySelectorAll("pre")].map((p) => p.textContent);
    expect(pres).toEqual([JSON.stringify([{ code: "E12" }], null, 2), "awaiting gate clearance", "cancelled by operator"]);
    // The creation's empty before is "not set" on that side alone.
    expect(screen.getAllByText("not set")).toHaveLength(1);
    expect(screen.getAllByText("Before", { selector: "span" })).toHaveLength(2);
  });

  it("nothing changed: a paragraph, not a three-heading empty table; the message is the caller's or the catalogue's", async () => {
    await render(
      `<zen-diff-view [before]="a" [after]="a" emptyMessage="Re-saved, nothing changed" class="zen-mt-2" />
       <zen-diff-view [before]="a" [after]="a" />`,
      { imports, componentProperties: { a: AFTER } },
    );
    expect(screen.queryByRole("table")).toBeNull();
    const p = screen.getByText("Re-saved, nothing changed");
    expect(p.tagName).toBe("P");
    expect(p).toHaveClass("zen-mt-2", "zen-text-zen-muted-fg");
    expect(screen.getByText("No changes")).toBeInTheDocument();
  });

  it("compact density tightens every cell; class lands on the scroller, not the host", async () => {
    const { fixture } = await render(`<zen-diff-view [before]="b" [after]="a" density="compact" class="zen-my-4" />`, {
      imports,
      componentProperties: { b: BEFORE, a: AFTER },
    });
    const host = fixture.nativeElement.querySelector("zen-diff-view") as HTMLElement;
    expect(host.getAttribute("class")).toBeNull();
    const scroller = screen.getByRole("table").parentElement!;
    expect(scroller).toHaveClass("zen-my-4", "zen-overflow-x-auto", "zen-border");
    for (const c of screen.getByRole("table").querySelectorAll("th, td")) expect(c).toHaveClass("zen-px-2", "zen-py-1");
  });

  it("headings override the catalogue's words", async () => {
    await render(`<zen-diff-view [before]="b" [after]="a" [headings]="{ key: 'Attribute', after: 'Now' }" />`, {
      imports,
      componentProperties: { b: BEFORE, a: AFTER },
    });
    expect(screen.getAllByRole("columnheader").map((h) => h.textContent!.trim())).toEqual(["Attribute", "Before", "Now"]);
  });
});
