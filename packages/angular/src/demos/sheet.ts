import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "../components/sheet/sheet";
import { Button } from "../components/button/button";
import { Input } from "../components/input/input";
import { Checkbox } from "../components/checkbox/checkbox";
import { CodeExample } from "./demo-helpers";

const CODE = {
  basic: `<zen-sheet>
  <button zenButton zenSheetTrigger>Open filters</button>
  <ng-template zenSheetContent side="right">
    <zen-sheet-header>
      <h2 zenSheetTitle>Filters</h2>
      <p zenSheetDescription>Narrow the dashboard.</p>
    </zen-sheet-header>
    <!-- …filter controls… -->
    <zen-sheet-footer>
      <button zenButton variant="outline" zenSheetClose>Cancel</button>
      <button zenButton>Apply</button>
    </zen-sheet-footer>
  </ng-template>
</zen-sheet>`,
  sides: `<ng-template zenSheetContent side="bottom">…</ng-template>`,
  controlled: `open = signal(false);

<zen-sheet [(open)]="open">
  <ng-template zenSheetContent>…</ng-template>
</zen-sheet>`,
  noClose: `<ng-template zenSheetContent [showCloseButton]="false">…</ng-template>`,
};

/**
 * Sheet demo — the same sections and examples as React's demos/sheet.tsx.
 * The content is an <ng-template>: nothing inside a closed sheet is created.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Sheet,
    SheetTrigger,
    SheetContent,
    SheetHeader,
    SheetFooter,
    SheetTitle,
    SheetDescription,
    SheetClose,
    Button,
    Input,
    Checkbox,
    CodeExample,
  ],
  template: `
    <div class="demo-page">
      <h1>Sheet / Drawer</h1>
      <p class="lede">
        Slide-in side panel on the same machinery as Dialog. Use when a Dialog is too modal — long-form filter panels,
        edit screens that want the underlying list visible, KYC document review, onboarding tour content, mobile
        bottom-sheets. The overlay still dims the rest of the page so the user knows the sheet is the focus.
      </p>

      <section class="demo-section">
        <h2>1. Default (right side)</h2>
        <zen-code-example title='<zen-sheet> / zenSheetTrigger / <ng-template zenSheetContent side="right">' [code]="code.basic">
          <zen-sheet>
            <button zenButton zenSheetTrigger>Open filters</button>
            <ng-template zenSheetContent>
              <zen-sheet-header>
                <h2 zenSheetTitle>Filters</h2>
                <p zenSheetDescription>Narrow the dashboard down to just the rows you care about.</p>
              </zen-sheet-header>
              <div class="zen-flex zen-flex-col zen-gap-3 zen-mt-2">
                <label class="zen-text-sm">
                  <span class="zen-block zen-text-xs zen-text-zen-muted-fg zen-mb-1">Search</span>
                  <input zenInput placeholder="Type to filter…" />
                </label>
                <label class="zen-flex zen-items-center zen-gap-2 zen-text-sm">
                  <button zenCheckbox></button>
                  <span>Active</span>
                </label>
                <label class="zen-flex zen-items-center zen-gap-2 zen-text-sm">
                  <button zenCheckbox></button>
                  <span>Suspended</span>
                </label>
                <label class="zen-flex zen-items-center zen-gap-2 zen-text-sm">
                  <button zenCheckbox></button>
                  <span>Invited</span>
                </label>
              </div>
              <zen-sheet-footer>
                <button zenButton variant="outline" color="neutral" zenSheetClose>Cancel</button>
                <button zenButton>Apply</button>
              </zen-sheet-footer>
            </ng-template>
          </zen-sheet>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Every side</h2>
        <zen-code-example
          title='side="right" | "left" | "top" | "bottom"'
          description="Right is the desktop default; bottom is the mobile-friendly bottom-sheet pattern. Each animates from / to its edge with a matching easing curve."
          [code]="code.sides"
        >
          <div style="display: flex; flex-wrap: wrap; gap: 8px">
            @for (side of sides; track side) {
              <zen-sheet>
                <button zenButton variant="outline" color="neutral" zenSheetTrigger>side="{{ side }}"</button>
                <ng-template zenSheetContent [side]="side">
                  <zen-sheet-header>
                    <h2 zenSheetTitle>Sliding from {{ side }}</h2>
                    <p zenSheetDescription>This panel slid in from the {{ side }} edge.</p>
                  </zen-sheet-header>
                  <p class="zen-text-sm zen-py-4 zen-m-0">Click outside, press Esc, or use the ✕ to close.</p>
                  <zen-sheet-footer>
                    <button zenButton zenSheetClose>Got it</button>
                  </zen-sheet-footer>
                </ng-template>
              </zen-sheet>
            }
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Controlled open state</h2>
        <zen-code-example
          title="[(open)] lets you drive Sheet visibility externally"
          description="Useful when something other than the trigger (a keyboard shortcut, a router event, a parent state-machine) needs to open the sheet."
          [code]="code.controlled"
        >
          <div style="display: flex; gap: 8px">
            <button zenButton (click)="open.set(true)">Open (controlled)</button>
            <button zenButton variant="outline" color="neutral" [disabled]="!open()" (click)="open.set(false)">Close</button>
            <zen-sheet [(open)]="open">
              <ng-template zenSheetContent>
                <zen-sheet-header>
                  <h2 zenSheetTitle>Controlled sheet</h2>
                  <p zenSheetDescription>The parent component owns the open state.</p>
                </zen-sheet-header>
                <p class="zen-text-sm zen-py-4 zen-m-0">
                  This sheet was opened by a button outside its own trigger via <code>[(open)]</code>.
                </p>
              </ng-template>
            </zen-sheet>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Without the close ✕</h2>
        <zen-code-example
          title='[showCloseButton]="false" hides the built-in ✕'
          description="Useful for sheets where the only dismissal is via an explicit action button in the footer."
          [code]="code.noClose"
        >
          <zen-sheet>
            <button zenButton color="error" zenSheetTrigger>Confirm destructive</button>
            <ng-template zenSheetContent [showCloseButton]="false">
              <zen-sheet-header>
                <h2 zenSheetTitle>Delete this workspace?</h2>
                <p zenSheetDescription>This can't be undone. All data will be permanently removed.</p>
              </zen-sheet-header>
              <zen-sheet-footer>
                <button zenButton variant="outline" color="neutral" zenSheetClose>Cancel</button>
                <button zenButton color="error" zenSheetClose>Yes, delete</button>
              </zen-sheet-footer>
            </ng-template>
          </zen-sheet>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class SheetDemo {
  protected readonly code = CODE;
  protected readonly sides = ["right", "left", "top", "bottom"] as const;
  protected readonly open = signal(false);
}
