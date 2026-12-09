import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { Button } from "../components/button/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "../components/dropdown-menu/dropdown-menu";
import { CodeExample } from "./demo-helpers";

const CODE = {
  basic: `<zen-dropdown-menu>
  <button zenButton variant="outline" zenDropdownMenuTrigger>Options</button>
  <ng-template zenDropdownMenuContent>
    <zen-dropdown-menu-item (select)="say('Profile')">Profile</zen-dropdown-menu-item>
    <zen-dropdown-menu-item (select)="say('Settings')">Settings</zen-dropdown-menu-item>
    <zen-dropdown-menu-item (select)="say('Sign out')">Sign out</zen-dropdown-menu-item>
  </ng-template>
</zen-dropdown-menu>`,
  account: `<zen-dropdown-menu>
  <button zenButton variant="soft" zenDropdownMenuTrigger>My account</button>
  <ng-template zenDropdownMenuContent>
    <zen-dropdown-menu-label>My account</zen-dropdown-menu-label>
    <zen-dropdown-menu-separator />
    <zen-dropdown-menu-item>
      Profile <zen-dropdown-menu-shortcut>⇧⌘P</zen-dropdown-menu-shortcut>
    </zen-dropdown-menu-item>
    <zen-dropdown-menu-item>
      Billing <zen-dropdown-menu-shortcut>⌘B</zen-dropdown-menu-shortcut>
    </zen-dropdown-menu-item>
    <zen-dropdown-menu-item>
      Settings <zen-dropdown-menu-shortcut>⌘,</zen-dropdown-menu-shortcut>
    </zen-dropdown-menu-item>
    <zen-dropdown-menu-separator />
    <zen-dropdown-menu-item variant="destructive">Sign out</zen-dropdown-menu-item>
  </ng-template>
</zen-dropdown-menu>`,
  checkbox: `showToolbar = signal(true);
showStatus = signal(false);

<zen-dropdown-menu>
  <button zenButton variant="outline" zenDropdownMenuTrigger>View</button>
  <ng-template zenDropdownMenuContent>
    <zen-dropdown-menu-label>Appearance</zen-dropdown-menu-label>
    <zen-dropdown-menu-separator />
    <zen-dropdown-menu-checkbox-item [(checked)]="showToolbar">
      Show toolbar
    </zen-dropdown-menu-checkbox-item>
    <zen-dropdown-menu-checkbox-item [(checked)]="showStatus">
      Show status bar
    </zen-dropdown-menu-checkbox-item>
  </ng-template>
</zen-dropdown-menu>`,
  radio: `position = signal("bottom");

<zen-dropdown-menu>
  <button zenButton variant="outline" zenDropdownMenuTrigger>Panel position</button>
  <ng-template zenDropdownMenuContent>
    <zen-dropdown-menu-label>Position</zen-dropdown-menu-label>
    <zen-dropdown-menu-separator />
    <zen-dropdown-menu-radio-group [(value)]="position">
      <zen-dropdown-menu-radio-item value="top">Top</zen-dropdown-menu-radio-item>
      <zen-dropdown-menu-radio-item value="bottom">Bottom</zen-dropdown-menu-radio-item>
      <zen-dropdown-menu-radio-item value="right">Right</zen-dropdown-menu-radio-item>
    </zen-dropdown-menu-radio-group>
  </ng-template>
</zen-dropdown-menu>`,
  sub: `<zen-dropdown-menu>
  <button zenButton variant="outline" zenDropdownMenuTrigger>File</button>
  <ng-template zenDropdownMenuContent>
    <zen-dropdown-menu-item>New file</zen-dropdown-menu-item>
    <zen-dropdown-menu-item>Open</zen-dropdown-menu-item>
    <zen-dropdown-menu-sub>
      <zen-dropdown-menu-sub-trigger>Share</zen-dropdown-menu-sub-trigger>
      <ng-template zenDropdownMenuSubContent>
        <zen-dropdown-menu-item>Email</zen-dropdown-menu-item>
        <zen-dropdown-menu-item>Slack</zen-dropdown-menu-item>
        <zen-dropdown-menu-item>Copy link</zen-dropdown-menu-item>
      </ng-template>
    </zen-dropdown-menu-sub>
    <zen-dropdown-menu-separator />
    <zen-dropdown-menu-item variant="destructive">Delete</zen-dropdown-menu-item>
  </ng-template>
</zen-dropdown-menu>`,
  disabled: `<zen-dropdown-menu>
  <button zenButton variant="outline" zenDropdownMenuTrigger>Actions</button>
  <ng-template zenDropdownMenuContent>
    <zen-dropdown-menu-item>Edit</zen-dropdown-menu-item>
    <zen-dropdown-menu-item disabled>Duplicate (no permission)</zen-dropdown-menu-item>
    <zen-dropdown-menu-item>Archive</zen-dropdown-menu-item>
    <zen-dropdown-menu-item disabled variant="destructive">Delete (read-only)</zen-dropdown-menu-item>
  </ng-template>
</zen-dropdown-menu>`,
  side: `<ng-template zenDropdownMenuContent side="top" align="start">...</ng-template>
<ng-template zenDropdownMenuContent side="right" align="center">...</ng-template>
<ng-template zenDropdownMenuContent side="bottom" align="end">...</ng-template>`,
  kebab: `<zen-dropdown-menu>
  <button zenButton variant="ghost" shape="circle" aria-label="More" zenDropdownMenuTrigger>
    <svg iconLeft …><!-- more --></svg>
  </button>
  <ng-template zenDropdownMenuContent align="end">
    <zen-dropdown-menu-item>Rename</zen-dropdown-menu-item>
    <zen-dropdown-menu-item>Move</zen-dropdown-menu-item>
    <zen-dropdown-menu-item variant="destructive">Delete</zen-dropdown-menu-item>
  </ng-template>
</zen-dropdown-menu>`,
};

/** DropdownMenu demo — the same sections and examples as React's demos/dropdown-menu.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Button,
    CodeExample,
    DropdownMenu,
    DropdownMenuTrigger,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuCheckboxItem,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuShortcut,
    DropdownMenuSub,
    DropdownMenuSubTrigger,
    DropdownMenuSubContent,
  ],
  template: `
    <div class="demo-page">
      <h1>DropdownMenu</h1>
      <p class="lede">
        Compound API on the Angular CDK overlay. Keyboard navigation (Arrow/Home/End/typeahead), focus handling,
        dismissal and ARIA follow Radix's menu, rule for rule. Theming via <code>--zen-*</code> tokens.
        <strong>Note:</strong> this is an <em>action menu</em> (kebab / user / context menus). For form-field
        selection, use <code>&lt;zen-select&gt;</code>.
      </p>

      <section class="demo-section">
        <h2>1. Basic menu</h2>
        <zen-code-example title="Trigger + content + items" [code]="code.basic">
          <zen-dropdown-menu>
            <button zenButton variant="outline" zenDropdownMenuTrigger>Options</button>
            <ng-template zenDropdownMenuContent>
              <zen-dropdown-menu-item (select)="say('Profile')">Profile</zen-dropdown-menu-item>
              <zen-dropdown-menu-item (select)="say('Settings')">Settings</zen-dropdown-menu-item>
              <zen-dropdown-menu-item (select)="say('Sign out')">Sign out</zen-dropdown-menu-item>
            </ng-template>
          </zen-dropdown-menu>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. With label, separator, and shortcut hints</h2>
        <zen-code-example title="Typical user-menu shape" [code]="code.account">
          <zen-dropdown-menu>
            <button zenButton variant="soft" zenDropdownMenuTrigger>My account</button>
            <ng-template zenDropdownMenuContent>
              <zen-dropdown-menu-label>My account</zen-dropdown-menu-label>
              <zen-dropdown-menu-separator />
              <zen-dropdown-menu-item>Profile <zen-dropdown-menu-shortcut>⇧⌘P</zen-dropdown-menu-shortcut></zen-dropdown-menu-item>
              <zen-dropdown-menu-item>Billing <zen-dropdown-menu-shortcut>⌘B</zen-dropdown-menu-shortcut></zen-dropdown-menu-item>
              <zen-dropdown-menu-item>Settings <zen-dropdown-menu-shortcut>⌘,</zen-dropdown-menu-shortcut></zen-dropdown-menu-item>
              <zen-dropdown-menu-separator />
              <zen-dropdown-menu-item variant="destructive">Sign out</zen-dropdown-menu-item>
            </ng-template>
          </zen-dropdown-menu>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Checkbox items (multi-select toggles)</h2>
        <zen-code-example title="Stateful boolean toggles inside a menu" [code]="code.checkbox">
          <zen-dropdown-menu>
            <button zenButton variant="outline" zenDropdownMenuTrigger>View</button>
            <ng-template zenDropdownMenuContent>
              <zen-dropdown-menu-label>Appearance</zen-dropdown-menu-label>
              <zen-dropdown-menu-separator />
              <zen-dropdown-menu-checkbox-item [(checked)]="showToolbar">Show toolbar</zen-dropdown-menu-checkbox-item>
              <zen-dropdown-menu-checkbox-item [(checked)]="showStatus">Show status bar</zen-dropdown-menu-checkbox-item>
            </ng-template>
          </zen-dropdown-menu>
          <span class="demo-readout">toolbar: {{ showToolbar() }} · status: {{ showStatus() }}</span>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Radio items (single-select inside a menu)</h2>
        <zen-code-example title="Mutually exclusive choices via DropdownMenuRadioGroup" [code]="code.radio">
          <zen-dropdown-menu>
            <button zenButton variant="outline" zenDropdownMenuTrigger>Panel position</button>
            <ng-template zenDropdownMenuContent>
              <zen-dropdown-menu-label>Position</zen-dropdown-menu-label>
              <zen-dropdown-menu-separator />
              <zen-dropdown-menu-radio-group [(value)]="position">
                <zen-dropdown-menu-radio-item value="top">Top</zen-dropdown-menu-radio-item>
                <zen-dropdown-menu-radio-item value="bottom">Bottom</zen-dropdown-menu-radio-item>
                <zen-dropdown-menu-radio-item value="right">Right</zen-dropdown-menu-radio-item>
              </zen-dropdown-menu-radio-group>
            </ng-template>
          </zen-dropdown-menu>
          <span class="demo-readout">position: {{ position() }}</span>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Sub-menu</h2>
        <zen-code-example title="Nested DropdownMenuSub for hierarchical actions" [code]="code.sub">
          <zen-dropdown-menu>
            <button zenButton variant="outline" zenDropdownMenuTrigger>File</button>
            <ng-template zenDropdownMenuContent>
              <zen-dropdown-menu-item>New file</zen-dropdown-menu-item>
              <zen-dropdown-menu-item>Open</zen-dropdown-menu-item>
              <zen-dropdown-menu-sub>
                <zen-dropdown-menu-sub-trigger>Share</zen-dropdown-menu-sub-trigger>
                <ng-template zenDropdownMenuSubContent>
                  <zen-dropdown-menu-item>Email</zen-dropdown-menu-item>
                  <zen-dropdown-menu-item>Slack</zen-dropdown-menu-item>
                  <zen-dropdown-menu-item>Copy link</zen-dropdown-menu-item>
                </ng-template>
              </zen-dropdown-menu-sub>
              <zen-dropdown-menu-separator />
              <zen-dropdown-menu-item variant="destructive">Delete</zen-dropdown-menu-item>
            </ng-template>
          </zen-dropdown-menu>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Disabled items</h2>
        <zen-code-example title="Per-item disabling with full keyboard awareness" [code]="code.disabled">
          <p description>Disabled items are skipped during keyboard traversal and typeahead, as in Radix.</p>
          <zen-dropdown-menu>
            <button zenButton variant="outline" zenDropdownMenuTrigger>Actions</button>
            <ng-template zenDropdownMenuContent>
              <zen-dropdown-menu-item>Edit</zen-dropdown-menu-item>
              <zen-dropdown-menu-item disabled>Duplicate (no permission)</zen-dropdown-menu-item>
              <zen-dropdown-menu-item>Archive</zen-dropdown-menu-item>
              <zen-dropdown-menu-item disabled variant="destructive">Delete (read-only)</zen-dropdown-menu-item>
            </ng-template>
          </zen-dropdown-menu>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>7. Side and alignment</h2>
        <zen-code-example
          title='side="top"|"right"|"bottom"|"left", align="start"|"center"|"end"'
          [code]="code.side"
        >
          <p description>Re-positions on viewport collision: the opposite side, then pushed into view.</p>
          <zen-dropdown-menu>
            <button zenButton variant="outline" zenDropdownMenuTrigger>Top start</button>
            <ng-template zenDropdownMenuContent side="top" align="start">
              <zen-dropdown-menu-item>Item A</zen-dropdown-menu-item>
              <zen-dropdown-menu-item>Item B</zen-dropdown-menu-item>
            </ng-template>
          </zen-dropdown-menu>
          <zen-dropdown-menu>
            <button zenButton variant="outline" zenDropdownMenuTrigger>Right center</button>
            <ng-template zenDropdownMenuContent side="right" align="center">
              <zen-dropdown-menu-item>Item A</zen-dropdown-menu-item>
              <zen-dropdown-menu-item>Item B</zen-dropdown-menu-item>
            </ng-template>
          </zen-dropdown-menu>
          <zen-dropdown-menu>
            <button zenButton variant="outline" zenDropdownMenuTrigger>Bottom end</button>
            <ng-template zenDropdownMenuContent side="bottom" align="end">
              <zen-dropdown-menu-item>Item A</zen-dropdown-menu-item>
              <zen-dropdown-menu-item>Item B</zen-dropdown-menu-item>
            </ng-template>
          </zen-dropdown-menu>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>8. Kebab menu (icon trigger)</h2>
        <zen-code-example title="Common row-actions pattern" [code]="code.kebab">
          <zen-dropdown-menu>
            <button zenButton variant="ghost" shape="circle" aria-label="More" zenDropdownMenuTrigger>
              <svg iconLeft width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <circle cx="5" cy="12" r="2" />
                <circle cx="12" cy="12" r="2" />
                <circle cx="19" cy="12" r="2" />
              </svg>
            </button>
            <ng-template zenDropdownMenuContent align="end">
              <zen-dropdown-menu-item>Rename</zen-dropdown-menu-item>
              <zen-dropdown-menu-item>Move</zen-dropdown-menu-item>
              <zen-dropdown-menu-item variant="destructive">Delete</zen-dropdown-menu-item>
            </ng-template>
          </zen-dropdown-menu>
        </zen-code-example>
      </section>
    </div>
  `,
  styles: `
    .demo-readout {
      margin-inline-start: 1rem;
      font-size: 0.8125rem;
      color: var(--zen-color-muted-fg);
    }
  `,
})
export default class DropdownMenuDemo {
  protected readonly code = CODE;
  protected readonly showToolbar = signal(true);
  protected readonly showStatus = signal(false);
  protected readonly position = signal("bottom");

  protected say(what: string): void {
    window.alert(what);
  }
}
