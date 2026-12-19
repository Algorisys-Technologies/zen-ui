import { Tooltip, TooltipTrigger, TooltipContent } from "../components/tooltip/tooltip";
import { Button } from "../components/button/button";
import { DemoPage, DemoSection } from "./demo-helpers";

const NewTooltipDemo = () => (
  <DemoPage
    title="Tooltip"
    description={
      <>
        Hover / focus hint built on Kobalte Tooltip. No{" "}
        <code>&lt;TooltipProvider&gt;</code> needed — Kobalte uses per-instance
        roots.
      </>
    }
  >
    <DemoSection
      title="Default"
      codeTitle="as={Button} renders the trigger as your own component"
      codeDescription={
        <>
          Kobalte's polymorphic <code>as</code> replaces Radix's asChild. No{" "}
          <code>&lt;TooltipProvider&gt;</code> wrapper is needed.
        </>
      }
      code={`<Tooltip>
  <TooltipTrigger as={Button} variant="outline">Hover me</TooltipTrigger>
  <TooltipContent>This is a tooltip.</TooltipContent>
</Tooltip>`}
    >
      <Tooltip>
        <TooltipTrigger as={Button} variant="outline">Hover me</TooltipTrigger>
        <TooltipContent>This is a tooltip.</TooltipContent>
      </Tooltip>
    </DemoSection>

    <DemoSection
      title="With arrow"
      codeTitle="<TooltipContent arrow>"
      code={`<Tooltip>
  <TooltipTrigger as={Button} variant="outline">Arrow tooltip</TooltipTrigger>
  <TooltipContent arrow>Pointed at the trigger.</TooltipContent>
</Tooltip>`}
    >
      <Tooltip>
        <TooltipTrigger as={Button} variant="outline">Arrow tooltip</TooltipTrigger>
        <TooltipContent arrow>Pointed at the trigger.</TooltipContent>
      </Tooltip>
    </DemoSection>

    <DemoSection
      title="With delay"
      codeTitle="openDelay is set per-tooltip"
      codeDescription="Radix configures delays on a shared TooltipProvider; Kobalte takes openDelay (and closeDelay) on each Tooltip root instead."
      code={`<Tooltip openDelay={700}>
  <TooltipTrigger as={Button} variant="outline">700 ms open delay</TooltipTrigger>
  <TooltipContent>Took a moment to show.</TooltipContent>
</Tooltip>`}
    >
      <Tooltip openDelay={700}>
        <TooltipTrigger as={Button} variant="outline">700 ms open delay</TooltipTrigger>
        <TooltipContent>Took a moment to show.</TooltipContent>
      </Tooltip>
    </DemoSection>

    <DemoSection
      title="Reached by keyboard, out of view"
      codeTitle="Tab to a trigger that has to scroll into view: its tooltip stays open"
      codeDescription="Focusing a trigger below the fold scrolls it into view, and the browser reports that scroll a frame after the tooltip opens. A tooltip closes when the page scrolls under it, so this one used to close at once. Tab from Warm up into the box: the trigger scrolls into view and keeps its tooltip. Scroll the box yourself and it closes, as before."
      code={`<div role="region" aria-label="Scrolling list" tabindex="0" style={{ height: "120px", overflow: "auto" }}>
  <div style={{ height: "300px" }}>…</div>
  <Tooltip>
    <TooltipTrigger as={Button} variant="outline">Below the fold</TooltipTrigger>
    <TooltipContent>Still open after the scroll.</TooltipContent>
  </Tooltip>
</div>`}
    >
      <div class="zen-flex zen-flex-wrap zen-items-start zen-gap-4">
        <Tooltip>
          <TooltipTrigger as={Button} variant="outline">Warm up</TooltipTrigger>
          <TooltipContent>Opened first.</TooltipContent>
        </Tooltip>
        <div
          role="region"
          aria-label="Scrolling list"
          tabindex="0"
          class="zen-w-60 zen-overflow-auto zen-rounded-zen-md zen-border zen-border-zen-border"
          style={{ height: "120px" }}
        >
          <p class="zen-m-0 zen-p-3 zen-text-sm zen-text-zen-muted-fg" style={{ height: "300px" }}>
            Tab into this box. The button below scrolls into view, and its tooltip stays open.
          </p>
          <div class="zen-p-3">
            <Tooltip>
              <TooltipTrigger as={Button} variant="outline">Below the fold</TooltipTrigger>
              <TooltipContent>Still open after the scroll.</TooltipContent>
            </Tooltip>
          </div>
        </div>
      </div>
    </DemoSection>
  </DemoPage>
);

export default NewTooltipDemo;
