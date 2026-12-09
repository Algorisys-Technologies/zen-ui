import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { RichText } from "../components/rich-text/rich-text";
import { CodeExample } from "./demo-helpers";

const CODE = {
  controlled: `html = signal("<p>Hello…</p>");

<zen-rich-text [(value)]="html" placeholder="Write something…" />`,
  output: `// html signal`,
  math: `<zen-rich-text [(value)]="html" math />

// anywhere else the same HTML is shown
const rendered = await renderMath(html);`,
  upload: `<zen-rich-text
  [(value)]="html"
  [onImageUpload]="upload"
/>

upload = async (file: File) => {
  const body = new FormData();
  body.append("file", file);
  const res = await fetch("/api/uploads", { method: "POST", body });
  return (await res.json()).url;
};`,
};

/** RichText demo — the same sections and examples as React's demos/rich-text.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RichText, CodeExample],
  template: `
    <div class="demo-page">
      <h1>RichText</h1>
      <p class="lede">
        WYSIWYG editor written for this binding — no <code>jodit</code>, no editor library, nothing to install and no
        stylesheet to import. <code>(change)</code> and the value fire on blur (Jodit's commit point, kept so the two
        bindings agree). The toolbar is one tab stop with arrow keys; every command is a Selection/Range edit, and the
        HTML is sanitised against an allow-list on the way in, on paste and on the way out.
      </p>

      <section class="demo-section">
        <h2>1. Controlled editor</h2>
        <zen-code-example title="[(value)] / (change)" [code]="code.controlled">
          <div style="width: 100%">
            <zen-rich-text [(value)]="html" placeholder="Write something…" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Current HTML</h2>
        <zen-code-example title="(change) output (updates on blur)" [code]="code.output">
          <pre
            style="margin: 0; padding: 12px; width: 100%; overflow-x: auto; font-size: 0.75rem; background: var(--zen-color-muted); border-radius: 6px; color: var(--zen-color-foreground)"
            >{{ html() }}</pre
          >
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Maths</h2>
        <zen-code-example
          title="math, rendered as MathML beneath the editor"
          description="Write $…$ inline and $$…$$ for a display equation. The editor keeps the TeX source, which is the only form that survives a round trip through storage; the rendered form is a preview underneath. React loads KaTeX for this; here core converts the TeX to MathML, which the browser draws itself, so there is no stylesheet to import. renderMath is exported, so the question a candidate sees and the printed report render the same string the same way."
          [code]="code.math"
        >
          <div style="width: 100%">
            <zen-rich-text [(value)]="maths" math />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Image uploads</h2>
        <zen-code-example
          title="onImageUpload, so the HTML holds a URL"
          description="Without it a dropped or pasted image is inlined as a base64 data URI, which works and quietly puts megabytes inside the HTML you store. With it, each file goes to your handler and the URL it resolves to is what gets embedded. Uploading is yours; this demo hands back a blob URL in place of a server's."
          [code]="code.upload"
        >
          <div class="zen-flex zen-w-full zen-flex-col zen-gap-2">
            <zen-rich-text [(value)]="withImage" [onImageUpload]="uploadImage" />
            <p class="zen-m-0 zen-text-xs zen-text-zen-muted-fg" data-testid="rich-text-uploads">
              {{ uploads().length ? "Uploaded: " + uploads().join("; ") : "No uploads yet." }}
            </p>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class RichTextDemo {
  protected readonly code = CODE;
  protected readonly html = signal("<p>Hello from <strong>zen-ui</strong> 👋</p>");
  protected readonly maths = signal(
    "<p>The roots of $ax^2 + bx + c = 0$ are</p><p>$$x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$$</p>",
  );
  protected readonly withImage = signal("<p>Drop or paste an image here.</p>");
  protected readonly uploads = signal<string[]>([]);

  /* Stands in for a real upload: a blob URL is what a server would hand back as
     a CDN path. The point is what lands in the HTML — a URL, not a data URI. */
  protected readonly uploadImage = async (file: File): Promise<string> => {
    const url = URL.createObjectURL(file);
    this.uploads.update((u) => [...u, `${file.name} (${file.size} bytes) → ${url}`]);
    return url;
  };
}
