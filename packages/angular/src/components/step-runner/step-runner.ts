import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  TemplateRef,
  booleanAttribute,
  computed,
  input,
  linkedSignal,
  model,
  output,
  signal,
  untracked,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { cn } from "@algorisys/zen-ui-core/cn";
import {
  canCompleteStep,
  stepRunnerState,
  type StepDef,
  type StepRecord,
  type StepRunStatus,
} from "@algorisys/zen-ui-core/step-runner";
import type { MessageKey } from "@algorisys/zen-ui-core/messages";
import { injectLocale } from "../locale/locale";
import { Button } from "../button/button";
import { Icon } from "../icon/icon";
import { MeasurementInput } from "../measurement-input/measurement-input";
import { seedModel } from "../../lib/seed-model";
import { uniqueId } from "../../lib/id";

/**
 * StepRunner — the Angular port of React's operator work instructions, one
 * step at a time.
 *
 *   <zen-step-runner
 *     [steps]="routingSteps"
 *     [(records)]="records"                 // persist: a run survives a reload
 *     (reportIssue)="openIssueDialog($event)"
 *     (complete)="closeBatch($event)"
 *   />
 *
 * Sequential by default: later steps are locked until the current one is
 * done. A step can carry a checklist (every item ticked before it completes)
 * and a measurement (entered, and in tolerance unless
 * `allowFailedMeasurement`). When completing is blocked the reason is written
 * under the button. The state machine is core's `stepRunnerState()` /
 * `canCompleteStep()`.
 *
 * React's `onStepComplete(step, record)` is `(stepComplete)` emitting
 * `{ step, record }`. A step's `instructions` (a ReactNode in React) is a
 * string or a `TemplateRef`.
 */

export type StepRunnerStep = StepDef & {
  /** What to do, shown under the title: text, or an `<ng-template>`. */
  instructions?: string | TemplateRef<unknown>;
};

type Records = Record<string, StepRecord | undefined>;
type Draft = { checked: string[]; value: number | null };

const STATUS_KEY: Record<StepRunStatus, MessageKey> = {
  done: "stepRunner.status.done",
  skipped: "stepRunner.status.skipped",
  issue: "stepRunner.status.issue",
  current: "stepRunner.status.current",
  locked: "stepRunner.status.locked",
  open: "stepRunner.status.open",
};

const BLOCK_KEY = {
  checklist: "stepRunner.blockedChecklist",
  "measurement-missing": "stepRunner.blockedMeasurementMissing",
  "measurement-fail": "stepRunner.blockedMeasurementFail",
} as const satisfies Record<string, MessageKey>;

const draftOf = (drafts: Record<string, Draft>, records: Records, id: string): Draft =>
  drafts[id] ?? { checked: records[id]?.checked ?? [], value: records[id]?.value ?? null };

const dotClass = (status: StepRunStatus) =>
  cn(
    "zen-flex zen-h-8 zen-w-8 zen-shrink-0 zen-items-center zen-justify-center zen-rounded-zen-full zen-border-2 zen-border-solid zen-text-sm zen-font-semibold",
    status === "done" && "zen-border-zen-success zen-bg-zen-success zen-text-zen-success-fg",
    status === "skipped" && "zen-border-zen-border zen-bg-zen-muted zen-text-zen-muted-fg",
    status === "issue" && "zen-border-zen-error zen-bg-zen-error-soft zen-text-zen-error-soft-fg",
    status === "current" && "zen-border-zen-primary zen-bg-zen-primary zen-text-zen-primary-fg",
    (status === "locked" || status === "open") && "zen-border-zen-border zen-bg-zen-background zen-text-zen-muted-fg",
  );

const RAIL_BUTTON =
  "zen-flex zen-min-h-12 zen-w-full zen-items-center zen-gap-3 zen-rounded-zen-md zen-border-0 zen-bg-transparent zen-px-2 zen-py-1.5 zen-text-start zen-cursor-pointer hover:zen-bg-zen-muted disabled:zen-cursor-not-allowed disabled:hover:zen-bg-transparent focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring";

const CHECK_ROW =
  "zen-flex zen-min-h-12 zen-w-full zen-items-center zen-gap-3 zen-rounded-zen-md zen-border-2 zen-border-solid zen-px-3 zen-text-start zen-text-base zen-cursor-pointer focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-offset-2 disabled:zen-cursor-default";

@Component({
  selector: "zen-step-runner",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, Button, Icon, MeasurementInput],
  host: { "[class]": "classes()", "[attr.label]": "null" },
  template: `
    <nav [attr.aria-label]="label() ?? locale.t('stepRunner.steps')">
      <ol class="zen-m-0 zen-flex zen-list-none zen-flex-col zen-gap-1 zen-p-0">
        @for (item of rail(); track item.id) {
          <li>
            <button
              type="button"
              [disabled]="item.status === 'locked'"
              [attr.aria-current]="item.current ? 'step' : null"
              [attr.aria-pressed]="item.shown"
              [class]="item.classes"
              (click)="pickStep(item.id)"
            >
              <span aria-hidden="true" [class]="item.dot">
                @if (item.status === "done") {
                  <svg zenIcon name="check" [size]="16"></svg>
                } @else if (item.status === "issue") {
                  <svg zenIcon name="warn" [size]="16"></svg>
                } @else {
                  <ng-container>{{ item.n }}</ng-container>
                }
              </span>
              <span class="zen-flex zen-min-w-0 zen-flex-col">
                <span [class]="item.titleClass">{{ item.title }}</span>
                <span class="zen-text-xs zen-text-zen-muted-fg">{{ item.statusText }}</span>
              </span>
            </button>
          </li>
        }
      </ol>
    </nav>

    <section class="zen-flex zen-min-w-0 zen-flex-col zen-gap-4">
      <span class="zen-sr-only" aria-live="polite">{{ announced() }}</span>
      @if (shown(); as s) {
        <div class="zen-flex zen-flex-col zen-gap-1">
          <span class="zen-text-sm zen-text-zen-muted-fg"
            >{{ locale.t("stepRunner.stepOf", { n: shownIndex() + 1, total: state().total }) }} · {{ statusText(shownStatus()) }}</span
          >
          <h3 class="zen-m-0 zen-text-2xl zen-font-semibold zen-text-zen-foreground">{{ s.title }}</h3>
        </div>

        @if (shownStatus() === "issue") {
          <p
            class="zen-m-0 zen-rounded-zen-md zen-border zen-border-solid zen-border-zen-error zen-bg-zen-error-soft zen-px-4 zen-py-3 zen-text-sm zen-font-medium zen-text-zen-error-soft-fg"
          >{{ locale.t("stepRunner.issueReported") }}</p>
        }

        @if (s.instructions) {
          <div class="zen-text-base zen-leading-relaxed zen-text-zen-foreground">
            @if (templateOf(s.instructions); as tpl) {
              <ng-container *ngTemplateOutlet="tpl" />
            } @else {
              <ng-container>{{ s.instructions }}</ng-container>
            }
          </div>
        }

        @if (s.checklist?.length) {
          <ul class="zen-m-0 zen-flex zen-list-none zen-flex-col zen-gap-2 zen-p-0">
            @for (c of checklist(); track c.id) {
              <li>
                <button
                  type="button"
                  role="checkbox"
                  [attr.aria-checked]="c.on"
                  [disabled]="!editable()"
                  [class]="c.classes"
                  (click)="toggle(s.id, c.id, c.on)"
                >
                  <span aria-hidden="true" [class]="c.box">
                    @if (c.on) {
                      <svg zenIcon name="check" [size]="16"></svg>
                    }
                  </span>{{ c.label }}</button>
              </li>
            }
          </ul>
        }

        @if (s.measure; as m) {
          <!-- One field per step (React keys it by step), so text that is not a
               number yet cannot follow the operator to the next step's reading. -->
          @for (id of [s.id]; track id) {
            <zen-measurement-input
              [label]="m.label ?? s.title"
              [unit]="m.unit"
              [spec]="m.spec"
              [disabled]="!editable()"
              [value]="draft(s.id).value"
              (valueChange)="patchDraft(s.id, { value: $event })"
            />
          }
        }

        @if (editable()) {
          <div class="zen-flex zen-flex-col zen-gap-2">
            <div class="zen-flex zen-flex-wrap zen-gap-3">
              <button zenButton size="xl" [disabled]="!check().ok" [attr.aria-describedby]="whyId" (click)="completeStep()">{{ locale.t("stepRunner.complete") }}</button>
              @if (s.optional) {
                <button zenButton size="xl" variant="outline" (click)="skip()">{{ locale.t("stepRunner.skip") }}</button>
              }
              <button zenButton size="xl" variant="outline" color="error" (click)="report()">{{ locale.t("stepRunner.reportIssue") }}</button>
            </div>
            <p [id]="whyId" class="zen-m-0 zen-min-h-5 zen-text-sm zen-text-zen-muted-fg">{{ why() }}</p>
          </div>
        } @else if (state().current && state().current !== s.id) {
          <button zenButton class="zen-self-start" variant="outline" size="xl" (click)="picked.set(undefined)">{{ locale.t("stepRunner.goToCurrent") }}</button>
        }
      } @else {
        <p class="zen-m-0 zen-flex zen-items-center zen-gap-2 zen-text-lg zen-font-semibold zen-text-zen-success-soft-fg">
          <svg zenIcon name="check-circle" [size]="24"></svg>{{ locale.t("stepRunner.allDone", { total: state().total }) }}
        </p>
      }
    </section>
  `,
})
export class StepRunner implements OnInit {
  readonly steps = input.required<StepRunnerStep[]>();
  /** `[(records)]` two-way; React's `records` / `onRecordsChange`. */
  readonly records = model<Records | undefined>(undefined);
  readonly defaultRecords = input<Records>();
  /** Allow steps out of order. Default false: later steps are locked. */
  readonly sequential = input<boolean | undefined, unknown>(undefined, {
    transform: (v: unknown) => (v === undefined ? undefined : booleanAttribute(v)),
  });
  /** Let a step complete with an out-of-tolerance reading. Default false. */
  readonly allowFailedMeasurement = input(false, { transform: booleanAttribute });
  /** Names the list of steps. Defaults to "Steps". */
  readonly label = input<string>();
  readonly userClass = input<string>("", { alias: "class" });
  /** React's `onStepComplete(step, record)`. */
  readonly stepComplete = output<{ step: StepRunnerStep; record: StepRecord }>();
  readonly reportIssue = output<StepRunnerStep>();
  readonly complete = output<Records>();

  protected readonly locale = injectLocale();
  protected readonly whyId = uniqueId("step-runner-why");

  private readonly recs = computed<Records>(() => this.records() ?? {});
  private readonly isSequential = computed(() => this.sequential() ?? true);
  protected readonly state = computed(() => stepRunnerState(this.steps(), this.recs(), { sequential: this.isSequential() }));
  private statusOf(id: string): StepRunStatus {
    return this.state().items.find((x) => x.id === id)?.status ?? "locked";
  }
  protected statusText(s: StepRunStatus): string {
    return this.locale.t(STATUS_KEY[s]);
  }

  // Which step the panel shows: the one picked from the list, else the current.
  protected readonly picked = signal<string | undefined>(undefined);
  private readonly shownId = computed(() => this.picked() ?? this.state().current ?? undefined);
  protected readonly shown = computed(() => this.steps().find((s) => s.id === this.shownId()));
  protected readonly shownIndex = computed(() => this.steps().findIndex((s) => s.id === this.shownId()));
  protected readonly shownStatus = computed(() => this.statusOf(this.shownId() ?? ""));
  protected readonly editable = computed(() => {
    const s = this.shownStatus();
    return s === "current" || s === "issue" || s === "open";
  });

  // Work in progress on each step: ticks and the reading, before it is recorded.
  private readonly drafts = signal<Record<string, Draft>>({});
  protected draft(id: string): Draft {
    return draftOf(this.drafts(), this.recs(), id);
  }
  protected patchDraft(id: string, patch: Partial<Draft>): void {
    const recs = this.recs();
    this.drafts.update((d) => ({ ...d, [id]: { ...draftOf(d, recs, id), ...patch } }));
  }
  protected toggle(stepId: string, itemId: string, on: boolean): void {
    const cur = this.draft(stepId).checked;
    this.patchDraft(stepId, { checked: on ? cur.filter((x) => x !== itemId) : [...cur, itemId] });
  }

  protected readonly check = computed(() => {
    const s = this.shown();
    return s ? canCompleteStep(s, this.draft(s.id), { allowFailedMeasurement: this.allowFailedMeasurement() }) : { ok: false, reason: null };
  });
  protected readonly why = computed(() => {
    const r = this.check().reason;
    return r ? this.locale.t(BLOCK_KEY[r]) : "";
  });

  // Announce the step the panel moves to — not the whole panel on every tick.
  // Not on mount: only a MOVE is news.
  protected readonly announced = linkedSignal<string | undefined, string>({
    source: this.shownId,
    computation: (_id, prev) =>
      prev === undefined
        ? ""
        : untracked(() => {
            const s = this.shown();
            const total = this.state().total;
            return s
              ? `${this.locale.t("stepRunner.stepOf", { n: this.shownIndex() + 1, total })}: ${s.title}`
              : this.locale.t("stepRunner.allDone", { total });
          }),
  });

  protected readonly rail = computed(() => {
    const state = this.state();
    const shownId = this.shownId();
    return this.steps().map((step, i) => {
      const status = this.statusOf(step.id);
      return {
        id: step.id,
        n: i + 1,
        title: step.title,
        status,
        current: state.current === step.id,
        shown: shownId === step.id,
        statusText: this.statusText(status),
        dot: dotClass(status),
        classes: cn(RAIL_BUTTON, shownId === step.id && "zen-bg-zen-muted"),
        titleClass: cn("zen-text-sm zen-font-medium", status === "locked" ? "zen-text-zen-muted-fg" : "zen-text-zen-foreground"),
      };
    });
  });

  protected readonly checklist = computed(() => {
    const s = this.shown();
    if (!s?.checklist) return [];
    const checked = this.draft(s.id).checked;
    return s.checklist.map((item) => {
      const on = checked.includes(item.id);
      return {
        id: item.id,
        label: item.label,
        on,
        classes: cn(
          CHECK_ROW,
          on ? "zen-border-zen-success zen-bg-zen-success-soft zen-text-zen-foreground" : "zen-border-zen-border zen-bg-zen-background zen-text-zen-foreground",
        ),
        box: cn(
          "zen-flex zen-h-6 zen-w-6 zen-shrink-0 zen-items-center zen-justify-center zen-rounded-zen-sm zen-border-2 zen-border-solid",
          on ? "zen-border-zen-success zen-bg-zen-success zen-text-zen-success-fg" : "zen-border-zen-border",
        ),
      };
    });
  });

  protected templateOf(x: string | TemplateRef<unknown>): TemplateRef<unknown> | null {
    return x instanceof TemplateRef ? x : null;
  }

  protected pickStep(id: string): void {
    this.picked.set(id === this.state().current ? undefined : id);
  }

  private write(id: string, record: StepRecord): void {
    const next = { ...this.recs(), [id]: record };
    this.records.set(next);
    this.picked.set(undefined); // back to whatever is current now
    if (stepRunnerState(this.steps(), next, { sequential: this.isSequential() }).complete) this.complete.emit(next);
  }

  protected completeStep(): void {
    const s = this.shown();
    if (!s || !this.check().ok) return;
    const d = this.draft(s.id);
    const record: StepRecord = { status: "done", checked: d.checked, value: d.value, at: Date.now() };
    this.write(s.id, record);
    this.stepComplete.emit({ step: s, record });
  }
  protected skip(): void {
    const s = this.shown();
    if (s?.optional) this.write(s.id, { status: "skipped", at: Date.now() });
  }
  protected report(): void {
    const s = this.shown();
    if (!s) return;
    const d = this.draft(s.id);
    this.write(s.id, { status: "issue", checked: d.checked, value: d.value, at: Date.now() });
    this.picked.set(s.id);
    this.reportIssue.emit(s);
  }

  ngOnInit(): void {
    if (this.records() === undefined) seedModel(this.records, this.defaultRecords() ?? {});
  }

  protected readonly classes = computed(() =>
    cn(
      "zen-grid zen-w-full zen-gap-6 zen-grid-cols-[minmax(0,1fr)] md:zen-grid-cols-[var(--zen-step-rail-width)_minmax(0,1fr)]",
      this.userClass(),
    ),
  );
}
