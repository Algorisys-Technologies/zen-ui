import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { SortableList, SortableListHandle, SortableListItem } from "../components/sortable-list/sortable-list";
import { Badge } from "../components/badge/badge";
import { CodeExample } from "./demo-helpers";

const CHAPTERS: Record<string, string> = {
  "ch-1": "The gate at first light",
  "ch-2": "What the weighbridge knew",
  "ch-3": "A challan in three copies",
  "ch-4": "Rotterdam, in the rain",
  "ch-5": "Everything reconciles",
};

const CODE = {
  handle: `ids = signal(["ch-1", "ch-2", "ch-3"]);

<zen-sortable-list [items]="ids()" (reorder)="ids.set($event)">
  @for (id of ids(); track id) {
    <li zenSortableListItem [id]="id">
      <button zenSortableListHandle></button>
      <span>{{ titles[id] }}</span>
    </li>
  }
</zen-sortable-list>`,
  keyboard: `Tab              focus a handle
Space / Enter    pick up, and again to drop
Arrow            move one position
Home / End       move to first / last
Escape           cancel, restoring the original order`,
  horizontal: `<zen-sortable-list [items]="ids()" (reorder)="ids.set($event)" orientation="horizontal">`,
  whole: `<zen-sortable-list [items]="ids()" (reorder)="ids.set($event)" [handle]="false">
  @for (id of ids(); track id) { <li zenSortableListItem [id]="id">{{ id }}</li> }
</zen-sortable-list>`,
  announcements: `<zen-sortable-list
  [items]="ids()"
  (reorder)="ids.set($event)"
  [announcements]="{
    onPickUp: pickedUp,   // (id, i, total) => \`\${titles[id]} picked up, \${i + 1} of \${total}.\`
    onDrop: dropped,      // (id, i)        => \`Dropped at position \${i + 1}.\`
  }"
/>`,
  disabled: `<zen-sortable-list [items]="ids()" (reorder)="ids.set($event)" disabled>`,
};

/** SortableList demo — the same sections and examples as React's demos/sortable-list.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SortableList, SortableListItem, SortableListHandle, Badge, CodeExample],
  template: `
    <div class="demo-page">
      <h1>SortableList</h1>
      <p class="lede">
        A list whose order the user can change, by dragging or entirely by keyboard. Pointer dragging is CDK DragDrop's;
        the keyboard model is core's, shared with every binding — so an app that wants reorderable chapters stops
        rebuilding it.
      </p>

      <section class="demo-section">
        <h2>1. Drag by the handle</h2>
        <zen-code-example
          title="\`items\` is always controlled"
          description="You pass the ordered ids and you get the new order back. There is deliberately no uncontrolled mode: a sortable list holding its own order is one that silently disagrees with the array you rendered from, and the bug shows up as a row snapping back a second after the drop."
          [code]="code.handle"
        >
          <zen-sortable-list [items]="order()" (reorder)="order.set($event)" class="zen-max-w-md">
            @for (id of order(); track id; let i = $index) {
              <li zenSortableListItem [id]="id">
                <button zenSortableListHandle></button>
                <span style="width: 24px; flex-shrink: 0; font-size: 12px; color: var(--zen-color-muted-fg)">{{ i + 1 }}</span>
                <span style="min-width: 0; flex: 1; font-size: 14px">{{ chapters[id] }}</span>
              </li>
            }
          </zen-sortable-list>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Entirely by keyboard</h2>
        <zen-code-example
          title="Tab, Space, arrows, Escape"
          description="Tab to a handle, Space or Enter to pick up, arrows to move, Space to drop, Escape to put it back exactly where it started. This layer is not CDK's — it comes from core and every binding shares it, because solid-dnd ships no keyboard handling and vanilla has no drag library. An arrow or an Escape with nothing picked up is NOT claimed, so a sortable list inside a dialog does not stop the dialog closing."
          [code]="code.keyboard"
        >
          <div style="display: flex; flex-direction: column; gap: 8px">
            <p style="margin: 0; font-size: 13px; color: var(--zen-color-muted-fg)">
              last change <code>{{ last() }}</code>
            </p>
            <zen-sortable-list [items]="tags()" (reorder)="tags.set($event); last.set($event.join(' → '))" class="zen-max-w-md">
              @for (id of tags(); track id) {
                <li zenSortableListItem [id]="id">
                  <button zenSortableListHandle [label]="'Reorder ' + id"></button>
                  <zen-badge variant="soft" color="neutral">{{ id }}</zen-badge>
                </li>
              }
            </zen-sortable-list>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Horizontal</h2>
        <zen-code-example
          title="\`orientation\` picks the axis and the arrow keys"
          description="A horizontal list claims left and right and ignores up and down, so a page that scrolls vertically keeps its own keys."
          [code]="code.horizontal"
        >
          <zen-sortable-list [items]="tags()" (reorder)="tags.set($event)" orientation="horizontal">
            @for (id of tags(); track id) {
              <li zenSortableListItem [id]="id">
                <button zenSortableListHandle [label]="'Reorder ' + id"></button>
                <span style="font-size: 14px">{{ id }}</span>
              </li>
            }
          </zen-sortable-list>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Dragging the whole row</h2>
        <zen-code-example
          title="\`[handle]=&quot;false&quot;\`, and why it is not the default"
          description="Whole-item dragging is the wrong default for a component library. Real rows hold buttons, links and text a user wants to select, and making the row a drag target breaks all three. [handle]=&quot;false&quot; is there for rows that are genuinely just a label — and then the row itself takes the keyboard, so it is focusable."
          [code]="code.whole"
        >
          <zen-sortable-list [items]="whole()" (reorder)="whole.set($event)" [handle]="false" class="zen-max-w-md">
            @for (id of whole(); track id) {
              <li zenSortableListItem [id]="id"><span style="font-size: 14px">{{ id }}</span></li>
            }
          </zen-sortable-list>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Announcements</h2>
        <zen-code-example
          title="A drag nobody announces is invisible"
          description="Every pick-up, move, drop and cancel goes to a polite live region inside the root. English defaults ship so the common case needs no configuration, and \`announcements\` replaces any of them for a localised app. Positions are 1-based because they are spoken to a person."
          [code]="code.announcements"
        >
          <p style="margin: 0; font-size: 14px; color: var(--zen-color-muted-fg)">
            Pick an item up with the keyboard in section 2 and a screen reader says "Picked up item 1 of 3." The region is
            visually hidden.
          </p>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Disabled</h2>
        <zen-code-example
          title="Handles stop responding, the order stays"
          description="The handles disable rather than disappear, so the list does not reflow into a different shape the moment it is locked."
          [code]="code.disabled"
        >
          <zen-sortable-list [items]="whole()" (reorder)="whole.set($event)" disabled class="zen-max-w-md">
            @for (id of whole(); track id) {
              <li zenSortableListItem [id]="id">
                <button zenSortableListHandle></button>
                <span style="font-size: 14px">{{ id }}</span>
              </li>
            }
          </zen-sortable-list>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class SortableListDemo {
  protected readonly code = CODE;
  protected readonly chapters = CHAPTERS;
  protected readonly order = signal(Object.keys(CHAPTERS));
  protected readonly tags = signal(["draft", "review", "final"]);
  protected readonly whole = signal(["alpha", "beta", "gamma"]);
  protected readonly last = signal("nothing yet");
}
