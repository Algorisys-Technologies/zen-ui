import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { ValueHelp, type ValueHelpCondition, type ValueHelpResult } from "../components/value-help/value-help";
import type { SelectDialogItem } from "../components/select-dialog/select-dialog";
import { Button } from "../components/button/button";
import { CodeExample } from "./demo-helpers";

const SUPPLIERS: SelectDialogItem[] = [
  { id: "s1", label: "Nordwind Logistik", description: "Oslo, Norway", info: "Preferred", icon: "users" },
  { id: "s2", label: "Alpine Components", description: "Innsbruck, Austria", info: "Active", icon: "users" },
  { id: "s3", label: "Baltic Steel", description: "Gdansk, Poland", info: "Active", icon: "users" },
  { id: "s4", label: "Iberia Plastics", description: "Valencia, Spain", info: "On hold", icon: "users", disabled: true },
  { id: "s5", label: "Rhein Fittings", description: "Duisburg, Germany", info: "Active", icon: "users" },
  { id: "s6", label: "Loire Textiles", description: "Nantes, France", info: "Active", icon: "users" },
];

const label = (id: string) => SUPPLIERS.find((s) => s.id === id)?.label ?? id;
const describe = (c: ValueHelpCondition) => `${c.exclude ? "NOT " : ""}${c.operator}(${c.value}${c.valueTo ? `..${c.valueTo}` : ""})`;

const CODE = {
  both: `ids = signal<string[]>([]);
conditions = signal<ValueHelpCondition[]>([]);

<zen-value-help
  [(open)]="open"
  title="Supplier value help"
  description="Pick suppliers, or describe them with rules."
  [items]="suppliers"
  multiple
  [selectedIds]="ids()"
  [conditions]="conditions()"
  (confirm)="ids.set($event.ids); conditions.set($event.conditions)"
/>`,
  seeded: `<zen-value-help
  [(open)]="open"
  title="Seeded value help"
  [items]="suppliers"
  [selectedIds]="['s2']"
  [conditions]="[{ id: 'seed-1', exclude: false, operator: 'StartsWith', value: 'Nord' }]"
  (confirm)="…"
/>`,
};

/** ValueHelp demo — the same sections and examples as React's demos/value-help.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ValueHelp, Button, CodeExample],
  template: `
    <div class="demo-page">
      <h1>ValueHelp</h1>
      <p class="lede">
        The F4 lookup dialog. <code>SelectDialog</code> answers "which of these?"; ValueHelp also answers "everything
        matching these rules". The <strong>Select</strong> tab is the same searchable list; the
        <strong>Conditions</strong> tab builds rules (include/exclude, an operator, one or two values) that a caller turns
        into a query. Unlike SelectDialog, clicking a row never commits on its own — the second tab needs an OK too, so OK
        is the only way out. Blank-valued rules are dropped on commit, since a rule with no value filters nothing.
      </p>

      <section class="demo-section">
        <h2>1. List + conditions, committed together</h2>
        <zen-code-example
          title="ValueHelp with both tabs"
          description="Pick rows on the Select tab, add rules on the Conditions tab, then OK. Both halves arrive together in one (confirm) payload, because a real filter is usually 'these three, plus anything starting with X'."
          [code]="code.both"
        >
          <div class="zen-flex zen-flex-col zen-items-start zen-gap-2">
            <button zenButton type="button" (click)="open.set(true)">Open value help</button>
            <p class="zen-m-0 zen-text-xs zen-text-zen-muted-fg">ids → <code>{{ idsText(ids()) }}</code></p>
            <p class="zen-m-0 zen-text-xs zen-text-zen-muted-fg">conditions → <code>{{ rulesText(conditions()) }}</code></p>
            <zen-value-help
              [(open)]="open"
              title="Supplier value help"
              description="Pick suppliers, or describe them with rules."
              [items]="suppliers"
              multiple
              [selectedIds]="ids()"
              [conditions]="conditions()"
              (confirm)="apply($event, ids, conditions)"
            />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Seeded, and Cancel restores</h2>
        <zen-code-example
          title="selectedIds + conditions are read on open"
          description="Both seeds are read when the dialog opens, not live-bound: this is a picker, not a field. Edit anything and hit Cancel — the draft is thrown away and the seeds below are unchanged."
          [code]="code.seeded"
        >
          <div class="zen-flex zen-flex-col zen-items-start zen-gap-2">
            <button zenButton type="button" variant="outline" color="neutral" (click)="seededOpen.set(true)">Open seeded value help</button>
            <p class="zen-m-0 zen-text-xs zen-text-zen-muted-fg">ids → <code>{{ idsText(seededIds()) }}</code></p>
            <p class="zen-m-0 zen-text-xs zen-text-zen-muted-fg">conditions → <code>{{ rulesText(seededConditions()) }}</code></p>
            <zen-value-help
              [(open)]="seededOpen"
              title="Seeded value help"
              description="Opens with one row picked and one rule already defined."
              [items]="suppliers"
              [selectedIds]="seededIds()"
              [conditions]="seededConditions()"
              (confirm)="apply($event, seededIds, seededConditions)"
            />
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class ValueHelpDemo {
  protected readonly code = CODE;
  protected readonly suppliers = SUPPLIERS;
  protected readonly open = signal(false);
  protected readonly ids = signal<string[]>([]);
  protected readonly conditions = signal<ValueHelpCondition[]>([]);
  protected readonly seededOpen = signal(false);
  protected readonly seededIds = signal<string[]>(["s2"]);
  protected readonly seededConditions = signal<ValueHelpCondition[]>([{ id: "seed-1", exclude: false, operator: "StartsWith", value: "Nord" }]);

  protected idsText(ids: string[]): string {
    return ids.length ? ids.map(label).join(", ") : "—";
  }
  protected rulesText(conditions: ValueHelpCondition[]): string {
    return conditions.length ? conditions.map(describe).join(" AND ") : "—";
  }
  protected apply(r: ValueHelpResult, ids: { set(v: string[]): void }, conditions: { set(v: ValueHelpCondition[]): void }): void {
    ids.set(r.ids);
    conditions.set(r.conditions);
  }
}
