import { Component, signal } from "@angular/core";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { render, screen } from "@testing-library/angular";
import userEvent from "@testing-library/user-event";
import { userEvent as realUser } from "vitest/browser";
import { Combobox, type ComboboxOption } from "./combobox";
import { commandScore } from "./command-score";

const FRAMEWORKS: ComboboxOption[] = [
  { value: "next", label: "Next.js", keywords: ["vercel", "react"] },
  { value: "sveltekit", label: "SvelteKit", keywords: ["svelte"] },
  { value: "nuxt", label: "Nuxt", keywords: ["vue"] },
  { value: "remix", label: "Remix", keywords: ["react", "router"] },
  { value: "astro", label: "Astro", keywords: ["static"] },
  { value: "solid-start", label: "SolidStart", keywords: ["solid"] },
  { value: "qwik", label: "Qwik", keywords: ["resumability"] },
];

const settle = (ms = 50) => new Promise((r) => setTimeout(r, ms));
const trigger = () => document.querySelector<HTMLButtonElement>('button[role="combobox"]')!;
const input = () => document.querySelector<HTMLInputElement>("[cmdk-input]")!;
const rows = () => [...document.querySelectorAll<HTMLElement>('[role="dialog"] [role="option"]')];
const labels = () => rows().map((r) => r.textContent!.trim());
const active = () => document.querySelector<HTMLElement>('[role="option"][data-selected="true"]');

async function open() {
  await userEvent.click(trigger());
  await settle();
}

describe("commandScore (cmdk's ranking)", () => {
  it("matches a subsequence and ranks word starts over scattered letters", () => {
    expect(commandScore("next", "nj", ["Next.js"])).toBeGreaterThan(0);
    expect(commandScore("nuxt", "nj", ["Nuxt", "vue"])).toBe(0);
    const order = FRAMEWORKS.map((o) => ({ l: o.label, s: commandScore(o.value, "st", [o.label, ...(o.keywords ?? [])]) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .map((x) => x.l);
    // Measured on React's demo.
    expect(order).toEqual(["Astro", "SolidStart", "SvelteKit", "Next.js", "Qwik"]);
  });
});

describe("Combobox", () => {
  it("renders React's trigger: role=combobox, popover ARIA, width, placeholder", async () => {
    await render(`<zen-combobox [options]="o" placeholder="Pick a framework" />`, { componentProperties: { o: FRAMEWORKS }, imports: [Combobox] });
    const t = trigger();
    expect(t).toHaveAttribute("aria-haspopup", "dialog");
    expect(t).toHaveAttribute("aria-expanded", "false");
    expect(t).toHaveAttribute("data-state", "closed");
    expect(t.style.width).toBe("240px");
    expect(t.textContent!.trim()).toBe("Pick a framework");
    expect(t.className).toContain("zen-text-zen-muted-fg");
    expect(t.className).toContain("zen-justify-between");
  });

  it("opens a panel whose input keeps focus and names the highlighted row by aria-activedescendant", async () => {
    await render(`<zen-combobox [options]="o" searchPlaceholder="Search frameworks…" />`, { componentProperties: { o: FRAMEWORKS }, imports: [Combobox] });
    await open();
    const dialog = screen.getByRole("dialog");
    expect(trigger()).toHaveAttribute("aria-expanded", "true");
    expect(trigger().getAttribute("aria-controls")).toBe(dialog.id);
    expect(dialog.style.width).toBe("240px");
    expect(dialog.getBoundingClientRect().width).toBe(240);
    expect(document.activeElement).toBe(input());
    expect(input()).toHaveAttribute("role", "combobox");
    expect(input()).toHaveAttribute("aria-expanded", "true");
    expect(input()).toHaveAttribute("aria-autocomplete", "list");
    expect(input().placeholder).toBe("Search frameworks…");
    const list = screen.getByRole("listbox");
    expect(input().getAttribute("aria-controls")).toBe(list.id);
    expect(labels()).toEqual(FRAMEWORKS.map((f) => f.label));
    expect(active()!.textContent!.trim()).toBe("Next.js");
    expect(active()).toHaveAttribute("aria-selected", "true");
    expect(rows()[1]).toHaveAttribute("aria-selected", "false");
    expect(input().getAttribute("aria-activedescendant")).toBe(active()!.id);
  });

  it("arrows move the highlight without wrapping; Home / End jump; focus never leaves the input", async () => {
    await render(`<zen-combobox [options]="o" />`, { componentProperties: { o: FRAMEWORKS }, imports: [Combobox] });
    await open();
    const seen: string[] = [];
    for (const k of ["{ArrowDown}", "{ArrowDown}", "{End}", "{ArrowDown}", "{Home}", "{ArrowUp}"]) {
      await realUser.keyboard(k);
      seen.push(active()!.textContent!.trim());
      expect(input().getAttribute("aria-activedescendant")).toBe(active()!.id);
    }
    expect(seen).toEqual(["SvelteKit", "Nuxt", "Qwik", "Qwik", "Next.js", "Next.js"]);
    expect(document.activeElement).toBe(input());
  });

  it("typing filters fuzzily by value, label and keywords, ranks, and re-highlights the first row", async () => {
    await render(`<zen-combobox [options]="o" />`, { componentProperties: { o: FRAMEWORKS }, imports: [Combobox] });
    await open();
    await realUser.keyboard("{ArrowDown}");
    await realUser.type(input(), "re");
    await settle();
    expect(labels()).toEqual(["Remix", "Next.js", "Qwik"]);
    expect(active()!.textContent!.trim()).toBe("Remix");
    await realUser.clear(input());
    await realUser.type(input(), "router");
    await settle();
    expect(labels()).toEqual(["Remix"]);
    await realUser.clear(input());
    await realUser.type(input(), "zzz");
    await settle();
    expect(rows()).toHaveLength(0);
    expect(document.querySelector("[cmdk-empty]")!.textContent!.trim()).toBe("No results.");
  });

  it("Enter selects the highlighted row, closes, returns focus and emits value + option", async () => {
    const changes: unknown[] = [];
    await render(`<zen-combobox [options]="o" (valueChange)="v($event)" (optionChange)="opt($event)" />`, {
      componentProperties: { o: FRAMEWORKS, v: (x: string) => changes.push(x), opt: (x: ComboboxOption | null) => changes.push(x?.label ?? null) },
      imports: [Combobox],
    });
    await open();
    await realUser.type(input(), "as");
    await settle();
    await realUser.keyboard("{Enter}");
    await settle();
    expect(changes).toEqual(["astro", "Astro"]);
    expect(trigger().textContent!.trim()).toBe("Astro");
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    expect(document.activeElement).toBe(trigger());
    expect(trigger().className).not.toContain("zen-text-zen-muted-fg");
    // The query survives a close, as React's does; the chosen row is ticked.
    await open();
    expect(input().value).toBe("as");
    const tick = rows()[0].querySelector("svg") as SVGElement;
    expect(tick.style.opacity).toBe("1");
  });

  it("choosing the selected option again clears it", async () => {
    const changes: string[] = [];
    await render(`<zen-combobox [options]="o" value="pro" placeholder="Choose a plan" (valueChange)="v($event)" />`, {
      componentProperties: { o: [{ value: "free", label: "Free" }, { value: "pro", label: "Pro" }], v: (x: string) => changes.push(x) },
      imports: [Combobox],
    });
    expect(trigger().textContent!.trim()).toBe("Pro");
    await open();
    await userEvent.click(rows()[1]);
    await settle();
    expect(changes).toEqual([""]);
    expect(trigger().textContent!.trim()).toBe("Choose a plan");
  });

  it("disabled options are drawn, skipped by the keyboard and ignore clicks", async () => {
    const opts = [{ value: "free", label: "Free" }, { value: "pro", label: "Pro" }, { value: "team", label: "Team (waitlist)", disabled: true }];
    await render(`<zen-combobox [options]="o" />`, { componentProperties: { o: opts }, imports: [Combobox] });
    await open();
    expect(rows()[2]).toHaveAttribute("aria-disabled", "true");
    expect(rows()[2]).toHaveAttribute("data-disabled", "true");
    expect(rows()[0]).toHaveAttribute("data-disabled", "false");
    expect(getComputedStyle(rows()[2]).opacity).toBe("0.5");
    await realUser.keyboard("{End}");
    expect(active()!.textContent!.trim()).toBe("Pro");
    rows()[2].click();
    await settle();
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("pointer movement moves the highlight", async () => {
    await render(`<zen-combobox [options]="o" />`, { componentProperties: { o: FRAMEWORKS }, imports: [Combobox] });
    await open();
    rows()[3].dispatchEvent(new PointerEvent("pointermove", { bubbles: true }));
    await settle();
    expect(active()!.textContent!.trim()).toBe("Remix");
  });

  it("Escape closes and returns focus to the trigger", async () => {
    await render(`<zen-combobox [options]="o" />`, { componentProperties: { o: FRAMEWORKS }, imports: [Combobox] });
    await open();
    await realUser.keyboard("{Escape}");
    await settle();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  it("creatable offers the typed text when no label matches; the returned option is selected", async () => {
    @Component({
      imports: [Combobox],
      template: `<zen-combobox [options]="tags()" [(value)]="tag" creatable [onCreate]="add" />`,
    })
    class Host {
      tags = signal<ComboboxOption[]>([{ value: "bug", label: "bug" }, { value: "docs", label: "docs" }]);
      tag = signal("");
      add = (label: string) => {
        const opt = { value: label.toLowerCase(), label };
        this.tags.update((t) => [...t, opt]);
        return opt;
      };
    }
    const { fixture } = await render(Host);
    await open();
    await realUser.type(input(), "bug");
    await settle();
    expect(labels()).toEqual(["bug"]);
    await realUser.clear(input());
    await realUser.type(input(), "Design");
    await settle();
    expect(labels()).toEqual(["Create “Design”"]);
    expect(rows()[0]).toHaveAttribute("data-value", "__create__Design");
    expect(document.querySelector("[cmdk-empty]")).toBeNull();
    await realUser.keyboard("{Enter}");
    await settle();
    expect(fixture.componentInstance.tag()).toBe("design");
    expect(fixture.componentInstance.tags().map((t) => t.label)).toEqual(["bug", "docs", "Design"]);
    expect(trigger().textContent!.trim()).toBe("Design");
    await open();
    expect(input().value).toBe("");
  });

  it("Enter straight after a keystroke acts on the new list, with no render in between", async () => {
    @Component({
      imports: [Combobox],
      template: `<zen-combobox [options]="tags()" [(value)]="tag" creatable [onCreate]="add" />`,
    })
    class Host {
      tags = signal<ComboboxOption[]>([{ value: "bug", label: "bug" }]);
      tag = signal("");
      add = (label: string) => ({ value: label.toLowerCase(), label });
    }
    const { fixture } = await render(Host);
    await open();
    await realUser.type(input(), "bug");
    await settle();
    const el = input();
    el.value = "Design";
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await settle();
    expect(fixture.componentInstance.tag()).toBe("design");
  });

  it("async: loads on open, shows Searching… from the keystroke, narrows the old page, drops stale answers", async () => {
    const calls: string[] = [];
    const resolvers: Array<(o: ComboboxOption[]) => void> = [];
    const search = (q: string) => {
      calls.push(q);
      return new Promise<ComboboxOption[]>((res) => resolvers.push(res));
    };
    const page = (n: number, prefix = "Contact #") => Array.from({ length: n }, (_, i) => ({ value: `n-${i}`, label: `${prefix}${i + 1}` }));
    await render(`<zen-combobox [onSearch]="s" [debounceMs]="20" />`, { componentProperties: { s: search }, imports: [Combobox] });
    await open();
    const loading = document.querySelector("[cmdk-loading]")!;
    expect(loading).toHaveAttribute("role", "progressbar");
    expect(loading.textContent!.trim()).toBe("Searching…");
    expect(document.querySelector("[cmdk-empty]")).toBeNull();
    await settle(60);
    expect(calls).toEqual([""]);
    resolvers[0](page(10));
    await settle();
    expect(document.querySelector("[cmdk-loading]")).toBeNull();
    expect(rows()).toHaveLength(10);
    await realUser.type(input(), "#1");
    await settle(5);
    // The previous page, narrowed by label, while the new search is in flight.
    expect(document.querySelector("[cmdk-loading]")).not.toBeNull();
    expect(labels()).toEqual(["Contact #1", "Contact #10"]);
    await settle(60);
    expect(calls.at(-1)).toBe("#1");
    resolvers.at(-1)!(page(2, "Fresh #"));
    await settle();
    // Async results are drawn as returned: no client-side filter.
    expect(labels()).toEqual(["Fresh #1", "Fresh #2"]);
    expect(document.querySelector("[cmdk-loading]")).toBeNull();
  });

  it("async: a response that is not the latest is dropped", async () => {
    const pending = new Map<string, (o: ComboboxOption[]) => void>();
    const search = (q: string) => new Promise<ComboboxOption[]>((res) => pending.set(q, res));
    await render(`<zen-combobox [onSearch]="s" [debounceMs]="0" />`, { componentProperties: { s: search }, imports: [Combobox] });
    await open();
    await realUser.type(input(), "a");
    await settle(30);
    await realUser.type(input(), "b");
    await settle(30);
    expect([...pending.keys()]).toEqual(["", "a", "ab"]);
    pending.get("ab")!([{ value: "ab", label: "Latest" }]);
    await settle();
    pending.get("a")!([{ value: "a", label: "Late" }]);
    await settle();
    expect(labels()).toEqual(["Latest"]);
  });

  it("async: no results shows the empty message; a rejected search too", async () => {
    await render(`<zen-combobox [onSearch]="s" [debounceMs]="0" emptyMessage="Nobody" />`, {
      componentProperties: { s: () => Promise.reject(new Error("down")) },
      imports: [Combobox],
    });
    await open();
    await settle(50);
    expect(document.querySelector("[cmdk-empty]")!.textContent!.trim()).toBe("Nobody");
  });

  it("async: the trigger keeps the chosen label after the result page changes", async () => {
    const search = async (q: string) =>
      q ? [{ value: "x", label: "Other" }] : [{ value: "a", label: "Alpha" }];
    await render(`<zen-combobox [onSearch]="s" [debounceMs]="0" />`, { componentProperties: { s: search }, imports: [Combobox] });
    await open();
    await settle(30);
    await realUser.keyboard("{Enter}");
    await settle();
    expect(trigger().textContent!.trim()).toBe("Alpha");
    await open();
    await realUser.type(input(), "o");
    await settle(30);
    expect(labels()).toEqual(["Other"]);
    expect(trigger().textContent!.trim()).toBe("Alpha");
  });

  it("rich content renders in the row; label is still what filters and what the trigger shows", async () => {
    @Component({
      imports: [Combobox],
      template: `
        <ng-template #row let-o><b class="rich">{{ o.label }}!</b></ng-template>
        <zen-combobox [options]="[{ value: 'ada', label: 'Ada Lovelace', content: row }]" />`,
    })
    class Host {}
    await render(Host);
    await open();
    expect(rows()[0].querySelector("b.rich")!.textContent).toBe("Ada Lovelace!");
    await realUser.keyboard("{Enter}");
    await settle();
    expect(trigger().textContent!.trim()).toBe("Ada Lovelace");
  });

  it("disabled, invalid, id and aria-label land on the trigger; a static class lands on the trigger only", async () => {
    await render(
      `<zen-combobox [options]="o" disabled invalid id="cust" aria-label="Customer" class="extra-cls" />`,
      { componentProperties: { o: FRAMEWORKS }, imports: [Combobox] },
    );
    const t = trigger();
    expect(t).toBeDisabled();
    expect(t).toHaveAttribute("aria-invalid", "true");
    expect(t.id).toBe("cust");
    expect(t).toHaveAttribute("aria-label", "Customer");
    expect(t.className).toContain("extra-cls");
    const host = document.querySelector("zen-combobox")!;
    expect(host.getAttribute("class")).toBeNull();
    expect(host.getAttribute("id")).toBeNull();
    // The error border, as measured on React's demo.
    expect(getComputedStyle(t).borderColor).toBe("rgb(206, 16, 16)");
  });

  it("defaultValue seeds without emitting; clearing it through the UI emits once", async () => {
    const changes: string[] = [];
    await render(`<zen-combobox [options]="o" defaultValue="nuxt" (valueChange)="v($event)" />`, {
      componentProperties: { o: FRAMEWORKS, v: (x: string) => changes.push(x) },
      imports: [Combobox],
    });
    expect(trigger().textContent!.trim()).toBe("Nuxt");
    expect(changes).toEqual([]);
    await open();
    await userEvent.click(rows()[2]);
    await settle();
    expect(changes).toEqual([""]);
  });

  it("works as a reactive-forms control", async () => {
    const control = new FormControl("remix");
    await render(`<zen-combobox [options]="o" [formControl]="c" />`, {
      componentProperties: { o: FRAMEWORKS, c: control },
      imports: [Combobox, ReactiveFormsModule],
    });
    expect(trigger().textContent!.trim()).toBe("Remix");
    await open();
    await userEvent.click(rows()[0]);
    await settle();
    expect(control.value).toBe("next");
    control.disable();
    await settle();
    expect(trigger()).toBeDisabled();
  });

  it("aria-describedby lands on the trigger, not the host", async () => {
    const { container } = await render(
      `<zen-combobox aria-describedby="hint" [options]="opts" /><p id="hint">Pick one framework.</p>`,
      { imports: [Combobox], componentProperties: { opts: FRAMEWORKS } },
    );
    await settle();
    expect(trigger()).toHaveAccessibleDescription("Pick one framework.");
    expect(container.querySelector("zen-combobox")).not.toHaveAttribute("aria-describedby");
  });
});
