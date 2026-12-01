import type {
  CalendarProposedSpan,
  EventCalendarOptions,
  SlotCursor,
  EventCalendarView,
  Weekday,
} from "@algorisys/zen-ui-core/event-calendar";
import type { Density } from "@algorisys/zen-ui-core/density";
import { cn } from "../../lib/cn";
import type { AnyZenComponent, BaseProps, Child } from "../../lib/component";
import type { useLocale } from "../locale/locale";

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
   * follows the link.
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

export interface EventCalendarProps extends BaseProps {
  events: CalendarEvent[];
  /** Starting view. The factory owns it after that; pass `view` (or call update) to control it. Default "week". */
  defaultView?: EventCalendarView;
  view?: EventCalendarView;
  onViewChange?: (view: EventCalendarView) => void;
  /** Which views the switcher offers, in order. Default month, week, day, agenda. */
  views?: EventCalendarView[];
  /** Any date inside the range to open on. Default today. */
  defaultDate?: Date;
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
  /** A move or resize, proposed. Nothing changes until you pass back new `events`. Without it the calendar is read-only. */
  onEventChange?: (change: CalendarEventChange) => void;
  /** Per-event gate for editing. A blocked event is not draggable at all, rather than refused on drop. */
  canEditEvent?: (event: CalendarEvent) => boolean;
  /** A task's checkbox was toggled. Without it the checkbox is shown but disabled. */
  onTaskToggle?: (event: CalendarEvent, done: boolean) => void;
  /** Replace an event's content (title, time, marks). The calendar keeps the box, the colour and the controls. */
  renderEvent?: (event: CalendarEvent, context: CalendarEventRenderContext) => Child;
  /** Extra classes on an event's box. */
  eventClassName?: (event: CalendarEvent) => string | undefined;
  /** Extra classes on a day: a month cell, a time-grid column and its header. Holidays, closures. */
  dayClassName?: (date: Date) => string | undefined;
  /** Extra classes on the row of day headers. */
  headerClassName?: string;
  /** Your own controls, at the end of the toolbar. */
  toolbarActions?: Child;
  /** Hide the toolbar when your page already has one (drive `view` and `date` yourself). */
  hideToolbar?: boolean;
  /** What the agenda says when nothing is on. */
  emptyMessage?: Child;
}

export interface CalendarPreview {
  kind: "move" | "resize" | "select";
  /** Where the drag is happening, which decides how the preview is drawn. */
  surface: "time" | "day";
  /** The event being moved or resized. */
  eventId?: string;
  span: CalendarProposedSpan;
}

/**
 * What one render owns: the components it built and the listeners it added to
 * nodes it created. Both are released before the next render and on destroy,
 * because a full re-render with nothing released leaks a listener per event
 * per render.
 */
export interface RenderScope {
  keep<T extends AnyZenComponent>(component: T): T;
  on<K extends keyof HTMLElementEventMap>(
    node: HTMLElement,
    type: K,
    listener: (event: HTMLElementEventMap[K]) => void,
  ): void;
  /** Run when this render is released (an observer to disconnect, say). */
  onRelease(cleanup: () => void): void;
}

/**
 * View state that must outlive a render. The factory rebuilds its DOM when the
 * data changes; without this the slot cursor, the focused day and the grid's
 * scroll position would all reset every time the caller passed new events.
 */
export interface CalendarMemory {
  cursor?: SlotCursor;
  focusedDay?: Date;
  /** Set by keyboard paging only: focus `focusedDay` once the new page is built. */
  focusDayAfterRender?: boolean;
  scrollTop?: number;
  /** The view the scroll position belongs to; a new view scrolls to scrollToHour instead. */
  scrollView?: string;
  /** The day whose "+N more" panel is open, kept open across a re-render. */
  openMore?: string;
}

/** What the root hands every view for one render. */
export interface CalendarContext {
  memory: CalendarMemory;
  props: EventCalendarProps;
  loc: ReturnType<typeof useLocale>;
  scope: RenderScope;
  view: EventCalendarView;
  anchor: Date;
  now: Date;
  options: EventCalendarOptions;
  hourPx: number;
  rowPx: number;
  snap: number;
  root: HTMLElement;
  hintId: string;
  /** The preview in progress when this render started (a re-render during a drag). */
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

/** A built view: its element, and how it shows a drag in progress without being rebuilt. */
export interface CalendarViewHandle {
  el: HTMLElement;
  /** Draw (or clear) the preview in place. A drag updates it every frame; rebuilding the view each frame would drop focus and thrash layout. */
  applyPreview(preview: CalendarPreview | null): void;
  /** Called once the view is in the document (scroll position, focus). */
  mounted?(): void;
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

/** The class a drag adds to the event it is moving. */
export const MOVING_CLASS = "zen-opacity-40";
/** The class a preview adds to a day it covers. */
export const LIT_CLASS = "zen-bg-zen-primary-soft";

export const isRtl = (node: Element | null | undefined): boolean => !!node && getComputedStyle(node).direction === "rtl";

export const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export const el = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

/**
 * A caller's colour as a tint with a solid edge, mixed against the theme's
 * background so it reads in dark mode; the text stays the theme's foreground.
 */
export function applyCustomColor(node: HTMLElement, color: string | undefined, variant: CalendarEventVariant): void {
  if (!color || variant === "chip" || variant === "row") return;
  node.style.backgroundColor = `color-mix(in srgb, ${color} 18%, var(--zen-color-background))`;
  node.style.borderColor = color;
  node.style.color = "var(--zen-color-foreground)";
}

/**
 * The cells a day-surface preview lights, by recomputing their class from the
 * base they were built with: adding the tint beside a weekend shade would leave
 * the two fighting on stylesheet order.
 */
export function relight(cells: Array<{ node: HTMLElement; base: string; day: Date }>, range: { start: Date; end: Date } | null): void {
  for (const cell of cells) {
    const lit = range !== null && cell.day >= range.start && cell.day < range.end;
    cell.node.className = cn(cell.base, lit && LIT_CLASS);
  }
}

/** Dim the event being dragged (every piece of it) and undim the rest. */
export function markMoving(root: HTMLElement, id: string | undefined): void {
  for (const node of root.querySelectorAll<HTMLElement>("[data-cal-event]")) {
    node.classList.toggle(MOVING_CLASS, id !== undefined && node.getAttribute("data-cal-event") === id);
  }
}
