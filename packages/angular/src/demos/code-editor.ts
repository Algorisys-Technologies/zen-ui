import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { CodeEditor, IDEWindow, type CodeFile } from "../components/code-editor/code-editor";
import { Button } from "../components/button/button";
import { CodeExample } from "./demo-helpers";

const PY = `def two_sum(nums, target):
    seen = {}
    for i, n in enumerate(nums):
        if target - n in seen:
            return [seen[target - n], i]
        seen[n] = i
    return []
`;

const FILES: CodeFile[] = [
  { path: "src/solution.ts", language: "typescript", content: "export const solve = (n: number) => n * 2;\n" },
  { path: "src/helpers.ts", language: "typescript", content: "export const clamp = (n: number) => Math.max(0, n);\n" },
  {
    path: "tests/solution.test.ts",
    language: "typescript",
    readOnly: true,
    content: "import { solve } from '../src/solution';\n\ntest('doubles', () => {\n  expect(solve(2)).toBe(4);\n});\n",
  },
];

const CODE = {
  basic: `<zen-code-editor language="python" [(value)]="code" />`,
  run: `<zen-code-editor
  language="python"
  [(value)]="code"
  (run)="runOnServer($event)"
/>`,
  readOnly: `<zen-code-editor language="typescript" [value]="tests" readOnly />`,
  ide: `<zen-ide-window [files]="files()" (fileChange)="update($event.path, $event.content)">
  <button zenButton size="sm" toolbar>Run tests</button>
</zen-ide-window>`,
  noMonaco: `// nothing to install: the editor and its highlighting are zen-ui's own`,
  forms: `<zen-code-editor language="sql" [formControl]="query" />
<zen-code-editor language="sql" [formField]="f.query" />`,
  mount: `<zen-code-editor (mount)="editor = $event.editor" />

editor.setValue(template);   // one undoable edit
editor.focus();`,
};

/** CodeEditor / IDEWindow demo — React's demos/code-editor.tsx, sections 5–7 retold for an editor with no Monaco. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CodeEditor, IDEWindow, Button, CodeExample, ReactiveFormsModule],
  template: `
    <div class="demo-page">
      <h1>CodeEditor &amp; IDEWindow</h1>
      <p class="lede">
        A code surface for a coding kata, written for this binding: a native <code>&lt;textarea&gt;</code> over a
        highlighted copy of its text, with Monaco's keys — auto-closing brackets, auto-indent on Enter, Tab and
        Shift+Tab, Ctrl+/ comments, undo by word, bracket matching. There is no Monaco and nothing to install: an app
        that shows code pays for a tokenizer, not for an IDE.
      </p>

      <section class="demo-section">
        <h2>1. A language and a value</h2>
        <zen-code-example
          title="What the wrapper adds is consistency"
          description="The zen theme rather than a hardcoded vs-dark, a font size that is an input rather than a magic number, and read-only. That sounds small until you count the copies: the assessment product this was built for renders its editor at 16px on one screen and 14px on another, each with its own duplicate options object disabling the minimap."
          [code]="code.basic"
        >
          <zen-code-editor language="python" [(value)]="src" height="14rem" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Running it is yours</h2>
        <zen-code-example
          title="(run), wired to Ctrl/Cmd+Enter"
          description="It does not execute code. Execution is a sandbox, a container, a rate limit and an auth boundary — a component that owned it would be wrong for every consumer. The chord is here because a candidate who has to reach for the mouse to run their code notices."
          [code]="code.run"
        >
          <div style="display: flex; flex-direction: column; gap: 8px">
            <zen-code-editor language="python" [(value)]="src" height="10rem" (run)="onRun($event)" />
            <p style="margin: 0; font-size: 12px; color: var(--zen-color-muted-fg)">
              Ctrl/Cmd+Enter in the editor → <code>{{ ran() }}</code>
            </p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Read-only</h2>
        <zen-code-example
          title="For the test file a candidate must not edit"
          description="readOnly locks the buffer without greying it out, so the code stays readable — which is the point of showing it. Tab moves focus on, since there is nothing to indent."
          [code]="code.readOnly"
        >
          <zen-code-editor language="typescript" [value]="tests" readOnly height="8rem" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. IDEWindow</h2>
        <zen-code-example
          title="A file list beside the editor"
          description="A flat list rather than a folder tree: a tree needs expand state, drag-to-move and rename to be worth having, and a half-tree is worse than an honest list. Paths still read as paths. A read-only file gets an RO badge and locks the editor. Switching files remounts the editor, so Ctrl+Z in one file cannot undo an edit in another."
          [code]="code.ide"
        >
          <zen-ide-window [files]="files()" height="16rem" (fileChange)="update($event.path, $event.content)">
            <button zenButton size="sm" toolbar>Run tests</button>
          </zen-ide-window>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Without Monaco installed</h2>
        <zen-code-example
          title="There is nothing to install"
          description="React's CodeEditor wraps Monaco, an optional peer dependency, and says what to install when it is missing. This one draws the editor itself — the highlighting is core's own tokenizer for the same eighteen languages — so there is no missing-dependency state to handle and no network fetch before the first keystroke."
          [code]="code.noMonaco"
        >
          <p style="margin: 0; font-size: 14px; color: var(--zen-color-muted-fg)">
            Every editor on this page is the same component, with no peer dependency behind it.
          </p>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Hosting Monaco yourself</h2>
        <zen-code-example
          title="Forms, where React has loaderConfig"
          description="React's loaderConfig points Monaco's loader at a copy you host. With no loader there is nothing to point, so this section shows what the Angular editor has instead: it is a form control, for reactive forms and for signal forms, and marks itself touched when focus leaves."
          [code]="code.forms"
        >
          <div style="display: flex; flex-direction: column; gap: 8px">
            <zen-code-editor language="sql" [formControl]="query" height="6rem" />
            <p style="margin: 0; font-size: 12px; color: var(--zen-color-muted-fg)" data-testid="code-editor-form-state">
              {{ query.touched ? "touched" : "untouched" }} · {{ queryLines() }} lines
            </p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>7. While it loads</h2>
        <zen-code-example
          title="(mount), where React has loading"
          description="Monaco arrives over the network, so React's editor has a moment with no editor in it, and loading fills it. This editor is there on first render, so there is no such moment. (mount) hands over a handle — getValue, setValue as one undoable edit, focus — at the point React hands over Monaco's."
          [code]="code.mount"
        >
          <div style="display: flex; flex-direction: column; gap: 8px">
            <zen-code-editor language="python" [(value)]="src" height="10rem" (mount)="editor = $event.editor" />
            <div><button zenButton size="sm" variant="outline" (click)="reset()">Reset to the starter code</button></div>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class CodeEditorDemo {
  protected readonly code = CODE;
  protected readonly src = signal(PY);
  protected readonly query = new FormControl("select id, name\nfrom customers\nwhere active = true;\n", { nonNullable: true });
  protected readonly queryLines = signal(this.query.value.split("\n").length);

  constructor() {
    this.query.valueChanges.pipe(takeUntilDestroyed()).subscribe((v) => this.queryLines.set(v.split("\n").length));
  }
  protected readonly files = signal(FILES);
  protected readonly ran = signal("—");
  protected readonly tests = FILES[2]!.content;
  protected editor: { setValue(v: string): void; focus(): void } | null = null;

  protected onRun(src: string): void {
    this.ran.set(`ran ${src.split("\n").length} lines at ${new Date().toLocaleTimeString()}`);
  }

  protected update(path: string, content: string): void {
    this.files.update((fs) => fs.map((f) => (f.path === path ? { ...f, content } : f)));
  }

  protected reset(): void {
    this.editor?.setValue(PY);
    this.editor?.focus();
  }
}
