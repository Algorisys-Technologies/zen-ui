import { ChangeDetectionStrategy, Component } from "@angular/core";
import { Skeleton } from "../components/skeleton/skeleton";
import { CodeExample } from "./demo-helpers";

const CODE = {
  single: `<zen-skeleton class="h-4 w-64" />`,
  paragraph: `<div class="flex flex-col gap-2">
  <zen-skeleton class="h-4 w-full" />
  <zen-skeleton class="h-4 w-11/12" />
  <zen-skeleton class="h-4 w-9/12" />
</div>`,
  avatar: `<zen-skeleton class="h-10 w-10 rounded-zen-full" />`,
  card: `<div class="flex items-center gap-3">
  <zen-skeleton class="h-12 w-12 rounded-zen-full" />
  <div class="flex flex-col gap-2 flex-1">
    <zen-skeleton class="h-4 w-1/2" />
    <zen-skeleton class="h-3 w-3/4" />
  </div>
</div>`,
  rows: `@for (row of rows; track row) {
  <div class="flex gap-4">
    <zen-skeleton class="h-4 w-20" />
    <zen-skeleton class="h-4 w-32" />
    <zen-skeleton class="h-4 w-16" />
  </div>
}`,
  custom: `<zen-skeleton class="h-4 w-32 bg-zen-primary-soft" />`,
};

/** Skeleton demo — the same sections and examples as React's demos/skeleton.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Skeleton, CodeExample],
  template: `
    <div class="demo-page">
      <h1>Skeleton</h1>
      <p class="lede">
        Loading placeholder. Animated muted box. Size and shape are entirely up to the consumer via utility classes —
        use one per visual block you're standing in for.
      </p>

      <section class="demo-section">
        <h2>1. Single line</h2>
        <zen-code-example title="class controls dimensions" [code]="code.single">
          <zen-skeleton class="zen-h-4 zen-w-64" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Paragraph</h2>
        <zen-code-example title="Stack multiple lines" [code]="code.paragraph">
          <div style="display: flex; flex-direction: column; gap: 8px; width: 100%; max-width: 480px">
            <zen-skeleton class="zen-h-4 zen-w-full" />
            <zen-skeleton class="zen-h-4 zen-w-11/12" />
            <zen-skeleton class="zen-h-4 zen-w-9/12" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Avatar placeholder</h2>
        <zen-code-example title="rounded-zen-full for circular shapes" [code]="code.avatar">
          <zen-skeleton class="zen-h-10 zen-w-10 zen-rounded-zen-full" />
          <zen-skeleton class="zen-h-12 zen-w-12 zen-rounded-zen-full" />
          <zen-skeleton class="zen-h-16 zen-w-16 zen-rounded-zen-full" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Card placeholder</h2>
        <zen-code-example title="Compose skeletons to mimic the final layout" [code]="code.card">
          <div style="display: flex; align-items: center; gap: 12px; width: 100%; max-width: 480px">
            <zen-skeleton class="zen-h-12 zen-w-12 zen-rounded-zen-full" />
            <div style="display: flex; flex-direction: column; gap: 8px; flex: 1">
              <zen-skeleton class="zen-h-4 zen-w-1/2" />
              <zen-skeleton class="zen-h-3 zen-w-3/4" />
            </div>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Table row</h2>
        <zen-code-example title="Repeat in a list" [code]="code.rows">
          <div style="display: flex; flex-direction: column; gap: 8px; width: 100%; max-width: 480px">
            @for (row of rows; track row) {
              <div style="display: flex; gap: 16px">
                <zen-skeleton class="zen-h-4 zen-w-20" />
                <zen-skeleton class="zen-h-4 zen-w-32" />
                <zen-skeleton class="zen-h-4 zen-w-16" />
              </div>
            }
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Custom background via class</h2>
        <zen-code-example title="Override the muted background" [code]="code.custom">
          <zen-skeleton class="zen-h-4 zen-w-32 zen-bg-zen-primary-soft" />
          <zen-skeleton class="zen-h-4 zen-w-32 zen-bg-zen-success-soft" />
          <zen-skeleton class="zen-h-4 zen-w-32 zen-bg-zen-error-soft" />
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class SkeletonDemo {
  protected readonly code = CODE;
  protected readonly rows = [0, 1, 2];
}
