import {
  ChangeDetectionStrategy,
  Component,
  type OnInit,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  signal,
} from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import { Button } from "../button/button";
import { injectLocale } from "../locale/locale";
import { seedModel } from "../../lib/seed-model";

/**
 * Stepper / Wizard — the Angular port of React's multi-step compound.
 *
 *   <zen-stepper [steps]="steps" [(value)]="step">
 *     <ol zenStepperList></ol>
 *     <zen-stepper-panel value="basic">
 *       …fields…
 *       <zen-stepper-navigation [onBeforeNext]="validateBasics" />
 *     </zen-stepper-panel>
 *     <zen-stepper-panel value="review">
 *       <zen-stepper-navigation submitLabel="Submit application" [onSubmit]="send" />
 *     </zen-stepper-panel>
 *   </zen-stepper>
 *
 * Linear mode (default) only allows clicking back into completed steps;
 * `[linear]="false"` lets the user jump to any step.
 *
 * `onBeforeNext` / `onSubmit` are function INPUTS, not outputs: the navigation
 * awaits what they return (a validation result, a submission) and shows the
 * Continue button busy meanwhile, which an event cannot report back.
 *
 * React unmounts an inactive panel. Projected content is created with the
 * page here, so an inactive panel takes its children out of the DOM (as
 * Collapsible's closed content does) but their component state survives — what
 * React's `forceMount` keeps; `forceMount` here also keeps the DOM, `hidden`.
 */

export type StepStatus = "pending" | "current" | "completed" | "error";

export interface StepperStep {
  value: string;
  label?: string;
  description?: string;
  /** Override the auto-derived status (e.g. mark a previous step "error" after a downstream check failed). */
  status?: StepStatus;
  /** Lock this step out of navigation entirely. */
  disabled?: boolean;
}

@Component({
  selector: "zen-stepper",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "classes()" },
  template: `<ng-content />`,
})
export class Stepper implements OnInit {
  readonly steps = input.required<StepperStep[]>();
  /** The current step's `value`. `[(value)]`; `(valueChange)` is React's `onValueChange`. */
  readonly value = model<string | undefined>(undefined);
  /** The starting step when `value` is not bound. Defaults to the first step. */
  readonly defaultValue = input<string>();
  readonly orientation = input<"horizontal" | "vertical">("horizontal");
  /** When true (default), only completed steps and the current one are clickable. */
  readonly linear = input(true, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });

  /** The current step's value (the first step's until one is set). */
  readonly current = computed(() => this.value() ?? this.steps()[0]?.value ?? "");
  readonly currentIndex = computed(() => Math.max(0, this.steps().findIndex((s) => s.value === this.current())));
  readonly currentStep = computed<StepperStep | undefined>(() => this.steps()[this.currentIndex()]);
  readonly isFirst = computed(() => this.currentIndex() === 0);
  readonly isLast = computed(() => this.currentIndex() === this.steps().length - 1);

  protected readonly classes = computed(() =>
    cn(
      "zen-w-full",
      this.orientation() === "vertical" ? "zen-flex zen-gap-6" : "zen-flex zen-flex-col zen-gap-6",
      this.userClass(),
    ),
  );

  ngOnInit(): void {
    // React's defaultValue seeds the state and does not call onValueChange.
    if (this.value() === undefined) seedModel(this.value, this.defaultValue() ?? this.steps()[0]?.value);
  }

  setValue(next: string): void {
    this.value.set(next);
  }

  next(): void {
    const i = this.currentIndex();
    if (i < this.steps().length - 1) this.setValue(this.steps()[i + 1].value);
  }

  prev(): void {
    const i = this.currentIndex();
    if (i > 0) this.setValue(this.steps()[i - 1].value);
  }

  goTo(v: string): void {
    const idx = this.steps().findIndex((s) => s.value === v);
    if (idx < 0) return;
    if (this.steps()[idx].disabled) return;
    // Linear: forward only by Continue; backward into completed steps.
    if (this.linear() && idx > this.currentIndex()) return;
    this.setValue(v);
  }

  statusFor(step: StepperStep, index: number): StepStatus {
    if (step.status) return step.status;
    const current = this.currentIndex();
    if (index < current) return "completed";
    if (index === current) return "current";
    return "pending";
  }
}

/** React's `useStepper()`: the enclosing Stepper, for a part or a panel's own component. Injection context only. */
export function injectStepper(): Stepper {
  return inject(Stepper);
}

const INDICATOR: Record<StepStatus, string> = {
  pending: "zen-bg-zen-background zen-border zen-border-zen-border zen-text-zen-muted-fg",
  current: "zen-bg-zen-primary zen-text-zen-primary-fg zen-ring-2 zen-ring-zen-primary-soft zen-ring-offset-1",
  completed: "zen-bg-zen-primary zen-text-zen-primary-fg",
  error: "zen-bg-zen-error zen-text-zen-error-fg",
};

const LABEL: Record<StepStatus, string> = {
  current: "zen-text-zen-foreground",
  completed: "zen-text-zen-foreground",
  error: "zen-text-zen-error",
  pending: "zen-text-zen-muted-fg",
};

/** `<ol zenStepperList>` — the visual strip, generated from the Stepper's `steps`. */
@Component({
  selector: "ol[zenStepperList]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "classes()", "[attr.aria-label]": "locale.t('stepper.steps')" },
  template: `
    @for (row of rows(); track row.step.value) {
      <li [class]="itemClass()" [attr.aria-current]="row.status === 'current' ? 'step' : null">
        <button
          type="button"
          [disabled]="!row.clickable"
          [attr.aria-label]="row.name"
          [class]="row.clickable ? buttonClickable : buttonInert"
          (click)="stepper.goTo(row.step.value)"
        >
          <span aria-hidden="true" [class]="row.indicator">@if (row.status === "completed") {<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12" /></svg>} @else {<ng-container>{{ row.status === "error" ? "!" : row.index + 1 }}</ng-container>}</span>
          <div class="zen-flex zen-flex-col zen-min-w-0">
            <span [class]="row.labelClass">{{ row.label }}</span>
            @if (row.step.description) {
              <span class="zen-text-xs zen-text-zen-muted-fg zen-truncate">{{ row.step.description }}</span>
            }
          </div>
        </button>
        @if (!row.isLast) {
          <div aria-hidden="true" [class]="row.connector"></div>
        }
      </li>
    }
  `,
})
export class StepperList {
  protected readonly stepper = inject(Stepper);
  protected readonly locale = injectLocale();
  readonly userClass = input<string>("", { alias: "class" });

  private readonly horizontal = computed(() => this.stepper.orientation() === "horizontal");
  protected readonly classes = computed(() =>
    cn(
      // zen-ui ships no element reset (it is opt-in), so the list's own margin,
      // indent and markers are reset here.
      "zen-m-0 zen-list-none zen-p-0",
      this.horizontal()
        ? "zen-flex zen-items-center zen-gap-2 zen-w-full"
        : "zen-flex zen-flex-col zen-gap-1 zen-min-w-[14rem] zen-shrink-0",
      this.userClass(),
    ),
  );
  protected readonly itemClass = computed(() =>
    cn("zen-flex", this.horizontal() ? "zen-items-center zen-flex-1 zen-min-w-0" : "zen-flex-col zen-items-stretch"),
  );
  private readonly buttonBase = [
    "zen-flex zen-items-start zen-gap-2 zen-text-start zen-min-w-0",
    "zen-bg-transparent zen-border-0 zen-p-1 zen-rounded-zen-sm",
  ];
  private readonly buttonEnd = [
    "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
    "disabled:zen-opacity-100",
  ];
  protected readonly buttonClickable = cn(this.buttonBase, "zen-cursor-pointer hover:zen-bg-zen-muted", this.buttonEnd);
  protected readonly buttonInert = cn(this.buttonBase, "zen-cursor-default", this.buttonEnd);

  protected readonly rows = computed(() => {
    const steps = this.stepper.steps();
    const horizontal = this.horizontal();
    return steps.map((step, index) => {
      const status = this.stepper.statusFor(step, index);
      const label = step.label ?? step.value;
      return {
        step,
        index,
        status,
        label,
        isLast: index === steps.length - 1,
        clickable: !step.disabled && (!this.stepper.linear() || status === "completed" || status === "current"),
        name: this.locale.t("stepper.stepLabel", {
          label,
          n: index + 1,
          count: steps.length,
          status: this.locale.t(`stepper.status.${status}`),
        }),
        indicator: cn(
          "zen-inline-flex zen-items-center zen-justify-center zen-flex-shrink-0",
          "zen-h-7 zen-w-7 zen-rounded-zen-full",
          "zen-text-xs zen-font-semibold",
          INDICATOR[status],
        ),
        labelClass: cn("zen-text-sm zen-font-medium zen-truncate", LABEL[status]),
        connector: cn(
          horizontal ? "zen-flex-1 zen-h-px zen-mx-2 zen-min-w-[1rem]" : "zen-ml-[1.05rem] zen-w-px zen-h-4 zen-my-1",
          status === "completed" ? "zen-bg-zen-primary" : "zen-bg-zen-border",
        ),
      };
    });
  });
}

/** One step's content. Shown while its `value` is the Stepper's. */
@Component({
  selector: "zen-stepper-panel",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: "tabpanel",
    "[attr.data-state]": "active() ? 'active' : 'inactive'",
    "[hidden]": "!active()",
    "[class]": "classes()",
  },
  template: `
    @if (active() || forceMount()) {
      <ng-content />
    }
  `,
})
export class StepperPanel {
  private readonly stepper = inject(Stepper);
  readonly value = input.required<string>();
  /** Keep the children in the DOM (hidden) while inactive. */
  readonly forceMount = input(false, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly active = computed(() => this.stepper.current() === this.value());
  protected readonly classes = computed(() =>
    cn(
      "zen-block",
      this.stepper.orientation() === "vertical" ? "zen-flex-1 zen-min-w-0" : "zen-w-full",
      this.userClass(),
      // `hidden` alone loses to the display utility above (as TabsContent).
      !this.active() && "zen-hidden",
    ),
  );
}

/** Back / Continue (Submit on the last step). */
@Component({
  selector: "zen-stepper-navigation",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Button],
  host: { "[class]": "classes()" },
  template: `
    @if (showBack()) {
      <button zenButton type="button" variant="outline" color="neutral" [disabled]="stepper.isFirst() || busy()" (click)="stepper.prev()">{{ backLabel() ?? locale.t("stepper.back") }}</button>
    }
    <button zenButton type="button" [loading]="busy()" (click)="handleNext()">{{ stepper.isLast() ? (submitLabel() ?? locale.t("stepper.submit")) : (nextLabel() ?? locale.t("stepper.continue")) }}</button>
  `,
})
export class StepperNavigation {
  protected readonly stepper = inject(Stepper);
  protected readonly locale = injectLocale();
  /** Runs before advancing; return false (or a promise of it) to block. Validation goes here. */
  readonly onBeforeNext = input<() => boolean | Promise<boolean>>();
  /** Called on the last step's Submit. The Stepper does not advance past the last step itself. */
  readonly onSubmit = input<() => void | Promise<void>>();
  readonly backLabel = input<string>();
  readonly nextLabel = input<string>();
  readonly submitLabel = input<string>();
  /** Hide Back on the first step. */
  readonly hideBackOnFirst = input(true, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly busy = signal(false);
  protected readonly showBack = computed(() => !(this.stepper.isFirst() && this.hideBackOnFirst()));
  protected readonly classes = computed(() =>
    cn(
      "zen-flex zen-items-center zen-gap-2 zen-mt-6",
      this.showBack() ? "zen-justify-between" : "zen-justify-end",
      this.userClass(),
    ),
  );

  protected async handleNext(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      const before = this.onBeforeNext();
      if (before && !(await before())) return;
      if (this.stepper.isLast()) await this.onSubmit()?.();
      else this.stepper.next();
    } finally {
      this.busy.set(false);
    }
  }
}
