import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import type { RoutingLink } from "@algorisys/zen-ui-core/routing";
import { RoutingGraph, type RoutingStep } from "../components/routing-graph/routing-graph";
import { Button } from "../components/button/button";
import { CodeExample } from "./demo-helpers";

const steps: RoutingStep[] = [
  { id: "cut", label: "Laser cut", detail: "Laser 2" },
  { id: "bend", label: "Bend", detail: "Press brake 1" },
  { id: "drill", label: "Drill", detail: "Drill 3" },
  { id: "deburr", label: "Deburr", detail: "Bench" },
  { id: "weld", label: "Weld", detail: "Weld cell A" },
  { id: "paint", label: "Powder coat", detail: "Paint line" },
  { id: "pack", label: "Pack", detail: "Packing" },
];
const designed: RoutingLink[] = [
  { from: "cut", to: "bend" },
  { from: "cut", to: "drill" },
  { from: "drill", to: "deburr" },
  { from: "bend", to: "weld" },
  { from: "deburr", to: "weld" },
  { from: "weld", to: "paint" },
  { from: "paint", to: "pack" },
];
const STATUS = { cut: "done", bend: "done", drill: "done", deburr: "active", weld: "pending", paint: "pending", pack: "pending" } as const;
const running = (): RoutingStep[] => steps.map((s) => ({ ...s, detail: undefined, status: STATUS[s.id as keyof typeof STATUS] }));

const CODE = {
  edit: `<zen-routing-graph [steps]="steps" [(links)]="links" />`,
  floor: `<zen-routing-graph [steps]="stepsWithStatus" [links]="links" />`,
  chain: `<zen-routing-graph [steps]="steps" [links]="[]" (linksChange)="links.set($event)" />`,
};

/** RoutingGraph demo — the same sections and examples as React's demos/routing-graph.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RoutingGraph, Button, CodeExample],
  template: `
    <div class="demo-page">
      <h1>RoutingGraph</h1>
      <p class="lede">
        A process's steps and which must finish before which. Laid out left to right by longest path, so a step sits
        after everything it waits for and parallel branches line up.
      </p>

      <section class="demo-section">
        <h2>1. Editing a routing</h2>
        <zen-code-example
          title="links and onLinksChange; select a step to edit what it runs after"
          description="Bend and drill run in parallel after cutting; welding waits for both branches. Select Pack and try to make it run before cutting: the picker never offers a step that would close a loop. Everything works from the keyboard — Tab to a step, Enter to select it."
          [code]="code.edit"
        >
          <div class="zen-flex zen-w-full zen-flex-col zen-gap-2">
            <zen-routing-graph [steps]="steps" [(links)]="links" data-testid="edit" />
            <div class="zen-flex zen-items-center zen-gap-3">
              <button zenButton variant="outline" (click)="links.set(designed)">Reset</button>
              <span class="zen-text-sm zen-tabular-nums" data-testid="links">{{ links().length }} links</span>
            </div>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. On the shop floor</h2>
        <zen-code-example title="read-only, with each step's status" [code]="code.floor">
          <zen-routing-graph [steps]="running" [links]="designed" data-testid="floor" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. A new template</h2>
        <zen-code-example
          title="no links: the steps run in order, drawn dashed"
          description="The first edit writes the chain out as real links, then applies itself — so adding one link does not quietly drop the others."
          [code]="code.chain"
        >
          <div class="zen-flex zen-w-full zen-flex-col zen-gap-2">
            <zen-routing-graph [steps]="first4" [(links)]="chain" data-testid="chain" />
            <span class="zen-text-sm zen-tabular-nums" data-testid="chain-links">{{ chain().length }} links stored</span>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class RoutingGraphDemo {
  protected readonly code = CODE;
  protected readonly steps = steps;
  protected readonly designed = designed;
  protected readonly running = running();
  protected readonly first4 = steps.slice(0, 4);
  protected readonly links = signal<RoutingLink[]>(designed);
  protected readonly chain = signal<RoutingLink[]>([]);
}
