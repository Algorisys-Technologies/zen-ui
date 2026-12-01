import { PlanningCalendar, type PlanningCalendarProps } from "@algorisys/zen-ui-vanilla";
import { defineZenElement } from "../lib/define";

/**
 * <zen-planning-calendar rows='[…]'>
 *
 * `rows` is json AND a property. The json attribute is real here despite the
 * Dates inside it — JSON has no date type, so a markup author writes ISO
 * strings, and those must be revived before the maths sees them. That is what
 * `reviveRows` below is for; without it every appointment lands at `Invalid
 * Date` and the whole grid silently renders empty.
 *
 * `default-date` and `now` are strings for the same reason. `view` /
 * `default-view` are plain enums.
 *
 * onAppointmentClick becomes `zen-appointment-click`, whose detail is the pair
 * [appointment, row] — a CustomEvent carries one payload, and the row is half
 * the answer to "what did I just click".
 *
 * onAppointmentChange becomes `zen-appointment-change`, detail
 * `{ appointment, row, toRow, start, end, source }`. Listening is what switches
 * editing on: the callback reaches the factory only once someone listens, so a
 * calendar nobody listens to is read-only and advertises no keys, as in the
 * other bindings. Nothing moves until you set `rows` again.
 *
 * `renderAppointment`, `appointmentClass`, `canEditAppointment` and
 * `toolbarActions` are properties only (functions and nodes).
 *
 * No slot: the plan comes from `rows`.
 */

type RawAppointment = Omit<PlanningCalendarProps["rows"][number]["appointments"][number], "start" | "end"> & {
  start: string | Date;
  end: string | Date;
};
type RawRow = Omit<PlanningCalendarProps["rows"][number], "appointments"> & {
  appointments: RawAppointment[];
};

/**
 * Turn the ISO strings a json attribute can carry back into Dates.
 *
 * Tolerant of a caller who set the PROPERTY with real Dates already — that is
 * the other half of this element's API and must not be corrupted by passing
 * through here.
 */
const asDate = (value: string | Date): Date => (value instanceof Date ? value : new Date(value));

const reviveRows = (rows: RawRow[] | undefined): PlanningCalendarProps["rows"] =>
  (rows ?? []).map((row) => ({
    ...row,
    appointments: (row.appointments ?? []).map((appointment) => ({
      ...appointment,
      start: asDate(appointment.start),
      end: asDate(appointment.end),
    })),
  }));

/** Every prop that can arrive as a string from an attribute, turned back into Dates. */
const revive = (props: PlanningCalendarProps): PlanningCalendarProps => ({
  ...props,
  rows: reviveRows(props.rows as unknown as RawRow[]),
  // Same treatment, same reason: an attribute can only hand over a string.
  date: props.date ? asDate(props.date as unknown as string | Date) : undefined,
  defaultDate: props.defaultDate ? asDate(props.defaultDate as unknown as string | Date) : undefined,
  now: props.now ? asDate(props.now as unknown as string | Date) : undefined,
});

defineZenElement<PlanningCalendarProps>({
  tag: "zen-planning-calendar",
  factory: (props) => {
    const comp = PlanningCalendar(revive(props));
    /* The element calls update() with the RAW props on every change — an
       attribute, a property, and the first listener for an event (which is how
       editing switches on). Reviving only at creation left json `rows` as ISO
       strings on the first update, and every appointment became Invalid Date:
       the grid went empty the moment someone listened for a change. */
    return {
      el: comp.el,
      update: (next) => comp.update(revive({ ...next } as PlanningCalendarProps)),
      destroy: () => comp.destroy(),
    };
  },
  attrs: {
    rows: "json",
    view: "string",
    "default-view": "string",
    views: "json",
    date: "string",
    "default-date": "string",
    now: "string",
    "hide-toolbar": "boolean",
    "empty-message": "string",
    "lane-height": "number",
    density: "string",
    "allow-row-change": "boolean",
    "snap-minutes": "number",
    "week-starts-on": "number",
    "day-start-hour": "number",
    "day-end-hour": "number",
    "hour-step": "number",
    "working-hours": "json",
    "non-working-days": "json",
  },
  props: [
    "rows",
    "views",
    "date",
    "defaultDate",
    "now",
    "emptyMessage",
    "workingHours",
    "nonWorkingDays",
    "renderAppointment",
    "appointmentClass",
    "canEditAppointment",
    "toolbarActions",
  ],
  events: { onAppointmentClick: "zen-appointment-click", onAppointmentChange: "zen-appointment-change" },
  childrenProp: false,
});
