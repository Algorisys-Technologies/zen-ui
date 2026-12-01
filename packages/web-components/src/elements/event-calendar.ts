import { EventCalendar, type CalendarEvent, type EventCalendarProps } from "@algorisys/zen-ui-vanilla";
import { defineZenElement } from "../lib/define";

/**
 * <zen-event-calendar events='[…]'>
 *
 * `events` is json AND a property. JSON has no date type, so a markup author
 * writes ISO strings, and `reviveEvents` turns them back into Dates before the
 * maths sees them; without it every event is `Invalid Date` and the calendar
 * silently draws nothing. Setting the property with real Dates is the usual
 * route and passes through untouched. `date`, `default-date` and `now` are
 * strings for the same reason.
 *
 * The callbacks become events, and nothing moves until you hand new `events`
 * back (the component proposes; it never edits):
 *
 *   zen-event-click   detail: the event
 *   zen-slot-select   detail: { start, end, allDay }
 *   zen-event-change  detail: { event, start, end, allDay, kind, source }
 *   zen-task-toggle   detail: [event, done]   (two arguments, so a pair)
 *   zen-view-change   detail: the view
 *   zen-date-change   detail: the anchor date
 *
 * Listening is what switches editing on. A callback reaches the factory only
 * once someone listens for its event (or assigns the property), so a calendar
 * with no `zen-event-change` listener is read-only and one with no
 * `zen-slot-select` listener has no interactive empty time, exactly as the
 * other bindings are without those callbacks. No dead affordance either way.
 *
 * `renderEvent`, `eventClassName`, `dayClassName` and `canEditEvent` are
 * functions, so they are properties only. No slot: the calendar comes from
 * `events`.
 */

type RawEvent = Omit<CalendarEvent, "start" | "end"> & { start: string | Date; end: string | Date };

const asDate = (value: string | Date): Date => (value instanceof Date ? value : new Date(value));

const reviveEvents = (events: RawEvent[] | undefined): CalendarEvent[] =>
  (events ?? []).map((event) => ({ ...event, start: asDate(event.start), end: asDate(event.end) }));

/** Every prop that can arrive as a string from an attribute, turned back into Dates. */
const revive = (props: EventCalendarProps): EventCalendarProps => ({
  ...props,
  events: reviveEvents(props.events as unknown as RawEvent[]),
  // Same treatment, same reason: an attribute can only hand over a string.
  date: props.date ? asDate(props.date as unknown as string | Date) : undefined,
  defaultDate: props.defaultDate ? asDate(props.defaultDate as unknown as string | Date) : undefined,
  now: props.now ? asDate(props.now as unknown as string | Date) : undefined,
});

defineZenElement<EventCalendarProps>({
  tag: "zen-event-calendar",
  factory: (props) => {
    const comp = EventCalendar(revive(props));
    /* The element calls update() with the RAW props on every change — an
       attribute, a property, and the first listener for an event (which is how
       editing switches on). Reviving only at creation handed json `events` to
       the first update as ISO strings, and it threw (`end.getTime is not a
       function`) the moment someone listened for zen-event-change. */
    return {
      el: comp.el,
      update: (next) => comp.update(revive({ ...next } as EventCalendarProps)),
      destroy: () => comp.destroy(),
    };
  },
  attrs: {
    events: "json",
    view: "string",
    "default-view": "string",
    views: "json",
    date: "string",
    "default-date": "string",
    now: "string",
    "week-starts-on": "number",
    "non-working-days": "json",
    "working-hours": "json",
    "agenda-days": "number",
    "scroll-to-hour": "number",
    "hour-height": "number",
    density: "string",
    height: "number",
    "snap-minutes": "number",
    "new-event-minutes": "number",
    "max-events-per-day": "number",
    "header-class-name": "string",
    "hide-toolbar": "boolean",
    "empty-message": "string",
  },
  props: [
    "events",
    "views",
    "date",
    "defaultDate",
    "now",
    "nonWorkingDays",
    "workingHours",
    "renderEvent",
    "eventClassName",
    "dayClassName",
    "canEditEvent",
    "toolbarActions",
    "emptyMessage",
  ],
  events: {
    onEventClick: "zen-event-click",
    onSlotSelect: "zen-slot-select",
    onEventChange: "zen-event-change",
    onTaskToggle: "zen-task-toggle",
    onViewChange: "zen-view-change",
    onDateChange: "zen-date-change",
  },
  childrenProp: false,
});
