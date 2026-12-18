import * as React from "react";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import { cn } from "../../lib/cn";

/**
 * Tooltip — built on @radix-ui/react-tooltip.
 *
 * Compound API (shadcn-style):
 *   <TooltipProvider>
 *     <Tooltip>
 *       <TooltipTrigger asChild><Button>?</Button></TooltipTrigger>
 *       <TooltipContent>Helpful hint</TooltipContent>
 *     </Tooltip>
 *   </TooltipProvider>
 *
 * Radix handles positioning, collision detection, keyboard dismissal (Esc),
 * pointer-down dismissal, focus/hover triggers, and a11y (aria-describedby).
 * Theming flows through --zen-* CSS variables.
 */

/**
 * A `<Tooltip>` outside any `<TooltipProvider>` gets a default one of its own.
 * Radix throws instead, and on a server render that throw is a 500 for the
 * whole page. Wrap a region in `<TooltipProvider>` to share one delay and the
 * skip-delay between neighbouring tips; that is all a provider adds.
 */
const InsideProvider = React.createContext(false);

const TooltipProvider = (props: React.ComponentProps<typeof TooltipPrimitive.Provider>) => (
  <InsideProvider.Provider value={true}>
    <TooltipPrimitive.Provider {...props} />
  </InsideProvider.Provider>
);
TooltipProvider.displayName = "TooltipProvider";

const Tooltip = (props: React.ComponentProps<typeof TooltipPrimitive.Root>) => {
  const root = <TooltipPrimitive.Root {...props} />;
  return React.useContext(InsideProvider) ? root : <TooltipProvider>{root}</TooltipProvider>;
};
Tooltip.displayName = "Tooltip";
const TooltipTrigger = TooltipPrimitive.Trigger;
const TooltipPortal = TooltipPrimitive.Portal;

export interface TooltipContentProps
  extends React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Content> {
  /** Render an arrow pointing at the trigger. Default false. */
  arrow?: boolean;
}

const TooltipContent = React.forwardRef<
  React.ElementRef<typeof TooltipPrimitive.Content>,
  TooltipContentProps
>(({ className, sideOffset = 6, arrow = false, children, ...props }, ref) => (
  <TooltipPrimitive.Content
    ref={ref}
    sideOffset={sideOffset}
    className={cn(
      "zen-z-[var(--zen-z-overlay,50)] zen-max-w-xs zen-px-2.5 zen-py-1.5",
      "zen-rounded-zen-md zen-bg-zen-neutral zen-text-xs zen-text-zen-neutral-fg",
      "zen-shadow-md",
      // Radix sets data-state="delayed-open" / "instant-open" / "closed".
      // Open uses a small transition; closed unmounts so we don't fade out.
      "zen-transition-opacity zen-duration-100 data-[state=closed]:zen-opacity-0",
      className,
    )}
    {...props}
  >
    {children}
    {arrow ? (
      <TooltipPrimitive.Arrow className="zen-fill-zen-neutral" width={10} height={5} />
    ) : null}
  </TooltipPrimitive.Content>
));
TooltipContent.displayName = TooltipPrimitive.Content.displayName;

export {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
  TooltipPortal,
};
