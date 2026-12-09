import { Component, signal } from "@angular/core";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { FormField, form } from "@angular/forms/signals";
import { render, screen } from "@testing-library/angular";
import userEvent from "@testing-library/user-event";
import { userEvent as realUser } from "vitest/browser";
import { TagInput } from "./tag-input";

const chips = (container: Element) => [...container.querySelectorAll("zen-tag-input > span > span:first-child")].map((s) => s.textContent);

/** A paste with text on the clipboard, as the browser fires it. */
function paste(el: HTMLElement, text: string): ClipboardEvent {
  const data = new DataTransfer();
  data.setData("text", text);
  const e = new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true });
  el.dispatchEvent(e);
  return e;
}

describe("TagInput", () => {
  it("Enter and the comma commit a chip and clear the field; the placeholder goes with the first chip", async () => {
    const changes: string[][] = [];
    @Component({
      imports: [TagInput],
      template: `<zen-tag-input inputAriaLabel="Skills" placeholder="Add a skill…" [(value)]="tags" (valueChange)="changes.push($event)" />`,
    })
    class Host {
      tags = signal<string[]>([]);
      changes = changes;
    }
    const { container, fixture } = await render(Host);
    const box = screen.getByRole("textbox", { name: "Skills" });
    expect(box).toHaveAttribute("placeholder", "Add a skill…");
    await userEvent.type(box, "  react  {Enter}");
    expect(chips(container)).toEqual(["react"]);
    expect(box).toHaveValue("");
    expect(box).toHaveAttribute("placeholder", "");
    await userEvent.type(box, "node,");
    expect(chips(container)).toEqual(["react", "node"]);
    expect(box).toHaveValue("");
    expect(fixture.componentInstance.tags()).toEqual(["react", "node"]);
    expect(changes).toEqual([["react"], ["react", "node"]]);
  });

  it("a comma on an empty field is typed, not committed; Enter on blank commits nothing", async () => {
    const { container } = await render(`<zen-tag-input inputAriaLabel="t" />`, { imports: [TagInput] });
    const box = screen.getByRole("textbox");
    await userEvent.type(box, "   {Enter}");
    expect(chips(container)).toEqual([]);
    await userEvent.clear(box);
    await userEvent.type(box, ",");
    expect(box).toHaveValue(",");
    expect(chips(container)).toEqual([]);
  });

  it("Backspace on an empty field removes the last chip, and only then", async () => {
    const { container } = await render(`<zen-tag-input inputAriaLabel="t" [defaultValue]="['a', 'b']" />`, { imports: [TagInput] });
    const box = screen.getByRole("textbox");
    await userEvent.type(box, "x{Backspace}");
    expect(chips(container)).toEqual(["a", "b"]);
    await userEvent.type(box, "{Backspace}");
    expect(chips(container)).toEqual(["a"]);
  });

  it("each chip's remove button is named and removes that chip", async () => {
    const { container } = await render(`<zen-tag-input inputAriaLabel="t" [defaultValue]="['a', 'b', 'c']" />`, { imports: [TagInput] });
    await userEvent.click(screen.getByRole("button", { name: "Remove b" }));
    expect(chips(container)).toEqual(["a", "c"]);
  });

  it("unique (default) consumes a duplicate without adding it; unique=false adds it", async () => {
    const { container } = await render(
      `<div id="u"><zen-tag-input inputAriaLabel="u" [defaultValue]="['a']" /></div><div id="d"><zen-tag-input inputAriaLabel="d" [unique]="false" [defaultValue]="['a']" /></div>`,
      { imports: [TagInput] },
    );
    const u = screen.getByRole("textbox", { name: "u" });
    await userEvent.type(u, "a{Enter}");
    expect(u).toHaveValue("");
    expect(chips(container.querySelector("#u")!)).toEqual(["a"]);
    await userEvent.type(screen.getByRole("textbox", { name: "d" }), "a{Enter}");
    expect(chips(container.querySelector("#d")!)).toEqual(["a", "a"]);
  });

  it("max stops further commits and keeps the typed text", async () => {
    const { container } = await render(`<zen-tag-input inputAriaLabel="t" [max]="2" />`, { imports: [TagInput] });
    const box = screen.getByRole("textbox");
    await userEvent.type(box, "a{Enter}b{Enter}c{Enter}");
    expect(chips(container)).toEqual(["a", "b"]);
    expect(box).toHaveValue("c");
  });

  it("a rejecting validator (sync or async) keeps the candidate in the field", async () => {
    const isEmail = (e: string) => Promise.resolve(/^[^@]+@[^@]+\.[^@]+$/.test(e));
    const { container } = await render(`<zen-tag-input inputAriaLabel="t" [validate]="isEmail" />`, {
      imports: [TagInput],
      componentProperties: { isEmail },
    });
    const box = screen.getByRole("textbox");
    await userEvent.type(box, "nope{Enter}");
    expect(box).toHaveValue("nope");
    expect(chips(container)).toEqual([]);
    await userEvent.clear(box);
    await userEvent.type(box, "ada@x.com{Enter}");
    await vi.waitFor(() => expect(chips(container)).toEqual(["ada@x.com"]));
    expect(box).toHaveValue("");
  });

  it("normalize runs before commit", async () => {
    const lower = (s: string) => s.trim().toLowerCase();
    const { container } = await render(`<zen-tag-input inputAriaLabel="t" [normalize]="lower" />`, {
      imports: [TagInput],
      componentProperties: { lower },
    });
    await userEvent.type(screen.getByRole("textbox"), " React {Enter}");
    expect(chips(container)).toEqual(["react"]);
  });

  it("paste splits on the delimiters, newlines and tabs; drops duplicates and rejects; stops at max", async () => {
    const valid = (e: string) => e !== "bad";
    const { container } = await render(`<zen-tag-input inputAriaLabel="t" [delimiters]="[',', ';']" [max]="4" [validate]="valid" [defaultValue]="['a']" />`, {
      imports: [TagInput],
      componentProperties: { valid },
    });
    const box = screen.getByRole("textbox");
    const e = paste(box, "b; a, bad\nc\td, e");
    expect(e.defaultPrevented).toBe(true);
    await vi.waitFor(() => expect(chips(container)).toEqual(["a", "b", "c", "d"]));
  });

  it("a single-token paste lands in the field as normal", async () => {
    const { container } = await render(`<zen-tag-input inputAriaLabel="t" />`, { imports: [TagInput] });
    const e = paste(screen.getByRole("textbox"), "solo");
    expect(e.defaultPrevented).toBe(false);
    expect(chips(container)).toEqual([]);
  });

  it("Tab with text commits and keeps focus; Tab on an empty field moves on", async () => {
    const { container } = await render(`<zen-tag-input inputAriaLabel="t" /><button>next</button>`, { imports: [TagInput] });
    const box = screen.getByRole("textbox");
    box.focus();
    await realUser.keyboard("abc");
    await realUser.keyboard("{Tab}");
    await vi.waitFor(() => expect(chips(container)).toEqual(["abc"]));
    expect(box).toHaveFocus();
    expect(box).toHaveValue("");
    await realUser.keyboard("{Tab}");
    expect(screen.getByRole("button", { name: "next" })).toHaveFocus();
  });

  it("blur commits the pending text", async () => {
    const { container } = await render(`<zen-tag-input inputAriaLabel="t" /><button>next</button>`, { imports: [TagInput] });
    await userEvent.type(screen.getByRole("textbox"), "pending");
    await userEvent.click(screen.getByRole("button", { name: "next" }));
    await vi.waitFor(() => expect(chips(container)).toEqual(["pending"]));
  });

  it("a click on the frame focuses the field", async () => {
    const { container } = await render(`<zen-tag-input inputAriaLabel="t" [defaultValue]="['a']" />`, { imports: [TagInput] });
    await userEvent.click(container.querySelector("zen-tag-input > span > span")!);
    expect(screen.getByRole("textbox")).toHaveFocus();
  });

  it("disabled locks the field and every remove button, and dims the frame", async () => {
    const { container } = await render(`<zen-tag-input inputAriaLabel="t" disabled [defaultValue]="['a']" />`, { imports: [TagInput] });
    expect(screen.getByRole("textbox")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Remove a" })).toBeDisabled();
    expect(container.querySelector("zen-tag-input")).toHaveClass("zen-opacity-50");
  });

  it("defaultValue seeds without emitting; clearing a seeded field emits once", async () => {
    const changes: string[][] = [];
    await render(`<zen-tag-input inputAriaLabel="t" [defaultValue]="['a']" (valueChange)="changes.push($event)" />`, {
      imports: [TagInput],
      componentProperties: { changes },
    });
    expect(changes).toEqual([]);
    await userEvent.click(screen.getByRole("button", { name: "Remove a" }));
    expect(changes).toEqual([[]]);
  });

  it("renderTag replaces the chip and receives remove", async () => {
    @Component({
      imports: [TagInput],
      template: `<zen-tag-input inputAriaLabel="t" [defaultValue]="['a', 'b']" [renderTag]="tpl" />
        <ng-template #tpl let-tag let-remove="remove"><button class="custom" (click)="remove()">#{{ tag }}</button></ng-template>`,
    })
    class Host {}
    const { container } = await render(Host);
    expect([...container.querySelectorAll(".custom")].map((b) => b.textContent)).toEqual(["#a", "#b"]);
    await userEvent.click(screen.getByRole("button", { name: "#a" }));
    expect([...container.querySelectorAll(".custom")].map((b) => b.textContent)).toEqual(["#b"]);
  });

  it("reactive forms round-trip, touch on blur and disable", async () => {
    const control = new FormControl<string[]>(["x"], { nonNullable: true });
    const { container } = await render(`<zen-tag-input inputAriaLabel="t" [formControl]="control" />`, {
      imports: [TagInput, ReactiveFormsModule],
      componentProperties: { control },
    });
    expect(chips(container)).toEqual(["x"]);
    const box = screen.getByRole("textbox");
    await userEvent.type(box, "y{Enter}");
    expect(control.value).toEqual(["x", "y"]);
    box.blur();
    expect(control.touched).toBe(true);
    control.setValue(["z"]);
    await vi.waitFor(() => expect(chips(container)).toEqual(["z"]));
    control.disable();
    await vi.waitFor(() => expect(box).toBeDisabled());
  });

  it("signal forms: [formField] round-trips", async () => {
    @Component({
      imports: [TagInput, FormField],
      template: `<zen-tag-input inputAriaLabel="t" [formField]="f.tags" />`,
    })
    class Host {
      model = signal({ tags: ["seed"] });
      f = form(this.model);
    }
    const { fixture, container } = await render(Host);
    expect(chips(container)).toEqual(["seed"]);
    await userEvent.type(screen.getByRole("textbox"), "more{Enter}");
    expect(fixture.componentInstance.model().tags).toEqual(["seed", "more"]);
  });
});
