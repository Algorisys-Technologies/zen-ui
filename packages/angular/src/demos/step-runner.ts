import { ChangeDetectionStrategy, Component, computed, signal } from "@angular/core";
import type { StepRecord } from "@algorisys/zen-ui-core/step-runner";
import type { ReasonCode } from "@algorisys/zen-ui-core/reason-codes";
import { StepRunner, type StepRunnerStep } from "../components/step-runner/step-runner";
import { ReasonCodePicker } from "../components/reason-code-picker/reason-code-picker";
import { Button } from "../components/button/button";
import { CodeExample } from "./demo-helpers";

const steps: StepRunnerStep[] = [
  { id: "load", title: "Load the blank", instructions: "Seat the blank against both locating pins, burr side down." },
  {
    id: "guards",
    title: "Check the guards",
    instructions: "Confirm each before cycling the press.",
    checklist: [
      { id: "curtain", label: "Light curtain stops the ram when broken" },
      { id: "door", label: "Rear door interlock closed" },
      { id: "twohand", label: "Two-hand control responds" },
    ],
  },
  {
    id: "first-off",
    title: "First-off measurement",
    instructions: "Measure the bore of the first part with the plug gauge's digital twin.",
    measure: { label: "Bore diameter", unit: "mm", spec: { nominal: 10, lower: 9.9, upper: 10.1, warnLower: 9.95, warnUpper: 10.05 } },
  },
  { id: "deburr", title: "Deburr edges", optional: true, instructions: "Only for the export variant." },
  { id: "unload", title: "Unload and stack", instructions: "Stack ten to a tray, label side up." },
];

const issueReasons: ReasonCode[] = [
  { id: "m07", code: "M07", label: "Tool breakage", category: "Mechanical" },
  { id: "m03", code: "M03", label: "Jam at infeed", category: "Mechanical" },
  { id: "q03", code: "Q03", label: "Dimension out of tolerance", category: "Quality" },
  { id: "s01", code: "S01", label: "No blanks", category: "Supply" },
];

const CODE = {
  press: `<zen-step-runner
  [steps]="steps"
  [(records)]="records"           // persist, so a run survives a reload
  (reportIssue)="openIssue($event)"
  (complete)="closeOperation($event)"
/>`,
};

type Records = Record<string, StepRecord | undefined>;

/** StepRunner demo — the same sections and examples as React's demos/step-runner.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StepRunner, ReasonCodePicker, Button, CodeExample],
  template: `
    <div class="demo-page">
      <h1>StepRunner</h1>
      <p class="lede">
        An operator's work instructions, one step at a time. Order is enforced, checklists must be ticked, measurements
        must be in tolerance — and when a step cannot complete yet, the reason is written under the button rather than
        left to a greyed-out control.
      </p>

      <section class="demo-section">
        <h2>1. A press set-up</h2>
        <zen-code-example title="steps, records, and what happens on an issue" [code]="code.press">
          <p description>
            Later steps are locked. The guard check needs every box; the first-off reading must be within 9.90–10.10 mm
            — enter <code>10.3</code> and completing is blocked, with the reason. Report an issue and pick a reason
            below; the step stays marked until it is completed. Done steps can be opened again to review.
          </p>
          <div class="zen-flex zen-w-full zen-flex-col zen-gap-6">
            <zen-step-runner [steps]="steps" [(records)]="records" (reportIssue)="onIssue($event)" (complete)="finished.set(true)" />
            @if (issueStep()) {
              <div class="zen-flex zen-flex-col zen-gap-3 zen-rounded-zen-md zen-border zen-border-solid zen-border-zen-border zen-p-4">
                <zen-reason-code-picker [label]="issueLabel()" [reasons]="issueReasons" [(value)]="issueReason" />
                @if (issueReason()) {
                  <p class="zen-m-0 zen-text-sm" role="status">Issue raised: {{ issueReasonLabel() }}. The supervisor is notified.</p>
                }
              </div>
            }
            <div class="zen-flex zen-flex-wrap zen-items-center zen-gap-3">
              <button zenButton variant="outline" (click)="reset()">Start again</button>
              @if (finished()) {
                <span class="zen-text-sm" role="status">onComplete fired.</span>
              }
            </div>
            <details class="zen-text-sm">
              <summary class="zen-cursor-pointer">Recorded so far</summary>
              <ul class="zen-m-0 zen-mt-2 zen-ps-5 zen-tabular-nums">
                @for (line of recorded(); track line) {
                  <li>{{ line }}</li>
                }
              </ul>
            </details>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class StepRunnerDemo {
  protected readonly code = CODE;
  protected readonly steps = steps;
  protected readonly issueReasons = issueReasons;
  protected readonly records = signal<Records | undefined>({});
  protected readonly issueStep = signal<string | undefined>(undefined);
  protected readonly issueReason = signal<string | null>(null);
  protected readonly finished = signal(false);
  protected readonly issueLabel = computed(() => `What is wrong at "${steps.find((s) => s.id === this.issueStep())?.title}"?`);
  protected readonly issueReasonLabel = computed(() => issueReasons.find((r) => r.id === this.issueReason())?.label);
  protected readonly recorded = computed(() =>
    Object.entries(this.records() ?? {}).map(
      ([id, r]) =>
        `${id}: ${r?.status}${r?.value != null ? ` · ${r.value}` : ""}${r?.checked?.length ? ` · ${r.checked.length} checked` : ""}`,
    ),
  );
  protected onIssue(s: StepRunnerStep): void {
    this.issueStep.set(s.id);
    this.issueReason.set(null);
  }
  protected reset(): void {
    this.records.set({});
    this.issueStep.set(undefined);
    this.issueReason.set(null);
    this.finished.set(false);
  }
}
