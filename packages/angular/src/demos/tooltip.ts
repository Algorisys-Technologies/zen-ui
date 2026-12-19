import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../components/tooltip/tooltip";
import { Button } from "../components/button/button";
import { Icon } from "../components/icon/icon";
import { CodeExample } from "./demo-helpers";

const CODE = {
  basic: `<zen-tooltip-provider>
  <zen-tooltip>
    <button zenButton zenTooltipTrigger>Hover me</button>
    <ng-template zenTooltipContent>This is a basic tooltip</ng-template>
  </zen-tooltip>
</zen-tooltip-provider>`,
  links: `<zen-tooltip>
  <button zenButton variant="link" color="success" zenTooltipTrigger>Hover me</button>
  <ng-template zenTooltipContent>Tooltip on a link-styled button</ng-template>
</zen-tooltip>

<zen-tooltip>
  <a href="#help" zenTooltipTrigger style="color: var(--zen-color-primary); text-decoration: underline">
    Help link
  </a>
  <ng-template zenTooltipContent>Plain anchor as the trigger</ng-template>
</zen-tooltip>`,
  arrow: `<zen-tooltip>
  <button zenButton zenTooltipTrigger>Hover me</button>
  <ng-template zenTooltipContent arrow>Tooltip with arrow indicator</ng-template>
</zen-tooltip>`,
  side: `<ng-template zenTooltipContent side="top">Appears above</ng-template>
<ng-template zenTooltipContent side="right">Appears to the right</ng-template>
<ng-template zenTooltipContent side="bottom">Appears below</ng-template>
<ng-template zenTooltipContent side="left">Appears to the left</ng-template>`,
  controlled: `open = signal(false);

<zen-tooltip [(open)]="open">
  <button zenButton zenTooltipTrigger>{{ open() ? "Close" : "Open" }} tooltip</button>
  <ng-template zenTooltipContent>Controlled by parent state</ng-template>
</zen-tooltip>

<button zenButton variant="outline" (click)="open.set(!open())">Toggle from outside</button>`,
  colors: `<ng-template zenTooltipContent panelClass="bg-blue-600 text-white">
  Custom background color
</ng-template>

<ng-template zenTooltipContent panelClass="bg-pink-500 text-white" arrow>
  Pink tooltip with arrow
</ng-template>`,
  width: `<ng-template zenTooltipContent panelClass="max-w-md">
  This tooltip can grow up to roughly 17.5rem wide before wrapping. Great
  for medium-length help text or short explanations that need to breathe.
</ng-template>

<ng-template zenTooltipContent panelClass="min-w-[200px]">
  Min-width forces a baseline tooltip size even when content is short.
</ng-template>`,
  delays: `<!-- App-wide default: 150ms delay before opening -->
<zen-tooltip-provider [delayDuration]="150">
  …
</zen-tooltip-provider>

<!-- Override for one tooltip — opens after 700ms -->
<zen-tooltip [delayDuration]="700">
  <button zenButton variant="outline" zenTooltipTrigger>Slow tooltip (700ms)</button>
  <ng-template zenTooltipContent>I take longer to appear</ng-template>
</zen-tooltip>

<!-- No delay -->
<zen-tooltip [delayDuration]="0">
  <button zenButton variant="outline" zenTooltipTrigger>Instant tooltip</button>
  <ng-template zenTooltipContent>I appear immediately</ng-template>
</zen-tooltip>`,
  disabled: `<zen-tooltip>
  <span zenTooltipTrigger tabindex="0" aria-disabled="true" style="cursor: not-allowed; display: inline-block">
    <button zenButton disabled style="pointer-events: none">Disabled action</button>
  </span>
  <ng-template zenTooltipContent>You need permission to do this</ng-template>
</zen-tooltip>`,
  composition: `<zen-tooltip>
  <a zenButton zenTooltipTrigger variant="link" href="https://algorisys.com" target="_blank" rel="noreferrer">
    <svg zenIcon name="external-link" [size]="14" iconLeft></svg>
    Open algorisys.com
  </a>
  <ng-template zenTooltipContent>Opens in a new tab</ng-template>
</zen-tooltip>`,
  outOfView: `<div role="region" aria-label="Scrolling list" tabindex="0" style="height: 120px; overflow: auto">
  <p style="height: 300px">…</p>
  <zen-tooltip>
    <button zenButton variant="outline" zenTooltipTrigger>Below the fold</button>
    <ng-template zenTooltipContent>Still open after the scroll.</ng-template>
  </zen-tooltip>
</div>`,
};

/** Tooltip demo — the same sections and examples as React's demos/tooltip.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TooltipProvider, Tooltip, TooltipTrigger, TooltipContent, Button, Icon, CodeExample],
  template: `
    <zen-tooltip-provider [delayDuration]="150">
      <div class="demo-page">
        <h1>Tooltip</h1>
        <p class="lede">
          Compound API on the Angular CDK overlay. Positioning, collision handling, dismissal, hover/focus triggers, and
          a11y (<code>aria-describedby</code>) follow Radix's tooltip, which the React binding uses. Theming flows
          through <code>--zen-*</code> CSS variables.
        </p>

        <section class="demo-section">
          <h2>1. Basic tooltip</h2>
          <zen-code-example
            title="Hover or focus a trigger to open"
            description="Put zenTooltipTrigger on the element you already have. Hover opens after the delay; keyboard focus opens at once."
            [code]="code.basic"
          >
            <zen-tooltip>
              <button zenButton zenTooltipTrigger>Hover me</button>
              <ng-template zenTooltipContent>This is a basic tooltip</ng-template>
            </zen-tooltip>
          </zen-code-example>
        </section>

        <section class="demo-section">
          <h2>2. On links and text</h2>
          <zen-code-example
            title="Any focusable element can be a trigger"
            description="Buttons, link-styled buttons and plain anchors all work: the trigger is a directive, so it goes on whatever element should own it."
            [code]="code.links"
          >
            <zen-tooltip>
              <button zenButton variant="link" color="success" zenTooltipTrigger>Hover me</button>
              <ng-template zenTooltipContent>Tooltip on a link-styled button</ng-template>
            </zen-tooltip>
            <zen-tooltip>
              <a href="#help" zenTooltipTrigger style="color: var(--zen-color-primary); text-decoration: underline">Help link</a>
              <ng-template zenTooltipContent>Plain anchor as the trigger</ng-template>
            </zen-tooltip>
          </zen-code-example>
        </section>

        <section class="demo-section">
          <h2>3. With arrow</h2>
          <zen-code-example
            title="<ng-template zenTooltipContent arrow>"
            description="A 10×5 arrow on the edge facing the trigger, pointing at its centre; its colour tracks the tooltip background via fill-zen-neutral."
            [code]="code.arrow"
          >
            <zen-tooltip>
              <button zenButton zenTooltipTrigger>Hover me</button>
              <ng-template zenTooltipContent arrow>Tooltip with arrow indicator</ng-template>
            </zen-tooltip>
          </zen-code-example>
        </section>

        <section class="demo-section">
          <h2>4. Placement (side)</h2>
          <zen-code-example
            title='side="top" · "right" · "bottom" · "left"'
            description="Re-positions to avoid viewport overflow (collision detection). Add sideOffset to control distance from the trigger."
            [code]="code.side"
            [previewStyle]="sidePreview"
          >
            <zen-tooltip>
              <button zenButton variant="outline" zenTooltipTrigger>Top</button>
              <ng-template zenTooltipContent side="top">Appears above</ng-template>
            </zen-tooltip>
            <zen-tooltip>
              <button zenButton variant="outline" zenTooltipTrigger>Right</button>
              <ng-template zenTooltipContent side="right">Appears to the right</ng-template>
            </zen-tooltip>
            <zen-tooltip>
              <button zenButton variant="outline" zenTooltipTrigger>Bottom</button>
              <ng-template zenTooltipContent side="bottom">Appears below</ng-template>
            </zen-tooltip>
            <zen-tooltip>
              <button zenButton variant="outline" zenTooltipTrigger>Left</button>
              <ng-template zenTooltipContent side="left">Appears to the left</ng-template>
            </zen-tooltip>
          </zen-code-example>
        </section>

        <section class="demo-section">
          <h2>5. Controlled open state</h2>
          <zen-code-example
            title="Controlled open via [(open)]"
            description="Useful when an external action (form submit, hover on another element) needs to toggle the tooltip."
            [code]="code.controlled"
          >
            <zen-tooltip [(open)]="open">
              <button zenButton zenTooltipTrigger>{{ open() ? "Close" : "Open" }} tooltip</button>
              <ng-template zenTooltipContent>Controlled by parent state</ng-template>
            </zen-tooltip>
            <button zenButton variant="outline" (click)="open.set(!open())">Toggle from outside</button>
          </zen-code-example>
        </section>

        <section class="demo-section">
          <h2>6. Custom colors</h2>
          <zen-code-example
            title="Override via panelClass on the content"
            description="panelClass wins over the defaults (tailwind-merge resolves conflicts). Use this for ad-hoc theming; for app-wide overrides, set the --zen-* CSS variables in your :root."
            [code]="code.colors"
          >
            <zen-tooltip>
              <button zenButton variant="outline" zenTooltipTrigger>Blue</button>
              <ng-template zenTooltipContent panelClass="zen-bg-blue-600 zen-text-white">Custom background color</ng-template>
            </zen-tooltip>
            <zen-tooltip>
              <button zenButton variant="outline" zenTooltipTrigger>Pink</button>
              <ng-template zenTooltipContent panelClass="zen-bg-pink-500 zen-text-white" arrow>Pink tooltip with arrow</ng-template>
            </zen-tooltip>
          </zen-code-example>
        </section>

        <section class="demo-section">
          <h2>7. Custom width</h2>
          <zen-code-example
            title="max-w-* / min-w-* / w-* utility classes"
            description="Tooltip content has a default max-width of xs (~12.5rem). Override with panelClass."
            [code]="code.width"
          >
            <zen-tooltip>
              <button zenButton variant="outline" zenTooltipTrigger>Wider</button>
              <ng-template zenTooltipContent panelClass="zen-max-w-md">
                This tooltip can grow up to roughly 17.5rem wide before wrapping. Great for medium-length help text or
                short explanations that need to breathe.
              </ng-template>
            </zen-tooltip>
            <zen-tooltip>
              <button zenButton variant="outline" zenTooltipTrigger>Min-width</button>
              <ng-template zenTooltipContent panelClass="zen-min-w-[200px]">Min-width forces a baseline tooltip size.</ng-template>
            </zen-tooltip>
          </zen-code-example>
        </section>

        <section class="demo-section">
          <h2>8. Delays</h2>
          <zen-code-example
            title="delayDuration on the provider, skipDelayDuration for consecutive triggers"
            description="Delays are configured on zen-tooltip-provider. Per-tooltip overrides are supported via the same input on zen-tooltip."
            [code]="code.delays"
          >
            <zen-tooltip [delayDuration]="700">
              <button zenButton variant="outline" zenTooltipTrigger>Slow tooltip (700ms)</button>
              <ng-template zenTooltipContent>I take longer to appear</ng-template>
            </zen-tooltip>
            <zen-tooltip [delayDuration]="0">
              <button zenButton variant="outline" zenTooltipTrigger>Instant tooltip</button>
              <ng-template zenTooltipContent>I appear immediately</ng-template>
            </zen-tooltip>
          </zen-code-example>
        </section>

        <section class="demo-section">
          <h2>9. Disabled trigger</h2>
          <zen-code-example
            title="Workaround for tooltips on disabled buttons"
            description="Disabled <button> elements don't fire pointer events, so a tooltip cannot show on them. Put the trigger on a focusable <span> around the disabled button. shadcn uses the same pattern."
            [code]="code.disabled"
          >
            <zen-tooltip>
              <span zenTooltipTrigger tabindex="0" aria-disabled="true" style="cursor: not-allowed; display: inline-block">
                <button zenButton disabled style="pointer-events: none">Disabled action</button>
              </span>
              <ng-template zenTooltipContent>You need permission to do this</ng-template>
            </zen-tooltip>
          </zen-code-example>
        </section>

        <section class="demo-section">
          <h2>10. Composition: three behaviours on one element</h2>
          <zen-code-example
            title="Tooltip trigger + Button + <a>"
            description="React needs three layers of asChild for this. In Angular the trigger and the button are directives on the same <a>, so the link stays the one real element."
            [code]="code.composition"
          >
            <zen-tooltip>
              <a zenButton zenTooltipTrigger variant="link" href="https://algorisys.com" target="_blank" rel="noreferrer">
                <svg zenIcon name="external-link" [size]="14" iconLeft></svg>
                Open algorisys.com
              </a>
              <ng-template zenTooltipContent>Opens in a new tab</ng-template>
            </zen-tooltip>
          </zen-code-example>
        </section>

        <section class="demo-section">
          <h2>11. Reached by keyboard, out of view</h2>
          <zen-code-example
            title="Tab to a trigger that has to scroll into view: its tooltip stays open"
            description="Focusing a trigger below the fold scrolls it into view, and the browser reports that scroll after the tooltip opens. A tooltip closes when the page scrolls under it, so this one used to close at once. Tab from Warm up into the box: the trigger scrolls into view and keeps its tooltip. Scroll the box yourself and it closes, as before."
            [code]="code.outOfView"
          >
            <div class="zen-flex zen-flex-wrap zen-items-start zen-gap-4">
              <zen-tooltip>
                <button zenButton variant="outline" zenTooltipTrigger>Warm up</button>
                <ng-template zenTooltipContent>Opened first.</ng-template>
              </zen-tooltip>
              <div
                role="region"
                aria-label="Scrolling list"
                tabindex="0"
                class="zen-w-60 zen-overflow-auto zen-rounded-zen-md zen-border zen-border-zen-border"
                style="height: 120px"
              >
                <p class="zen-m-0 zen-p-3 zen-text-sm zen-text-zen-muted-fg" style="height: 300px">
                  Tab into this box. The button below scrolls into view, and its tooltip stays open.
                </p>
                <div class="zen-p-3">
                  <zen-tooltip>
                    <button zenButton variant="outline" zenTooltipTrigger>Below the fold</button>
                    <ng-template zenTooltipContent>Still open after the scroll.</ng-template>
                  </zen-tooltip>
                </div>
              </div>
            </div>
          </zen-code-example>
        </section>
      </div>
    </zen-tooltip-provider>
  `,
})
export default class TooltipDemo {
  protected readonly code = CODE;
  protected readonly open = signal(false);
  protected readonly sidePreview = {
    display: "grid",
    "grid-template-columns": "repeat(4, 1fr)",
    gap: "1rem",
    padding: "2.5rem 1.25rem",
    "justify-items": "center",
  };
}
