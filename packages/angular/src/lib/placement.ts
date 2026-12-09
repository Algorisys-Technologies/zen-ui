import type { ConnectedPosition } from "@angular/cdk/overlay";

/**
 * Radix's placement vocabulary (side + align + offsets) mapped onto CDK's
 * connected positions. Shared by every anchored overlay: Popover, Tooltip,
 * DropdownMenu, …
 */
export type Side = "top" | "right" | "bottom" | "left";
export type Align = "start" | "center" | "end";

export const OPPOSITE: Record<Side, Side> = { top: "bottom", bottom: "top", left: "right", right: "left" };

/**
 * One CDK position for a physical side + align. CDK's "start"/"end" on the X
 * axis follow the overlay's direction; Radix's SIDES do not, so in RTL the X
 * keywords of a side are swapped back to physical. Radix's ALIGN does follow
 * the direction (floating-ui flips start/end in RTL — measured against React's
 * demo: `align="start"` under `<html dir="rtl">` lines up the RIGHT edges), so
 * it passes through as CDK's logical keyword.
 */
export function position(side: Side, align: Align, sideOffset: number, alignOffset: number, rtl: boolean): ConnectedPosition {
  const x = (v: "start" | "end"): "start" | "end" => (rtl ? (v === "start" ? "end" : "start") : v);
  const crossX = align;
  // floating-ui flips the align offset with the align (and CDK offsets are physical px).
  const ax = rtl ? -alignOffset : alignOffset;
  const crossY = align === "center" ? "center" : align === "start" ? "top" : "bottom";
  switch (side) {
    case "bottom":
      return { originX: crossX, originY: "bottom", overlayX: crossX, overlayY: "top", offsetY: sideOffset, offsetX: ax };
    case "top":
      return { originX: crossX, originY: "top", overlayX: crossX, overlayY: "bottom", offsetY: -sideOffset, offsetX: ax };
    case "right":
      return { originX: x("end"), originY: crossY, overlayX: x("start"), overlayY: crossY, offsetX: sideOffset, offsetY: alignOffset };
    case "left":
      return { originX: x("start"), originY: crossY, overlayX: x("end"), overlayY: crossY, offsetX: -sideOffset, offsetY: alignOffset };
  }
}

/** The side a CDK position puts the panel on, read back from the pair it chose. */
export function sideOf(p: ConnectedPosition, rtl: boolean): Side {
  if (p.originY === "bottom" && p.overlayY === "top") return "bottom";
  if (p.originY === "top" && p.overlayY === "bottom") return "top";
  const physicalEnd = rtl ? "start" : "end";
  return p.originX === physicalEnd ? "right" : "left";
}

/**
 * The candidate positions for a preferred side: that side, else its OPPOSITE —
 * never a perpendicular one (floating-ui's flip + shift, which Radix uses;
 * overflow along the other axis is pushed back into view instead).
 */
export function positionsFor(side: Side, align: Align, sideOffset: number, alignOffset: number, rtl: boolean, avoidCollisions: boolean): ConnectedPosition[] {
  return (avoidCollisions ? [side, OPPOSITE[side]] : [side]).map((s) => position(s, align, sideOffset, alignOffset, rtl));
}
