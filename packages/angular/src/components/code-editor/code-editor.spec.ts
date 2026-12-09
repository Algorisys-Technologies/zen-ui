import { Component, signal } from "@angular/core";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { form, FormField } from "@angular/forms/signals";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { CODE_LANGUAGES, CodeEditor, IDEWindow, type CodeEditorHandle, type CodeFile } from "./code-editor";

const editor = () => screen.getByRole("textbox") as HTMLTextAreaElement;
/** Put the caret at `at` in the focused editor. */
const caretAt = (el: HTMLTextAreaElement, at: number) => {
  el.focus();
  el.setSelectionRange(at, at);
};
const painted = (host: Element) => host.querySelector("pre")!;

describe("CodeEditor", () => {
  it("is a multi-line textbox named by the locale, holding the value", async () => {
    await render(`<zen-code-editor language="python" value="x = 1" />`, { imports: [CodeEditor] });
    const box = editor();
    expect(box.tagName).toBe("TEXTAREA");
    expect(box).toHaveAccessibleName("Code editor");
    expect(box.value).toBe("x = 1");
    expect(box).toHaveAttribute("spellcheck", "false");
  });

  it("paints tokens in the <pre> under it, text identical to the value", async () => {
    const { container } = await render(`<zen-code-editor language="python" value="def f(): # hi" />`, { imports: [CodeEditor] });
    const pre = painted(container);
    await vi.waitFor(() => expect(pre.querySelector(".ce-k")?.textContent).toBe("def"));
    expect(pre.querySelector(".ce-c")?.textContent).toBe("# hi");
    expect(pre.textContent).toBe("def f(): # hi");
    expect(pre).toHaveAttribute("aria-hidden", "true");
  });

  it("[(value)] emits on every keystroke, and (change) with it", async () => {
    const changes: string[] = [];
    @Component({
      imports: [CodeEditor],
      template: `<zen-code-editor language="plaintext" [(value)]="code" (change)="changes.push($event)" />`,
    })
    class Host {
      code = signal("");
      changes = changes;
    }
    const { fixture } = await render(Host);
    caretAt(editor(), 0);
    await realUser.keyboard("ab");
    expect(fixture.componentInstance.code()).toBe("ab");
    expect(changes).toEqual(["a", "ab"]);
  });

  it("Monaco's keys: auto-close, overtype, Enter indents after a block header, Tab, Shift+Tab", async () => {
    const values: string[] = [];
    await render(`<zen-code-editor language="python" (change)="values.push($event)" />`, {
      imports: [CodeEditor],
      componentProperties: { values },
    });
    const box = editor();
    caretAt(box, 0);
    await realUser.keyboard("def f(x):{Enter}return [[1");
    expect(box.value).toBe("def f(x):\n  return [1]");
    await realUser.keyboard("]");
    expect(box.value).toBe("def f(x):\n  return [1]");
    expect(box.selectionStart).toBe(box.value.length);
    box.setSelectionRange(0, box.value.length);
    await realUser.keyboard("{Tab}");
    expect(box.value).toBe("  def f(x):\n    return [1]");
    await realUser.keyboard("{Shift>}{Tab}{/Shift}");
    expect(box.value).toBe("def f(x):\n  return [1]");
    expect(values.at(-1)).toBe("def f(x):\n  return [1]");
  });

  it("detects the value's indentation (4 spaces) as Monaco does", async () => {
    await render(`<zen-code-editor language="python" [value]="v" />`, {
      imports: [CodeEditor],
      componentProperties: { v: "def f():\n    pass\n" },
    });
    const box = editor();
    caretAt(box, box.value.length);
    await realUser.keyboard("{Tab}");
    expect(box.value).toBe("def f():\n    pass\n    ");
  });

  it("Enter between braces splits onto three lines; Backspace undoes an auto pair", async () => {
    await render(`<zen-code-editor language="typescript" />`, { imports: [CodeEditor] });
    const box = editor();
    caretAt(box, 0);
    await realUser.keyboard("f() {{");
    expect(box.value).toBe("f() {}");
    await realUser.keyboard("{Enter}");
    expect(box.value).toBe("f() {\n  \n}");
    expect(box.selectionStart).toBe(8);
    await realUser.keyboard("(");
    expect(box.value).toBe("f() {\n  ()\n}");
    await realUser.keyboard("{Backspace}");
    expect(box.value).toBe("f() {\n  \n}");
  });

  it("Ctrl+/ toggles a comment; Ctrl+Z undoes by word, Ctrl+Shift+Z redoes", async () => {
    await render(`<zen-code-editor language="python" />`, { imports: [CodeEditor] });
    const box = editor();
    caretAt(box, 0);
    await realUser.keyboard("ab cd");
    await realUser.keyboard("{Control>}/{/Control}");
    expect(box.value).toBe("# ab cd");
    await realUser.keyboard("{Control>}z{/Control}");
    expect(box.value).toBe("ab cd");
    await realUser.keyboard("{Control>}z{/Control}");
    expect(box.value).toBe("ab");
    await realUser.keyboard("{Control>}{Shift>}z{/Shift}{/Control}");
    expect(box.value).toBe("ab cd");
  });

  it("Ctrl+Enter emits (run) with the text and does not insert a line", async () => {
    const run = vi.fn();
    await render(`<zen-code-editor language="python" value="print(1)" (run)="run($event)" />`, {
      imports: [CodeEditor],
      componentProperties: { run },
    });
    caretAt(editor(), 8);
    await realUser.keyboard("{Control>}{Enter}{/Control}");
    expect(run).toHaveBeenCalledWith("print(1)");
    expect(editor().value).toBe("print(1)");
  });

  it("readOnly: typing changes nothing, Tab leaves the editor", async () => {
    const change = vi.fn();
    await render(`<zen-code-editor readOnly value="locked" (change)="change($event)" /><button>after</button>`, {
      imports: [CodeEditor],
      componentProperties: { change },
    });
    const box = editor();
    caretAt(box, 0);
    await realUser.keyboard("x{Enter}{Backspace}");
    expect(box.value).toBe("locked");
    expect(change).not.toHaveBeenCalled();
    await realUser.keyboard("{Tab}");
    expect(screen.getByRole("button", { name: "after" })).toHaveFocus();
  });

  it("Ctrl+M makes Tab move focus, so the editor is not a keyboard trap", async () => {
    await render(`<zen-code-editor /><button>after</button>`, { imports: [CodeEditor] });
    caretAt(editor(), 0);
    await realUser.keyboard("{Control>}m{/Control}{Tab}");
    expect(screen.getByRole("button", { name: "after" })).toHaveFocus();
    expect(editor().value).toBe("");
  });

  it("line numbers, the active line, and lineNumbers=false", async () => {
    const { container, rerender } = await render(`<zen-code-editor [value]="v" [lineNumbers]="ln" />`, {
      imports: [CodeEditor],
      componentProperties: { v: "a\nb\nc", ln: true },
    });
    const gutter = () => container.querySelector(".ce-gutter");
    expect([...gutter()!.children].map((d) => d.textContent)).toEqual(["1", "2", "3"]);
    const box = editor();
    caretAt(box, 3);
    box.dispatchEvent(new Event("select"));
    await vi.waitFor(() => expect(gutter()!.querySelector(".ce-active")?.textContent).toBe("2"));
    await rerender({ componentProperties: { v: "a\nb\nc", ln: false } });
    expect(gutter()).toBeNull();
  });

  it("boxes the bracket matching the one at the caret", async () => {
    const { container } = await render(`<zen-code-editor language="javascript" value="f(a[0])" />`, { imports: [CodeEditor] });
    const box = editor();
    caretAt(box, 1);
    box.dispatchEvent(new Event("select"));
    await vi.waitFor(() => expect([...container.querySelectorAll(".ce-match")].map((s) => s.textContent)).toEqual(["(", ")"]));
  });

  it("colours bracket pairs by depth", async () => {
    const { container } = await render(`<zen-code-editor language="javascript" value="([{}])" />`, { imports: [CodeEditor] });
    await vi.waitFor(() => expect(container.querySelector("pre .ce-b2")?.textContent).toBe("{"));
    expect([...container.querySelectorAll("pre .ce-b0")].map((s) => s.textContent)).toEqual(["(", ")"]);
  });

  it("follows the document's theme unless one is given", async () => {
    const { container } = await render(`<zen-code-editor /><zen-code-editor theme="dark" />`, { imports: [CodeEditor] });
    const [a, b] = [...container.querySelectorAll(".ce-surface")];
    expect(a).toHaveAttribute("data-theme-mode", "light");
    expect(b).toHaveAttribute("data-theme-mode", "dark");
    document.documentElement.setAttribute("data-theme", "dark");
    try {
      await vi.waitFor(() => expect(a).toHaveAttribute("data-theme-mode", "dark"));
    } finally {
      document.documentElement.removeAttribute("data-theme");
    }
  });

  it("reactive forms: value in, value out, touched on blur, disabled", async () => {
    const control = new FormControl("x", { nonNullable: true });
    await render(`<zen-code-editor [formControl]="control" />`, {
      imports: [CodeEditor, ReactiveFormsModule],
      componentProperties: { control },
    });
    const box = editor();
    expect(box.value).toBe("x");
    caretAt(box, 1);
    await realUser.keyboard("y");
    expect(control.value).toBe("xy");
    control.setValue("reset");
    await vi.waitFor(() => expect(box.value).toBe("reset"));
    box.blur();
    expect(control.touched).toBe(true);
    control.disable();
    await vi.waitFor(() => expect(box).toBeDisabled());
  });

  it("signal forms bind it with [formField]", async () => {
    @Component({ imports: [CodeEditor, FormField], template: `<zen-code-editor [formField]="f.code" />` })
    class Host {
      model = signal({ code: "a" });
      f = form(this.model);
    }
    const { fixture } = await render(Host);
    const box = editor();
    await vi.waitFor(() => expect(box.value).toBe("a"));
    caretAt(box, 1);
    await realUser.keyboard("b");
    expect(fixture.componentInstance.model().code).toBe("ab");
  });

  it("(mount) hands over a handle whose setValue is one undoable edit", async () => {
    let handle: CodeEditorHandle | undefined;
    await render(`<zen-code-editor value="a" (mount)="got($event.editor)" />`, {
      imports: [CodeEditor],
      componentProperties: { got: (e: CodeEditorHandle) => (handle = e) },
    });
    await vi.waitFor(() => expect(handle).toBeDefined());
    handle!.setValue("b");
    expect(editor().value).toBe("b");
    expect(handle!.getValue()).toBe("b");
    editor().focus();
    await realUser.keyboard("{Control>}z{/Control}");
    expect(editor().value).toBe("a");
  });

  it("minimap draws a canvas only when asked", async () => {
    const { container } = await render(`<zen-code-editor minimap value="a" /><zen-code-editor value="b" />`, { imports: [CodeEditor] });
    expect(container.querySelectorAll("canvas")).toHaveLength(1);
  });

  it("code reads left to right inside an RTL page", async () => {
    const { container } = await render(`<div dir="rtl"><zen-code-editor value="a" /></div>`, { imports: [CodeEditor] });
    expect(getComputedStyle(container.querySelector("textarea")!).direction).toBe("ltr");
  });

  it("exports React's language list", () => {
    expect(CODE_LANGUAGES).toContain("python");
    expect(CODE_LANGUAGES).toHaveLength(18);
  });
});

describe("IDEWindow", () => {
  const FILES: CodeFile[] = [
    { path: "src/a.ts", language: "typescript", content: "const a = 1;\n" },
    { path: "src/b.ts", language: "typescript", content: "const b = 2;\n" },
    { path: "tests/a.test.ts", language: "typescript", readOnly: true, content: "test()\n" },
  ];

  it("lists the files in a named nav, the first current, with an RO badge", async () => {
    await render(`<zen-ide-window [files]="files" />`, { imports: [IDEWindow], componentProperties: { files: FILES } });
    const nav = screen.getByRole("navigation", { name: "Files" });
    const buttons = [...nav.querySelectorAll("button")];
    expect(buttons.map((b) => b.textContent!.replace(/\s+/g, " ").trim())).toEqual(["src/a.ts", "src/b.ts", "tests/a.test.tsRO"]);
    expect(buttons[0]).toHaveAttribute("aria-current", "true");
    expect(screen.getByTitle("Read only")).toHaveTextContent("RO");
    expect(editor().value).toBe("const a = 1;\n");
  });

  it("switching files remounts the editor (no shared undo), emits activePathChange and locks a read-only file", async () => {
    const changes: { path: string; content: string }[] = [];
    const paths: string[] = [];
    await render(`<zen-ide-window [files]="files" (fileChange)="changes.push($event)" (activePathChange)="paths.push($event)" />`, {
      imports: [IDEWindow],
      componentProperties: { files: FILES, changes, paths },
    });
    const first = editor();
    caretAt(first, 0);
    await realUser.keyboard("x");
    expect(changes).toEqual([{ path: "src/a.ts", content: "xconst a = 1;\n" }]);
    await realUser.click(screen.getByRole("button", { name: "src/b.ts" }));
    expect(paths).toEqual(["src/b.ts"]);
    await vi.waitFor(() => expect(editor().value).toBe("const b = 2;\n"));
    expect(editor()).not.toBe(first);
    caretAt(editor(), 0);
    await realUser.keyboard("{Control>}z{/Control}");
    expect(editor().value).toBe("const b = 2;\n");
    await realUser.click(screen.getByRole("button", { name: /tests\/a\.test\.ts/ }));
    await vi.waitFor(() => expect(editor()).toHaveAttribute("readonly"));
  });

  it("defaultActivePath and the toolbar slot", async () => {
    await render(`<zen-ide-window [files]="files" defaultActivePath="src/b.ts"><button toolbar>Run tests</button></zen-ide-window>`, {
      imports: [IDEWindow],
      componentProperties: { files: FILES },
    });
    expect(editor().value).toBe("const b = 2;\n");
    expect(screen.getByRole("button", { name: "Run tests" }).parentElement).not.toHaveClass("zen-hidden");
  });
});
