import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { SegmentedButton, SegmentedButtonItem, SplitButton, ToggleButton } from "../components/button/button-family";
import { DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from "../components/dropdown-menu/dropdown-menu";
import { Icon } from "../components/icon/icon";
import { CodeExample } from "./demo-helpers";

const CODE = {
  uncontrolled: `<button zenToggleButton defaultPressed>Bold</button>
<button zenToggleButton>Italic</button>`,
  controlled: `bold = signal(true);

<button zenToggleButton [(pressed)]="bold">
  Bold
</button>`,
  variants: `<button zenToggleButton variant="soft" color="success" defaultPressed>Soft</button>
<button zenToggleButton variant="ghost">Ghost</button>
<button zenToggleButton size="xs">xs</button>
<button zenToggleButton shape="square" aria-label="Star">
  <svg zenIcon name="star" [size]="16"></svg>
</button>`,
  segUncontrolled: `<zen-segmented-button defaultValue="day" aria-label="Range">
  <button zenSegmentedButtonItem value="day">Day</button>
  <button zenSegmentedButtonItem value="week">Week</button>
  <button zenSegmentedButtonItem value="month">Month</button>
</zen-segmented-button>`,
  segControlled: `view = signal("list");

<zen-segmented-button [(value)]="view" aria-label="View">
  <button zenSegmentedButtonItem value="list">List</button>
  <button zenSegmentedButtonItem value="grid">Grid</button>
</zen-segmented-button>`,
  segSizes: `<zen-segmented-button defaultValue="a" size="lg" aria-label="Size">
  <button zenSegmentedButtonItem value="a">Large</button>
  <button zenSegmentedButtonItem value="b">Segments</button>
</zen-segmented-button>

<zen-segmented-button defaultValue="asc" aria-label="Sort">
  <button zenSegmentedButtonItem value="asc">
    <svg zenIcon name="sort-asc" [size]="14"></svg> Asc
  </button>
</zen-segmented-button>`,
  split: `<zen-split-button (click)="save()" [menu]="saveMenu">Save</zen-split-button>
<ng-template #saveMenu>
  <zen-dropdown-menu-item (select)="saveAs()">Save as…</zen-dropdown-menu-item>
  <zen-dropdown-menu-item (select)="saveAll()">Save all</zen-dropdown-menu-item>
  <zen-dropdown-menu-separator />
  <zen-dropdown-menu-item variant="destructive" (select)="discard()">
    Discard
  </zen-dropdown-menu-item>
</ng-template>`,
  splitVariants: `<zen-split-button variant="outline" color="neutral" [menu]="items">Export</zen-split-button>
<zen-split-button variant="soft" color="success" size="sm" [menu]="items">Approve</zen-split-button>`,
  splitOptions: `<zen-split-button menuLabel="More export options" menuAlign="start" [menu]="exportMenu">
  Export
</zen-split-button>
<ng-template #exportMenu>
  <zen-dropdown-menu-item>Export as CSV</zen-dropdown-menu-item>
</ng-template>

<zen-split-button disabled [menu]="unreachable">Disabled</zen-split-button>`,
  toolbar: `<button zenToggleButton size="sm" shape="square" aria-label="Bold"><svg zenIcon name="edit"></svg></button>
<zen-segmented-button defaultValue="list" aria-label="View">…</zen-segmented-button>
<zen-split-button size="sm" [menu]="items">Save</zen-split-button>`,
  counts: `<zen-segmented-button [(value)]="status" aria-label="Status">
  <button zenSegmentedButtonItem value="all" [count]="206">All</button>
  <button zenSegmentedButtonItem value="paid" [count]="4">Paid</button>
  <button zenSegmentedButtonItem value="overdue" [count]="1">Overdue</button>
  <button zenSegmentedButtonItem value="cancelled" [count]="201">Cancelled</button>
</zen-segmented-button>`,
};

/** Button family demo — the same sections and examples as React's demos/button-family.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ToggleButton,
    SegmentedButton,
    SegmentedButtonItem,
    SplitButton,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    Icon,
    CodeExample,
  ],
  styles: `
    .row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
    .note { font-size: 0.875rem; color: var(--zen-color-muted-fg); }
  `,
  template: `
    <div class="demo-page">
      <h1>Button family</h1>
      <p class="lede">
        Three button forms built on the existing <code>Button</code>, so <code>variant</code> / <code>color</code> /
        <code>size</code> stay consistent: <code>ToggleButton</code> (a button with a pressed state),
        <code>SegmentedButton</code> (mutually exclusive choice as one joined control) and <code>SplitButton</code> (a
        default action plus a dropdown of related ones).
      </p>

      <section class="demo-section">
        <h2>1. ToggleButton — uncontrolled</h2>
        <zen-code-example
          title="defaultPressed seeds it; the button owns the state"
          description="Renders aria-pressed, so it announces as a toggle."
          [code]="code.uncontrolled"
        >
          <div class="row">
            <button zenToggleButton defaultPressed>Bold</button>
            <button zenToggleButton>Italic</button>
            <button zenToggleButton>Underline</button>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. ToggleButton — controlled</h2>
        <zen-code-example [title]="'pressed: ' + bold()" description="Bind [(pressed)] to own the state." [code]="code.controlled">
          <div class="row">
            <button zenToggleButton [(pressed)]="bold">Bold</button>
            <span class="note">pressed = {{ bold() }}</span>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. ToggleButton — variants, colors, sizes</h2>
        <zen-code-example title="Every Button input still works — it is a Button" [code]="code.variants">
          <div style="display: flex; flex-direction: column; gap: 8px">
            <div class="row">
              <button zenToggleButton variant="outline" defaultPressed>Outline</button>
              <button zenToggleButton variant="soft" color="success" defaultPressed>Soft</button>
              <button zenToggleButton variant="ghost">Ghost</button>
            </div>
            <div class="row">
              <button zenToggleButton size="xs">xs</button>
              <button zenToggleButton size="sm">sm</button>
              <button zenToggleButton size="md" defaultPressed>md</button>
              <button zenToggleButton size="lg">lg</button>
            </div>
            <div class="row">
              <button zenToggleButton shape="square" aria-label="Favourite" defaultPressed>
                <svg zenIcon name="star" [size]="16"></svg>
              </button>
              <button zenToggleButton shape="square" aria-label="Flag">
                <svg zenIcon name="flag" [size]="16"></svg>
              </button>
              <button zenToggleButton disabled>Disabled</button>
              <button zenToggleButton disabled defaultPressed>Disabled + pressed</button>
            </div>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. SegmentedButton — uncontrolled</h2>
        <zen-code-example
          title="defaultValue picks the initial segment"
          description="The group is a radiogroup and each item a radio, so it needs an aria-label."
          [code]="code.segUncontrolled"
        >
          <zen-segmented-button defaultValue="day" aria-label="Range">
            <button zenSegmentedButtonItem value="day">Day</button>
            <button zenSegmentedButtonItem value="week">Week</button>
            <button zenSegmentedButtonItem value="month">Month</button>
          </zen-segmented-button>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. SegmentedButton — controlled</h2>
        <zen-code-example [title]="'value: &quot;' + view() + '&quot;'" description="Bind [(value)] to own the selection." [code]="code.segControlled">
          <div class="row">
            <zen-segmented-button [(value)]="view" aria-label="View">
              <button zenSegmentedButtonItem value="list">List</button>
              <button zenSegmentedButtonItem value="grid">Grid</button>
              <button zenSegmentedButtonItem value="map">Map</button>
            </zen-segmented-button>
            <span class="note">value = {{ view() }}</span>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. SegmentedButton — sizes and icons</h2>
        <zen-code-example title="size on the group cascades to every item" [code]="code.segSizes">
          <div style="display: flex; flex-direction: column; gap: 8px; align-items: flex-start">
            @for (s of sizes; track s) {
              <zen-segmented-button defaultValue="a" [size]="s" [attr.aria-label]="'Size ' + s">
                <button zenSegmentedButtonItem value="a">{{ s }}</button>
                <button zenSegmentedButtonItem value="b">Segments</button>
                <button zenSegmentedButtonItem value="c">Here</button>
              </zen-segmented-button>
            }
            <zen-segmented-button defaultValue="asc" aria-label="Sort direction">
              <button zenSegmentedButtonItem value="asc"><svg zenIcon name="sort-asc" [size]="14"></svg> Asc</button>
              <button zenSegmentedButtonItem value="desc"><svg zenIcon name="sort-desc" [size]="14"></svg> Desc</button>
            </zen-segmented-button>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>7. SplitButton — default action plus a menu</h2>
        <zen-code-example
          [title]="'last action: ' + lastAction()"
          description="Two real buttons, not one with a nested trigger — a <button> inside a <button> is invalid HTML."
          [code]="code.split"
        >
          <div class="row">
            <zen-split-button (click)="lastAction.set('Save')" [menu]="saveMenu">Save</zen-split-button>
            <ng-template #saveMenu>
              <zen-dropdown-menu-label>Save options</zen-dropdown-menu-label>
              <zen-dropdown-menu-item (select)="lastAction.set('Save as…')">Save as…</zen-dropdown-menu-item>
              <zen-dropdown-menu-item (select)="lastAction.set('Save all')">Save all</zen-dropdown-menu-item>
              <zen-dropdown-menu-separator />
              <zen-dropdown-menu-item variant="destructive" (select)="lastAction.set('Discard')">Discard</zen-dropdown-menu-item>
            </ng-template>
            <span class="note">last action = {{ lastAction() }}</span>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>8. SplitButton — variants, colors, sizes</h2>
        <zen-code-example title="Both halves take the same Button styling" [code]="code.splitVariants">
          <div class="row">
            <zen-split-button [menu]="solidMenu">Solid</zen-split-button>
            <ng-template #solidMenu><zen-dropdown-menu-item>Solid / primary</zen-dropdown-menu-item></ng-template>
            <zen-split-button variant="outline" color="neutral" [menu]="outlineMenu">Export</zen-split-button>
            <ng-template #outlineMenu><zen-dropdown-menu-item>Outline / neutral</zen-dropdown-menu-item></ng-template>
            <zen-split-button variant="soft" color="success" size="sm" [menu]="softMenu">Approve</zen-split-button>
            <ng-template #softMenu><zen-dropdown-menu-item>Soft / success</zen-dropdown-menu-item></ng-template>
            <zen-split-button color="error" size="lg" [menu]="errorMenu">Delete</zen-split-button>
            <ng-template #errorMenu><zen-dropdown-menu-item>Solid / error</zen-dropdown-menu-item></ng-template>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>9. SplitButton — menuLabel, menuAlign, disabled</h2>
        <zen-code-example
          title="menuLabel names the arrow half; menuAlign places the panel"
          description="disabled disables both halves."
          [code]="code.splitOptions"
        >
          <div class="row">
            <zen-split-button menuLabel="More export options" menuAlign="start" [menu]="exportMenu">Export (align start)</zen-split-button>
            <ng-template #exportMenu>
              <zen-dropdown-menu-item>Export as CSV</zen-dropdown-menu-item>
              <zen-dropdown-menu-item>Export as XLSX</zen-dropdown-menu-item>
            </ng-template>
            <zen-split-button disabled [menu]="unreachable">Disabled</zen-split-button>
            <ng-template #unreachable><zen-dropdown-menu-item>Unreachable</zen-dropdown-menu-item></ng-template>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>10. In context — a toolbar</h2>
        <zen-code-example title="All three together" [code]="code.toolbar">
          <div
            style="display: flex; gap: 12px; flex-wrap: wrap; align-items: center; width: 100%; padding: 0.625rem 0.75rem; border: 1px solid var(--zen-color-border); border-radius: var(--zen-radius-md)"
          >
            <div class="row">
              <button zenToggleButton size="sm" shape="square" aria-label="Filter"><svg zenIcon name="filter" [size]="14"></svg></button>
              <button zenToggleButton size="sm" shape="square" aria-label="Favourites only" defaultPressed>
                <svg zenIcon name="star" [size]="14"></svg>
              </button>
            </div>
            <zen-segmented-button defaultValue="list" aria-label="Toolbar view">
              <button zenSegmentedButtonItem value="list">List</button>
              <button zenSegmentedButtonItem value="grid">Grid</button>
            </zen-segmented-button>
            <div style="margin-left: auto">
              <zen-split-button size="sm" [menu]="toolbarMenu">Save</zen-split-button>
              <ng-template #toolbarMenu>
                <zen-dropdown-menu-item>Save as…</zen-dropdown-menu-item>
                <zen-dropdown-menu-item>Save all</zen-dropdown-menu-item>
              </ng-template>
            </div>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>11. SegmentedButton — filter tabs with counts</h2>
        <zen-code-example
          title="count on each item: a list's status filter"
          description="A single choice that filters a list rather than switching panels, so SegmentedButton, not Tabs. Each item carries its count; the selected one's is inverted, and the item reads as “Paid, 4”."
          [code]="code.counts"
        >
          <div class="zen-flex zen-flex-col zen-gap-2">
            <zen-segmented-button [(value)]="status" aria-label="Status" data-testid="status-tabs">
              <button zenSegmentedButtonItem value="all" [count]="206">All</button>
              <button zenSegmentedButtonItem value="paid" [count]="4">Paid</button>
              <button zenSegmentedButtonItem value="overdue" [count]="1">Overdue</button>
              <button zenSegmentedButtonItem value="cancelled" [count]="201">Cancelled</button>
            </zen-segmented-button>
            <p class="zen-text-sm zen-text-zen-muted-fg">Showing: {{ status() }}</p>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class ButtonFamilyDemo {
  protected readonly code = CODE;
  protected readonly sizes = ["xs", "sm", "md", "lg"] as const;
  protected readonly bold = signal(true);
  protected readonly view = signal<string | undefined>("list");
  protected readonly lastAction = signal("—");
  protected readonly status = signal<string | undefined>("all");
}
