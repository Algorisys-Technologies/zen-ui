import * as React from "react";
import {
  eventCalendarRange,
  eventCalendarTitle,
  formatEventTimeRange,
  shiftEventCalendarAnchor,
  type EventCalendarOptions,
  type EventCalendarView,
} from "@algorisys/zen-ui-core/event-calendar";
import { eventHourPx, eventRowPx } from "@algorisys/zen-ui-core/density";
import { refocusCalendarEvent } from "@algorisys/zen-ui-core/event-calendar-gesture";
import { calendarFollow, type PendingFollow } from "@algorisys/zen-ui-core/calendar-follow";
import { cn } from "../../lib/cn";
import { Button } from "../button/button";
import { Icon } from "../icon/icon";
import { useLocale, type MessageKey } from "../locale/locale";
import { CalendarAgenda } from "./event-calendar-agenda";
import type { CalendarContext, CalendarEvent, CalendarPreview, CalendarSlot, EventCalendarProps } from "./event-calendar-model";
import { CalendarMonth } from "./event-calendar-month";
import { CalendarTimeGrid } from "./event-calendar-time-grid";
import { registerMessages } from "@algorisys/zen-ui-core/message-registry";
import { CALENDAR_MESSAGES } from "@algorisys/zen-ui-core/messages-calendar";

// This component's words live outside the base catalogue (see message-registry).
registerMessages(CALENDAR_MESSAGES);

export type {
  CalendarEvent,
  CalendarEventChange,
  CalendarEventRenderContext,
  CalendarEventState,
  CalendarEventVariant,
  CalendarSlot,
  EventCalendarProps,
} from "./event-calendar-model";

/**
 * EventCalendar — one person's or one team's calendar: a month page, week and
 * day time grids, and an agenda.
 *
 *   <EventCalendar events={events} onEventClick={open} onSlotSelect={create} onEventChange={save} />
 *
 * It renders and it proposes; it never edits. A click on empty time calls
 * `onSlotSelect` with the slot, a drag (or Alt+arrow) on an event calls
 * `onEventChange` with where it would go, and nothing moves until you pass back
 * new `events`. That keeps the conflict policy, the undo history and the
 * permission model where they belong, in your app. Leave `onEventChange` out
 * and the calendar is read-only; leave `onSlotSelect` out and empty time is
 * not interactive.
 *
 * Recurring events are passed already expanded (core's `expandRecurrence`
 * does it for a range); reminders are marks, not alarms. Times are your local
 * `Date`s, unconverted. The maths and the drag gesture are in
 * @algorisys/zen-ui-core and shared by every binding, so they draw 09:30 in
 * the same place and snap a drag the same way.
 *
 * For a resource-by-time grid (who is busy, across people or rooms), that is
 * PlanningCalendar.
 */

const VIEW_LABEL: Record<EventCalendarView, MessageKey> = {
  month: "eventCalendar.views.month",
  week: "eventCalendar.views.week",
  workWeek: "eventCalendar.views.workWeek",
  day: "eventCalendar.views.day",
  agenda: "eventCalendar.views.agenda",
};

const DEFAULT_VIEWS: EventCalendarView[] = ["month", "week", "day", "agenda"];

export function EventCalendar(props: EventCalendarProps) {
  const loc = useLocale();
  const hintId = React.useId();
  const views = props.views?.length ? props.views : DEFAULT_VIEWS;
  /* Week unless the caller left week out of `views`, in which case the first
     view they did offer: opening on a view the switcher cannot show leaves no
     button pressed and no way back to it. */
  const [innerView, setInnerView] = React.useState<EventCalendarView>(
    () => props.defaultView ?? (views.includes("week") ? "week" : views[0]),
  );
  const [innerDate, setInnerDate] = React.useState<Date>(() => props.defaultDate ?? new Date());
  const [preview, setPreview] = React.useState<CalendarPreview | null>(null);
  const [announcement, setAnnouncement] = React.useState("");
  const rootRef = React.useRef<HTMLDivElement>(null);

  /* The real clock, ticking once a minute, so the now line moves on a page
     left open. Not when the caller pins `now`. */
  const [clock, setClock] = React.useState(() => new Date());
  const pinned = props.now !== undefined;
  React.useEffect(() => {
    if (pinned) return;
    const timer = setInterval(() => setClock(new Date()), 60_000);
    return () => clearInterval(timer);
  }, [pinned]);

  const view = props.view ?? innerView;
  const anchor = props.date ?? innerDate;
  const now = props.now ?? clock;
  const options = React.useMemo<EventCalendarOptions>(
    () => ({
      weekStartsOn: props.weekStartsOn,
      nonWorkingDays: props.nonWorkingDays,
      agendaDays: props.agendaDays,
      locale: loc.locale,
    }),
    [props.weekStartsOn, props.nonWorkingDays, props.agendaDays, loc.locale],
  );

  /* A keyboard move proposed and not yet seen applied (see `propose`). Any
     navigation by the user cancels it, so an old move never pulls the view
     away later; the follow itself uses `moveTo`, which leaves it alone. */
  const pending = React.useRef<PendingFollow | null>(null);
  React.useEffect(() => {
    const p = pending.current;
    if (!p) return;
    // The agenda is a list from a date, not a range to leave: it never follows.
    if (view === "agenda") {
      pending.current = null;
      return;
    }
    const decision = calendarFollow(p, props.events ?? [], eventCalendarRange(view, anchor, options));
    if (!decision.done) return;
    pending.current = null;
    if (decision.date) {
      moveTo(decision.date);
      refocusCalendarEvent(rootRef.current ?? undefined, p.id);
    }
    // Only a new `events` array can show the move applied.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.events]);

  const setView = (next: EventCalendarView) => {
    pending.current = null;
    if (props.view === undefined) setInnerView(next);
    props.onViewChange?.(next);
  };
  const moveTo = (next: Date) => {
    if (props.date === undefined) setInnerDate(next);
    props.onDateChange?.(next);
  };
  const setDate = (next: Date) => {
    pending.current = null;
    moveTo(next);
  };

  const timeLabel = (span: { start: Date; end: Date; allDay?: boolean }) =>
    span.allDay ? loc.t("eventCalendar.allDay") : formatEventTimeRange(span.start, span.end, loc.locale);

  const announce = (text: string) => {
    // Cleared first so the same words twice in a row are still announced.
    setAnnouncement("");
    requestAnimationFrame(() => setAnnouncement(text));
  };

  const cal: CalendarContext = {
    props,
    loc,
    view,
    anchor,
    now,
    options,
    hourPx: Math.max(24, eventHourPx(props.density, props.hourHeight)),
    rowPx: eventRowPx(props.density),
    snap: Math.max(1, props.snapMinutes ?? 15),
    root: () => rootRef.current,
    hintId,
    preview,
    setPreview,
    editable: (event: CalendarEvent) =>
      props.onEventChange !== undefined && !event.readOnly && (props.canEditEvent?.(event) ?? true),
    selectable: props.onSlotSelect !== undefined,
    canGoToDay: views.includes("day"),
    goToDay: (date: Date) => {
      setDate(date);
      setView("day");
    },
    setDate,
    openEvent: (event: CalendarEvent) => props.onEventClick?.(event),
    toggleTask: (event: CalendarEvent) => {
      props.onTaskToggle?.(event, !event.done);
      refocusCalendarEvent(rootRef.current ?? undefined, event.id, "checkbox");
    },
    selectSlot: (slot: CalendarSlot) => {
      props.onSlotSelect?.(slot);
      announce(loc.t("eventCalendar.newEvent", { time: timeLabel(slot) }));
    },
    propose: (event, span, kind, fromKeyboard) => {
      /* A keyboard move past the edge of the view should take the view with
         it, or the event vanishes and focus with it. But only once the caller
         has APPLIED it: following the proposal at once left a refused move (a
         cancelled confirm) showing a week the event never went to. Decided by
         core's calendarFollow when the next `events` arrive. Recorded BEFORE
         the callback: a caller that applies synchronously hands back new
         `events` inside it. Same as Solid. */
      pending.current = fromKeyboard ? { id: event.id, from: event.start.getTime() } : null;
      props.onEventChange?.({
        event,
        start: span.start,
        end: span.end,
        allDay: span.allDay,
        kind,
        source: fromKeyboard ? "keyboard" : "pointer",
      });
      announce(loc.t("eventCalendar.proposed", { title: event.title, time: timeLabel(span) }));
      if (fromKeyboard) refocusCalendarEvent(rootRef.current ?? undefined, event.id);
    },
    timeLabel,
    announce,
  };

  return (
    <div
      ref={rootRef}
      className={cn("zen-flex zen-w-full zen-flex-col zen-gap-3", props.className)}
      style={props.style}
      aria-label={loc.t("eventCalendar.calendar")}
      role="region"
    >
      {!props.hideToolbar && (
        <div className="zen-flex zen-flex-wrap zen-items-center zen-gap-2">
          <Button
            variant="outline"
            size="sm"
            aria-label={loc.t("eventCalendar.previous")}
            onClick={() => setDate(shiftEventCalendarAnchor(view, anchor, -1, options))}
          >
            <Icon name="chevron-left" size={14} className="rtl:zen-rotate-180" />
          </Button>
          <Button variant="outline" size="sm" onClick={() => setDate(now)}>
            {loc.t("eventCalendar.today")}
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-label={loc.t("eventCalendar.next")}
            onClick={() => setDate(shiftEventCalendarAnchor(view, anchor, 1, options))}
          >
            <Icon name="chevron-right" size={14} className="rtl:zen-rotate-180" />
          </Button>
          {/* Announced, so a screen reader hears where Previous / Next landed. Not a
              heading: the page decides its own heading levels. */}
          <span className="zen-mx-1 zen-text-base zen-font-semibold zen-text-zen-foreground" aria-live="polite">
            {eventCalendarTitle(view, anchor, options)}
          </span>
          <div className="zen-ms-auto zen-flex zen-flex-wrap zen-items-center zen-gap-2">
            {props.toolbarActions}
            {views.length > 1 && (
              <div className="zen-flex zen-gap-1" role="group" aria-label={loc.t("eventCalendar.view")}>
                {views.map((v) => (
                  <Button key={v} variant={view === v ? "solid" : "outline"} size="sm" aria-pressed={view === v} onClick={() => setView(v)}>
                    {loc.t(VIEW_LABEL[v])}
                  </Button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {view === "month" ? (
        <CalendarMonth cal={cal} />
      ) : view === "agenda" ? (
        <CalendarAgenda cal={cal} />
      ) : (
        <CalendarTimeGrid cal={cal} />
      )}

      <span id={hintId} className="zen-sr-only">
        {loc.t("eventCalendar.editHint")}
      </span>
      <span id={`${hintId}-slot`} className="zen-sr-only">
        {loc.t("eventCalendar.slotHint")}
      </span>
      <div className="zen-sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
    </div>
  );
}
