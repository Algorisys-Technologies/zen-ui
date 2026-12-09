import type { Signal, TemplateRef } from "@angular/core";
import type { CalendarProposedSpan, EventCalendarOptions, EventCalendarView } from "@algorisys/zen-ui-core/event-calendar";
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
   * tab" work. `(eventClick)` still fires on a plain click; the browser then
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

/** What the root holds while a drag runs, drawn by the view it happens in. */
export interface CalendarPreview {
  kind: "move" | "resize" | "select";
  surface: "time" | "day";
  eventId?: string;
  span: CalendarProposedSpan;
}

/**
 * What EventCalendar hands its views: React's `CalendarContext`, rebuilt each
 * render there, as signals and methods on the root here. The views inject it
 * (an abstract class, so they need not import the root and make a cycle).
 */
export abstract class CalendarContext {
  abstract readonly loc: LocaleContextValue;
  abstract readonly events: Signal<CalendarEvent[]>;
  abstract readonly currentView: Signal<EventCalendarView>;
  abstract readonly anchor: Signal<Date>;
  abstract readonly nowDate: Signal<Date>;
  abstract readonly options: Signal<EventCalendarOptions>;
  abstract readonly hourPx: Signal<number>;
  abstract readonly rowPx: Signal<number>;
  abstract readonly snap: Signal<number>;
  abstract readonly preview: Signal<CalendarPreview | null>;
  abstract readonly hintId: string;
  abstract readonly selectable: Signal<boolean>;
  abstract readonly canGoToDay: Signal<boolean>;
  abstract readonly taskToggleable: Signal<boolean>;
  abstract readonly renderEvent: Signal<TemplateRef<CalendarEventRenderTemplateContext> | undefined>;
  abstract readonly eventClass: Signal<((event: CalendarEvent) => string | undefined) | undefined>;
  abstract readonly dayClass: Signal<((date: Date) => string | undefined) | undefined>;
  abstract readonly headerClass: Signal<string | undefined>;
  abstract readonly workingHours: Signal<[number, number] | undefined>;
  abstract readonly scrollToHour: Signal<number | undefined>;
  abstract readonly newEventMinutes: Signal<number | undefined>;
  abstract readonly height: Signal<number | undefined>;
  abstract readonly maxEventsPerDay: Signal<number | undefined>;
  abstract readonly emptyMessage: Signal<string | undefined>;
  abstract root(): HTMLElement;
  abstract setPreview(preview: CalendarPreview | null): void;
  abstract editable(event: CalendarEvent): boolean;
  abstract goToDay(date: Date): void;
  abstract setDate(date: Date): void;
  abstract openEvent(event: CalendarEvent): void;
  abstract toggleTask(event: CalendarEvent): void;
  abstract selectSlot(slot: CalendarSlot): void;
  abstract propose(event: CalendarEvent, span: CalendarProposedSpan, kind: "move" | "resize", fromKeyboard: boolean): void;
  abstract timeLabel(span: { start: Date; end: Date; allDay?: boolean }): string;
  abstract announce(text: string): void;
}

/** The context a `renderEvent` template gets: the event as `$implicit`, then React's render context. */
export interface CalendarEventRenderTemplateContext extends CalendarEventRenderContext {
  $implicit: CalendarEvent;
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
export function customColorStyle(color: string | undefined, variant: CalendarEventVariant): Record<string, string> {
  if (!color || variant === "chip" || variant === "row") return {};
  return {
    "background-color": `color-mix(in srgb, ${color} 18%, var(--zen-color-background))`,
    "border-color": color,
    color: "var(--zen-color-foreground)",
  };
}

export const isRtl = (el: Element | null | undefined): boolean => !!el && getComputedStyle(el).direction === "rtl";

export const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
