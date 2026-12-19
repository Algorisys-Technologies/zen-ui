import * as React from "react";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";
declare const TooltipProvider: {
    (props: React.ComponentProps<typeof TooltipPrimitive.Provider>): React.JSX.Element;
    displayName: string;
};
declare const Tooltip: {
    ({ open: openProp, defaultOpen, onOpenChange, ...props }: React.ComponentProps<typeof TooltipPrimitive.Root>): React.JSX.Element;
    displayName: string;
};
/** Radix's trigger; also tells its `Tooltip` which element it is (see above). */
declare const TooltipTrigger: React.ForwardRefExoticComponent<Omit<TooltipPrimitive.TooltipTriggerProps & React.RefAttributes<HTMLButtonElement>, "ref"> & React.RefAttributes<HTMLButtonElement>>;
declare const TooltipPortal: React.FC<TooltipPrimitive.TooltipPortalProps>;
export interface TooltipContentProps extends React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Content> {
    /** Render an arrow pointing at the trigger. Default false. */
    arrow?: boolean;
}
declare const TooltipContent: React.ForwardRefExoticComponent<TooltipContentProps & React.RefAttributes<HTMLDivElement>>;
export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider, TooltipPortal, };
//# sourceMappingURL=tooltip.d.ts.map