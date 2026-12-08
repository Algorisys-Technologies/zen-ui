import { ChangeDetectionStrategy, Component } from "@angular/core";
import { Separator } from "../components/separator/separator";
import { CodeExample } from "./demo-helpers";

const CODE = {
  horizontal: `<div>Section above</div>
<zen-separator />
<div>Section below</div>`,
  vertical: `<div style="display: flex; height: 40px; align-items: center; gap: 0.625rem">
  <span>Blog</span>
  <zen-separator orientation="vertical" />
  <span>Docs</span>
  <zen-separator orientation="vertical" />
  <span>Source</span>
</div>`,
  semantic: `<zen-separator [decorative]="false" />`,
  custom: `<zen-separator class="bg-zen-primary" />
<zen-separator class="bg-zen-error" />`,
};

/** Separator demo — the same sections and examples as React's demos/separator.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Separator, CodeExample],
  template: `
    <div class="demo-page">
      <h1>Separator</h1>
      <p class="lede">
        Horizontal or vertical 1px divider with the same ARIA semantics as Radix's separator. Themed via
        <code>--zen-color-border</code>.
      </p>

      <section class="demo-section">
        <h2>1. Horizontal</h2>
        <zen-code-example title="Default orientation" [code]="code.horizontal">
          <div style="width: 100%">
            <div style="padding: 0.375rem 0">Section above</div>
            <zen-separator />
            <div style="padding: 0.375rem 0">Section below</div>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Vertical</h2>
        <zen-code-example
          title='orientation="vertical"'
          description="Container needs an explicit height so the separator can stretch."
          [code]="code.vertical"
        >
          <div style="display: flex; height: 40px; align-items: center; gap: 0.625rem">
            <span>Blog</span>
            <zen-separator orientation="vertical" />
            <span>Docs</span>
            <zen-separator orientation="vertical" />
            <span>Source</span>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Semantic vs decorative</h2>
        <zen-code-example
          title='[decorative]="false" makes it a real ARIA separator'
          description='Default is decorative (role="none") so screen readers skip it. Pass [decorative]="false" when the separator carries real semantic weight (e.g. between two distinct content regions).'
          [code]="code.semantic"
        >
          <zen-separator [decorative]="false" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Custom color via class</h2>
        <zen-code-example title="Override --zen-color-border or pass utility classes" [code]="code.custom">
          <div style="width: 100%">
            <zen-separator class="zen-bg-zen-primary" />
            <div style="height: 8px"></div>
            <zen-separator class="zen-bg-zen-error" />
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class SeparatorDemo {
  protected readonly code = CODE;
}
