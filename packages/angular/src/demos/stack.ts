import { ChangeDetectionStrategy, Component } from "@angular/core";
import { Stack } from "../components/stack/stack";
import { CodeExample } from "./demo-helpers";

const CODE = {
  column: `<zen-stack [gap]="8">
  <div class="box">First</div>
  <div class="box">Second</div>
  <div class="box">Third</div>
</zen-stack>`,
  row: `<zen-stack direction="row" [gap]="8">
  <div class="box">One</div>
  <div class="box">Two</div>
  <div class="box">Three</div>
</zen-stack>`,
  align: `<zen-stack direction="row" align="center" [gap]="8">…</zen-stack>`,
  justify: `<zen-stack direction="row" justify="between" [gap]="8">…</zen-stack>`,
  wrap: `<zen-stack direction="row" wrap [gap]="8">
  @for (i of items; track i) {
    <div class="box">{{ i }}</div>
  }
</zen-stack>`,
  nested: `<zen-stack gap="1rem" padding="1rem">
  <zen-stack direction="row" justify="between" align="center">
    <strong>Billing</strong>
    <span>Active</span>
  </zen-stack>
  <zen-stack direction="row" gap="0.5rem">
    <div class="box">Save</div>
    <div class="box">Cancel</div>
  </zen-stack>
</zen-stack>`,
};

/** Filler block and outlined frame — React's Box / Frame, as classes. Prefixed utilities only. */
const BOX = "zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-muted zen-px-3 zen-py-2 zen-text-sm zen-text-zen-foreground";
const FRAME = "zen-w-full zen-rounded-zen-md zen-border zen-border-zen-border zen-border-dashed";

/** Stack demo — the same sections and examples as React's demos/stack.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Stack, CodeExample],
  template: `
    <div class="demo-page">
      <h1>Stack</h1>
      <p class="lede">
        Minimal flexbox layout primitive — a thin element that lays its children out in a row or column with
        configurable alignment, wrapping, gap and padding. Useful as a generic container / drop-target surface (e.g. in
        low-code builders) and for everyday form/section layout without hand-writing flex utilities.
      </p>

      <section class="demo-section">
        <h2>1. Column (default)</h2>
        <zen-code-example
          title="direction defaults to column"
          description="gap and padding take a number (px) or any CSS length."
          [code]="code.column"
        >
          <div [class]="frame">
            <zen-stack [gap]="8" [padding]="12">
              <div [class]="box">First</div>
              <div [class]="box">Second</div>
              <div [class]="box">Third</div>
            </zen-stack>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Row</h2>
        <zen-code-example title='direction="row"' [code]="code.row">
          <div [class]="frame">
            <zen-stack direction="row" [gap]="8" [padding]="12">
              <div [class]="box">One</div>
              <div [class]="box">Two</div>
              <div [class]="box">Three</div>
            </zen-stack>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Cross-axis alignment</h2>
        <zen-code-example title="align: start | center | end | stretch" [code]="code.align">
          <div style="display: grid; gap: 0.75rem; width: 100%">
            @for (a of aligns; track a) {
              <div [class]="frame">
                <zen-stack direction="row" [align]="a" [gap]="8" [padding]="12" class="zen-h-24">
                  <div [class]="box">align="{{ a }}"</div>
                  <div [class]="box">b</div>
                  <div [class]="box">c</div>
                </zen-stack>
              </div>
            }
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Main-axis distribution</h2>
        <zen-code-example title="justify: start | center | end | between" [code]="code.justify">
          <div style="display: grid; gap: 0.75rem; width: 100%">
            @for (j of justifies; track j) {
              <div [class]="frame">
                <zen-stack direction="row" [justify]="j" [gap]="8" [padding]="12">
                  <div [class]="box">justify="{{ j }}"</div>
                  <div [class]="box">b</div>
                  <div [class]="box">c</div>
                </zen-stack>
              </div>
            }
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Wrapping</h2>
        <zen-code-example title="wrap lets a row spill onto the next line" [code]="code.wrap">
          <div [class]="frame">
            <zen-stack direction="row" wrap [gap]="8" [padding]="12">
              @for (i of items; track i) {
                <div [class]="box">Item {{ i }}</div>
              }
            </zen-stack>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Nesting + CSS lengths</h2>
        <zen-code-example title="Stacks compose; gap/padding accept any CSS length" [code]="code.nested">
          <div [class]="frame">
            <zen-stack gap="1rem" padding="1rem">
              <zen-stack direction="row" justify="between" align="center">
                <strong class="zen-text-sm zen-text-zen-foreground">Billing</strong>
                <span class="zen-text-xs zen-text-zen-muted-fg">Active</span>
              </zen-stack>
              <zen-stack direction="row" gap="0.5rem">
                <div [class]="box">Save</div>
                <div [class]="box">Cancel</div>
              </zen-stack>
            </zen-stack>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class StackDemo {
  protected readonly code = CODE;
  protected readonly box = BOX;
  protected readonly frame = FRAME;
  protected readonly aligns = ["start", "center", "end", "stretch"] as const;
  protected readonly justifies = ["start", "center", "end", "between"] as const;
  protected readonly items = Array.from({ length: 14 }, (_, i) => i + 1);
}
