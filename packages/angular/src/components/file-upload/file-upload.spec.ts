import { Component, signal } from "@angular/core";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { FormField, form } from "@angular/forms/signals";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { FileUpload, type FileRejection } from "./file-upload";

const file = (name: string, bytes: number, type = "") => new File([new Uint8Array(bytes)], name, { type });

const zone = () => screen.getAllByRole("button").find((b) => b.tagName === "DIV")!;
const fileInput = (c: Element) => c.querySelector<HTMLInputElement>("input[type=file]")!;

/** A real drop: a DataTransfer holding real Files, on a DragEvent the browser built. */
const drop = (target: Element, files: File[]) => {
  const dt = new DataTransfer();
  for (const f of files) dt.items.add(f);
  target.dispatchEvent(new DragEvent("dragover", { dataTransfer: dt, bubbles: true, cancelable: true }));
  const ev = new DragEvent("drop", { dataTransfer: dt, bubbles: true, cancelable: true });
  target.dispatchEvent(ev);
  return ev;
};

/** What the picker does: set the input's FileList and fire change. */
const pick = (input: HTMLInputElement, files: File[]) => {
  const dt = new DataTransfer();
  for (const f of files) dt.items.add(f);
  input.files = dt.files;
  input.dispatchEvent(new Event("change", { bubbles: true }));
};

describe("FileUpload", () => {
  it("is a focusable drop zone with the default copy, a size line and an sr-only file input", async () => {
    const { container } = await render(`<zen-file-upload [maxSize]="5242880" accept="image/*,.pdf" name="att" id="f1" />`, {
      imports: [FileUpload],
    });
    expect(zone()).toHaveAttribute("tabindex", "0");
    expect(zone()).toHaveTextContent("Click to upload or drag and drop");
    expect(zone()).toHaveTextContent("Max 5.0 MB per file");
    const input = fileInput(container);
    expect(input).toHaveAttribute("accept", "image/*,.pdf");
    expect(input).toHaveAttribute("name", "att");
    expect(input).toHaveAttribute("id", "f1");
    expect(input).toHaveClass("zen-sr-only");
    expect(container.querySelector("zen-file-upload")).not.toHaveAttribute("id");
  });

  it("dropping real files lists them; a type, size and count outside the rules are rejected in one batch", async () => {
    const changed = vi.fn();
    const errors = vi.fn();
    @Component({
      imports: [FileUpload],
      template: `<zen-file-upload multiple [maxFiles]="2" accept=".png,.pdf" [maxSize]="2048" [(value)]="files" (valueChange)="changed($event)" (error)="errors($event)" />`,
    })
    class Host {
      files = signal<File[]>([]);
      changed = changed;
      errors = errors;
    }
    const { fixture } = await render(Host);
    const ev = drop(zone(), [
      file("a.png", 100, "image/png"),
      file("big.pdf", 4096, "application/pdf"),
      file("notes.txt", 10, "text/plain"),
      file("b.PDF", 1500, "application/pdf"),
      file("c.png", 10, "image/png"),
    ]);
    expect(ev.defaultPrevented).toBe(true);
    await fixture.whenStable();
    expect(changed).toHaveBeenCalledTimes(1);
    expect(fixture.componentInstance.files().map((f) => f.name)).toEqual(["a.png", "b.PDF"]);
    expect(errors).toHaveBeenCalledTimes(1);
    const rejs: FileRejection[] = errors.mock.calls[0][0];
    expect(rejs.map((r) => [r.file.name, r.reason])).toEqual([
      ["big.pdf", "size"],
      ["notes.txt", "type"],
      ["c.png", "max-files"],
    ]);
    expect(rejs[0].message).toBe('"big.pdf" exceeds 2.0 KB');
    expect(rejs[2].message).toBe('Maximum 2 file(s); "c.png" dropped');
    expect(screen.getByText("a.png")).toBeInTheDocument();
    expect(screen.getByText("1.5 KB")).toBeInTheDocument();
  });

  it("MIME wildcards match the type; extensions match the name, ignoring case", async () => {
    const errors = vi.fn();
    await render(`<zen-file-upload multiple accept="image/*, .PDF" (error)="errors($event)" />`, {
      imports: [FileUpload],
      componentProperties: { errors },
    });
    drop(zone(), [file("x.jpg", 1, "image/jpeg"), file("y.pdf", 1, ""), file("z.gif", 1, "")]);
    await vi.waitFor(() => expect(screen.getByText("x.jpg")).toBeInTheDocument());
    expect(screen.getByText("y.pdf")).toBeInTheDocument();
    expect(errors.mock.calls[0][0].map((r: FileRejection) => r.file.name)).toEqual(["z.gif"]);
  });

  it("dragover highlights the zone and cancels the event; dragleave and drop clear it", async () => {
    await render(`<zen-file-upload />`, { imports: [FileUpload] });
    const over = new DragEvent("dragover", { dataTransfer: new DataTransfer(), bubbles: true, cancelable: true });
    zone().dispatchEvent(over);
    expect(over.defaultPrevented).toBe(true);
    await vi.waitFor(() => expect(zone()).toHaveClass("zen-border-zen-primary", "zen-bg-zen-primary-soft"));
    zone().dispatchEvent(new DragEvent("dragleave", { bubbles: true }));
    await vi.waitFor(() => expect(zone()).toHaveClass("zen-border-zen-border"));
  });

  it("single mode replaces the file on each pick, and the input is reset so the same file can be re-picked", async () => {
    const { container, fixture } = await render(`<zen-file-upload />`, { imports: [FileUpload] });
    const input = fileInput(container);
    pick(input, [file("one.txt", 1), file("two.txt", 1)]);
    await fixture.whenStable();
    expect(screen.getByText("one.txt")).toBeInTheDocument();
    expect(screen.queryByText("two.txt")).toBeNull();
    expect(input.value).toBe("");
    pick(input, [file("three.txt", 1)]);
    await fixture.whenStable();
    expect(screen.queryByText("one.txt")).toBeNull();
    expect(screen.getByText("three.txt")).toBeInTheDocument();
  });

  it("the real file chooser (Playwright setInputFiles) goes through the same rules", async () => {
    const errors = vi.fn();
    const { container } = await render(`<zen-file-upload multiple [maxSize]="10" (error)="errors($event)" />`, {
      imports: [FileUpload],
      componentProperties: { errors },
    });
    await realUser.upload(fileInput(container), [file("ok.txt", 5, "text/plain"), file("big.txt", 50, "text/plain")]);
    await vi.waitFor(() => expect(screen.getByText("ok.txt")).toBeInTheDocument());
    expect(screen.queryByText("big.txt")).toBeNull();
    expect(errors).toHaveBeenCalledTimes(1);
  });

  it("multiple accumulates; Remove drops one file and emits", async () => {
    const changed = vi.fn();
    const { container, fixture } = await render(`<zen-file-upload multiple (valueChange)="changed($event)" />`, {
      imports: [FileUpload],
      componentProperties: { changed },
    });
    pick(fileInput(container), [file("a.txt", 1)]);
    pick(fileInput(container), [file("b.txt", 1)]);
    await fixture.whenStable();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    await realUser.click(screen.getByRole("button", { name: "Remove a.txt" }));
    await vi.waitFor(() => expect(screen.getAllByRole("listitem")).toHaveLength(1));
    expect(changed.mock.calls.at(-1)![0].map((f: File) => f.name)).toEqual(["b.txt"]);
  });

  it("Enter and Space on the zone open the picker; a click on the zone does too", async () => {
    const { container } = await render(`<zen-file-upload />`, { imports: [FileUpload] });
    const input = fileInput(container);
    const click = vi.spyOn(input, "click").mockImplementation(() => {});
    zone().focus();
    await realUser.keyboard("{Enter}");
    await realUser.keyboard(" ");
    expect(click).toHaveBeenCalledTimes(2);
    zone().dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(click).toHaveBeenCalledTimes(3);
  });

  it("disabled: out of the tab order, ignores drops and keys, and disables the input", async () => {
    const changed = vi.fn();
    const { container } = await render(`<zen-file-upload disabled helperText="Paused" (valueChange)="changed($event)" />`, {
      imports: [FileUpload],
      componentProperties: { changed },
    });
    expect(zone()).toHaveAttribute("tabindex", "-1");
    expect(zone()).toHaveAttribute("aria-disabled", "true");
    expect(zone()).toHaveTextContent("Paused");
    expect(fileInput(container)).toBeDisabled();
    drop(zone(), [file("a.txt", 1)]);
    const click = vi.spyOn(fileInput(container), "click");
    zone().dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    expect(click).not.toHaveBeenCalled();
    expect(changed).not.toHaveBeenCalled();
    expect(screen.queryByRole("listitem")).toBeNull();
  });

  it("a [label] slot replaces the default copy; helperText replaces the size line; showFileList=false hides the list", async () => {
    const { container, fixture } = await render(
      `<zen-file-upload [showFileList]="false" helperText="JPG only" [maxSize]="10"><span label>Drop your ID</span></zen-file-upload>`,
      { imports: [FileUpload] },
    );
    expect(zone()).toHaveTextContent("Drop your ID");
    expect(zone()).not.toHaveTextContent("Click to upload");
    expect(zone()).toHaveTextContent("JPG only");
    expect(zone()).not.toHaveTextContent("Max");
    pick(fileInput(container), [file("a.txt", 1)]);
    await fixture.whenStable();
    expect(screen.queryByRole("listitem")).toBeNull();
  });

  it("defaultValue seeds without emitting; removing the seeded file emits [] once", async () => {
    const changed = vi.fn();
    await render(`<zen-file-upload [defaultValue]="seed" (valueChange)="changed($event)" />`, {
      imports: [FileUpload],
      componentProperties: { seed: [file("seed.txt", 3)], changed },
    });
    expect(screen.getByText("seed.txt")).toBeInTheDocument();
    expect(changed).not.toHaveBeenCalled();
    await realUser.click(screen.getByRole("button", { name: "Remove seed.txt" }));
    expect(changed).toHaveBeenCalledTimes(1);
    expect(changed).toHaveBeenCalledWith([]);
  });

  it("reactive forms: value, touched and disabled", async () => {
    const control = new FormControl<File[]>([], { nonNullable: true });
    const { container } = await render(`<zen-file-upload multiple [formControl]="control" /><button>out</button>`, {
      imports: [FileUpload, ReactiveFormsModule],
      componentProperties: { control },
    });
    pick(fileInput(container), [file("r.txt", 1)]);
    await vi.waitFor(() => expect(control.value.map((f) => f.name)).toEqual(["r.txt"]));
    control.setValue([file("w.txt", 1)]);
    await vi.waitFor(() => expect(screen.getByText("w.txt")).toBeInTheDocument());
    zone().focus();
    await realUser.click(screen.getByRole("button", { name: "out" }));
    expect(control.touched).toBe(true);
    control.disable();
    await vi.waitFor(() => expect(fileInput(container)).toBeDisabled());
    expect(zone()).toHaveAttribute("tabindex", "-1");
  });

  it("signal forms: [formField] round-trips", async () => {
    @Component({
      imports: [FileUpload, FormField],
      template: `<zen-file-upload multiple [formField]="f.docs" /><output>{{ model().docs.length }}</output>`,
    })
    class Host {
      model = signal<{ docs: File[] }>({ docs: [] });
      f = form(this.model);
    }
    const { container, fixture } = await render(Host);
    pick(fileInput(container), [file("s.txt", 1), file("t.txt", 1)]);
    await vi.waitFor(() => expect(screen.getByRole("status").textContent).toBe("2"));
    fixture.componentInstance.model.set({ docs: [file("u.txt", 1)] });
    await vi.waitFor(() => expect(screen.getByText("u.txt")).toBeInTheDocument());
  });

  it("class merges onto the host", async () => {
    const { container } = await render(`<zen-file-upload class="zen-gap-6" />`, { imports: [FileUpload] });
    const host = container.querySelector("zen-file-upload")!;
    expect(host).toHaveClass("zen-flex", "zen-flex-col", "zen-gap-6");
    expect(host).not.toHaveClass("zen-gap-2");
  });
});
