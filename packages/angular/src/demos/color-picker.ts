import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { ColorPicker } from "../components/color-picker/color-picker";
import { ColorPalette } from "../components/color-picker/color-palette";
import { CodeExample } from "./demo-helpers";

const BRAND = [
  { value: "#1e3a8a", label: "Navy" },
  { value: "#3b82f6", label: "Ocean" },
  { value: "#facc15", label: "Sun" },
  { value: "#22c55e", label: "Moss" },
  { value: "#ef4444", label: "Signal" },
];

const CODE = {
  picker: `brand = signal("#3b82f6");

<zen-color-picker [(value)]="brand" />`,
  brand: `BRAND = [
  { value: "#1e3a8a", label: "Navy" },
  { value: "#3b82f6", label: "Ocean" },
  …
];

<zen-color-picker [colors]="BRAND" [allowCustom]="false" [(value)]="c" />`,
  palette: `<zen-color-palette
  [colors]="BRAND"
  [(value)]="colour"
  label="Accent colour"
/>`,
  naming: `<!-- announced as "#3b82f6" -->
<zen-color-palette [colors]="['#3b82f6', '#ef4444']" />

<!-- announced as "Ocean" -->
<zen-color-palette [colors]="[{ value: '#3b82f6', label: 'Ocean' }]" />`,
};

/**
 * ColorPicker demo — the same sections and examples as React's
 * demos/color-picker.tsx. React's `value` + `onValueChange` pair is `[(value)]`.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ColorPicker, ColorPalette, CodeExample],
  styles: `
    .col {
      display: flex;
      flex-direction: column;
      gap: 10px;
      align-items: flex-start;
    }
  `,
  template: `
    <div class="demo-page">
      <h1>ColorPicker</h1>
      <p class="lede">
        A swatch that opens a palette, a hex field and the platform's own picker. The colour maths lives in
        <code>&#64;algorisys/zen-ui-core/color</code>, shared by every binding, so they cannot disagree about what a
        colour is. Hex in, hex out — normalised, so <code>#FFF</code> and <code>#ffffff</code> are one colour rather than
        two.
      </p>

      <section class="demo-section">
        <h2>1. The picker</h2>
        <zen-code-example
          title="A palette, a hex field, and the OS picker"
          description="The gradient area is the platform's own <input type='color'>, not a hand-rolled canvas. That is deliberate: the native one is keyboard-accessible, screen-reader-labelled, eyedropper-equipped and localised everywhere, for free and with no dependency. A canvas would be a worse reimplementation of all of it."
          [code]="code.picker"
        >
          <div class="col">
            <zen-color-picker [(value)]="brand" />
            <p class="zen-m-0 zen-text-xs zen-text-zen-muted-fg">value → <code>{{ brand() }}</code></p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. A brand palette, and nothing else</h2>
        <zen-code-example
          title='[allowCustom]="false" — when off-brand is not an option'
          description="Pass your own colours and drop the custom field. The picker then cannot produce a colour outside the palette, which is the point: a brand picker that lets someone type #ff00ff is not a brand picker."
          [code]="code.brand"
        >
          <div class="col">
            <zen-color-picker [colors]="brandColors" [allowCustom]="false" [(value)]="themed" placeholder="Pick a brand colour" />
            <p class="zen-m-0 zen-text-xs zen-text-zen-muted-fg">
              value → <code>{{ themed() }}</code> — starts off-palette, and the picker cannot get back there
            </p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. The palette on its own</h2>
        <zen-code-example
          title="ColorPalette — a radiogroup that happens to be coloured"
          description="'Pick one of these' is the same question whatever the options look like, so it gets the same contract as Rating and Likert: arrows move, Home/End jump, one tab stop for the group. The tick is black or white depending on the swatch — a fixed colour disappears at one end of every palette. Try arrowing through it."
          [code]="code.palette"
        >
          <div class="col">
            <zen-color-palette [colors]="brandColors" [(value)]="swatch" label="Accent colour" size="lg" />
            <p class="zen-m-0 zen-text-xs zen-text-zen-muted-fg">value → <code>{{ swatch() }}</code></p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Naming the colours</h2>
        <zen-code-example
          title="A hex is not an accessible name"
          description="Bare hex strings are accepted, and each is announced as its hex — '#3b82f6' tells a listener nothing. Pass a label and the swatch has a name. The two forms can be mixed, because a design system should not force ceremony on a throwaway palette."
          [code]="code.naming"
        >
          <div class="col">
            <zen-color-palette [colors]="['#3b82f6', '#ef4444', '#22c55e']" label="Unnamed" />
            <zen-color-palette [colors]="brandColors" label="Named" />
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class ColorPickerDemo {
  protected readonly code = CODE;
  protected readonly brandColors = BRAND;
  protected readonly brand = signal("#3b82f6");
  protected readonly swatch = signal("#22c55e");
  protected readonly themed = signal("#7c3aed");
}
