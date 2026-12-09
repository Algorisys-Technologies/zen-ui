import { Component, ElementRef, input, signal, viewChild } from "@angular/core";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { Kbd, ShortcutHelp, ShortcutProvider, injectShortcut, keyshortcut, shortcutLabel } from "./shortcuts";

@Component({
  selector: "zen-test-panel",
  template: `
    <input aria-label="Notes" />
    <div #panel tabindex="-1" data-testid="panel"><button type="button">Row</button></div>
  `,
})
class Panel {
  readonly log = input.required<(s: string) => void>();
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>("panel");
  constructor() {
    injectShortcut("Mod+S", () => this.log()("save"), { description: "Save", group: "This panel", allowInFields: true });
    injectShortcut("Alt+N", () => this.log()("new"), { description: "New row", group: "This panel" });
    injectShortcut("Delete", () => this.log()("delete"), {
      description: "Delete the row",
      group: "This panel",
      within: () => this.panel().nativeElement,
    });
    injectShortcut("x", () => this.log()("hidden"), { hidden: true, description: "Hidden one" });
  }
}

const imports = [ShortcutProvider, ShortcutHelp, Kbd, Panel];
const host = (extra = "") => `
  <zen-shortcut-provider platform="other">
    @if (show()) { <zen-test-panel [log]="log" /> }
    <button type="button">Outside</button>
    ${extra}
  </zen-shortcut-provider>`;

async function setup(extra = "", props: Record<string, unknown> = {}) {
  const log = vi.fn();
  const show = signal(true);
  const r = await render(host(extra), { imports, componentProperties: { log, show, ...props } });
  return { log, show, ...r };
}

describe("Kbd", () => {
  it("one cap per key, spelled per platform; the group is named by the whole chord", async () => {
    await render(`<span zenKbd keys="Mod+Shift+P" platform="other"></span><span zenKbd keys="Mod+Shift+P" platform="mac"></span>`, {
      imports,
    });
    const [win, mac] = screen.getAllByRole("group");
    expect([...win.querySelectorAll("kbd")].map((k) => k.textContent)).toEqual(["Ctrl", "Shift", "P"]);
    expect(win).toHaveAccessibleName("Ctrl+Shift+P");
    expect(mac).toHaveAccessibleName("⇧⌘P");
    for (const k of win.querySelectorAll("kbd")) expect(k).toHaveAttribute("aria-hidden", "true");
  });

  it("reads the provider's platform when it has none of its own", async () => {
    await render(`<zen-shortcut-provider platform="mac"><span zenKbd keys="Mod+K"></span></zen-shortcut-provider>`, { imports });
    expect(screen.getByRole("group")).toHaveAccessibleName("⌘K");
  });

  it("keyshortcut / shortcutLabel give the aria-keyshortcuts value and the tooltip spelling", () => {
    expect(keyshortcut("Mod+S", "other")).toBe("Control+S");
    expect(keyshortcut("Mod+S", "mac")).toBe("Meta+S");
    expect(shortcutLabel("Mod+S", "other")).toBe("Ctrl+S");
    expect(shortcutLabel("Mod+S", "mac")).toBe("⌘S");
  });
});

describe("injectShortcut", () => {
  it("answers its chord anywhere on the page, and prevents the browser's default", async () => {
    const { log } = await setup();
    screen.getByRole("button", { name: "Outside" }).focus();
    await realUser.keyboard("{Alt>}n{/Alt}");
    expect(log).toHaveBeenLastCalledWith("new");
    const e = new KeyboardEvent("keydown", { key: "s", ctrlKey: true, bubbles: true, cancelable: true });
    document.body.dispatchEvent(e);
    expect(e.defaultPrevented).toBe(true);
    expect(log).toHaveBeenLastCalledWith("save");
  });

  it("does not fire while typing in a field, unless allowInFields", async () => {
    const { log } = await setup();
    screen.getByRole("textbox", { name: "Notes" }).focus();
    await realUser.keyboard("{Alt>}n{/Alt}");
    expect(log).not.toHaveBeenCalled();
    await realUser.keyboard("{Control>}s{/Control}");
    expect(log).toHaveBeenCalledWith("save");
    expect(log).toHaveBeenCalledTimes(1);
  });

  it("`within` answers only while focus is inside its element", async () => {
    const { log } = await setup();
    screen.getByRole("button", { name: "Outside" }).focus();
    await realUser.keyboard("{Delete}");
    expect(log).not.toHaveBeenCalled();
    screen.getByRole("button", { name: "Row" }).focus();
    await realUser.keyboard("{Delete}");
    expect(log).toHaveBeenCalledWith("delete");
  });

  it("is released when its component is destroyed", async () => {
    const { log, show, fixture } = await setup();
    show.set(false);
    fixture.detectChanges();
    await vi.waitFor(() => expect(screen.queryByRole("textbox")).toBeNull());
    screen.getByRole("button", { name: "Outside" }).focus();
    await realUser.keyboard("{Alt>}n{/Alt}");
    expect(log).not.toHaveBeenCalled();
  });

  it("refuses a chord the browser keeps, and warns about a clash (the first keeps it)", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    @Component({ selector: "zen-test-greedy", template: `` })
    class Greedy {
      constructor() {
        injectShortcut("Mod+T", () => {});
        injectShortcut("Alt+N", () => {}, { description: "Also new" });
      }
    }
    const log = vi.fn();
    await render(`<zen-shortcut-provider platform="other"><zen-test-panel [log]="log" /><zen-test-greedy /></zen-shortcut-provider>`, {
      imports: [...imports, Greedy],
      componentProperties: { log },
    });
    expect(warn.mock.calls.some(([m]) => String(m).includes('"Mod+T" is kept by the browser'))).toBe(true);
    expect(warn.mock.calls.some(([m]) => String(m).includes('"Alt+N" (Also new) is already "New row"'))).toBe(true);
    screen.getByTestId("panel").focus();
    await realUser.keyboard("{Alt>}n{/Alt}");
    expect(log).toHaveBeenLastCalledWith("new");
    warn.mockRestore();
  });

  it("outside a provider it does nothing, and says so", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    await render(`<zen-test-panel [log]="log" />`, { imports, componentProperties: { log: vi.fn() } });
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("outside a ShortcutProvider does nothing"));
    warn.mockRestore();
  });
});

describe("ShortcutHelp", () => {
  it("? opens it (not while typing); it lists every registered key by group, then the extra groups", async () => {
    const extra = [{ title: "Lists", where: "A DataTable", shortcuts: [{ keys: ["↑", "↓"], description: "Previous or next row" }] }];
    await setup(`<zen-shortcut-help [extra]="extra" />`, { extra });
    screen.getByRole("textbox", { name: "Notes" }).focus();
    await realUser.keyboard("?");
    expect(screen.queryByRole("dialog")).toBeNull();
    screen.getByRole("button", { name: "Outside" }).focus();
    await realUser.keyboard("?");
    const dialog = await screen.findByRole("dialog", { name: "Keyboard shortcuts" });
    const sections = [...dialog.querySelectorAll("[data-shortcut-help] > section")];
    expect(sections.map((s) => s.querySelector("h3")!.textContent)).toEqual(["This panel", "General", "Lists"]);
    const rows = [...sections[0].querySelectorAll("dt")].map((d) => d.textContent);
    expect(rows).toEqual(["Save", "New row", "Delete the row"]);
    // A hidden shortcut is not listed.
    expect(dialog).not.toHaveTextContent("Hidden one");
    expect(sections[1]).toHaveTextContent("Show these keys");
    expect(sections[2]).toHaveTextContent("A DataTable");
    const capGroups = sections[2].querySelectorAll("dd [role=group]");
    expect([...capGroups].map((g) => g.getAttribute("aria-label"))).toEqual(["↑", "↓"]);
  });

  it("[(open)] opens it without the key; openKey=null registers no key", async () => {
    const open = signal(false);
    await setup(`<zen-shortcut-help [(open)]="open" [openKey]="null" title="Keys" />`, { open });
    screen.getByRole("button", { name: "Outside" }).focus();
    await realUser.keyboard("?");
    expect(screen.queryByRole("dialog")).toBeNull();
    open.set(true);
    expect(await screen.findByRole("dialog", { name: "Keys" })).toBeInTheDocument();
  });
});
