import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { FAB } from "../components/fab/fab";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../components/dropdown-menu/dropdown-menu";
import { CodeExample } from "./demo-helpers";

const CODE = {
  inline: `<zen-fab aria-label="Add" (click)="…"><svg iconLeft>…plus…</svg></zen-fab>
<zen-fab position="bottom-left" color="error" aria-label="Delete"><svg iconLeft>…trash…</svg></zen-fab>`,
  speedDial: `<zen-dropdown-menu>
  <div zenDropdownMenuTrigger>
    <zen-fab aria-label="Quick actions"><svg iconLeft>…plus…</svg></zen-fab>
  </div>
  <ng-template zenDropdownMenuContent side="top" align="end">
    <zen-dropdown-menu-item>New document</zen-dropdown-menu-item>
    <zen-dropdown-menu-item>New folder</zen-dropdown-menu-item>
    <zen-dropdown-menu-item>Upload file</zen-dropdown-menu-item>
  </ng-template>
</zen-dropdown-menu>`,
  sizes: `<zen-fab size="md" /> <zen-fab size="lg" /> <zen-fab size="xl" />`,
  colors: `<zen-fab color="success"><svg iconLeft>…check…</svg></zen-fab>
<zen-fab color="error"><svg iconLeft>…trash…</svg></zen-fab>
<zen-fab color="warning"><svg iconLeft>…alert…</svg></zen-fab>`,
};

/** FAB demo — the same sections and examples as React's demos/fab.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FAB, DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, CodeExample],
  template: `
    <div class="demo-page">
      <h1>FAB (new — shadcn-style composition)</h1>
      <p class="lede">
        Fixed-position floating action button. Wraps the new <code>Button</code> with positioning + elevation. For
        multi-action speed-dial menus, compose <code>FAB</code> with <code>DropdownMenu</code>.
      </p>

      <section class="demo-section">
        <h2>1. Inline preview</h2>
        <p style="font-size: 0.8125rem; color: var(--zen-color-muted-fg); margin-top: -8px">
          The real FABs render <em>fixed-position</em> over the whole page; to keep this docs page tidy they're enabled
          via the toggle below.
        </p>
        <zen-code-example title="Toggle to mount fixed-position FABs" [code]="code.inline">
          <button
            type="button"
            (click)="showAll.set(!showAll())"
            style="padding: 0.375rem 0.75rem; background: var(--zen-color-primary); color: white; border: 0; border-radius: 6px; cursor: pointer; font-size: 0.8125rem"
          >
            {{ showAll() ? "Hide fixed FABs" : "Show fixed FABs" }}
          </button>
          @if (showAll()) {
            <zen-fab position="bottom-right" color="primary" aria-label="Add" (click)="say('Primary action')"><svg iconLeft width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg></zen-fab>
            <zen-fab position="bottom-left" color="error" aria-label="Delete" (click)="say('Delete action')">
              <svg iconLeft width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6l-2 14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L5 6" />
              </svg>
            </zen-fab>
          }
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Speed-dial via DropdownMenu</h2>
        <zen-code-example title="Compose FAB with DropdownMenu for multi-action menus" [code]="code.speedDial">
          <div style="position: relative; height: 120px; width: 100%">
            <zen-dropdown-menu>
              <div zenDropdownMenuTrigger style="position: absolute; bottom: 0; right: 0">
                <!-- class overrides the fixed positioning so it stays inside the demo card (on the button, as in React) -->
                <zen-fab aria-label="Quick actions" class="!zen-static"><svg iconLeft width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg></zen-fab>
              </div>
              <ng-template zenDropdownMenuContent side="top" align="end">
                <zen-dropdown-menu-item>New document</zen-dropdown-menu-item>
                <zen-dropdown-menu-item>New folder</zen-dropdown-menu-item>
                <zen-dropdown-menu-item>Upload file</zen-dropdown-menu-item>
              </ng-template>
            </zen-dropdown-menu>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Sizes</h2>
        <zen-code-example title="md · lg (default) · xl" [code]="code.sizes">
          <div style="display: flex; gap: 16px; align-items: center">
            @for (size of sizes; track size) {
              <zen-fab [size]="size" class="!zen-static" [aria-label]="'Size ' + size"><svg iconLeft width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg></zen-fab>
            }
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Colors</h2>
        <zen-code-example title="Any Button color works" [code]="code.colors">
          <div style="display: flex; gap: 16px">
            <zen-fab color="primary" class="!zen-static" aria-label="Add"><svg iconLeft width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg></zen-fab>
            <zen-fab color="success" class="!zen-static" aria-label="Confirm">
              <svg iconLeft width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </zen-fab>
            <zen-fab color="error" class="!zen-static" aria-label="Delete">
              <svg iconLeft width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6l-2 14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L5 6" />
              </svg>
            </zen-fab>
            <zen-fab color="warning" class="!zen-static" aria-label="Alert">
              <svg iconLeft width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12" y2="17" />
              </svg>
            </zen-fab>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class FABDemo {
  protected readonly code = CODE;
  protected readonly sizes = ["md", "lg", "xl"] as const;
  protected readonly showAll = signal(false);

  protected say(what: string): void {
    alert(what);
  }
}
