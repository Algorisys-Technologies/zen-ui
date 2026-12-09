import { ChangeDetectionStrategy, Component, computed, input, model, signal } from "@angular/core";
import { Button } from "../components/button/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../components/dropdown-menu/dropdown-menu";
import { Input } from "../components/input/input";
import { VirtualizedItems } from "../components/listbox/virtualized-items";
import { Popover, PopoverContent, PopoverTrigger } from "../components/popover/popover";
import { CodeExample } from "./demo-helpers";

type Option = { value: string; label: string };

const makeOptions = (n: number): Option[] => Array.from({ length: n }, (_, i) => ({ value: `opt-${i}`, label: `Option ${i + 1}` }));

/** One option row, styled like a Select item. */
const OPTION_ROW =
  "zen-relative zen-flex zen-w-full zen-cursor-default zen-select-none zen-items-center zen-rounded-zen-sm zen-px-3 zen-py-1.5 zen-text-sm zen-outline-none hover:zen-bg-zen-muted";

/**
 * A select-shaped trigger over a windowed option list — this page's stand-in
 * for React's `<Select>` + `<SelectContent>` + `<VirtualizedItems>`.
 *
 * Angular's Select is the data-driven one every binding shares (`options`),
 * with no content slot to nest a viewport into, exactly as in vanilla. So the
 * same windowed list sits in a Popover on a Button: the trigger label and the
 * selection are the caller's, the windowing is VirtualizedItems'. The label is
 * looked up by value, because the chosen row may be windowed away — the same
 * map React's page builds for `<SelectValue>`.
 */
@Component({
  selector: "zen-demo-lazy-select",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Popover, PopoverTrigger, PopoverContent, Button, VirtualizedItems],
  host: { style: "display: contents" },
  template: `
    <zen-popover [(open)]="open">
      <button zenButton zenPopoverTrigger variant="outline" class="zen-justify-between" [style.width.px]="width()">
        <span
          style="flex: 1; text-align: start; overflow: hidden; white-space: nowrap; text-overflow: ellipsis"
          [style.color]="value() ? 'var(--zen-color-foreground)' : 'var(--zen-color-muted-fg)'"
        >
          {{ value() ? (labels().get(value()) ?? value()) : placeholder() }}
        </span>
        <svg iconRight width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="zen-opacity-50" aria-hidden="true"><polyline points="6 9 12 15 18 9" /></svg>
      </button>
      <ng-template zenPopoverContent align="start" panelClass="zen-w-64 zen-p-1">
        <zen-virtualized-items role="listbox" [items]="items()" [estimateSize]="36" [maxHeight]="300">
          <ng-template let-item>
            <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -- a pointer-only stand-in, as vanilla's; the page is about windowing -->
            <div
              role="option"
              [attr.aria-selected]="item.value === value()"
              [class]="optionRow"
              [class.zen-bg-zen-muted]="item.value === value()"
              [class.zen-font-medium]="item.value === value()"
              (click)="choose(item.value)"
            >{{ item.label }}</div>
          </ng-template>
        </zen-virtualized-items>
      </ng-template>
    </zen-popover>
  `,
})
class LazySelect {
  readonly items = input<Option[]>([]);
  readonly value = model("");
  readonly placeholder = input("Pick an option");
  readonly width = input(260);
  protected readonly open = signal(false);
  protected readonly optionRow = OPTION_ROW;
  protected readonly labels = computed(() => new Map(this.items().map((o) => [o.value, o.label])));

  protected choose(v: string): void {
    this.value.set(v);
    this.open.set(false);
  }
}

const CODE = {
  select: `// Angular's Select is data-driven (options), with no content slot to nest a
// viewport into — so the windowed list sits in a Popover on a Button.
labels = computed(() => new Map(options.map((o) => [o.value, o.label])));

<zen-popover [(open)]="open">
  <button zenButton zenPopoverTrigger variant="outline">
    <!-- the chosen row may be windowed away: look its label up -->
    <span>{{ value() ? labels().get(value()) : "Pick an option" }}</span>
  </button>
  <ng-template zenPopoverContent align="start">
    <zen-virtualized-items [items]="options" [estimateSize]="36" [maxHeight]="300">
      <ng-template let-item>
        <div role="option" (click)="value.set(item.value); open.set(false)">{{ item.label }}</div>
      </ng-template>
    </zen-virtualized-items>
  </ng-template>
</zen-popover>`,
  menu: `<zen-dropdown-menu>
  <button zenButton variant="outline" zenDropdownMenuTrigger>Jump to record</button>
  <ng-template zenDropdownMenuContent panelClass="zen-min-w-56">
    <zen-dropdown-menu-label>Records</zen-dropdown-menu-label>
    <zen-dropdown-menu-separator />
    <zen-virtualized-items [items]="options" [estimateSize]="32" [maxHeight]="300">
      <ng-template let-item>
        <zen-dropdown-menu-item (select)="goTo(item)">{{ item.label }}</zen-dropdown-menu-item>
      </ng-template>
    </zen-virtualized-items>
  </ng-template>
</zen-dropdown-menu>`,
  filter: `filter = signal("");
filtered = computed(() =>
  this.filter() ? all.filter((o) => o.label.includes(this.filter())) : all,
);

<input zenInput placeholder="Type to filter…" [value]="filter()" (input)="filter.set($any($event.target).value)" />
<!-- the same Popover + VirtualizedItems as section 1, given the filtered slice -->
<zen-virtualized-items [items]="filtered()">...</zen-virtualized-items>`,
  why: `Without virtualization, the popover content mounts every option
or <zen-dropdown-menu-item> upfront:

  100  items   ≈ 1.5 ms  mount, fine
  1,000 items  ≈ 50 ms   noticeable jank on open
  10,000 items ≈ 500 ms+ unusable on lower-end devices

VirtualizedItems mounts ~12–20 rows regardless of dataset size.

Trade-off: a menu's keyboard typeahead can only see mounted rows. For
truly large sets with free-text search, the Combobox primitive
(filters first, then renders) is the right tool.`,
};

/** Lazy-options demo — the same sections and examples as React's demos/lazy-options.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    LazySelect,
    Button,
    DropdownMenu,
    DropdownMenuTrigger,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    VirtualizedItems,
    Input,
    CodeExample,
  ],
  template: `
    <div class="demo-page">
      <h1>Lazy-loaded options (Select + DropdownMenu)</h1>
      <p class="lede">
        Drop <code>&lt;zen-virtualized-items&gt;</code> into a popover or a <code>DropdownMenu</code>'s content when the
        option list would otherwise be too large for the DOM (typically ≥ 1,000 entries). It does the same windowing as
        TanStack Virtual, which powers <code>DataTable</code>.
      </p>

      <section class="demo-section">
        <h2>1. Select — 5,000 options</h2>
        <zen-code-example
          title="VirtualizedItems inside a select-shaped Popover"
          [code]="code.select"
        >
          <p description>
            Renders only the visible window. Angular's Select is the data-driven one every binding shares, with no
            content slot to nest a viewport into, so — as in vanilla — the same list sits in a Popover on a Button.
            <br /><br />Gotcha (React's too): the chosen row may scroll out of the rendered window, so the trigger
            cannot read its label from the row. Render the label yourself via a lookup map.
          </p>
          <zen-demo-lazy-select [items]="fiveK" [(value)]="selected" />
          <span style="margin-left: 12px; font-size: 0.8125rem; color: var(--zen-color-muted-fg)">value: {{ selected() }}</span>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. DropdownMenu — 5,000 actions</h2>
        <zen-code-example
          title="VirtualizedItems inside DropdownMenuContent"
          description="Each row is a DropdownMenuItem with its own onSelect. Useful for jump-to-record menus."
          [code]="code.menu"
        >
          <div style="display: flex; align-items: center; gap: 12px">
            <zen-dropdown-menu>
              <button zenButton variant="outline" zenDropdownMenuTrigger>Jump to record</button>
              <ng-template zenDropdownMenuContent panelClass="zen-min-w-56">
                <zen-dropdown-menu-label>Records</zen-dropdown-menu-label>
                <zen-dropdown-menu-separator />
                <zen-virtualized-items [items]="fiveK" [estimateSize]="32" [maxHeight]="300">
                  <ng-template let-item>
                    <zen-dropdown-menu-item (select)="picked.set(item)">{{ item.label }}</zen-dropdown-menu-item>
                  </ng-template>
                </zen-virtualized-items>
              </ng-template>
            </zen-dropdown-menu>
            <span style="font-size: 0.8125rem; color: var(--zen-color-muted-fg)">picked: {{ picked()?.label ?? "(none)" }}</span>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Filter before virtualize — 10,000 options</h2>
        <zen-code-example
          title="Apply a cheap text filter outside; pass the filtered slice in"
          description="VirtualizedItems doesn't filter — that's by design. Filtering the source list keeps the visible window small AND keeps keyboard typeahead useful. For richer ranking + async sources, use Combobox."
          [code]="code.filter"
        >
          <div style="display: flex; align-items: center; gap: 12px; flex-wrap: wrap">
            <input zenInput placeholder="Type to filter…" class="zen-w-56" [value]="filter()" (input)="onFilter($event)" />
            <zen-demo-lazy-select [items]="filtered()" [placeholder]="filtered().length.toLocaleString() + ' options'" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Why not just render all items?</h2>
        <zen-code-example title="Three trade-offs at scale" [code]="code.why">
          <p style="color: var(--zen-color-muted-fg); margin: 0; font-size: 0.8125rem">See the code block for the rundown.</p>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class LazyOptionsDemo {
  protected readonly code = CODE;
  protected readonly fiveK = makeOptions(5000);
  private readonly tenK = makeOptions(10000);
  protected readonly selected = signal("opt-42");
  protected readonly picked = signal<Option | null>(null);

  // Cheap text filter — applied to the source list BEFORE virtualization.
  protected readonly filter = signal("");
  protected readonly filtered = computed(() => {
    const f = this.filter().toLowerCase();
    return f ? this.tenK.filter((o) => o.label.toLowerCase().includes(f)) : this.tenK;
  });
  protected onFilter(e: Event): void {
    this.filter.set((e.target as HTMLInputElement).value);
  }
}
