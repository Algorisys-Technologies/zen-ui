import { Component, signal } from "@angular/core";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandLoading,
  CommandSeparator,
} from "./command";
import { commandScore } from "./command-score";

const PARTS = [Command, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem, CommandSeparator, CommandLoading];
const FRAMEWORKS = ["Next.js", "SvelteKit", "Nuxt", "Remix", "Astro", "SolidStart", "Qwik"];

const settle = (ms = 30) => new Promise((r) => setTimeout(r, ms));
const input = () => document.querySelector<HTMLInputElement>("[cmdk-input]")!;
const items = () => [...document.querySelectorAll<HTMLElement>("[cmdk-item]")];
/** What a user sees: the items drawn, in display order. */
const visible = () => items().filter((i) => getComputedStyle(i).display !== "none").map((i) => i.textContent!.trim());
const active = () => document.querySelectorAll<HTMLElement>('[cmdk-item][aria-selected="true"]');
const activeText = () => {
  const a = active();
  expect(a.length).toBeLessThanOrEqual(1);
  return a[0]?.textContent!.trim() ?? null;
};

let ngErrors: string[] = [];
const realError = console.error;
beforeEach(() => {
  ngErrors = [];
  console.error = (...args: unknown[]) => {
    if (args.some((a) => String(a).includes("NG0"))) ngErrors.push(args.map(String).join(" "));
    realError(...args);
  };
});
afterEach(() => {
  console.error = realError;
  expect(ngErrors).toEqual([]);
});

@Component({
  imports: PARTS,
  template: `
    <zen-command label="Frameworks" [shouldFilter]="filter()" [loop]="loop()" [(value)]="value" (valueChange)="changes.push($event)">
      <zen-command-input placeholder="Search…" />
      <zen-command-list>
        <zen-command-empty>No results.</zen-command-empty>
        <zen-command-group heading="Frameworks">
          @for (f of frameworks(); track f) {
            <zen-command-item [disabled]="f === disabled()" (select)="chosen.push($event)">{{ f }}</zen-command-item>
          }
        </zen-command-group>
        <zen-command-separator />
        <zen-command-group heading="Tools">
          <zen-command-item value="vite" [keywords]="['bundler']">Vite</zen-command-item>
          <zen-command-item value="rollup">Rollup</zen-command-item>
        </zen-command-group>
      </zen-command-list>
    </zen-command>
  `,
})
class Palette {
  readonly frameworks = signal(FRAMEWORKS);
  readonly filter = signal(true);
  readonly loop = signal(false);
  readonly disabled = signal<string | null>(null);
  readonly value = signal("");
  readonly changes: string[] = [];
  readonly chosen: string[] = [];
}

async function palette() {
  const r = await render(Palette);
  await settle();
  r.fixture.detectChanges();
  return { ...r, host: r.fixture.componentInstance };
}

/** Typing, then a render. */
async function type(text: string, fixture: { detectChanges(): void }) {
  input().focus();
  await realUser.keyboard(text);
  fixture.detectChanges();
  await settle();
}

async function press(key: string, fixture: { detectChanges(): void }) {
  await realUser.keyboard(key);
  fixture.detectChanges();
}

describe("Command parts", () => {
  it("render cmdk's DOM and ARIA", async () => {
    await palette();
    const root = document.querySelector("zen-command")!;
    expect(root).toHaveAttribute("cmdk-root", "");
    expect(root).toHaveAttribute("tabindex", "-1");
    expect(root).toHaveClass("zen-flex", "zen-flex-col", "zen-bg-zen-background");
    const label = root.querySelector("label[cmdk-label]")!;
    expect(label.textContent).toBe("Frameworks");
    expect(label).toHaveAttribute("for", input().id);

    const list = screen.getByRole("listbox", { name: "Suggestions" });
    expect(list).toHaveAttribute("cmdk-list", "");
    expect(list.firstElementChild).toHaveAttribute("cmdk-list-sizer", "");
    expect(list).toHaveClass("zen-max-h-72", "zen-overflow-y-auto");

    const i = screen.getByRole("combobox", { name: "Frameworks" });
    expect(i).toBe(input());
    expect(i).toHaveAttribute("aria-controls", list.id);
    expect(i).toHaveAttribute("aria-autocomplete", "list");
    expect(i).toHaveAttribute("aria-expanded", "true");
    expect(i).toHaveAttribute("placeholder", "Search…");
    expect(i.parentElement).toHaveAttribute("cmdk-input-wrapper", "");
    expect(i.parentElement).toHaveClass("zen-border-b", "zen-px-3");

    const group = document.querySelector("zen-command-group")!;
    expect(group).toHaveAttribute("role", "presentation");
    const heading = group.querySelector("[cmdk-group-heading]")!;
    expect(heading).toHaveAttribute("aria-hidden", "true");
    expect(heading.textContent).toBe("Frameworks");
    expect(group.querySelector("[cmdk-group-items]")).toHaveAttribute("aria-labelledby", heading.id);
    expect(screen.getByRole("group", { name: "Tools" })).toBeTruthy();

    expect(screen.getAllByRole("option")).toHaveLength(9);
    expect(items()[0]).toHaveAttribute("data-value", "Next.js");
    expect(items()[7]).toHaveAttribute("data-value", "vite");
    expect(screen.getByRole("separator")).toHaveAttribute("cmdk-separator", "");
    // Empty is not drawn while there are items.
    expect(screen.queryByText("No results.")).not.toBeVisible();
  });

  it("highlights the first item on mount: aria-selected, data-selected and the input's activedescendant", async () => {
    const { host } = await palette();
    expect(activeText()).toBe("Next.js");
    expect(active()[0]).toHaveAttribute("data-selected", "true");
    expect(items()[1]).toHaveAttribute("aria-selected", "false");
    expect(input()).toHaveAttribute("aria-activedescendant", active()[0].id);
    expect(screen.getByRole("listbox")).toHaveAttribute("aria-activedescendant", active()[0].id);
    expect(host.value()).toBe("Next.js");
    expect(host.changes).toEqual(["Next.js"]);
  });

  it("filters by cmdk's score and ranks the matches, best first; clearing restores the written order", async () => {
    const { fixture } = await palette();
    await type("st", fixture);
    const expected = FRAMEWORKS.map((f) => ({ f, s: commandScore(f, "st") }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .map((x) => x.f);
    expect(expected.length).toBeGreaterThan(1);
    expect(visible()).toEqual(expected);
    // Non-matches are out of the accessibility tree, not just painted over.
    expect(screen.getAllByRole("option")).toHaveLength(expected.length);
    // The highlight returns to the first match.
    expect(activeText()).toBe(expected[0]);

    await realUser.clear(input());
    fixture.detectChanges();
    await settle();
    expect(visible()).toEqual([...FRAMEWORKS, "Vite", "Rollup"]);
    expect(activeText()).toBe("Next.js");
  });

  it("matches keywords, and ranks groups by their best item", async () => {
    const { fixture } = await palette();
    await type("bundler", fixture);
    expect(visible()).toEqual(["Vite"]);
    // The Frameworks group has no match: hidden.
    const byHeading = (h: string) => [...document.querySelectorAll("zen-command-group")].find((g) => g.querySelector("[cmdk-group-heading]")!.textContent === h)!;
    const frameworks = byHeading("Frameworks");
    const tools = byHeading("Tools");
    expect(frameworks).toHaveAttribute("hidden");
    expect(frameworks).not.toBeVisible();
    expect(tools).not.toHaveAttribute("hidden");
    // Tools ranks above Frameworks now.
    expect(tools.compareDocumentPosition(frameworks) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(document.querySelector("zen-command-group")).toBe(tools);
    // The separator hides during a search.
    expect(document.querySelector("zen-command-separator")).not.toBeVisible();
  });

  it("shows Empty only when nothing matches", async () => {
    const { fixture } = await palette();
    await type("zzzz", fixture);
    expect(visible()).toEqual([]);
    expect(screen.getByText("No results.")).toBeVisible();
    expect(screen.getByText("No results.")).toHaveAttribute("role", "presentation");
    expect(screen.getByText("No results.")).toHaveClass("zen-py-6", "zen-text-center");
    expect(activeText()).toBeNull();
    expect(input()).not.toHaveAttribute("aria-activedescendant");
  });

  it("arrows move without wrapping, Home and End jump, disabled items are skipped", async () => {
    const { fixture, host } = await palette();
    host.disabled.set("SvelteKit");
    fixture.detectChanges();
    input().focus();
    await press("{ArrowDown}", fixture);
    expect(activeText()).toBe("Nuxt");
    await press("{ArrowUp}", fixture);
    expect(activeText()).toBe("Next.js");
    await press("{ArrowUp}", fixture);
    expect(activeText()).toBe("Next.js");
    await press("{End}", fixture);
    expect(activeText()).toBe("Rollup");
    await press("{ArrowDown}", fixture);
    expect(activeText()).toBe("Rollup");
    await press("{Home}", fixture);
    expect(activeText()).toBe("Next.js");
    const sk = items()[1];
    expect(sk).toHaveAttribute("aria-disabled", "true");
    expect(sk).toHaveAttribute("data-disabled", "true");
    expect(sk).toHaveClass("data-[disabled=true]:zen-pointer-events-none");
  });

  it("loop wraps the arrows round the ends", async () => {
    const { fixture, host } = await palette();
    host.loop.set(true);
    fixture.detectChanges();
    input().focus();
    await press("{ArrowUp}", fixture);
    expect(activeText()).toBe("Rollup");
    await press("{ArrowDown}", fixture);
    expect(activeText()).toBe("Next.js");
  });

  it("Alt+Arrow jumps between groups; Ctrl+N / Ctrl+P are cmdk's vim keys", async () => {
    const { fixture } = await palette();
    input().focus();
    await press("{Alt>}{ArrowDown}{/Alt}", fixture);
    expect(activeText()).toBe("Vite");
    await press("{Alt>}{ArrowUp}{/Alt}", fixture);
    expect(activeText()).toBe("Next.js");
    await press("{Control>}n{/Control}", fixture);
    expect(activeText()).toBe("SvelteKit");
    await press("{Control>}p{/Control}", fixture);
    expect(activeText()).toBe("Next.js");
  });

  it("Enter fires (select) with the highlighted value; a click does too, a disabled item does not", async () => {
    const { fixture, host } = await palette();
    input().focus();
    await press("{ArrowDown}", fixture);
    await press("{Enter}", fixture);
    expect(host.chosen).toEqual(["SvelteKit"]);
    await realUser.click(items()[2]);
    expect(host.chosen).toEqual(["SvelteKit", "Nuxt"]);
    host.disabled.set("Remix");
    fixture.detectChanges();
    items()[3].click();
    expect(host.chosen).toEqual(["SvelteKit", "Nuxt"]);
  });

  it("Enter straight after a keystroke acts on the NEW first match", async () => {
    const { host } = await palette();
    const i = input();
    i.focus();
    i.value = "qw";
    i.dispatchEvent(new Event("input", { bubbles: true }));
    // No render in between.
    i.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    expect(host.chosen).toEqual(["Qwik"]);
  });

  it("the pointer highlights, unless disablePointerSelection", async () => {
    const { fixture } = await palette();
    await realUser.hover(items()[4]);
    fixture.detectChanges();
    expect(activeText()).toBe("Astro");
  });

  it("disablePointerSelection leaves the highlight to the keys", async () => {
    await render(
      `<zen-command disablePointerSelection><zen-command-list><zen-command-item>One</zen-command-item><zen-command-item>Two</zen-command-item></zen-command-list></zen-command>`,
      { imports: PARTS },
    );
    await settle();
    const second = [...document.querySelectorAll<HTMLElement>("zen-command[disablepointerselection] [cmdk-item]")];
    await realUser.hover(second[1]);
    expect(second[0]).toHaveAttribute("aria-selected", "true");
  });

  it("[(value)] highlights from outside; defaultValue seeds without an emit", async () => {
    const { fixture, host } = await palette();
    host.value.set("Remix");
    fixture.detectChanges();
    expect(activeText()).toBe("Remix");
  });

  it("defaultValue seeds the highlight without an emit", async () => {
    const changes: string[] = [];
    await render(
      `<zen-command defaultValue="Two" (valueChange)="changes.push($event)"><zen-command-list><zen-command-item>One</zen-command-item><zen-command-item>Two</zen-command-item></zen-command-list></zen-command>`,
      { imports: PARTS, componentProperties: { changes } },
    );
    await settle();
    const two = [...document.querySelectorAll('[cmdk-item][data-value="Two"]')].at(-1)!;
    expect(two).toHaveAttribute("aria-selected", "true");
    expect(changes).toEqual([]);
  });

  it("shouldFilter=false draws the items as given, and the highlight lands on the new first item", async () => {
    @Component({
      imports: PARTS,
      template: `
        <zen-command [shouldFilter]="false">
          <zen-command-input [(value)]="search" />
          <zen-command-list>
            <zen-command-empty>Nothing.</zen-command-empty>
            @for (r of results(); track r) {
              <zen-command-item>{{ r }}</zen-command-item>
            }
          </zen-command-list>
        </zen-command>
      `,
    })
    class Async {
      readonly search = signal("");
      readonly results = signal(["Alpha", "Beta", "Gamma"]);
    }
    const { fixture } = await render(Async);
    await settle();
    fixture.detectChanges();
    await type("zz", fixture);
    // No built-in filter: "zz" matches nothing, yet everything is drawn.
    expect(visible()).toEqual(["Alpha", "Beta", "Gamma"]);
    expect(fixture.componentInstance.search()).toBe("zz");
    fixture.componentInstance.results.set(["Delta", "Epsilon"]);
    fixture.detectChanges();
    await settle();
    fixture.detectChanges();
    expect(visible()).toEqual(["Delta", "Epsilon"]);
    expect(activeText()).toBe("Delta");
    fixture.componentInstance.results.set([]);
    fixture.detectChanges();
    await settle();
    fixture.detectChanges();
    expect(screen.getByText("Nothing.")).toBeVisible();
  });

  it("a custom filter decides the matches", async () => {
    const exact = (value: string, search: string) => (value.toLowerCase().startsWith(search.toLowerCase()) ? 1 : 0);
    const { fixture } = await render(
      `<zen-command [filter]="f"><zen-command-input /><zen-command-list><zen-command-item>Nuxt</zen-command-item><zen-command-item>Next.js</zen-command-item><zen-command-item>Qwik</zen-command-item></zen-command-list></zen-command>`,
      { imports: PARTS, componentProperties: { f: exact } },
    );
    await settle();
    await type("n", fixture);
    expect(visible()).toEqual(["Nuxt", "Next.js"]);
    await type("e", fixture);
    expect(visible()).toEqual(["Next.js"]);
  });

  it("forceMount items and alwaysRender separators stay through a search", async () => {
    const { fixture } = await render(
      `<zen-command><zen-command-input /><zen-command-list>
        <zen-command-item>Apple</zen-command-item>
        <zen-command-separator alwaysRender />
        <zen-command-item forceMount>Help</zen-command-item>
      </zen-command-list></zen-command>`,
      { imports: PARTS },
    );
    await settle();
    await type("zzz", fixture);
    expect(visible()).toEqual(["Help"]);
    expect(screen.getByRole("separator")).toBeVisible();
  });

  it("a caller's (keydown) that prevents default stops cmdk's handling", async () => {
    const { fixture } = await render(
      `<zen-command (keydown)="veto($event)"><zen-command-input /><zen-command-list><zen-command-item>A</zen-command-item><zen-command-item>B</zen-command-item></zen-command-list></zen-command>`,
      {
        imports: PARTS,
        // A handler that RETURNS false would make Angular preventDefault every key: keep it void.
        componentProperties: { veto: (e: KeyboardEvent) => void (e.key === "ArrowDown" && e.preventDefault()) },
      },
    );
    await settle();
    input().focus();
    await press("{ArrowDown}", fixture);
    expect(activeText()).toBe("A");
    await press("{End}", fixture);
    expect(activeText()).toBe("B");
  });

  it("Loading is a labelled progressbar", async () => {
    await render(`<zen-command><zen-command-list><zen-command-loading [progress]="40">Fetching…</zen-command-loading></zen-command-list></zen-command>`, { imports: PARTS });
    const bar = screen.getByRole("progressbar", { name: "Loading…" });
    expect(bar).toHaveAttribute("aria-valuenow", "40");
    expect(bar).toHaveAttribute("aria-valuemin", "0");
    expect(bar).toHaveAttribute("aria-valuemax", "100");
    expect(bar.firstElementChild).toHaveAttribute("aria-hidden", "true");
    expect(bar).toHaveClass("zen-py-4");
  });

  it("an item's value follows its text", async () => {
    @Component({ imports: PARTS, template: `<zen-command><zen-command-list><zen-command-item>{{ name() }}</zen-command-item></zen-command-list></zen-command>` })
    class Live {
      readonly name = signal("First");
    }
    const { fixture } = await render(Live);
    await settle();
    fixture.componentInstance.name.set("Renamed");
    fixture.detectChanges();
    await settle();
    expect(items()[0]).toHaveAttribute("data-value", "Renamed");
  });
});
