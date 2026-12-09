import { ChangeDetectionStrategy, Component } from "@angular/core";
import {
  MACHINE_STATES,
  isAvailabilityLoss,
  machineStateCategory,
  machineStateTone,
} from "@algorisys/zen-ui-core/machine-state";
import { StatePill } from "../components/state-pill/state-pill";
import { CodeExample } from "./demo-helpers";

const ROW = { display: "flex", "flex-wrap": "wrap", gap: "8px", "align-items": "center" };

const CODE = {
  every: `<zen-state-pill state="running" />
<zen-state-pill state="stopped" />
<zen-state-pill state="unknown" />   <!-- "No data" -->`,
  sizes: `<zen-state-pill state="running" size="sm" />
<zen-state-pill state="running" />`,
  why: `<zen-state-pill state="stopped">Jam at infeed</zen-state-pill>
<zen-state-pill state="maintenance">PM — spindle bearings</zen-state-pill>`,
  tone: `<zen-state-pill tone="planned">Held</zen-state-pill>
<zen-state-pill tone="down">Suspended</zen-state-pill>
<zen-state-pill tone="running">Execute</zen-state-pill>`,
  colours: `:root {
  --zen-state-planned: #6250d6;
  --zen-state-planned-soft: #eeebfb;
  --zen-state-planned-soft-fg: #4a3ba8;
}`,
  counts: `import { machineStateCategory, isAvailabilityLoss } from "@algorisys/zen-ui-angular";

machineStateCategory("setup");   // "changeover"
isAvailabilityLoss("setup");     // true
isAvailabilityLoss("cleaning");  // false — a planned stop`,
};

/** StatePill demo — the same sections and examples as React's demos/state-pill.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StatePill, CodeExample],
  template: `
    <div class="demo-page">
      <h1>StatePill</h1>
      <p class="lede">
        A machine's state as a labelled pill. The states come from one shared vocabulary in core, which also says how
        OEE counts each one, so a board and an OEE report cannot disagree about what a colour means. The label is always
        drawn: colour alone must not carry the state.
      </p>

      <section class="demo-section">
        <h2>1. Every state</h2>
        <zen-code-example
          title="state gives the colour and the label"
          description="Stopped, fault and waiting share the down tone: a starved machine is quiet, and quiet reads as fine, but it is lost time. unknown is an outline with no fill, because nothing has been heard from the machine."
          [code]="code.every"
          [previewStyle]="row"
        >
          @for (s of states; track s) {
            <zen-state-pill [state]="s" />
          }
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Sizes</h2>
        <zen-code-example title="size sm for table cells and dense boards, md by default" [code]="code.sizes" [previewStyle]="row">
          <zen-state-pill state="running" size="sm" />
          <zen-state-pill state="setup" size="sm" />
          <zen-state-pill state="fault" size="sm" />
          <zen-state-pill state="running" />
          <zen-state-pill state="setup" />
          <zen-state-pill state="fault" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Saying why</h2>
        <zen-code-example title="children replace the label; the colour still comes from state" [code]="code.why" [previewStyle]="row">
          <zen-state-pill state="stopped">Jam at infeed</zen-state-pill>
          <zen-state-pill state="maintenance">PM — spindle bearings</zen-state-pill>
          <zen-state-pill state="setup">Changeover to SKU 4471</zen-state-pill>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. A vocabulary that is not ours</h2>
        <zen-code-example
          title="tone + a label, for PackML or a plant's own states"
          description="Nothing has to be squeezed into the nine states. Pass a tone and the label you use."
          [code]="code.tone"
          [previewStyle]="row"
        >
          <zen-state-pill tone="running">Execute</zen-state-pill>
          <zen-state-pill tone="planned">Held</zen-state-pill>
          <zen-state-pill tone="down">Suspended</zen-state-pill>
          <zen-state-pill tone="down">Aborted</zen-state-pill>
          <zen-state-pill tone="idle">Idle</zen-state-pill>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. A plant's own colours</h2>
        <zen-code-example
          title="override a tone's tokens; form errors keep theirs"
          description="Each tone is a --zen-state-* token family that aliases a semantic colour by default. Here planned stops are violet, as some andon standards draw them."
          [code]="code.colours"
          [previewStyle]="violet"
        >
          <zen-state-pill state="cleaning" />
          <zen-state-pill state="maintenance" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. How each state counts</h2>
        <zen-code-example
          title="machineStateTone, machineStateCategory, isAvailabilityLoss"
          description="The same table drives every shop-floor component, and it is exported, so an OEE calculation in your app can read it rather than keep its own copy."
          [code]="code.counts"
        >
          <table class="zen-w-full zen-text-sm">
            <thead>
              <tr class="zen-text-left zen-text-zen-muted-fg">
                <th class="zen-py-1 zen-pr-4 zen-font-medium">State</th>
                <th class="zen-py-1 zen-pr-4 zen-font-medium">Tone</th>
                <th class="zen-py-1 zen-pr-4 zen-font-medium">OEE category</th>
                <th class="zen-py-1 zen-font-medium">Availability loss</th>
              </tr>
            </thead>
            <tbody>
              @for (r of rows; track r.state) {
                <tr class="zen-border-t zen-border-zen-border">
                  <td class="zen-py-1.5 zen-pr-4"><zen-state-pill [state]="r.state" size="sm" /></td>
                  <td class="zen-py-1.5 zen-pr-4 zen-font-mono zen-text-xs">{{ r.tone }}</td>
                  <td class="zen-py-1.5 zen-pr-4 zen-font-mono zen-text-xs">{{ r.category }}</td>
                  <td class="zen-py-1.5">{{ r.loss ? "Yes" : "No" }}</td>
                </tr>
              }
            </tbody>
          </table>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class StatePillDemo {
  protected readonly code = CODE;
  protected readonly row = ROW;
  protected readonly violet = {
    ...ROW,
    "--zen-state-planned": "#6250d6",
    "--zen-state-planned-soft": "#eeebfb",
    "--zen-state-planned-soft-fg": "#4a3ba8",
  };
  protected readonly states = MACHINE_STATES;
  protected readonly rows = MACHINE_STATES.map((state) => ({
    state,
    tone: machineStateTone(state),
    category: machineStateCategory(state),
    loss: isAvailabilityLoss(state),
  }));
}
