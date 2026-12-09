import { Component, signal } from "@angular/core";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { render, screen } from "@testing-library/angular";
import userEvent from "@testing-library/user-event";
import { Search } from "./search";

describe("Search", () => {
  it("is a searchbox named by aria-label, which leaves the host", async () => {
    const { container } = await render(`<zen-search aria-label="Search orders" placeholder="Find…" id="s" />`, {
      imports: [Search],
    });
    const box = screen.getByRole("searchbox", { name: "Search orders" });
    expect(box).toHaveAttribute("placeholder", "Find…");
    expect(box).toHaveAttribute("id", "s");
    const host = container.querySelector("zen-search")!;
    expect(host).not.toHaveAttribute("aria-label");
    expect(host).not.toHaveAttribute("id");
  });

  it("two-way [(value)]; clear appears only with text, empties, emits and refocuses", async () => {
    const cleared = vi.fn();
    @Component({
      imports: [Search],
      template: `<zen-search aria-label="q" [(value)]="q" (clear)="cleared()" /><output>{{ q() }}</output>`,
    })
    class Host {
      q = signal("");
      cleared = cleared;
    }
    await render(Host);
    expect(screen.queryByRole("button", { name: "Clear search" })).toBeNull();
    await userEvent.type(screen.getByRole("searchbox"), "bolt");
    expect(screen.getByRole("status")).toHaveTextContent("bolt");
    await userEvent.click(screen.getByRole("button", { name: "Clear search" }));
    expect(screen.getByRole("searchbox")).toHaveValue("");
    expect(screen.getByRole("status").textContent).toBe("");
    expect(cleared).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("searchbox")).toHaveFocus();
  });

  it("defaultValue seeds an uncontrolled field", async () => {
    await render(`<zen-search aria-label="q" defaultValue="anchor" />`, { imports: [Search] });
    expect(screen.getByRole("searchbox")).toHaveValue("anchor");
  });

  it("reactive forms round-trip and disable", async () => {
    const control = new FormControl("x", { nonNullable: true });
    await render(`<zen-search aria-label="q" [formControl]="control" />`, {
      imports: [Search, ReactiveFormsModule],
      componentProperties: { control },
    });
    const box = screen.getByRole("searchbox");
    expect(box).toHaveValue("x");
    await userEvent.type(box, "yz");
    expect(control.value).toBe("xyz");
    control.setValue("reset");
    await vi.waitFor(() => expect(box).toHaveValue("reset"));
    // Disabling a FOCUSED field blurs it mid-render, and testing-library's
    // event wrapper then re-enters change detection (NG0101) — a harness
    // artifact; in an app the blur only writes a signal. Blur first.
    box.blur();
    control.disable();
    await vi.waitFor(() => expect(box).toBeDisabled());
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("size changes the field height", async () => {
    await render(`<zen-search aria-label="q" size="lg" />`, { imports: [Search] });
    expect(screen.getByRole("searchbox")).toHaveClass("zen-h-11");
  });
});
