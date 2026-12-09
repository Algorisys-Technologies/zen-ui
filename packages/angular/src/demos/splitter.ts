import { ChangeDetectionStrategy, Component, computed, input, signal } from "@angular/core";
import { Splitter, SplitterHandle, SplitterPanel } from "../components/splitter/splitter";
import { CodeExample } from "./demo-helpers";

/** A labelled pane, as React's demo draws one. */
@Component({
  selector: "zen-demo-pane",
  changeDetection: ChangeDetectionStrategy.OnPush,
  // `title` is an input; the static attribute would also draw a native tooltip.
  host: { style: "display: flex; flex-direction: column; gap: 4px; padding: 12px; height: 100%; box-sizing: border-box", "[attr.title]": "null" },
  template: `
    <span style="font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: .04em; color: var(--zen-color-muted-fg)">{{ title() }}</span>
    <p style="margin: 0; font-size: 14px"><ng-content>Drag the divider, or focus it and use the arrow keys.</ng-content></p>
  `,
})
class Pane {
  readonly title = input.required<string>();
}

const BOX = "border: 1px solid var(--zen-color-border); border-radius: 8px; overflow: hidden; width: 100%";

const CODE = {
  basic: `<zen-splitter [defaultSizes]="[30, 70]">
  <zen-splitter-panel [min]="20"><app-manuscript /></zen-splitter-panel>
  <zen-splitter-handle />
  <zen-splitter-panel [min]="30"><app-preview /></zen-splitter-panel>
</zen-splitter>`,
  vertical: `<zen-splitter orientation="vertical" [defaultSizes]="[40, 60]"> … </zen-splitter>`,
  three: `<zen-splitter [defaultSizes]="[25, 50, 25]">
  <zen-splitter-panel [min]="15">…</zen-splitter-panel>
  <zen-splitter-handle />
  <zen-splitter-panel [min]="20">…</zen-splitter-panel>
  <zen-splitter-handle />
  <zen-splitter-panel [min]="15">…</zen-splitter-panel>
</zen-splitter>`,
  collapse: `<zen-splitter-panel [min]="20" collapsible [collapsedSize]="6">
  <app-sidebar />
</zen-splitter-panel>`,
  controlled: `<zen-splitter
  [(sizes)]="sizes"
  (sizesCommit)="localStorage.setItem('layout', JSON.stringify($event))"
/>`,
  keyboard: `// nothing to configure — click or Tab to the handle and try it
Arrow            1%
Shift + Arrow   10%
Home / End      min / max`,
  disabled: `<zen-splitter [defaultSizes]="[40, 60]" disabled> … </zen-splitter>`,
};

const pct = (s: number[]) => s.map((n) => `${Math.round(n)}%`).join(" · ");

/** Splitter demo — the same sections and examples as React's demos/splitter.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Splitter, SplitterPanel, SplitterHandle, Pane, CodeExample],
  template: `
    <div class="demo-page">
      <h1>Splitter</h1>
      <p class="lede">
        Panes a user can resize by dragging the divider between them — the editor-shaped layout every writing,
        diffing or preview tool wants. Sizes are percentages, so the layout survives a window resize.
      </p>

      <section class="demo-section">
        <h2>1. Two panels and a handle</h2>
        <zen-code-example
          title="The handle is explicit"
          description="It is a child you place rather than something injected between panels. An implicit handle leaves you nowhere to put a collapse button or a grab affordance. Sizes are percentages rather than pixels: a pixel-sized splitter breaks the moment the window resizes, and every consumer then writes the same resize observer."
          [code]="code.basic"
        >
          <div [style]="box + '; height: 224px'">
            <zen-splitter [defaultSizes]="[30, 70]">
              <zen-splitter-panel [min]="20"><zen-demo-pane title="Manuscript" /></zen-splitter-panel>
              <zen-splitter-handle />
              <zen-splitter-panel [min]="30"><zen-demo-pane title="Preview" /></zen-splitter-panel>
            </zen-splitter>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Vertical</h2>
        <zen-code-example
          title="\`orientation\`"
          description="The same component stacked. The arrow keys follow the axis: up and down here, left and right when horizontal. Under RTL the horizontal axis mirrors — the left arrow grows the preceding panel — while vertical is left alone, because down is down in every writing direction."
          [code]="code.vertical"
        >
          <div [style]="box + '; height: 256px'">
            <zen-splitter orientation="vertical" [defaultSizes]="[40, 60]">
              <zen-splitter-panel [min]="15"><zen-demo-pane title="Editor" /></zen-splitter-panel>
              <zen-splitter-handle />
              <zen-splitter-panel [min]="15"><zen-demo-pane title="Console" /></zen-splitter-panel>
            </zen-splitter>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Three panels</h2>
        <zen-code-example
          title="A handle moves only its two neighbours"
          description="Dragging the middle divider resizes the middle and right panels and leaves the left one exactly where it was. The alternative — borrowing from a third panel once a neighbour hits its min — silently rearranges a layout the user was not touching, and it is the bug the three-panel cases in check-splitter.ts exist to catch."
          [code]="code.three"
        >
          <div [style]="box + '; height: 224px'">
            <zen-splitter [defaultSizes]="[25, 50, 25]">
              <zen-splitter-panel [min]="15"><zen-demo-pane title="Files" /></zen-splitter-panel>
              <zen-splitter-handle />
              <zen-splitter-panel [min]="20"><zen-demo-pane title="Editor" /></zen-splitter-panel>
              <zen-splitter-handle />
              <zen-splitter-panel [min]="15"><zen-demo-pane title="Outline" /></zen-splitter-panel>
            </zen-splitter>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Collapsing</h2>
        <zen-code-example
          title="\`collapsible\`, and \`collapsedSize\` for a rail"
          description="Dragged past its min toward zero, a collapsible panel snaps shut rather than sitting at an unusable sliver — it goes to whichever of collapsed-or-min is nearer, so the snap is symmetric with the drag back out. A collapsed panel reopens to at least its min on any outward drag, which is what stops it becoming a trap you can only escape in code."
          [code]="code.collapse"
        >
          <div [style]="box + '; height: 224px'">
            <zen-splitter [defaultSizes]="[30, 70]">
              <zen-splitter-panel [min]="20" collapsible [collapsedSize]="6">
                <zen-demo-pane title="Sidebar">Drag me left until I snap shut, then drag back out.</zen-demo-pane>
              </zen-splitter-panel>
              <zen-splitter-handle />
              <zen-splitter-panel [min]="30"><zen-demo-pane title="Content" /></zen-splitter-panel>
            </zen-splitter>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Controlled, and persisting</h2>
        <zen-code-example
          title="\`(sizesChange)\` during, \`(sizesCommit)\` on release"
          description="It writes to no storage of its own. react-resizable-panels saves to localStorage behind an autoSaveId; a component library that writes to storage without being asked is one that surprises people. (sizesCommit) fires once on release — that is what to persist — while [(sizes)] updates during the drag, batched to one animation frame."
          [code]="code.controlled"
        >
          <div style="display: flex; flex-direction: column; gap: 8px; width: 100%">
            <p style="margin: 0; font-size: 13px; color: var(--zen-color-muted-fg)">
              live <strong>{{ live() }}</strong> — committed <strong>{{ committed() }}</strong>
            </p>
            <div [style]="box + '; height: 192px'">
              <zen-splitter [(sizes)]="sizes" (sizesCommit)="saved.set($event)">
                <zen-splitter-panel [min]="15"><zen-demo-pane title="Left" /></zen-splitter-panel>
                <zen-splitter-handle />
                <zen-splitter-panel [min]="15"><zen-demo-pane title="Right" /></zen-splitter-panel>
              </zen-splitter>
            </div>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Keyboard</h2>
        <zen-code-example
          title="A real WAI-ARIA window splitter"
          description="Tab to the divider — or click it, which also focuses it — and it announces itself as a separator controlling the preceding panel, with aria-valuenow as that panel's percentage and aria-valuemin/max as its REAL clamps rather than a flat 0–100. Arrow moves 1%, shift+arrow 10%, and Home and End land exactly on the announced bounds. The hit area is padded to 12px even though the divider is drawn as a 1px line."
          [code]="code.keyboard"
        >
          <div [style]="box + '; height: 160px'">
            <zen-splitter [defaultSizes]="[50, 50]">
              <zen-splitter-panel [min]="20" [max]="80">
                <zen-demo-pane title="Focus the divider">Then press Arrow, Shift+Arrow, Home, End.</zen-demo-pane>
              </zen-splitter-panel>
              <zen-splitter-handle label="Resize the panes" />
              <zen-splitter-panel [min]="20"><zen-demo-pane title="Right" /></zen-splitter-panel>
            </zen-splitter>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>7. Disabled</h2>
        <zen-code-example
          title="The handle stops responding; the layout stays"
          description="disabled freezes the divider without collapsing the panes or changing their sizes. The handle leaves the tab order rather than sitting in it doing nothing."
          [code]="code.disabled"
        >
          <div [style]="box + '; height: 160px'">
            <zen-splitter [defaultSizes]="[40, 60]" disabled>
              <zen-splitter-panel><zen-demo-pane title="Fixed" /></zen-splitter-panel>
              <zen-splitter-handle />
              <zen-splitter-panel><zen-demo-pane title="Fixed" /></zen-splitter-panel>
            </zen-splitter>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class SplitterDemo {
  protected readonly code = CODE;
  protected readonly box = BOX;
  protected readonly sizes = signal<number[] | undefined>([30, 70]);
  protected readonly saved = signal<number[] | null>(null);
  protected readonly live = computed(() => pct(this.sizes() ?? []));
  protected readonly committed = computed(() => {
    const s = this.saved();
    return s ? pct(s) : "not yet";
  });
}
