import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import {
  machineStateMessageKey,
  machineStateTone,
  type MachineState,
  type MachineStateTone,
} from "@algorisys/zen-ui-core/machine-state";
import { injectLocale } from "../locale/locale";

/**
 * StatePill — the Angular port of React's machine (or line, or station) state
 * as a labelled pill.
 *
 *   <zen-state-pill state="running" />                  "Running", in the running tone
 *   <zen-state-pill state="stopped">Jam at infeed</zen-state-pill>
 *   <zen-state-pill tone="down">Starved</zen-state-pill>  a state that is not ours
 *
 * The label is always drawn: colour alone must not carry the state. `unknown`
 * is a dashed outline with no fill — nothing has been heard from the machine.
 * Colours are the `--zen-state-<tone>` tokens.
 *
 * React renders a `<span>`; the host is the custom element, which carries the
 * same classes (inline-flex already, so no display class is needed). React's
 * `children` is the projected content, with the state's own label as fallback.
 */

export type StatePillSize = "sm" | "md";

// Whole class strings per tone: UnoCSS only generates what it can read.
const PILL: Record<MachineStateTone, string> = {
  running: "zen-bg-zen-state-running-soft zen-text-zen-state-running-soft-fg",
  down: "zen-bg-zen-state-down-soft zen-text-zen-state-down-soft-fg",
  setup: "zen-bg-zen-state-setup-soft zen-text-zen-state-setup-soft-fg",
  planned: "zen-bg-zen-state-planned-soft zen-text-zen-state-planned-soft-fg",
  idle: "zen-bg-zen-state-idle-soft zen-text-zen-state-idle-soft-fg",
  unknown:
    "zen-bg-zen-state-unknown-soft zen-text-zen-state-unknown-soft-fg zen-border zen-border-dashed zen-border-zen-state-unknown",
};

const DOT: Record<MachineStateTone, string> = {
  running: "zen-bg-zen-state-running",
  down: "zen-bg-zen-state-down",
  setup: "zen-bg-zen-state-setup",
  planned: "zen-bg-zen-state-planned",
  idle: "zen-bg-zen-state-idle",
  unknown: "zen-border zen-border-solid zen-border-zen-state-unknown",
};

const SIZE: Record<StatePillSize, { pill: string; dot: string }> = {
  sm: { pill: "zen-gap-1 zen-px-1.5 zen-py-px zen-text-xs", dot: "zen-h-1.5 zen-w-1.5" },
  md: { pill: "zen-gap-1.5 zen-px-2 zen-py-0.5 zen-text-sm", dot: "zen-h-2 zen-w-2" },
};

@Component({
  selector: "zen-state-pill",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[attr.data-tone]": "resolvedTone()",
    // `tone` is an input; Angular would also write a static tone="…" onto the host.
    "[attr.tone]": "null",
    "[attr.data-state]": "state() ?? null",
    "[class]": "classes()",
  },
  template: `
    <span aria-hidden="true" [class]="dotClasses()"></span>
    <ng-content>{{ fallback() }}</ng-content>
  `,
})
export class StatePill {
  /** One of the shared machine states. Gives both the colour and the label. */
  readonly state = input<MachineState>();
  /** The colour, for a state outside the shared vocabulary. Wins over the tone `state` would give. */
  readonly tone = input<MachineStateTone>();
  readonly size = input<StatePillSize>("md");
  readonly userClass = input<string>("", { alias: "class" });

  private readonly locale = injectLocale();
  protected readonly resolvedTone = computed<MachineStateTone>(() => {
    const s = this.state();
    return this.tone() ?? (s ? machineStateTone(s) : "unknown");
  });
  protected readonly classes = computed(() =>
    cn(
      "zen-inline-flex zen-items-center zen-whitespace-nowrap zen-rounded-zen-full zen-font-medium zen-leading-tight",
      SIZE[this.size() ?? "md"].pill,
      PILL[this.resolvedTone()],
      this.userClass(),
    ),
  );
  protected readonly dotClasses = computed(() =>
    cn("zen-shrink-0 zen-rounded-zen-full", SIZE[this.size() ?? "md"].dot, DOT[this.resolvedTone()]),
  );
  protected readonly fallback = computed(() => {
    const s = this.state();
    return s ? this.locale.t(machineStateMessageKey(s)) : "";
  });
}
