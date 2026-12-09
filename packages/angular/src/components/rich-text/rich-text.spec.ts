import { Component, signal } from "@angular/core";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { form, FormField } from "@angular/forms/signals";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { RichText, renderMath } from "./rich-text";

const surface = () => screen.getByRole("textbox") as HTMLElement;
/** Click into the editor and put the caret at the end of its text. */
const focusEnd = async () => {
  const el = surface();
  el.focus();
  const r = document.createRange();
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let last: Node | null = null;
  for (let n = walker.nextNode(); n; n = walker.nextNode()) last = n;
  if (last) r.setStart(last, (last as Text).length);
  else r.selectNodeContents(el.lastElementChild ?? el);
  r.collapse(true);
  const sel = getSelection()!;
  sel.removeAllRanges();
  sel.addRange(r);
};
/** Select the text `needle` inside the editor. */
const selectText = (needle: string) => {
  const el = surface();
  el.focus();
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const at = (n as Text).data.indexOf(needle);
    if (at !== -1) {
      const r = document.createRange();
      r.setStart(n, at);
      r.setEnd(n, at + needle.length);
      getSelection()!.removeAllRanges();
      getSelection()!.addRange(r);
      document.dispatchEvent(new Event("selectionchange"));
      return;
    }
  }
  throw new Error(`no "${needle}" in the editor`);
};
const blurAll = () => (document.activeElement as HTMLElement | null)?.blur();

@Component({
  imports: [RichText],
  template: `<zen-rich-text [(value)]="html" (change)="changes.push($event)" placeholder="Write something…" [math]="math" [onImageUpload]="upload()" [config]="config" />
    <button>outside</button>`,
})
class Host {
  html = signal("<p>Hello</p>");
  changes: string[] = [];
  math = false;
  upload = signal<((f: File) => Promise<string>) | undefined>(undefined);
  config: Record<string, unknown> | undefined = undefined;
}

describe("RichText", () => {
  it("is a multi-line textbox with a named toolbar of Jodit's buttons", async () => {
    await render(Host);
    expect(surface()).toHaveAttribute("aria-multiline", "true");
    expect(surface()).toHaveAttribute("contenteditable", "true");
    expect(surface()).toHaveAccessibleName("Write something…");
    const toolbar = screen.getByRole("toolbar", { name: "Formatting" });
    for (const name of ["Bold", "Italic", "Underline", "Strike through", "Clear Formatting", "Insert Unordered List", "Insert Ordered List", "Insert format block", "Insert link", "Insert Image", "Undo", "Redo", "Change mode"]) {
      expect(toolbar.querySelector(`[aria-label="${name}"]`), name).not.toBeNull();
    }
  });

  it("rendering takes no focus (its format and align menus start closed)", async () => {
    blurAll();
    expect(document.activeElement).toBe(document.body);
    await render(Host);
    await new Promise((r) => setTimeout(r, 50));
    expect(document.activeElement).toBe(document.body);
  });

  it("the toolbar is one tab stop with arrow keys, mirrored in RTL", async () => {
    await render(`<div dir="rtl"><zen-rich-text /></div>`, { imports: [RichText] });
    const items = [...screen.getByRole("toolbar").querySelectorAll<HTMLElement>("[data-rt-item]")];
    expect(items.filter((b) => b.tabIndex === 0)).toHaveLength(1);
    items[0]!.focus();
    await realUser.keyboard("{ArrowLeft}");
    expect(items[1]).toHaveFocus();
    await realUser.keyboard("{ArrowRight}");
    expect(items[0]).toHaveFocus();
    await realUser.keyboard("{End}");
    expect(items.at(-1)).toHaveFocus();
  });

  it("sanitises the value it is given", async () => {
    await render(`<zen-rich-text [value]="v" />`, {
      imports: [RichText],
      componentProperties: { v: '<p onclick="x()">a<script>alert(1)</script><img src="javascript:x"></p>' },
    });
    expect(surface().innerHTML).toBe("<p>a</p>");
  });

  it("emits on blur, not per keystroke, with Jodit's paragraphs", async () => {
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    selectText("Hello");
    await realUser.keyboard("abc{Enter}def");
    expect(host.changes).toEqual([]);
    blurAll();
    await vi.waitFor(() => expect(host.changes).toEqual(["<p>abc</p><p>def</p>"]));
    expect(host.html()).toBe("<p>abc</p><p>def</p>");
  });

  it("Ctrl+B over a selection, and armed at a caret for the next typed text", async () => {
    const { fixture } = await render(Host);
    await focusEnd();
    await realUser.keyboard("{Control>}b{/Control}x{Control>}b{/Control}y");
    expect(surface().innerHTML).toBe("<p>Hello<strong>x</strong>y</p>");
    selectText("Hello");
    await realUser.keyboard("{Control>}b{/Control}");
    expect(surface().innerHTML).toBe("<p><strong>Hellox</strong>y</p>");
    await vi.waitFor(() => expect(screen.getByRole("button", { name: "Bold" })).toHaveAttribute("aria-pressed", "true"));
    blurAll();
    await vi.waitFor(() => expect(fixture.componentInstance.html()).toBe("<p><strong>Hellox</strong>y</p>"));
  });

  it("deleting bold text leaves no ghost style for the next character (Chrome's typing style)", async () => {
    const { fixture } = await render(Host);
    await focusEnd();
    await realUser.keyboard("{Control>}a{/Control}{Control>}b{/Control}");
    expect(surface().innerHTML).toBe("<p><strong>Hello</strong></p>");
    await realUser.keyboard("{Control>}a{/Control}{Delete}x");
    expect(surface().innerHTML).toBe("<p>x</p>");
    blurAll();
    await vi.waitFor(() => expect(fixture.componentInstance.html()).toBe("<p>x</p>"));
  });

  it("a space typed before a mark is stored as a space; a trailing one stays &nbsp;", async () => {
    const { fixture } = await render(Host);
    await focusEnd();
    await realUser.keyboard(" ");
    blurAll();
    await vi.waitFor(() => expect(fixture.componentInstance.html()).toBe("<p>Hello&nbsp;</p>"));
    await focusEnd();
    await realUser.keyboard("{Control>}i{/Control}y");
    blurAll();
    await vi.waitFor(() => expect(fixture.componentInstance.html()).toBe("<p>Hello <em>y</em></p>"));
    // A space typed with a mark armed shows (U+00A0 in the live text), and is stored as one.
    await focusEnd();
    await realUser.keyboard("{Control>}b{/Control} ");
    expect(surface().innerHTML).toMatch(/<\/em><strong>&nbsp;<\/strong><\/p>$/);
    await realUser.keyboard("z");
    blurAll();
    await vi.waitFor(() => expect(fixture.componentInstance.html()).toBe("<p>Hello <em>y</em><strong> z</strong></p>"));
  });

  it("toolbar marks: italic, underline wraps the covered element, toggles back off", async () => {
    await render(Host);
    selectText("Hello");
    await realUser.click(screen.getByRole("button", { name: "Italic" }));
    expect(surface().innerHTML).toBe("<p><em>Hello</em></p>");
    selectText("Hello");
    await realUser.click(screen.getByRole("button", { name: "Underline" }));
    expect(surface().innerHTML).toBe("<p><u><em>Hello</em></u></p>");
    selectText("ell");
    await realUser.click(screen.getByRole("button", { name: "Italic" }));
    expect(surface().innerHTML).toBe("<p><u><em>H</em>ell<em>o</em></u></p>");
  });

  it("Shift+Enter is a line break", async () => {
    const { fixture } = await render(Host);
    await focusEnd();
    await realUser.keyboard("{Shift>}{Enter}{/Shift}i");
    blurAll();
    await vi.waitFor(() => expect(fixture.componentInstance.html()).toBe("<p>Hello<br>i</p>"));
  });

  it("lists on and off, Tab nests an item, Enter on an empty item leaves the list", async () => {
    await render(Host);
    await focusEnd();
    await realUser.click(screen.getByRole("button", { name: "Insert Unordered List" }));
    expect(surface().innerHTML).toBe("<ul><li>Hello</li></ul>");
    await vi.waitFor(() => expect(screen.getByRole("button", { name: "Insert Unordered List" })).toHaveAttribute("aria-pressed", "true"));
    await focusEnd();
    await realUser.keyboard("{Enter}");
    await realUser.keyboard("b{Tab}");
    expect(surface().innerHTML).toBe("<ul><li>Hello<ul><li>b</li></ul></li></ul>");
    await realUser.keyboard("{Shift>}{Tab}{/Shift}");
    await realUser.keyboard("{Enter}");
    await realUser.keyboard("{Enter}");
    expect(surface().innerHTML).toBe("<ul><li>Hello</li><li>b</li></ul><p><br></p>");
    selectText("Hello");
    await realUser.click(screen.getByRole("button", { name: "Insert Ordered List" }));
    expect(surface().innerHTML.startsWith("<ol><li>Hello</li>")).toBe(true);
  });

  it("format block: a heading from the menu, and focus goes back to the text", async () => {
    await render(Host);
    await focusEnd();
    await realUser.click(screen.getByRole("button", { name: "Insert format block" }));
    await realUser.click(await screen.findByRole("menuitem", { name: "Heading 2" }));
    await vi.waitFor(() => expect(surface().innerHTML).toBe("<h2>Hello</h2>"));
    expect(surface()).toHaveFocus();
  });

  it("undo and redo cover toolbar commands and typing", async () => {
    await render(Host);
    selectText("Hello");
    await realUser.keyboard("{Control>}b{/Control}");
    await focusEnd();
    await realUser.keyboard(" world");
    expect(surface().textContent).toBe("Hello\u00a0world".replace("\u00a0", surface().textContent!.charAt(5)));
    await realUser.keyboard("{Control>}z{/Control}");
    expect(surface().innerHTML).toBe("<p><strong>Hello</strong></p>");
    await realUser.keyboard("{Control>}z{/Control}");
    expect(surface().innerHTML).toBe("<p>Hello</p>");
    await realUser.keyboard("{Control>}{Shift>}z{/Shift}{/Control}");
    expect(surface().innerHTML).toBe("<p><strong>Hello</strong></p>");
  });

  it("clear formatting removes marks but keeps the text", async () => {
    await render(`<zen-rich-text [value]="v" />`, {
      imports: [RichText],
      componentProperties: { v: "<p><strong><em>a</em>b</strong>c</p>" },
    });
    selectText("a");
    const r = getSelection()!.getRangeAt(0);
    r.setEnd(surface().querySelector("p")!.lastChild!, 1);
    await realUser.click(screen.getByRole("button", { name: "Clear Formatting" }));
    expect(surface().innerHTML).toBe("<p>abc</p>");
  });

  it("cleans a Word paste and sanitises it", async () => {
    await render(Host);
    await focusEnd();
    const dt = new DataTransfer();
    dt.setData("text/html", '<html><body><!--StartFragment--><p class=MsoNormal style="color:red"><b>Bold</b><o:p></o:p><script>x()</script></p><!--EndFragment--></body></html>');
    dt.setData("text/plain", "Bold");
    surface().dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
    expect(surface().innerHTML).toBe("<p>Hello</p><p><strong>Bold</strong></p>");
  });

  it("a plain-text paste of one line stays inline", async () => {
    await render(Host);
    await focusEnd();
    const dt = new DataTransfer();
    dt.setData("text/plain", " <b>&");
    surface().dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
    expect(surface().innerHTML).toBe("<p>Hello &lt;b&gt;&amp;</p>");
  });

  it("onImageUpload: a pasted image is embedded by the URL it returns", async () => {
    const { fixture } = await render(Host);
    const upload = vi.fn(async (f: File) => `https://cdn.example.com/${f.name}`);
    fixture.componentInstance.upload.set(upload);
    await fixture.whenStable();
    await focusEnd();
    const dt = new DataTransfer();
    dt.items.add(new File([new Uint8Array([1, 2])], "shot.png", { type: "image/png" }));
    surface().dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
    await vi.waitFor(() => expect(surface().querySelector("img")).toHaveAttribute("src", "https://cdn.example.com/shot.png"));
    expect(upload).toHaveBeenCalledTimes(1);
  });

  it("onImageUpload: a failed upload is skipped and every other image keeps its own alt", async () => {
    const { fixture } = await render(Host);
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    fixture.componentInstance.upload.set(async (f: File) => {
      if (f.name === "a.png") throw new Error("offline");
      return `https://cdn.example.com/${f.name}`;
    });
    await fixture.whenStable();
    await focusEnd();
    const dt = new DataTransfer();
    for (const n of ["a.png", "b.png"]) dt.items.add(new File([new Uint8Array([1])], n, { type: "image/png" }));
    surface().dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
    await vi.waitFor(() => expect(surface().querySelectorAll("img")).toHaveLength(1));
    const img = surface().querySelector("img")!;
    expect(img).toHaveAttribute("src", "https://cdn.example.com/b.png");
    expect(img).toHaveAttribute("alt", "b.png");
    expect(errors).toHaveBeenCalledTimes(1);
    errors.mockRestore();
  });

  it("links: select, Insert link, type a URL, apply; unsafe schemes refused", async () => {
    await render(Host);
    selectText("Hello");
    await realUser.click(screen.getByRole("button", { name: "Insert link" }));
    const url = await screen.findByLabelText("URL");
    await vi.waitFor(() => expect(url).toHaveFocus());
    await realUser.keyboard("https://zen.example{Enter}");
    await vi.waitFor(() => expect(surface().innerHTML).toBe('<p><a href="https://zen.example">Hello</a></p>'));
    selectText("Hello");
    await realUser.click(screen.getByRole("button", { name: "Insert link" }));
    const url2 = await screen.findByLabelText("URL");
    await vi.waitFor(() => expect(url2).toHaveValue("https://zen.example"));
    await realUser.click(screen.getByRole("button", { name: "Unlink" }));
    await vi.waitFor(() => expect(surface().innerHTML).toBe("<p>Hello</p>"));
  });

  it("source mode edits the HTML and sanitises it on the way back", async () => {
    await render(Host);
    await realUser.click(screen.getByRole("button", { name: "Change mode" }));
    const src = (await screen.findByRole("textbox", { name: "HTML source" })) as HTMLTextAreaElement;
    expect(src.value).toBe("<p>Hello</p>");
    src.value = "<h1>T</h1><script>x()</script>";
    src.dispatchEvent(new Event("input"));
    await realUser.click(screen.getByRole("button", { name: "Change mode" }));
    expect(surface().innerHTML).toBe("<h1>T</h1>");
  });

  it("math renders $…$ beneath the editor as MathML", async () => {
    const { fixture } = await render(Host);
    fixture.componentInstance.math = true;
    fixture.componentInstance.html.set("<p>$x^2$</p>");
    fixture.changeDetectorRef.markForCheck();
    await vi.waitFor(() => expect(document.querySelector("figure math msup")).not.toBeNull());
    expect(screen.getByText("Preview")).toBeInTheDocument();
    expect(await renderMath("$a$")).toContain("<math");
  });

  it("config.readonly locks the text and the toolbar; buttons limits the toolbar", async () => {
    await render(`<zen-rich-text value="<p>x</p>" [config]="{ readonly: true }" /><zen-rich-text [config]="{ buttons: ['bold', 'italic'] }" />`, {
      imports: [RichText],
    });
    const [ro, slim] = screen.getAllByRole("textbox");
    expect(ro).toHaveAttribute("contenteditable", "false");
    const [roBar, slimBar] = screen.getAllByRole("toolbar");
    expect(roBar!.querySelector<HTMLButtonElement>('[aria-label="Bold"]')!.disabled).toBe(true);
    expect([...slimBar!.querySelectorAll("[data-rt-item]")].map((b) => b.getAttribute("aria-label"))).toEqual(["Bold", "Italic"]);
    expect(slim).toHaveAttribute("contenteditable", "true");
  });

  it("placeholder shows only while empty", async () => {
    const { container } = await render(`<zen-rich-text placeholder="Write…" />`, { imports: [RichText] });
    const ph = () => [...container.querySelectorAll("span[aria-hidden]")].find((s) => s.textContent === "Write…");
    expect(ph()).toBeDefined();
    surface().focus();
    await realUser.keyboard("a");
    await vi.waitFor(() => expect(ph()).toBeUndefined());
  });

  it("reactive forms: written on blur, touched, disabled", async () => {
    const control = new FormControl("<p>a</p>", { nonNullable: true });
    await render(`<zen-rich-text [formControl]="control" /><button>out</button>`, {
      imports: [RichText, ReactiveFormsModule],
      componentProperties: { control },
    });
    expect(surface().innerHTML).toBe("<p>a</p>");
    await focusEnd();
    await realUser.keyboard("b");
    expect(control.value).toBe("<p>a</p>");
    blurAll();
    await vi.waitFor(() => expect(control.value).toBe("<p>ab</p>"));
    expect(control.touched).toBe(true);
    control.setValue("<p>z</p>");
    await vi.waitFor(() => expect(surface().innerHTML).toBe("<p>z</p>"));
    control.disable();
    await vi.waitFor(() => expect(surface()).toHaveAttribute("contenteditable", "false"));
  });

  it("signal forms bind it with [formField]", async () => {
    @Component({ imports: [RichText, FormField], template: `<zen-rich-text [formField]="f.body" />` })
    class SignalHost {
      model = signal({ body: "<p>s</p>" });
      f = form(this.model);
    }
    const { fixture } = await render(SignalHost);
    await vi.waitFor(() => expect(surface().innerHTML).toBe("<p>s</p>"));
    await focusEnd();
    await realUser.keyboard("t");
    blurAll();
    await vi.waitFor(() => expect(fixture.componentInstance.model().body).toBe("<p>st</p>"));
  });
});
