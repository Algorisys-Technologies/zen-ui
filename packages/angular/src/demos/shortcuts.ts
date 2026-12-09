import { ChangeDetectionStrategy, Component, ElementRef, input, signal, viewChild } from "@angular/core";
import {
  Kbd,
  ShortcutHelp,
  ShortcutProvider,
  injectShortcut,
  keyshortcut,
  shortcutLabel,
  type ShortcutHelpGroup,
} from "../components/shortcuts/shortcuts";
import { Button } from "../components/button/button";
import { Input } from "../components/input/input";
import { CodeExample } from "./demo-helpers";

/** A small working panel: its keys are registered while it is on screen. */
@Component({
  selector: "zen-demo-shortcut-panel",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Button, Input, Kbd],
  host: { style: "display: contents" },
  template: `
    <div
      #panel
      class="zen-flex zen-w-full zen-max-w-lg zen-flex-col zen-gap-3 zen-rounded-zen-md zen-border zen-border-solid zen-border-zen-border zen-p-4"
      data-testid="panel"
    >
      <div class="zen-flex zen-flex-wrap zen-gap-2">
        <button zenButton size="sm" [attr.aria-keyshortcuts]="saveKeys" [attr.title]="'Save (' + saveLabel + ')'" (click)="log()('Saved')">
          Save <span zenKbd keys="Mod+S" class="zen-ml-1.5"></span>
        </button>
        <button zenButton size="sm" variant="outline" [attr.aria-keyshortcuts]="newKeys" [attr.title]="'New row (' + newLabel + ')'" (click)="addRow('Invoice (new)')">
          New row <span zenKbd keys="Alt+N" class="zen-ml-1.5"></span>
        </button>
      </div>
      <input zenInput placeholder="Type here: Ctrl+S still saves; Delete stays the field's" aria-label="Notes" />
      <ul class="zen-m-0 zen-list-none zen-p-0" role="listbox" aria-label="Rows">
        @for (r of rows(); track $index + ":" + r; let i = $index) {
          <li
            role="option"
            tabindex="0"
            [attr.aria-selected]="selected() === i"
            (focus)="selected.set(i)"
            class="zen-rounded-zen-sm zen-px-2 zen-py-1 zen-text-sm focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring aria-selected:zen-bg-zen-muted"
          >
            {{ r }}
          </li>
        }
      </ul>
    </div>
  `,
})
class Panel {
  readonly log = input.required<(s: string) => void>();
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>("panel");
  protected readonly rows = signal(["Invoice SI/26/0001", "Invoice SI/26/0002", "Invoice SI/26/0003"]);
  protected readonly selected = signal(0);
  protected readonly saveKeys = keyshortcut("Mod+S");
  protected readonly saveLabel = shortcutLabel("Mod+S");
  protected readonly newKeys = keyshortcut("Alt+N");
  protected readonly newLabel = shortcutLabel("Alt+N");

  constructor() {
    injectShortcut("Mod+S", () => this.log()("Saved"), { description: "Save", group: "This panel", allowInFields: true });
    injectShortcut(
      "Alt+N",
      () => {
        this.addRow(`Invoice SI/26/000${this.rows().length + 1}`);
        this.log()("New row");
      },
      { description: "New row", group: "This panel" },
    );
    injectShortcut(
      "Delete",
      () => {
        const i = this.selected();
        this.rows.update((r) => r.filter((_, j) => j !== i));
        this.log()(`Deleted row ${i + 1}`);
      },
      {
        description: "Delete the selected row (with focus in the panel)",
        group: "This panel",
        within: () => this.panel().nativeElement,
      },
    );
  }

  protected addRow(r: string): void {
    this.rows.update((rows) => [...rows, r]);
  }
}

const EXTRA: ShortcutHelpGroup[] = [
  {
    title: "Lists",
    where: "A DataTable with keyboard rows",
    shortcuts: [
      { keys: ["↑", "↓"], description: "Previous or next row" },
      { keys: ["PageUp", "PageDown"], description: "Ten rows up or down" },
      { keys: ["Enter"], description: "Open the row" },
    ],
  },
];

const CHORDS = ["Mod+K", "Mod+Shift+P", "Mod+Enter", "Alt+PageDown", "Alt+W", "Shift+F10", "?"];

const CODE = {
  kbd: `<span zenKbd keys="Mod+K"></span>  <span zenKbd keys="Mod+Shift+P"></span>  <span zenKbd keys="Alt+PageDown"></span>  <span zenKbd keys="Shift+F10"></span>`,
  register: `panel = viewChild.required<ElementRef<HTMLElement>>("panel");
constructor() {
  injectShortcut("Mod+S", () => this.save(), { description: "Save", group: "This panel", allowInFields: true });
  injectShortcut("Alt+N", () => this.addRow(), { description: "New row", group: "This panel" });
  injectShortcut("Delete", () => this.deleteRow(), { description: "Delete the selected row", within: () => this.panel().nativeElement });
}

<button zenButton [attr.aria-keyshortcuts]="keyshortcut('Mod+S')" [attr.title]="'Save (' + shortcutLabel('Mod+S') + ')'">
  Save <span zenKbd keys="Mod+S"></span>
</button>`,
  help: `<zen-shortcut-provider>
  <app-root />
  <zen-shortcut-help [extra]="[{ title: 'Lists', shortcuts: [{ keys: ['↑', '↓'], description: 'Previous or next row' }] }]" />
</zen-shortcut-provider>`,
};

/** Shortcuts demo — the same sections and examples as React's demos/shortcuts.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ShortcutProvider, ShortcutHelp, Kbd, Panel, Button, CodeExample],
  template: `
    <zen-shortcut-provider>
      <div class="demo-page">
        <h1>Shortcuts</h1>
        <p class="lede">
          Keyboard shortcuts as a system: Kbd draws a chord's keys, injectShortcut answers one while a component is on
          screen, and ShortcutHelp lists every one registered (press ?). A chord is written once (Mod+S: Ctrl, or ⌘ on a
          Mac) and spelled for the keyboard in front of the reader.
        </p>

        <section class="demo-section">
          <h2>1. Kbd: a chord's keys</h2>
          <zen-code-example
            title="One chord, spelled per platform"
            description="The same strings on Windows or Linux, and on a Mac. Each group is read as the whole chord, not key by key."
            [code]="code.kbd"
          >
            <table class="zen-text-sm" data-testid="kbd-table">
              <thead>
                <tr>
                  <th class="zen-pe-6 zen-text-start zen-font-medium zen-text-zen-muted-fg">Chord</th>
                  <th class="zen-pe-6 zen-text-start zen-font-medium zen-text-zen-muted-fg">Windows, Linux</th>
                  <th class="zen-text-start zen-font-medium zen-text-zen-muted-fg">Mac</th>
                </tr>
              </thead>
              <tbody>
                @for (c of chords; track c) {
                  <tr>
                    <td class="zen-py-1 zen-pe-6 zen-font-mono zen-text-xs">{{ c }}</td>
                    <td class="zen-py-1 zen-pe-6"><span zenKbd [keys]="c" platform="other"></span></td>
                    <td class="zen-py-1"><span zenKbd [keys]="c" platform="mac"></span></td>
                  </tr>
                }
              </tbody>
            </table>
          </zen-code-example>
        </section>

        <section class="demo-section">
          <h2>2. injectShortcut: keys that do something</h2>
          <zen-code-example
            title="Registered while on screen, released when it goes"
            description="Try Ctrl+S (or ⌘S): it saves even while typing in the field, because it says allowInFields. Alt+N adds a row. Delete removes the focused row, but only while focus is inside the panel (within), and never while typing in the field. The buttons name their keys with aria-keyshortcuts and a tooltip."
            [code]="code.register"
          >
            <div class="zen-flex zen-w-full zen-flex-col zen-gap-2">
              <zen-demo-shortcut-panel [log]="setLog" />
              <p class="zen-m-0 zen-text-sm zen-text-zen-muted-fg" aria-live="polite">
                Last: <span data-testid="shortcut-log">{{ log() || "nothing yet" }}</span>
              </p>
            </div>
          </zen-code-example>
        </section>

        <section class="demo-section">
          <h2>3. ShortcutHelp: every key, listed</h2>
          <zen-code-example
            title="Generated from what is registered, plus keys handled elsewhere"
            description="Press ? anywhere on this page (not in a field), or the button. The panel's keys are there because the panel registered them; the table's are passed as extra, being keys the table handles itself."
            [code]="code.help"
          >
            <button zenButton size="sm" variant="outline" (click)="helpOpen.set(true)">
              Show keyboard shortcuts <span zenKbd keys="?" class="zen-ml-1.5"></span>
            </button>
          </zen-code-example>
        </section>
      </div>
      <zen-shortcut-help [(open)]="helpOpen" [extra]="extra" />
    </zen-shortcut-provider>
  `,
})
export default class ShortcutsDemo {
  protected readonly code = CODE;
  protected readonly chords = CHORDS;
  protected readonly extra = EXTRA;
  protected readonly log = signal("");
  protected readonly helpOpen = signal(false);
  protected readonly setLog = (s: string) => this.log.set(s);
}
