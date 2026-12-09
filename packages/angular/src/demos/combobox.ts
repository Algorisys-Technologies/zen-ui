import { ChangeDetectionStrategy, Component, type TemplateRef, computed, signal, viewChild } from "@angular/core";
import { Combobox, type ComboboxOption } from "../components/combobox/combobox";
import { CodeExample } from "./demo-helpers";

/* -------------------------- sample data --------------------------- */
const FRAMEWORKS: ComboboxOption[] = [
  { value: "next", label: "Next.js", keywords: ["vercel", "react"] },
  { value: "sveltekit", label: "SvelteKit", keywords: ["svelte"] },
  { value: "nuxt", label: "Nuxt", keywords: ["vue"] },
  { value: "remix", label: "Remix", keywords: ["react", "router"] },
  { value: "astro", label: "Astro", keywords: ["static"] },
  { value: "solid-start", label: "SolidStart", keywords: ["solid"] },
  { value: "qwik", label: "Qwik", keywords: ["resumability"] },
];

/** A larger list for the fuzzy-filter demo. Built on first use, not at import. */
const names = (): ComboboxOption[] => Array.from({ length: 500 }, (_, i) => ({ value: `n-${i}`, label: `Contact #${i + 1}` }));

const PEOPLE = [
  { id: "ada", name: "Ada Lovelace", role: "Engineering", years: 9 },
  { id: "grace", name: "Grace Hopper", role: "Engineering", years: 12 },
  { id: "katherine", name: "Katherine Johnson", role: "Research", years: 7 },
];

const CODE = {
  creatable: `tags = signal<ComboboxOption[]>([{ value: "bug", label: "bug" }, …]);
tag = signal("");
addTag = (label: string) => {
  const opt = { value: label.toLowerCase(), label };
  this.tags.update((prev) => [...prev, opt]);   // adding is always yours
  return opt;                                   // returning it selects it for you
};

<zen-combobox
  [options]="tags()"
  [(value)]="tag"
  creatable
  [onCreate]="addTag"
/>`,
  basic: `const options = [
  { value: "next", label: "Next.js" },
  { value: "sveltekit", label: "SvelteKit" },
  ...
];

<zen-combobox
  [options]="options"
  [(value)]="value"
  placeholder="Pick a framework"
/>`,
  keywords: `<zen-combobox
  [options]="[
    { value: 'next', label: 'Next.js', keywords: ['vercel', 'react'] },
    { value: 'remix', label: 'Remix', keywords: ['react', 'router'] },
    ...
  ]"
  ...
/>`,
  large: `<zen-combobox [options]="makeOptions(500)" ... />`,
  async: `searchContacts = async (query: string) => {
  const res = await fetch(\`/api/contacts?q=\${query}\`);
  return res.json();        // [{ value, label }]
};

<zen-combobox
  [(value)]="value"
  [onSearch]="searchContacts"
  [debounceMs]="250"
  searchPlaceholder="Search contacts…"
/>`,
  disabledOptions: `<zen-combobox
  [options]="[
    { value: 'free', label: 'Free' },
    { value: 'pro',  label: 'Pro' },
    { value: 'team', label: 'Team (waitlist)', disabled: true },
  ]"
/>`,
  rich: `<ng-template #person let-o>
  <div class="zen-flex zen-flex-col">
    <span class="zen-font-medium">{{ o.label }}</span>
    <span class="zen-text-xs zen-text-zen-muted-fg">{{ o.role }}</span>
  </div>
</ng-template>

<zen-combobox
  [options]="people.map((p) => ({
    value: p.id,
    label: p.name,                    // still what search matches
    content: person,                  // a template, given the option
  }))"
/>`,
  disabled: `<zen-combobox [options]="…" disabled />`,
  invalid: `<zen-combobox [options]="customers" placeholder="Customer" invalid />`,
};

/** Combobox demo — the same sections and examples as React's demos/combobox.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Combobox, CodeExample],
  template: `
    <div class="demo-page">
      <h1>Combobox + Async select</h1>
      <p class="lede">
        Searchable single-select: a search box with cmdk's fuzzy filtering and keyboard, inside a
        <code>Popover</code>. Sync (in-memory) and async (server-driven with debounce + abort) modes share one
        component — pass <code>options</code> or <code>onSearch</code>.
      </p>

      <section class="demo-section">
        <h2>0. Creatable</h2>
        <zen-code-example
          title="Offer the typed text when it matches nothing"
          description="Type a tag that does not exist — 'design', say — and the list offers to create it instead of saying 'No results'. Adding the option is always yours: the component cannot know where your list lives or what a new value should be. RETURN the new option and it is selected for you; return nothing and the value is left alone. Typing an existing label offers nothing, because it already exists."
          [code]="code.creatable"
        >
          <div style="display: flex; flex-direction: column; gap: 10px">
            <zen-combobox
              [options]="tags()"
              [(value)]="tag"
              creatable
              [onCreate]="addTag"
              placeholder="Pick or create a tag"
              searchPlaceholder="Type a tag…"
            />
            <p class="zen-m-0 zen-text-xs zen-text-zen-muted-fg">
              tags → <code>{{ tagLabels() }}</code>
            </p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>1. Basic — in-memory options</h2>
        <zen-code-example title="Static list, fuzzy-filtered as you type" [code]="code.basic">
          <zen-combobox
            [options]="frameworks"
            [(value)]="pickedSync"
            placeholder="Pick a framework"
            searchPlaceholder="Search frameworks…"
          />
          <span style="margin-left: 12px; font-size: 0.8125rem; color: var(--zen-color-muted-fg)">
            value: {{ pickedSync() || "(none)" }}
          </span>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. With keywords — extra fuzzy-match terms</h2>
        <zen-code-example
          title="Per-option keywords boost the filter"
          description='Type "vercel" or "router" — the filter matches via the keywords array even though the label doesn&#39;t contain those words.'
          [code]="code.keywords"
        >
          <zen-combobox [options]="frameworks" placeholder="Search by alias" searchPlaceholder="Try 'vercel' or 'router'…" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. 500-option list — cmdk filters fast</h2>
        <zen-code-example
          title="cmdk handles a few hundred items without virtualization"
          description="For ≥ 5,000 items you'd combine Combobox with VirtualizedItems on the result list."
          [code]="code.large"
        >
          <zen-combobox [options]="names" [(value)]="pickedLarge" placeholder="Pick a contact" [width]="280" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Async — server-driven search</h2>
        <zen-code-example
          title="Pass onSearch instead of options"
          description="Debounced, stale-request-aborted, with loading + empty states. Try typing slowly to see the loader."
          [code]="code.async"
        >
          <zen-combobox
            [(value)]="pickedAsync"
            [onSearch]="fakeSearch"
            placeholder="Search the server"
            searchPlaceholder="Type to query…"
            [width]="280"
            [debounceMs]="250"
          />
          <span style="margin-left: 12px; font-size: 0.8125rem; color: var(--zen-color-muted-fg)">
            value: {{ pickedAsync() || "(none)" }}
          </span>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Disabled options</h2>
        <zen-code-example title="Per-option disabled flag" [code]="code.disabledOptions">
          <zen-combobox [options]="plans" placeholder="Choose a plan" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Disabled trigger</h2>
        <zen-code-example
          title="Rich rows with \`content\`"
          description="\`label\` stays the string the filter matches and the trigger shows; \`content\` is only what the ROW looks like. Use it for a second line of metadata, an avatar, or a highlighted match."
          [code]="code.rich"
        >
          <ng-template #person let-o>
            <div class="zen-flex zen-flex-col">
              <span class="zen-font-medium">{{ o.label }}</span>
              <span class="zen-text-xs zen-text-zen-muted-fg">{{ meta[o.value] }}</span>
            </div>
          </ng-template>
          <zen-combobox placeholder="Assign a reviewer" [options]="people()" />
        </zen-code-example>

        <zen-code-example title="Whole combobox disabled" [code]="code.disabled">
          <zen-combobox [options]="frameworks" disabled placeholder="Locked" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>7. Invalid</h2>
        <zen-code-example
          title="invalid: a required field left empty"
          description="The field is marked aria-invalid and its border takes the error colour; the message itself is the form's to show."
          [code]="code.invalid"
        >
          <div data-testid="combobox-invalid">
            <zen-combobox [options]="customers" placeholder="Customer" searchPlaceholder="Customer" invalid />
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class ComboboxDemo {
  protected readonly code = CODE;
  protected readonly frameworks = FRAMEWORKS;
  protected readonly names = names();
  protected readonly plans: ComboboxOption[] = [
    { value: "free", label: "Free" },
    { value: "pro", label: "Pro" },
    { value: "team", label: "Team (waitlist)", disabled: true },
  ];
  protected readonly customers: ComboboxOption[] = [
    { value: "acme", label: "Acme Traders" },
    { value: "kaveri", label: "Kaveri Steel" },
  ];

  // The component never touches `options` — creating and selecting is the
  // caller's job, which is exactly what section 0 demonstrates.
  protected readonly tags = signal<ComboboxOption[]>([
    { value: "bug", label: "bug" },
    { value: "docs", label: "docs" },
  ]);
  protected readonly tag = signal("");
  protected readonly tagLabels = computed(() => this.tags().map((t) => t.label).join(", "));
  protected readonly addTag = (label: string): ComboboxOption => {
    const opt = { value: label.toLowerCase(), label };
    this.tags.update((prev) => [...prev, opt]);
    return opt;
  };

  protected readonly pickedSync = signal("");
  protected readonly pickedLarge = signal("");
  protected readonly pickedAsync = signal("");

  // Simulated remote search — returns results after a fake network delay.
  protected readonly fakeSearch = async (query: string): Promise<ComboboxOption[]> => {
    await new Promise((r) => setTimeout(r, 400 + Math.random() * 300));
    const q = query.trim().toLowerCase();
    // The default "starter" list.
    if (!q) return this.names.slice(0, 10);
    return this.names.filter((n) => n.label.toLowerCase().includes(q)).slice(0, 30);
  };

  private readonly person = viewChild<TemplateRef<{ $implicit: ComboboxOption }>>("person");
  protected readonly meta: Record<string, string> = Object.fromEntries(PEOPLE.map((p) => [p.id, `${p.role} · ${p.years} years`]));
  protected readonly people = computed((): ComboboxOption[] =>
    PEOPLE.map((p) => ({ value: p.id, label: p.name, content: this.person() })),
  );
}
