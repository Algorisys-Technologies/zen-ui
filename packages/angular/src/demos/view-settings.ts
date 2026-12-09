import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { ViewSettingsDialog, type ViewSettingsValue } from "../components/view-settings/view-settings-dialog";
import { Button } from "../components/button/button";
import { CodeExample } from "./demo-helpers";

const SORT_ITEMS = [
  { id: "name", label: "Name" },
  { id: "created", label: "Created on" },
  { id: "amount", label: "Amount", description: "Net value in EUR" },
  { id: "status", label: "Status" },
];

const GROUP_ITEMS = [
  { id: "status", label: "Status" },
  { id: "country", label: "Country" },
];

const FILTER_GROUPS = [
  {
    id: "status",
    label: "Status",
    items: [
      { id: "active", label: "Active" },
      { id: "hold", label: "On hold" },
      { id: "closed", label: "Closed" },
    ],
  },
  {
    id: "country",
    label: "Country",
    items: [
      { id: "de", label: "Germany" },
      { id: "no", label: "Norway" },
      { id: "es", label: "Spain" },
    ],
  },
];

const describe = (v: ViewSettingsValue) => {
  const parts: string[] = [];
  if (v.sortBy) parts.push(`sort ${v.sortBy}${v.sortDescending ? " desc" : " asc"}`);
  if (v.groupBy) parts.push(`group ${v.groupBy}${v.groupDescending ? " desc" : " asc"}`);
  const f = Object.entries(v.filters ?? {}).filter(([, ids]) => ids.length);
  if (f.length) parts.push(f.map(([g, ids]) => `${g}:[${ids.join(",")}]`).join(" "));
  return parts.length ? parts.join(" · ") : "—";
};

const CODE = {
  all: `settings = signal<ViewSettingsValue>({});

<zen-view-settings-dialog
  [(open)]="open"
  [sortItems]="sortItems"
  [groupItems]="groupItems"
  [filterGroups]="filterGroups"
  [value]="settings()"
  (confirm)="settings.set($event)"
/>`,
  sortOnly: `<zen-view-settings-dialog
  [(open)]="open"
  title="Sort"
  [sortItems]="sortItems"
  [value]="sortOnly()"
  (confirm)="sortOnly.set($event)"
/>`,
};

/** ViewSettingsDialog demo — the same sections and examples as React's demos/view-settings.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ViewSettingsDialog, Button, CodeExample],
  template: `
    <div class="demo-page">
      <h1>ViewSettingsDialog</h1>
      <p class="lede">
        Sort / group / filter settings for a list or table. The caller owns the data; the dialog only collects intent and
        hands it back on OK. Nothing commits until then, so Cancel restores whatever <code>value</code> held when it
        opened. Reset clears the draft but still needs an OK — it is an edit, not a second commit path. Picking the
        selected sort field again clears it, because a sort you cannot turn off is a trap.
      </p>

      <section class="demo-section">
        <h2>1. All three sections</h2>
        <zen-code-example
          title="sortItems + groupItems + filterGroups"
          description="Only the sections you pass get a tab. The Filter tab carries a count badge of everything ticked across its groups."
          [code]="code.all"
        >
          <div class="zen-flex zen-flex-col zen-items-start zen-gap-2">
            <button zenButton type="button" (click)="open.set(true)">Open view settings</button>
            <p class="zen-m-0 zen-text-xs zen-text-zen-muted-fg">(confirm) → <code>{{ describe(settings()) }}</code></p>
            <zen-view-settings-dialog
              [(open)]="open"
              description="Sort, group and filter the order list."
              [sortItems]="sortItems"
              [groupItems]="groupItems"
              [filterGroups]="filterGroups"
              [value]="settings()"
              (confirm)="settings.set($event)"
            />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. One section, no tab strip</h2>
        <zen-code-example
          title="sortItems only"
          description="A single tab is a label pretending to be a choice, so the strip disappears and the pane fills the dialog. The Descending switch stays disabled until a field is chosen — a direction with nothing to order is noise."
          [code]="code.sortOnly"
        >
          <div class="zen-flex zen-flex-col zen-items-start zen-gap-2">
            <button zenButton type="button" variant="outline" color="neutral" (click)="sortOnlyOpen.set(true)">Open sort settings</button>
            <p class="zen-m-0 zen-text-xs zen-text-zen-muted-fg">(confirm) → <code>{{ describe(sortOnly()) }}</code></p>
            <zen-view-settings-dialog
              [(open)]="sortOnlyOpen"
              title="Sort"
              [sortItems]="sortItems"
              [value]="sortOnly()"
              (confirm)="sortOnly.set($event)"
            />
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class ViewSettingsDemo {
  protected readonly code = CODE;
  protected readonly sortItems = SORT_ITEMS;
  protected readonly groupItems = GROUP_ITEMS;
  protected readonly filterGroups = FILTER_GROUPS;
  protected readonly describe = describe;
  protected readonly open = signal(false);
  protected readonly settings = signal<ViewSettingsValue>({});
  protected readonly sortOnlyOpen = signal(false);
  protected readonly sortOnly = signal<ViewSettingsValue>({});
}
