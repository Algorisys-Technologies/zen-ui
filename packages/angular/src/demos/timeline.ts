import { ChangeDetectionStrategy, Component, type TemplateRef, computed, viewChild } from "@angular/core";
import { Timeline, type TimelineItem } from "../components/timeline/timeline";
import { Badge } from "../components/badge/badge";
import { CodeExample } from "./demo-helpers";

const ORDER: TimelineItem[] = [
  {
    id: "1",
    group: "Today",
    state: "success",
    icon: "check-circle",
    title: "Delivered",
    timestamp: "09:14",
    dateTime: "2026-07-21T09:14",
    description: "Signed for by R. Iyer at the loading bay.",
  },
  { id: "2", group: "Today", state: "info", title: "Out for delivery", timestamp: "06:02", dateTime: "2026-07-21T06:02" },
  {
    id: "3",
    group: "Yesterday",
    state: "warning",
    title: "Held at customs",
    timestamp: "17:40",
    dateTime: "2026-07-20T17:40",
    description: "Commercial invoice missing a HS code. Resolved by the broker.",
  },
  { id: "4", group: "Yesterday", title: "Departed Rotterdam", timestamp: "04:15", dateTime: "2026-07-20T04:15" },
  {
    id: "5",
    group: "18 July",
    title: "Order placed",
    timestamp: "11:30",
    dateTime: "2026-07-18T11:30",
    description: "PO-4417 · 3 line items · €12,480",
  },
];

/* Same events without their group headings, for section 1. Built by deleting
   the key rather than destructuring it into an unused binding. */
function withoutGroups(items: TimelineItem[]): TimelineItem[] {
  return items.map((item) => {
    const copy = { ...item };
    delete copy.group;
    return copy;
  });
}

const STATES: TimelineItem[] = [
  { id: "a", title: "Approved", state: "success", icon: "check-circle", timestamp: "just now" },
  { id: "b", title: "Changes requested", state: "warning", timestamp: "2h" },
  { id: "c", title: "Rejected", state: "error", icon: "x-circle", timestamp: "1d" },
  { id: "d", title: "Submitted", state: "info", timestamp: "2d" },
  { id: "e", title: "Drafted", timestamp: "3d" },
];

const CODE = {
  list: `items: TimelineItem[] = [
  { id: "1", title: "Delivered", timestamp: "09:14", state: "success" },
  { id: "2", title: "Out for delivery", timestamp: "06:02", state: "info" },
  { id: "3", title: "Order placed", timestamp: "11:30" },
];

<zen-timeline [items]="items" />`,
  groups: `items: TimelineItem[] = [
  { id: "1", group: "Today",     title: "Delivered" },
  { id: "2", group: "Today",     title: "Out for delivery" },
  { id: "3", group: "Yesterday", title: "Held at customs" },
];

<zen-timeline [items]="items" />`,
  states: `{ id: "1", title: "Delivered",       state: "success", icon: "check-circle" }
{ id: "2", title: "Held at customs", state: "warning" }
{ id: "3", title: "Departed" }                        // default`,
  body: `// children is a TemplateRef: the item's own body
services = viewChild.required<TemplateRef<unknown>>("services");
items = computed(() => [{
  id: "1",
  title: "Deployment finished",
  description: "3 services updated.",
  children: this.services(),
}]);

<ng-template #services>
  <span zenBadge>api</span> <span zenBadge>web</span>
</ng-template>`,
  compact: `<zen-timeline [items]="items" density="compact" />`,
  empty: `<zen-timeline [items]="[]" emptyMessage="No activity on this order yet" />`,
};

/** Timeline demo — the same sections and examples as React's demos/timeline.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Timeline, Badge, CodeExample],
  template: `
    <div class="demo-page">
      <h1>Timeline</h1>
      <p class="lede">
        A sequence of things that happened, in order — an audit trail, an order's history, a ticket's comments.
        Renders an ordered list, because the order <em>is</em> the content.
      </p>

      <section class="demo-section">
        <h2>1. A list of events</h2>
        <zen-code-example
          title="Data-driven: pass items, not compound parts"
          description="The shape is always the same — a rail, a marker, a time, a body — so compound children would only let you build one that is subtly wrong: a marker with no rail, or two rails. Every item needs an id and a title; everything else is optional. The rail is hidden on the last item, because a line running past the final event reads as 'more below', which is exactly wrong at the end."
          [code]="code.list"
        >
          <zen-timeline [items]="plain" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Groups are a string on the item</h2>
        <zen-code-example
          title="group, not groupBy"
          description="A run of items sharing a group gets one heading. It is a string you set rather than a function that derives it, because you already know whether two events fall on the same day — deriving it here would mean guessing at your timezone and your idea of 'today', and getting that wrong is worse than not offering it. The heading is not a list item, so it does not inflate the count a screen reader announces."
          [code]="code.groups"
        >
          <zen-timeline [items]="order" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. State and icons</h2>
        <zen-code-example
          title="The same five words the rest of the library uses"
          description="default, info, success, warning, error — colouring the marker. Pass an icon and it replaces the dot entirely, which is worth doing when the kind of event matters more than its position. The marker is aria-hidden either way: it repeats what the title already says, and a screen reader announcing 'image, check circle' before every entry is noise."
          [code]="code.states"
        >
          <zen-timeline [items]="states" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Richer bodies</h2>
        <zen-code-example
          title="children on an item"
          description="A description is a line of prose; children is anything else — a diff, a quote, an attachment, a set of badges. It sits under the description and inherits the rail's indent, so a wide body still lines up with the rest of the column. In Angular it is a TemplateRef."
          [code]="code.body"
        >
          <zen-timeline [items]="rich()" />
          <ng-template #services>
            <div class="zen-flex zen-flex-wrap zen-gap-1">
              <span zenBadge>api</span>
              <span zenBadge>web</span>
              <span zenBadge>worker</span>
            </div>
          </ng-template>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Compact</h2>
        <zen-code-example
          title="For a sidebar, where the timeline is context not subject"
          description="density='compact' tightens the spacing and drops the description and body, keeping the title and time. That is a deliberate omission rather than a smaller font: in a narrow column a two-line description wraps to five and the sequence stops being scannable, which is the only reason the timeline was there."
          [code]="code.compact"
        >
          <div class="zen-max-w-xs zen-rounded-zen-md zen-border zen-border-zen-border zen-p-3">
            <zen-timeline [items]="order" density="compact" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Empty</h2>
        <zen-code-example
          title="emptyMessage"
          description="An empty timeline renders the message instead of a bare rail. A rail with no markers looks like a component that failed to load rather than a history with nothing in it yet."
          [code]="code.empty"
        >
          <zen-timeline [items]="[]" emptyMessage="No activity on this order yet" />
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class TimelineDemo {
  protected readonly code = CODE;
  protected readonly order = ORDER;
  protected readonly plain = withoutGroups(ORDER);
  protected readonly states = STATES;
  private readonly services = viewChild<TemplateRef<unknown>>("services");
  protected readonly rich = computed<TimelineItem[]>(() => [
    {
      id: "x",
      title: "Deployment finished",
      timestamp: "09:14",
      state: "success",
      description: "3 services updated, no rollbacks.",
      children: this.services(),
    },
    { id: "y", title: "Build passed", timestamp: "09:02", description: "1,284 tests, 41s." },
  ]);
}
