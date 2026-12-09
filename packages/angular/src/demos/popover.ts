import { ChangeDetectionStrategy, Component } from "@angular/core";
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "../components/popover/popover";
import { Button } from "../components/button/button";
import { Input } from "../components/input/input";
import { CodeExample } from "./demo-helpers";

const CODE = {
  basic: `<zen-popover>
  <button zenButton variant="outline" color="neutral" zenPopoverTrigger>Open popover</button>
  <ng-template zenPopoverContent>
    <h4>Profile</h4>
    <p>Sign in to see your account details.</p>
    <button zenButton size="sm">Sign in</button>
  </ng-template>
</zen-popover>`,
  side: `<ng-template zenPopoverContent side="right" align="start">…</ng-template>`,
  anchor: `<zen-popover>
  <input zenInput zenPopoverAnchor placeholder="the panel anchors here" />
  <button zenButton zenPopoverTrigger>…but this opens it</button>
  <ng-template zenPopoverContent align="start">…</ng-template>
</zen-popover>`,
};

/** Popover demo — the same sections and examples as React's demos/popover.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Popover, PopoverTrigger, PopoverContent, PopoverAnchor, Button, Input, CodeExample],
  template: `
    <div class="demo-page">
      <h1>Popover</h1>
      <p class="lede">
        Anchored panel on the Angular CDK overlay. The CDK supplies the positioning and the collision handling; the
        popover adds focus management and dismissal — click outside or press Escape. <code>zenPopoverTrigger</code>
        is a directive, so the trigger is whatever you already have.
      </p>

      <section class="demo-section">
        <h2>1. Basic</h2>
        <zen-code-example title="The trigger is your own Button" [code]="code.basic">
          <p description>
            React needs <code>asChild</code> here to avoid a button inside a button. In Angular the trigger is a
            directive on the element you already have, so there is nothing to merge.
          </p>
          <zen-popover>
            <button zenButton variant="outline" color="neutral" zenPopoverTrigger>Open popover</button>
            <ng-template zenPopoverContent>
              <div class="zen-flex zen-flex-col zen-gap-2">
                <h4 class="zen-m-0 zen-text-sm zen-font-semibold">Profile</h4>
                <p class="zen-m-0 zen-text-sm zen-text-zen-muted-fg">Sign in to see your account details.</p>
                <button zenButton size="sm">Sign in</button>
              </div>
            </ng-template>
          </zen-popover>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Side and alignment</h2>
        <zen-code-example
          title="side + align, with collision handling for free"
          description="The panel flips to the opposite side when it would leave the viewport, so a preferred side is a preference and not a promise. That is the point of the primitive."
          [code]="code.side"
        >
          <div class="zen-flex zen-flex-wrap zen-gap-2">
            @for (side of sides; track side) {
              <zen-popover>
                <button zenButton variant="outline" color="neutral" size="sm" zenPopoverTrigger>{{ side }}</button>
                <ng-template zenPopoverContent [side]="side" panelClass="zen-w-auto">
                  <p class="zen-m-0 zen-text-sm">side="{{ side }}"</p>
                </ng-template>
              </zen-popover>
            }
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. A separate anchor</h2>
        <zen-code-example
          title="zenPopoverAnchor — position against something other than the trigger"
          description="The panel normally hangs off whatever opened it. An anchor decouples the two, so a button can open a panel that positions against the field it belongs to."
          [code]="code.anchor"
        >
          <zen-popover>
            <div class="zen-flex zen-items-center zen-gap-2">
              <input zenInput zenPopoverAnchor placeholder="the panel anchors here" style="max-width: 240px" />
              <button zenButton variant="outline" color="neutral" size="sm" zenPopoverTrigger>…but this opens it</button>
            </div>
            <ng-template zenPopoverContent align="start">
              <p class="zen-m-0 zen-text-sm">Anchored to the input, opened by the button.</p>
            </ng-template>
          </zen-popover>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class PopoverDemo {
  protected readonly code = CODE;
  protected readonly sides = ["top", "right", "bottom", "left"] as const;
}
