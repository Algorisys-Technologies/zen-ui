import { ChangeDetectionStrategy, Component, computed, signal } from "@angular/core";
import type { ComboboxOption } from "../components/combobox/combobox";
import { MultiCombobox } from "../components/combobox/multi-combobox";
import { CodeExample } from "./demo-helpers";

const ROLES: ComboboxOption[] = [
  { value: "engineer", label: "Engineer" },
  { value: "designer", label: "Designer" },
  { value: "pm", label: "Product Manager" },
  { value: "sales", label: "Sales" },
  { value: "support", label: "Support" },
  { value: "marketing", label: "Marketing" },
  { value: "ops", label: "Operations" },
  { value: "finance", label: "Finance" },
];

const COUNTRIES: ComboboxOption[] = [
  { value: "in", label: "India", keywords: ["IN"] },
  { value: "us", label: "United States", keywords: ["USA", "America"] },
  { value: "gb", label: "United Kingdom", keywords: ["UK", "Britain"] },
  { value: "de", label: "Germany", keywords: ["DE"] },
  { value: "fr", label: "France", keywords: ["FR"] },
  { value: "jp", label: "Japan", keywords: ["JP"] },
  { value: "br", label: "Brazil", keywords: ["BR"] },
  { value: "au", label: "Australia", keywords: ["AU"] },
];

const CODE = {
  creatable: `tags = signal<ComboboxOption[]>([{ value: "bug", label: "bug" }, …]);
picked = signal<string[]>([]);
addTag = (label: string) => {
  const opt = { value: label.toLowerCase(), label };
  this.tags.update((prev) => [...prev, opt]);   // adding is always yours
  return opt;                                   // returning it appends to the selection
};

<zen-multi-combobox
  [options]="tags()"
  [(value)]="picked"
  creatable
  [onCreate]="addTag"
/>`,
  sync: `roles = signal<string[]>(["engineer", "designer"]);

<zen-multi-combobox
  [options]="ROLES"
  [(value)]="roles"
  placeholder="Pick roles"
/>`,
  overflow: `<zen-multi-combobox
  [options]="COUNTRIES"
  [(value)]="countries"
  [maxDisplayed]="2"
/>`,
  async: `searchUsers = async (q: string) => {
  const res = await fetch(\`/api/users?q=\${q}\`);
  return res.json();
};

<zen-multi-combobox
  [onSearch]="searchUsers"
  [(value)]="users"
  [debounceMs]="300"
/>`,
  uncontrolled: `<zen-multi-combobox
  [options]="ROLES"
  [defaultValue]="['engineer', 'pm']"
  placeholder="Pick roles"
/>`,
  disabled: `<zen-multi-combobox [options]="ROLES" [defaultValue]="['engineer']" disabled />`,
};

/** MultiCombobox demo — the same sections and examples as React's demos/multi-combobox.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MultiCombobox, CodeExample],
  template: `
    <div class="demo-page">
      <h1>MultiCombobox</h1>
      <p class="lede">
        Multi-select sibling of <code>&lt;zen-combobox&gt;</code>. Selected options render as removable chips inside the
        trigger; clicking an option in the popover toggles it instead of closing. Same sync / async option-loading story.
      </p>

      <section class="demo-section">
        <h2>0. Creatable</h2>
        <zen-code-example
          title="Create a tag and keep going"
          description="Same contract as Combobox, one difference that follows from the selection model: returning the new option APPENDS it to the selection rather than replacing it, and the popover stays open — creating one tag usually means creating another. Adding the option to your list is still yours."
          [code]="code.creatable"
        >
          <div style="display: flex; flex-direction: column; gap: 10px">
            <zen-multi-combobox
              [options]="tags()"
              [(value)]="picked"
              creatable
              [onCreate]="addTag"
              placeholder="Pick or create tags"
              searchPlaceholder="Type a tag…"
              [width]="280"
            />
            <p class="zen-m-0 zen-text-xs zen-text-zen-muted-fg">
              selected → <code>{{ picked().join(", ") || "none" }}</code>
              {{ "  ·  " }}
              all tags → <code>{{ tagLabels() }}</code>
            </p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>1. Synchronous — pick multiple roles</h2>
        <zen-code-example title="value as string[] + onValueChange" [code]="code.sync">
          <div style="display: flex; flex-direction: column; gap: 8px">
            <zen-multi-combobox [options]="roleOptions" [(value)]="roles" placeholder="Pick roles" [width]="320" />
            <p class="zen-text-xs zen-text-zen-muted-fg zen-m-0">
              Picked: <code>{{ rolesJson() }}</code>
            </p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Overflow — many selections collapse into "+N more"</h2>
        <zen-code-example
          title="maxDisplayed (default 3) caps chips in the trigger"
          description="Selected items beyond the cap appear as '+N more' so the trigger doesn't grow unbounded. Click the trigger to see / remove items from inside the popover (or click a chip's ✕)."
          [code]="code.overflow"
        >
          <div style="display: flex; flex-direction: column; gap: 8px">
            <zen-multi-combobox
              [options]="countryOptions"
              [(value)]="countries"
              placeholder="Pick countries"
              [maxDisplayed]="2"
              [width]="320"
            />
            <p class="zen-text-xs zen-text-zen-muted-fg zen-m-0">
              {{ countries().length === 0 ? "Pick a few countries to see the +N overflow" : "Picked: " + countries().join(", ") }}
            </p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Async — server-driven option loading</h2>
        <zen-code-example
          title="onSearch replaces options; same debounce + abort-on-stale as Combobox"
          description="The label-cache lets chips keep their human label even after the async result page rotates to a different query."
          [code]="code.async"
        >
          <div style="display: flex; flex-direction: column; gap: 8px">
            <zen-multi-combobox
              [onSearch]="fakeSearch"
              [(value)]="users"
              placeholder="Assign users"
              [debounceMs]="300"
              [width]="360"
            />
            <p class="zen-text-xs zen-text-zen-muted-fg zen-m-0">
              Picked {{ users().length }} user(s). Try typing then clearing the query — chips keep their labels even when
              the underlying option list rotates.
            </p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Uncontrolled + clear-all</h2>
        <zen-code-example
          title='defaultValue + the built-in "Clear all" affordance'
          description="When ≥ 1 item is selected, a Clear all button shows at the bottom of the popover. Toggle off via [showClearAll]=&quot;false&quot; if you want to hide it."
          [code]="code.uncontrolled"
        >
          <zen-multi-combobox [options]="roleOptions" [defaultValue]="['engineer', 'pm']" placeholder="Pick roles" [width]="300" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Disabled</h2>
        <zen-code-example title="disabled locks the whole control" [code]="code.disabled">
          <zen-multi-combobox [options]="roleOptions" [defaultValue]="['engineer']" disabled placeholder="Locked" [width]="280" />
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class MultiComboboxDemo {
  protected readonly code = CODE;
  protected readonly roleOptions = ROLES;
  protected readonly countryOptions = COUNTRIES;

  protected readonly tags = signal<ComboboxOption[]>([
    { value: "bug", label: "bug" },
    { value: "docs", label: "docs" },
  ]);
  protected readonly tagLabels = computed(() => this.tags().map((t) => t.label).join(", "));
  protected readonly picked = signal<string[]>([]);
  protected readonly addTag = (label: string): ComboboxOption => {
    const opt = { value: label.toLowerCase(), label };
    this.tags.update((prev) => [...prev, opt]);
    return opt;
  };

  protected readonly roles = signal<string[]>(["engineer", "designer"]);
  protected readonly rolesJson = computed(() => JSON.stringify(this.roles()));
  protected readonly countries = signal<string[]>([]);
  protected readonly users = signal<string[]>([]);

  /* Fake server lookup for the async demo: filter a large in-memory list after
   * a 300ms delay. Built on first use, not at import. */
  private readonly allUsers: ComboboxOption[] = Array.from({ length: 200 }, (_, i) => ({
    value: `user-${i + 1}`,
    label: `User ${i + 1}`,
    keywords: [`u${i + 1}`],
  }));
  protected readonly fakeSearch = (q: string): Promise<ComboboxOption[]> =>
    new Promise((res) =>
      setTimeout(() => {
        const needle = q.toLowerCase();
        res(this.allUsers.filter((o) => o.label.toLowerCase().includes(needle) || o.value.toLowerCase().includes(needle)).slice(0, 30));
      }, 300),
    );
}
