import { type JSX, splitProps } from "solid-js";
import { Popover as KPopover } from "@kobalte/core/popover";
import { cn } from "../../lib/cn";

/**
 * Popover — Solid port built on Kobalte Popover.
 *
 *   <Popover>
 *     <PopoverTrigger as={Button}>Open</PopoverTrigger>
 *     <PopoverContent>…</PopoverContent>
 *   </Popover>
 *
 * Kobalte supplies positioning (via @floating-ui), collision detection,
 * focus trap, click-outside dismissal, Escape-to-close, and ARIA.
 */

export const Popover = KPopover;
export const PopoverTrigger = KPopover.Trigger;
export const PopoverAnchor = KPopover.Anchor;
export const PopoverClose = KPopover.CloseButton;
export const PopoverPortal = KPopover.Portal;

/**
 * Everything except `class`/`children` is forwarded to Kobalte's Content, which
 * mirrors the React binding. It previously accepted only those two props and
 * silently dropped the rest, so `style` never reached the DOM — NotificationsInbox
 * could not widen the panel past the default `w-72` and its content was clipped.
 */
export type PopoverContentProps = Omit<
  JSX.HTMLAttributes<HTMLDivElement>,
  "class" | "children"
> & {
  class?: string;
  children?: JSX.Element;
  /** Where focus goes when the panel opens; preventDefault to place it yourself. */
  onOpenAutoFocus?: (e: Event) => void;
  /** Where focus goes when it closes (back to the trigger by default); preventDefault to place it yourself. */
  onCloseAutoFocus?: (e: Event) => void;
};

export const PopoverContent = (props: PopoverContentProps) => {
  const [local, rest] = splitProps(props, ["class", "children"]);
  return (
    <KPopover.Portal>
      {/* data-kb-top-layer: an open modal (Sheet, Dialog) watches <body> and
          sets aria-hidden on every node added to it. A popover is not modal,
          so nothing exempted its portal, and inside a Sheet the whole panel
          was invisible to screen readers. Kobalte's hide-outside leaves any
          node carrying this attribute, and its ancestors, visible. */}
      <KPopover.Content
        data-kb-top-layer=""
        {...rest}
        class={cn(
          "zen-z-50 zen-w-72 zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-background zen-p-4 zen-text-zen-foreground zen-shadow-md zen-outline-none",
          local.class,
        )}
      >
        {local.children}
      </KPopover.Content>
    </KPopover.Portal>
  );
};
