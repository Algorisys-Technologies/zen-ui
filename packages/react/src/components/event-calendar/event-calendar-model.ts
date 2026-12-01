import type * as React from "react";
import type {
  CalendarProposedSpan,
  EventCalendarOptions,
  EventCalendarView,
  Weekday,
} from "@algorisys/zen-ui-core/event-calendar";
import type { Density } from "@algorisys/zen-ui-core/density";
import type { LocaleContextValue } from "../locale/locale";

export type CalendarEventState = "default" | "info" | "success" | "warning" | "error";

export interface CalendarEvent {
  id: string;
  title: string;
  start: Date;
  /** Exclusive. For an all-day event, the first day NOT included (or the same day for a one-day event). */
  end: Date;
  allDay?: boolean;
  /** Token colour. "default" is the primary tint. */
  state?: CalendarEventState;
  /** Any CSS colour; wins over `state`. For a per-calendar colour from your own map. */
  color?: string;
  location?: string;
  /** Minutes before the start. Shown as a mark; zen-ui does not fire reminders. */
  reminders?: number[];
  /** Shown as a mark. Expand the occurrences before passing them (see `expandRecurrence`). */
  recurring?: boolean;
  /** "task" draws a checkbox; `done` strikes it through. */
  kind?: "event" | "task";
  done?: boolean;
  /** Never offered for moving or resizing, whatever `canEditEvent` says. */
  readOnly?: boolean;
  /**
   * Render the event as a link to this URL, so middle-click and "open in new
   * tab" work. `onEventClick` still fires on a plain click; the browser then
   * follows the link (a client-side router intercepts it as usual).
   */
  href?: string;
}

export interface CalendarSlot {
  start: Date;
  /** Exclusive. */
  end: Date;
  allDay: boolean;
}

export interface CalendarEventChange {
  /** The event as you passed it. */
  event: CalendarEvent;
  start: Date;
  end: Date;
  allDay: boolean;
  kind: "move" | "resize";
  /**
   * How it was proposed: a drag (or a long press on touch), or Alt+arrow keys.
   * A keyboard move fires once per key press, so an app that confirms each
   * change may want to skip the dialog for "keyboard". Same as PlanningCalendar.
   */
  source: "pointer" | "keyboard";
}

export type CalendarEventVariant = "block" | "bar" | "chip" | "row";

export interface CalendarEventRenderContext {
  view: EventCalendarView;
  /** "block" in a time grid, "bar" for multi-day and all-day, "chip" for a timed event in a month cell, "row" in lists. */
  variant: CalendarEventVariant;
  /** "09:00 – 10:30" or the localised "All day". */
  timeLabel: string;
  /** Too short for a second line. */
  compact: boolean;
}

export interface EventCalendarProps {
  events: CalendarEvent[];
  /** Uncontrolled starting view. Default "week" (or the first of `views` when week is not offered). */
  defaultView?: EventCalendarView;
  /** Controlled view; pair with `onViewChange`. */
  view?: EventCalendarView;
  onViewChange?: (view: EventCalendarView) => void;
  /** Which views the switcher offers, in order. Default month, week, day, agenda. */
  views?: EventCalendarView[];
  /** Any date inside the range to open on. Default today. */
  defaultDate?: Date;
  /** Controlled anchor date; pair with `onDateChange`. */
  date?: Date;
  onDateChange?: (date: Date) => void;
  /** Reference "now" for today and the now line. Injectable for tests and demos. */
  now?: Date;
  /** First column of a week. Default 1 (Monday). */
  weekStartsOn?: Weekday;
  /** Shaded, and left out of the work-week view. Default [0, 6]. */
  nonWorkingDays?: number[];
  /** [from, to) hours drawn unshaded in the time grid. Default [9, 18]. */
  workingHours?: [number, number];
  /** Days shown by the agenda. Default 14. */
  agendaDays?: number;
  /** Hour scrolled to the top of the time grid when it opens. Default 8. */
  scrollToHour?: number;
  /** Pixels per hour in the time grid. Wins over `density`. */
  hourHeight?: number;
  /** "compact", "comfortable" (default) or "touch" (44px rows, 64px hours). */
  density?: Density;
  /** Height of the time grid's scrolling area in px. Default 576. */
  height?: number;
  /** Minutes a drag snaps to, and a keyboard step. Default 15. */
  snapMinutes?: number;
  /** Length of the slot a single click selects. Default 60. */
  newEventMinutes?: number;
  /** Rows of events in a month cell before "+N more". Default 3. */
  maxEventsPerDay?: number;
  onEventClick?: (event: CalendarEvent) => void;
  /** Empty time was clicked or dragged across. Without it, empty time is not interactive. */
  onSlotSelect?: (slot: CalendarSlot) => void;
  /**
   * A move or resize, proposed. Nothing changes until you pass back new
   * `events`. Without it the calendar is read-only.
   */
  onEventChange?: (change: CalendarEventChange) => void;
  /** Per-event gate for editing. A blocked event is not draggable at all, rather than refused on drop. */
  canEditEvent?: (event: CalendarEvent) => boolean;
  /** A task's checkbox was toggled. Without it the checkbox is shown but disabled. */
  onTaskToggle?: (event: CalendarEvent, done: boolean) => void;
  /** Replace an event's content (title, time, marks). The calendar keeps the box, the colour and the controls. */
  renderEvent?: (event: CalendarEvent, context: CalendarEventRenderContext) => React.ReactNode;
  /** Extra classes on an event's box. */
  eventClassName?: (event: CalendarEvent) => string | undefined;
  /** Extra classes on a day: a month cell, a time-grid column and its header. Holidays, closures. */
  dayClassName?: (date: Date) => string | undefined;
  /** Extra classes on the row of day headers. */
  headerClassName?: string;
  /** Your own controls, at the end of the toolbar. */
  toolbarActions?: React.ReactNode;
  /** Hide the toolbar when your page already has one (drive `view` and `date` yourself). */
  hideToolbar?: boolean;
  /** What the agenda says when nothing is on. */
  emptyMessage?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

export interface CalendarPreview {
  kind: "move" | "resize" | "select";
  /** Where the drag is happening, which decides how the preview is drawn. */
  surface: "time" | "day";
  /** The event being moved or resized. */
  eventId?: string;
  span: CalendarProposedSpan;
}

/** What the root hands every view, rebuilt each render. */
export interface CalendarContext {
  props: EventCalendarProps;
  loc: LocaleContextValue;
  view: EventCalendarView;
  anchor: Date;
  now: Date;
  options: EventCalendarOptions;
  hourPx: number;
  rowPx: number;
  snap: number;
  root: () => HTMLElement | null;
  hintId: string;
  preview: CalendarPreview | null;
  setPreview: (preview: CalendarPreview | null) => void;
  editable: (event: CalendarEvent) => boolean;
  selectable: boolean;
  canGoToDay: boolean;
  goToDay: (date: Date) => void;
  setDate: (date: Date) => void;
  openEvent: (event: CalendarEvent) => void;
  toggleTask: (event: CalendarEvent) => void;
  selectSlot: (slot: CalendarSlot) => void;
  propose: (event: CalendarEvent, span: CalendarProposedSpan, kind: "move" | "resize", fromKeyboard: boolean) => void;
  timeLabel: (span: { start: Date; end: Date; allDay?: boolean }) => string;
  announce: (text: string) => void;
}

export const STATE_CLASS: Record<CalendarEventState, string> = {
  default: "zen-bg-zen-primary-soft zen-text-zen-primary-soft-fg zen-border-zen-primary",
  info: "zen-bg-zen-info-soft zen-text-zen-info-soft-fg zen-border-zen-info",
  success: "zen-bg-zen-success-soft zen-text-zen-success-soft-fg zen-border-zen-success",
  warning: "zen-bg-zen-warning-soft zen-text-zen-warning-soft-fg zen-border-zen-warning",
  error: "zen-bg-zen-error-soft zen-text-zen-error-soft-fg zen-border-zen-error",
};

export const DOT_CLASS: Record<CalendarEventState, string> = {
  default: "zen-bg-zen-primary",
  info: "zen-bg-zen-info",
  success: "zen-bg-zen-success",
  warning: "zen-bg-zen-warning",
  error: "zen-bg-zen-error",
};

/**
 * A caller's colour as a tint with a solid edge. color-mix against the theme's
 * background, so the same colour reads in dark mode, and the text stays the
 * theme's foreground: a tint of an arbitrary colour carries no contrast
 * guarantee for text in that colour.
 */
export function customColorStyle(color: string | undefined, variant: CalendarEventVariant): React.CSSProperties | undefined {
  if (!color) return undefined;
  if (variant === "chip" || variant === "row") return undefined;
  return {
    backgroundColor: `color-mix(in srgb, ${color} 18%, var(--zen-color-background))`,
    borderColor: color,
    color: "var(--zen-color-foreground)",
  };
}

export const isRtl = (el: Element | null | undefined): boolean => !!el && getComputedStyle(el).direction === "rtl";

export const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/** A stable empty list, so `events ?? NO_EVENTS` does not defeat every memo by being new each render. */
export const NO_EVENTS: CalendarEvent[] = [];
