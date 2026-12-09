import { ChangeDetectionStrategy, Component, input, signal } from "@angular/core";

/**
 * CodeExample — a card with a live preview, the code that produced it, and a
 * copy button. The Angular port of React's demos/demo-helpers.tsx, with the same
 * class names (.example, .example-head, .example-preview, .example-code) and
 * demo-helpers.css copied verbatim, so every binding's demo renders alike.
 *
 *   <zen-code-example title="Default" [code]="code.default">
 *     <button zenButton>Click me</button>
 *   </zen-code-example>
 *
 * Rich descriptions (with <code> chips) go in a `description` slot; a plain
 * string can use the `description` input. `noPreview` is React's "omit
 * children": a code-only card.
 */
@Component({
  selector: "zen-code-example",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "example", style: "display: block" },
  template: `
    <div class="example-head">
      <div>
        <h3>{{ title() }}</h3>
        @if (description()) {
          <p>{{ description() }}</p>
        }
        <!-- A rich description: <p description>…</p> (a <p>, which .example-head styles). -->
        <ng-content select="[description]" />
      </div>
      <button type="button" class="example-copy" [class.copied]="copied()" (click)="copy()">
        {{ copied() ? "✓ Copied" : "Copy Code" }}
      </button>
    </div>
    @if (!noPreview()) {
      <div class="example-preview" [style]="previewStyle()">
        <ng-content />
      </div>
    }
    <pre class="example-code"><code>{{ code() }}</code></pre>
  `,
})
export class CodeExample {
  readonly title = input.required<string>();
  readonly description = input<string>();
  readonly code = input.required<string>();
  readonly noPreview = input(false);
  readonly previewStyle = input<Record<string, string> | string | null>(null);
  protected readonly copied = signal(false);

  protected copy(): void {
    navigator.clipboard
      .writeText(this.code())
      .then(() => {
        this.copied.set(true);
        setTimeout(() => this.copied.set(false), 1500);
      })
      .catch((err: unknown) => console.error("Failed to copy:", err));
  }
}
