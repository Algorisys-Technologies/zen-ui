import { NgTemplateOutlet } from "@angular/common";
import { ChangeDetectionStrategy, Component, TemplateRef, contentChild, input, signal } from "@angular/core";
import { Button } from "../components/button/button";
import { ArchitectureDraw, DiagramCanvas } from "../components/diagram-canvas/diagram-canvas";
import { CodeExample } from "./demo-helpers";

const SEED = `<mxfile><diagram name="Page-1"><mxGraphModel dx="800" dy="600" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="850" pageHeight="1100" math="0" shadow="0"><root><mxCell id="0"/><mxCell id="1" parent="0"/><mxCell id="2" value="Client" style="rounded=1;whiteSpace=wrap;html=1;" vertex="1" parent="1"><mxGeometry x="80" y="80" width="120" height="50" as="geometry"/></mxCell><mxCell id="3" value="API" style="rounded=1;whiteSpace=wrap;html=1;" vertex="1" parent="1"><mxGeometry x="280" y="80" width="120" height="50" as="geometry"/></mxCell><mxCell id="4" style="edgeStyle=orthogonalEdgeStyle;html=1;" edge="1" parent="1" source="2" target="3"><mxGeometry relative="1" as="geometry"/></mxCell></root></mxGraphModel></diagram></mxfile>`;

/**
 * The editors are behind a button rather than loaded on page view, as in
 * React's demo: both providers are third-party origins, and framing one the
 * instant the reader scrolls past is a privacy decision made on their behalf.
 * The editor is an <ng-template>, so nothing of it exists until the click.
 */
@Component({
  selector: "zen-demo-deferred",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Button, NgTemplateOutlet],
  host: { style: "display: contents" },
  template: `
    @if (on()) {
      <ng-container [ngTemplateOutlet]="body() ?? null" />
    } @else {
      <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; height: 12rem; width: 100%; border: 1px dashed var(--zen-color-border); border-radius: 8px">
        <p style="margin: 0; font-size: 13px; color: var(--zen-color-muted-fg)">{{ label() }}</p>
        <button zenButton size="sm" (click)="on.set(true)">Load editor</button>
      </div>
    }
  `,
})
class Deferred {
  readonly label = input.required<string>();
  protected readonly body = contentChild(TemplateRef);
  protected readonly on = signal(false);
}

const CODE = {
  canvas: `<zen-diagram-canvas
  [value]="xml"
  (change)="xml = $event"
  (save)="persist($event)"
/>`,
  selfHost: `<zen-diagram-canvas src="https://draw.internal/?embed=1&proto=json&ui=min" />`,
  yappy: `<zen-diagram-canvas
  provider="yappydraw"
  [value]="json"
  (change)="json = $event"
  (error)="error = $event"
/>

<!-- self-hosted: -->
<zen-diagram-canvas provider="yappydraw" src="https://draw.internal/" />`,
  architecture: `<zen-architecture-draw label="System design — question 4" [value]="xml" (change)="xml = $event">
  <button zenButton actions size="sm">Save</button>
</zen-architecture-draw>`,
};

/** DiagramCanvas demo — the same sections and examples as React's demos/diagram-canvas.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DiagramCanvas, ArchitectureDraw, Button, CodeExample, Deferred],
  template: `
    <div class="demo-page">
      <h1>DiagramCanvas &amp; ArchitectureDraw</h1>
      <p class="lede">
        An embedded diagram editor for a system-design answer. It embeds diagrams.net and speaks its
        <code>postMessage</code> protocol — there is no diagram package here, and that is the point: a diagram editor
        is a whole application, and vendoring one would be the largest dependency in zen-ui by an order of magnitude to
        serve one screen.
      </p>

      <section class="demo-section">
        <h2>1. The canvas</h2>
        <zen-code-example
          title="draw.io XML in, draw.io XML out"
          description="(change) fires on every edit; (save) fires when the user presses save inside the editor, which is the point worth persisting. The trade is explicit: an embed means the editor is a third party's, loaded from their origin, and unavailable offline."
          [code]="code.canvas"
        >
          <div style="width: 100%">
            <zen-demo-deferred label="Frames diagrams.net — a third-party origin.">
              <ng-template><zen-diagram-canvas [value]="xml()" (change)="xml.set($event)" (save)="saved.set(stamp($event))" height="24rem" /></ng-template>
            </zen-demo-deferred>
            <p style="margin-top: 8px; font-size: 12px; color: var(--zen-color-muted-fg)">last save: <code>{{ saved() }}</code></p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Self-hosting</h2>
        <zen-code-example
          title="\`src\` is an input for a reason"
          description="An exam that must not depend on someone else's uptime points this at its own build. The origin is also what incoming messages are checked against — an unchecked message listener is a cross-origin write into your app, so a wrong src fails closed rather than trusting anything that posts to it."
          [code]="code.selfHost"
        >
          <p style="margin: 0; font-size: 14px; color: var(--zen-color-muted-fg)">
            The frame is sandboxed, and the editor lives on another origin, so it cannot reach this document. It
            communicates by <code>postMessage</code>, which needs none of it.
          </p>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. YappyDraw</h2>
        <zen-code-example
          title="provider=&quot;yappydraw&quot; — Algorisys’s own editor"
          description="Client-side, free, and self-hostable, which is the better answer for an exam that must not depend on a third party's uptime. It is not a URL swap: YappyDraw speaks a structured RPC bridge ({__yappy, id, method, args}) rather than draw.io's event stream, so the component has two protocol branches. Its documents are JSON, not XML. One thing to know before wiring it: YappyDraw refuses cross-origin control unless ITS operator allowlists your origin at deploy time — a framing page cannot opt itself in. Until that is configured the bridge times out, which is why (error) exists."
          [code]="code.yappy"
        >
          <div style="width: 100%">
            <zen-demo-deferred label="Frames yappydraw.com. Needs your origin allowlisted there to drive the API.">
              <ng-template><zen-diagram-canvas provider="yappydraw" height="24rem" value="" (change)="ignore()" (error)="err.set($event)" /></ng-template>
            </zen-demo-deferred>
            @if (err()) {
              <p style="margin-top: 8px; font-size: 12px; color: var(--zen-color-error)">{{ err() }}</p>
            }
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. ArchitectureDraw</h2>
        <zen-code-example
          title="The canvas with a heading row"
          description="The composition an assessment actually renders — a labelled canvas with its own actions, rather than a bare frame every caller has to wrap."
          [code]="code.architecture"
        >
          <zen-demo-deferred label="Frames diagrams.net — a third-party origin.">
            <ng-template>
              <zen-architecture-draw label="System design — question 4" height="20rem" [value]="xml()" (change)="xml.set($event)">
                <button zenButton actions size="sm" variant="outline" (click)="xml.set(seed)">Reset</button>
              </zen-architecture-draw>
            </ng-template>
          </zen-demo-deferred>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class DiagramCanvasDemo {
  protected readonly code = CODE;
  protected readonly seed = SEED;
  protected readonly xml = signal(SEED);
  protected readonly saved = signal("—");
  protected readonly err = signal("");

  protected stamp(next: string): string {
    return `${next.length} chars at ${new Date().toLocaleTimeString()}`;
  }
  protected ignore(): void {
    // React's demo passes an empty onChange; nothing to keep.
  }
}
