import { type ComponentProps, type JSX, createContext, createSignal, onCleanup, splitProps, Show, useContext } from "solid-js";
import { type FocusScrollWatch, watchFocusScroll } from "@algorisys/zen-ui-core/scroll-mark";
import { Tooltip as KTooltip } from "@kobalte/core/tooltip";
import { cn } from "../../lib/cn";
import { TOP_LAYER } from "../../lib/top-layer";

/**
 * Tooltip — Solid port built on Kobalte's Tooltip primitive.
 *
 *   <Tooltip>
 *     <TooltipTrigger>?</TooltipTrigger>
 *     <TooltipContent>Helpful hint</TooltipContent>
 *   </Tooltip>
 *
 * Kobalte handles positioning (via @floating-ui), collision detection,
 * keyboard dismissal (Esc), focus/hover triggers, and a11y
 * (aria-describedby). Theming flows through --zen-* tokens.
 *
 * No equivalent of Radix's <TooltipProvider> is needed — Kobalte uses a
 * `Tooltip` root per instance and per-tooltip delay props.
 */

export type TooltipProps = ComponentProps<typeof KTooltip>;

/**
 * Kobalte's root, with one fix: a tooltip opened by focus stays open through
 * the scroll that focus caused. Tabbing to a trigger out of view scrolls it
 * into view, and Kobalte closes on any scroll around the trigger, so the next
 * off-screen trigger reached by keyboard closed its own tip at once (instant
 * scrolling: the event arrives a frame after the open; smooth: the scroll is
 * still running). That scroll is told apart from a real one by position and
 * scroll-end (core/scroll-mark); a real scroll still closes the tip. Only a
 * tip opened while its own trigger has focus is watched: one opened by hover
 * closes on the first scroll, as Kobalte's does.
 */
const TriggerSlot = createContext<(el: HTMLElement) => void>();

export const Tooltip = (props: TooltipProps) => {
  const [local, rest] = splitProps(props, ["open", "defaultOpen", "onOpenChange"]);
  const [inner, setInner] = createSignal(local.defaultOpen ?? false);
  let watch: FocusScrollWatch | null = null;
  let trigger: HTMLElement | undefined;
  onCleanup(() => watch?.stop());
  const onOpenChange = (next: boolean) => {
    if (!next && watch?.echo) return;
    watch?.stop();
    // Made as the tip opens, so its listener runs before Kobalte's, which is
    // added by an effect of the open.
    watch = next && trigger?.contains(document.activeElement) ? watchFocusScroll(trigger) : null;
    if (local.open === undefined) setInner(next);
    local.onOpenChange?.(next);
  };
  return (
    <TriggerSlot.Provider value={(el) => (trigger = el)}>
      <KTooltip {...rest} open={local.open ?? inner()} onOpenChange={onOpenChange} />
    </TriggerSlot.Provider>
  );
};

/** Kobalte's trigger; also tells its `Tooltip` which element it is (see above). */
export const TooltipTrigger = ((props: { ref?: unknown }) => {
  const report = useContext(TriggerSlot);
  return (
    <KTooltip.Trigger
      {...props}
      ref={(el: HTMLElement) => {
        report?.(el);
        const own = props.ref;
        if (typeof own === "function") own(el);
      }}
    />
  );
}) as typeof KTooltip.Trigger;
export const TooltipPortal = KTooltip.Portal;

// Kobalte's Content renders a <div>.
export type TooltipContentProps = Omit<
  JSX.HTMLAttributes<HTMLDivElement>,
  "class" | "children"
> & {
  /** Render an arrow pointing at the trigger. Default false. */
  arrow?: boolean;
  class?: string;
  children?: JSX.Element;
};

export const TooltipContent = (props: TooltipContentProps) => {
  const [local, rest] = splitProps(props, ["class", "arrow", "children"]);
  return (
    <KTooltip.Portal>
      <KTooltip.Content
        {...TOP_LAYER}
        {...rest}
        class={cn(
          "zen-z-[var(--zen-z-overlay,50)] zen-max-w-xs zen-px-2.5 zen-py-1.5",
          "zen-rounded-zen-md zen-bg-zen-neutral zen-text-xs zen-text-zen-neutral-fg",
          "zen-shadow-md",
          // Kobalte sets data-expanded / data-closed on the content.
          "zen-transition-opacity zen-duration-100 data-[closed]:zen-opacity-0",
          local.class,
        )}
      >
        {local.children}
        <Show when={local.arrow}>
          <KTooltip.Arrow class="zen-fill-zen-neutral" />
        </Show>
      </KTooltip.Content>
    </KTooltip.Portal>
  );
};
