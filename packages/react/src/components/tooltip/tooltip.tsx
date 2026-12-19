import * as React from "react";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import { type FocusScrollWatch, watchFocusScroll } from "@algorisys/zen-ui-core/scroll-mark";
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

/**
 * Radix's root, with one fix: a tooltip opened by focus stays open through
 * the scroll that focus caused. Tabbing to a trigger out of view scrolls it
 * into view, and Radix closes on any scroll around the trigger, so the first
 * off-screen trigger reached by keyboard closed its own tip at once (instant
 * scrolling: the event arrives a frame after the open; smooth: the scroll is
 * still running). That scroll is told apart from a real one by position and
 * scroll-end (core/scroll-mark); a real scroll still closes the tip. Only a
 * tip opened while its own trigger has focus is watched: one opened by hover
 * closes on the first scroll, as Radix's does.
 */
const TriggerRef = React.createContext<React.MutableRefObject<HTMLElement | null> | null>(null);

const Tooltip = ({
  open: openProp,
  defaultOpen,
  onOpenChange,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Root>) => {
  const [inner, setInner] = React.useState(defaultOpen ?? false);
  const watch = React.useRef<FocusScrollWatch | null>(null);
  const trigger = React.useRef<HTMLElement | null>(null);
  React.useEffect(() => () => watch.current?.stop(), []);
  const handleOpenChange = (next: boolean) => {
    if (!next && watch.current?.echo) return;
    watch.current?.stop();
    // Made as the tip opens, so its listener runs before Radix's, which is
    // added by an effect of the open render.
    const t = trigger.current;
    watch.current = next && t?.contains(document.activeElement) ? watchFocusScroll(t) : null;
    if (openProp === undefined) setInner(next);
    onOpenChange?.(next);
  };
  const root = (
    <TriggerRef.Provider value={trigger}>
      <TooltipPrimitive.Root {...props} open={openProp ?? inner} onOpenChange={handleOpenChange} />
    </TriggerRef.Provider>
  );
  return React.useContext(InsideProvider) ? root : <TooltipProvider>{root}</TooltipProvider>;
};
Tooltip.displayName = "Tooltip";

/** Radix's trigger; also tells its `Tooltip` which element it is (see above). */
const TooltipTrigger = React.forwardRef<
  React.ElementRef<typeof TooltipPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Trigger>
>((props, ref) => {
  const own = React.useContext(TriggerRef);
  const setRef = React.useCallback(
    (el: HTMLButtonElement | null) => {
      if (own) own.current = el;
      if (typeof ref === "function") ref(el);
      else if (ref) ref.current = el;
    },
    [own, ref],
  );
  return <TooltipPrimitive.Trigger {...props} ref={setRef} />;
});
TooltipTrigger.displayName = TooltipPrimitive.Trigger.displayName;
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
