import { agendaGroups, eventCalendarRange, type AgendaItem } from "@algorisys/zen-ui-core/event-calendar";
import { cn } from "../../lib/cn";
import { toNodes } from "../../lib/component";
import { eventItem } from "./event-calendar-item";
import { type CalendarContext, type CalendarEvent, type CalendarViewHandle, el, markMoving, sameDay } from "./event-calendar-model";

/** One day's events as a list: the agenda's rows, and the month's "+N more" panel. */
export function dayList(cal: CalendarContext, events: CalendarEvent[], items: AgendaItem[]): HTMLElement {
  const list = el("ul", "zen-m-0 zen-flex zen-list-none zen-flex-col zen-gap-0.5 zen-p-0");
  for (const item of items) {
    const event = events[item.index];
    const li = el("li", "zen-flex zen-min-w-0 zen-items-center zen-gap-3 zen-rounded-zen-sm hover:zen-bg-zen-muted");
    const time = el(
      "span",
      "zen-w-32 zen-shrink-0 zen-ps-1.5 zen-text-xs zen-tabular-nums zen-text-zen-muted-fg",
      item.allDay ? cal.loc.t("eventCalendar.allDay") : cal.timeLabel(event),
    );
    time.setAttribute("aria-hidden", "true");
    li.append(
      time,
      eventItem(cal, event, {
        variant: "row",
        continuesBefore: item.continuesBefore,
        continuesAfter: item.continuesAfter,
        class: "zen-min-h-8 zen-flex-1",
      }),
    );
    list.append(li);
  }
  return list;
}

export function agenda(cal: CalendarContext): CalendarViewHandle {
  const events = cal.props.events ?? [];
  const groups = agendaGroups(events, eventCalendarRange("agenda", cal.anchor, cal.options));
  const heading = (d: Date) => new Intl.DateTimeFormat(cal.loc.locale, { weekday: "long", day: "numeric", month: "long" }).format(d);
  const box = el("div", "zen-rounded-zen-md zen-border zen-border-zen-border");

  if (groups.length === 0) {
    const empty = el("p", "zen-m-0 zen-py-10 zen-text-center zen-text-sm zen-text-zen-muted-fg");
    empty.append(...toNodes(cal.props.emptyMessage ?? cal.loc.t("eventCalendar.noEvents")));
    box.append(empty);
  }
  for (const group of groups) {
    const section = el(
      "section",
      cn("zen-flex zen-flex-col zen-gap-1 zen-border-b zen-border-zen-border zen-px-3 zen-py-2 last:zen-border-b-0", cal.props.dayClassName?.(group.date)),
    );
    section.setAttribute("aria-label", heading(group.date));
    const label = el(
      "p",
      cn("zen-m-0 zen-text-sm zen-font-semibold", sameDay(group.date, cal.now) ? "zen-text-zen-primary" : "zen-text-zen-foreground"),
      heading(group.date),
    );
    label.setAttribute("aria-hidden", "true");
    section.append(label, dayList(cal, events, group.items));
    box.append(section);
  }

  return { el: box, applyPreview: (preview) => markMoving(cal.root, preview?.eventId) };
}
