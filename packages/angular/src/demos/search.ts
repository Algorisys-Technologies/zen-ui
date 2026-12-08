import { ChangeDetectionStrategy, Component, computed, signal } from "@angular/core";
import { Search } from "../components/search/search";
import { CodeExample } from "./demo-helpers";

const FRUITS = ["Apple", "Apricot", "Banana", "Blueberry", "Cherry", "Grape", "Lemon", "Mango", "Orange", "Peach"];

const CODE = {
  basic: `<zen-search placeholder="Search components" />`,
  controlled: `q = signal("");
<zen-search [(value)]="q" placeholder="Filter fruit…" />`,
  sizes: `<zen-search size="sm" placeholder="Small" />
<zen-search size="md" placeholder="Medium (default)" />
<zen-search size="lg" placeholder="Large" />`,
  disabled: `<zen-search disabled defaultValue="Read only" />`,
};

/** Search demo — the same sections and examples as React's demos/search.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Search, CodeExample],
  template: `
    <div class="demo-page">
      <h1>Search</h1>
      <p class="lede">
        A search field as one component instead of a pattern reinvented per screen. Magnifier, a
        <code>type="search"</code> input (so the platform gives it <code>role="searchbox"</code>), and a keyboard-reachable
        clear button that shows only when there is text. zen-ui inlined this affordance seven times — ShellBar, ValueHelp,
        SelectDialog, DataTable, the select list, Combobox and MultiCombobox — before it was extracted here.
      </p>

      <section class="demo-section">
        <h2>1. Basic</h2>
        <zen-code-example title="Uncontrolled" [code]="code.basic">
          <div style="width: 100%; max-width: 360px">
            <zen-search placeholder="Search components" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Controlled, with live filtering</h2>
        <zen-code-example title="[(value)] — or [formControl] / [formField]" [code]="code.controlled">
          <div style="width: 100%; max-width: 360px">
            <zen-search [(value)]="q" placeholder="Filter fruit…" />
            <ul style="margin-top: 12px; display: grid; gap: 4px; font-size: 0.8125rem">
              @for (m of matches(); track m) {
                <li>{{ m }}</li>
              } @empty {
                <li style="color: var(--zen-color-muted-fg)">No matches for “{{ q() }}”.</li>
              }
            </ul>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Sizes</h2>
        <zen-code-example title="sm / md / lg" [code]="code.sizes">
          <div style="display: grid; gap: 10px; width: 100%; max-width: 360px">
            <zen-search size="sm" placeholder="Small" />
            <zen-search size="md" placeholder="Medium (default)" />
            <zen-search size="lg" placeholder="Large" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Disabled</h2>
        <zen-code-example title="disabled" [code]="code.disabled">
          <div style="width: 100%; max-width: 360px">
            <zen-search disabled defaultValue="Read only" />
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class SearchDemo {
  protected readonly code = CODE;
  protected readonly q = signal("");
  protected readonly matches = computed(() => FRUITS.filter((f) => f.toLowerCase().includes(this.q().toLowerCase())));
}
