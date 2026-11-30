import * as React from "react";
import { agendaGroups, eventCalendarRange, type AgendaItem } from "@algorisys/zen-ui-core/event-calendar";
import { cn } from "../../lib/cn";
import { CalendarEventItem } from "./event-calendar-item";
import { type CalendarContext, type CalendarEvent, NO_EVENTS, sameDay } from "./event-calendar-model";

/** One day's events as a list: the agenda's rows, and the month's "+N more" panel. */
export function CalendarDayList({ cal, events, items }: { cal: CalendarContext; events: CalendarEvent[]; items: AgendaItem[] }) {
  return (
    <ul className="zen-m-0 zen-flex zen-list-none zen-flex-col zen-gap-0.5 zen-p-0">
      {items.map((item) => {
        const event = events[item.index];
        return (
          <li key={event.id} className="zen-flex zen-min-w-0 zen-items-center zen-gap-3 zen-rounded-zen-sm hover:zen-bg-zen-muted">
            <span className="zen-w-32 zen-shrink-0 zen-ps-1.5 zen-text-xs zen-tabular-nums zen-text-zen-muted-fg" aria-hidden="true">
              {item.allDay ? cal.loc.t("eventCalendar.allDay") : cal.timeLabel(event)}
            </span>
            <CalendarEventItem
              cal={cal}
              event={event}
              variant="row"
              continuesBefore={item.continuesBefore}
              continuesAfter={item.continuesAfter}
              className="zen-min-h-8 zen-flex-1"
            />
          </li>
        );
      })}
    </ul>
  );
}

export function CalendarAgenda({ cal }: { cal: CalendarContext }) {
  const events = cal.props.events ?? NO_EVENTS;
  const groups = React.useMemo(
    () => agendaGroups(events, eventCalendarRange("agenda", cal.anchor, cal.options)),
    [events, cal.anchor, cal.options],
  );
  const heading = (d: Date) =>
    new Intl.DateTimeFormat(cal.loc.locale, { weekday: "long", day: "numeric", month: "long" }).format(d);

  return (
    <div className="zen-rounded-zen-md zen-border zen-border-zen-border">
      {groups.length === 0 ? (
        <p className="zen-m-0 zen-py-10 zen-text-center zen-text-sm zen-text-zen-muted-fg">
          {cal.props.emptyMessage ?? cal.loc.t("eventCalendar.noEvents")}
        </p>
      ) : (
        groups.map((group) => (
          <section
            key={group.date.getTime()}
            aria-label={heading(group.date)}
            className={cn(
              "zen-flex zen-flex-col zen-gap-1 zen-border-b zen-border-zen-border zen-px-3 zen-py-2 last:zen-border-b-0",
              cal.props.dayClassName?.(group.date),
            )}
          >
            <p
              aria-hidden="true"
              className={cn(
                "zen-m-0 zen-text-sm zen-font-semibold",
                sameDay(group.date, cal.now) ? "zen-text-zen-primary" : "zen-text-zen-foreground",
              )}
            >
              {heading(group.date)}
            </p>
            <CalendarDayList cal={cal} events={events} items={group.items} />
          </section>
        ))
      )}
    </div>
  );
}
