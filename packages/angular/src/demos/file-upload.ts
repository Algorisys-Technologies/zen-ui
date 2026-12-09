import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { FileUpload, type FileRejection } from "../components/file-upload/file-upload";
import { toast } from "../components/toast/use-toast";
import { CodeExample } from "./demo-helpers";

const CODE = {
  single: `files = signal<File[]>([]);

<zen-file-upload
  [(value)]="files"
  accept="image/*,.pdf"
  [maxSize]="5 * 1024 * 1024"
  (error)="toast({ variant: 'destructive', title: $event[0].message })"
/>`,
  multiple: `<zen-file-upload
  multiple
  [maxFiles]="5"
  [(value)]="files"
  accept=".png,.jpg,.jpeg,.pdf"
  [maxSize]="10 * 1024 * 1024"
/>`,
  label: `<zen-file-upload
  helperText="JPG / PNG / PDF · up to 10 MB"
  accept=".jpg,.png,.pdf"
  [maxSize]="10 * 1024 * 1024"
>
  <span label>Drop your ID here, or <span class="zen-text-zen-primary zen-underline">browse</span></span>
</zen-file-upload>`,
  disabled: `<zen-file-upload disabled />`,
  hidden: `files = signal<File[]>([]);

<zen-file-upload multiple [showFileList]="false" [(value)]="files" />
<my-own-file-grid [files]="files()" />`,
};

/** FileUpload demo — the same sections and examples as React's demos/file-upload.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FileUpload, CodeExample],
  template: `
    <div class="demo-page">
      <h1>FileUpload (new — shadcn-style)</h1>
      <p class="lede">
        Drag-and-drop zone around a native <code>&lt;input type="file"&gt;</code>. No external dep. Built-in size + MIME
        validation, file list with remove buttons, full keyboard a11y, form-submission friendly.
      </p>

      <section class="demo-section">
        <h2>1. Single file</h2>
        <zen-code-example title="Default — replaces on each new selection" [code]="code.single">
          <div style="width: 100%; max-width: 480px">
            <zen-file-upload [(value)]="single" accept="image/*,.pdf" [maxSize]="5 * 1024 * 1024" (error)="rejectOne($event)" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Multiple files</h2>
        <zen-code-example title="multiple + maxFiles" [code]="code.multiple">
          <div style="width: 100%; max-width: 480px">
            <zen-file-upload
              multiple
              [maxFiles]="5"
              [(value)]="many"
              accept=".png,.jpg,.jpeg,.pdf"
              [maxSize]="10 * 1024 * 1024"
              (error)="rejectEach($event)"
            />
            <div style="margin-top: 8px; font-size: 0.8125rem; color: var(--zen-color-muted-fg)">{{ many().length }} file(s) selected</div>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Custom label + helper</h2>
        <zen-code-example title="label + helperText override the defaults" [code]="code.label">
          <div style="width: 100%; max-width: 480px">
            <zen-file-upload helperText="JPG / PNG / PDF · up to 10 MB" accept=".jpg,.png,.pdf" [maxSize]="10 * 1024 * 1024">
              <span label>Drop your ID here, or <span style="color: var(--zen-color-primary); text-decoration: underline">browse</span></span>
            </zen-file-upload>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Disabled</h2>
        <zen-code-example title="disabled prop blocks click + drag" [code]="code.disabled">
          <div style="width: 100%; max-width: 480px">
            <zen-file-upload disabled helperText="Upload paused — verify your email first" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Hidden file list</h2>
        <zen-code-example
          title='[showFileList]="false" — render the list yourself'
          description="Useful when the surrounding layout shows the file list elsewhere (e.g., a preview grid)."
          [code]="code.hidden"
        >
          <div style="width: 100%; max-width: 480px">
            <zen-file-upload multiple [showFileList]="false" />
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class FileUploadDemo {
  protected readonly code = CODE;
  protected readonly single = signal<File[]>([]);
  protected readonly many = signal<File[]>([]);

  protected rejectOne(rejs: FileRejection[]): void {
    toast({ variant: "destructive", title: "File rejected", description: rejs[0]!.message });
  }
  protected rejectEach(rejs: FileRejection[]): void {
    for (const r of rejs) toast({ variant: "warning", title: "File rejected", description: r.message });
  }
}
