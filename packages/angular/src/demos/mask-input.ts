import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { MaskInput } from "../components/mask-input/mask-input";
import { Badge } from "../components/badge/badge";
import { CodeExample } from "./demo-helpers";

type Detail = { masked: string; raw: string; complete: boolean };
const EMPTY: Detail = { masked: "", raw: "", complete: false };

const PHONE_MASK = String.raw`+\9\1 99999 99999`;

const CODE = {
  values: `<input
  zenMaskInput
  mask="aa-9999"
  (maskChange)="plate.set($event)"
/>

// typing "ab1234"  ->  masked "ab-1234"   raw "ab1234"   complete true
// [(value)] / (valueChange) carry the masked string`,
  rejects: `<input zenMaskInput mask="aa-9999" />   <!-- "ab-12", never "12-ab" -->`,
  escape: String.raw`<!-- wrong: 11 slots, the +91 is editable -->
<input zenMaskInput mask="+91 99999 99999" />

<!-- right: 10 slots, +91 is furniture -->
<input zenMaskInput mask="+\9\1 99999 99999" />`,
  rules: `<input
  zenMaskInput
  mask="AAA-999"
  [rules]="{ A: /[A-Z]/ }"
  placeholderChar="•"
/>`,
  paste: `<input zenMaskInput mask="99999 999999" />
<!-- paste "(020) 7946 0018"  ->  "02079 460018" -->`,
};

/** MaskInput demo — the same sections and examples as React's demos/mask-input.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MaskInput, Badge, CodeExample],
  template: `
    <div class="demo-page">
      <h1>MaskInput</h1>
      <p class="lede">
        One input, a fixed template, and characters that can only land where they are allowed. <code>9</code> is a
        digit, <code>a</code> a letter, <code>*</code> either; everything else is a literal the user never types and
        never deletes. The engine lives in <code>&#64;algorisys/zen-ui-core/mask</code>, shared by every binding, so they
        cannot disagree about what a mask means.
      </p>

      <section class="demo-section">
        <h2>1. A mask and its two values</h2>
        <zen-code-example
          title="value is the masked string; (maskChange) gives you both"
          description="The literals appear as you reach them — type 12 and the dash arrives on its own. value is what the field shows and what a native form would submit; raw is the same characters without the furniture. Store whichever you need, it is one destructure away."
          [code]="code.values"
        >
          <div [style]="field">
            <input zenMaskInput mask="aa-9999" (maskChange)="plate.set($event)" />
            <p class="zen-m-0 zen-text-xs zen-text-zen-muted-fg">
              masked → <code>{{ plate().masked || "—" }}</code> · raw → <code>{{ plate().raw || "—" }}</code> ·
              @if (plate().complete) {
                <zen-badge variant="soft" color="success">complete</zen-badge>
              } @else {
                <zen-badge variant="soft" color="neutral">incomplete</zen-badge>
              }
            </p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. The mask rejects, it does not complain</h2>
        <zen-code-example
          title="A character that cannot go there never lands"
          description="Try typing letters into the digits, or digits into the letters. Nothing is rejected with an error, because nothing invalid is ever entered — the wrong character simply does not appear. That is the difference between a mask and validation: validation tells you afterwards."
          [code]="code.rejects"
        >
          <div [style]="field">
            <input zenMaskInput mask="aa-9999" defaultValue="ab-12" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Escaping a literal</h2>
        <zen-code-example
          title="A backslash makes the next character a literal"
          description="A dialling code is the trap this exists for: in '+91 99999 99999' the 9 of +91 IS a rule symbol, so the mask silently holds one more digit than you meant. Escape it and +91 becomes furniture — try it: you cannot delete the prefix."
          [code]="code.escape"
        >
          <div [style]="field">
            <input zenMaskInput [mask]="phoneMask" (maskChange)="phone.set($event)" />
            <p class="zen-m-0 zen-text-xs zen-text-zen-muted-fg">
              masked → <code>{{ phone().masked || "—" }}</code> · raw → <code>{{ phone().raw || "—" }}</code>
            </p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Your own symbols</h2>
        <zen-code-example
          title="rules merges with the defaults; it does not replace them"
          description="Define A as an uppercase letter and 9 still means a digit. Overriding one symbol must not silently drop the other two."
          [code]="code.rules"
        >
          <div [style]="field">
            <input zenMaskInput mask="AAA-999" [rules]="serialRules" placeholderChar="•" [(value)]="serial" />
            <p class="zen-m-0 zen-text-xs zen-text-zen-muted-fg">
              lowercase is refused; try <code>ABC123</code> → <code>{{ serial() || "—" }}</code>
            </p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Paste</h2>
        <zen-code-example
          title="Paste is the reason the mask forgives"
          description="Paste '(020) 7946 0018' into a 10-digit mask and the digits are found; the brackets and spaces are skipped rather than eating slots. Paste is the case a mask has to survive, because nobody types a phone number they were sent."
          [code]="code.paste"
        >
          <div [style]="field">
            <input zenMaskInput mask="99999 999999" defaultValue="(020) 7946 0018" />
            <p class="zen-m-0 zen-text-xs zen-text-zen-muted-fg">seeded with the messy string above — the engine kept the digits</p>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class MaskInputDemo {
  protected readonly code = CODE;
  protected readonly field = "display: flex; flex-direction: column; gap: 8px; max-width: 320px";
  protected readonly phoneMask = PHONE_MASK;
  protected readonly serialRules = { A: /[A-Z]/ };
  protected readonly plate = signal<Detail>(EMPTY);
  protected readonly phone = signal<Detail>(EMPTY);
  protected readonly serial = signal("");
}
