import { createMemo, Index, Show } from "solid-js";
import { agendaGroups, eventCalendarRange, type AgendaItem } from "@algorisys/zen-ui-core/event-calendar";
import { cn } from "../../lib/cn";
import { CalendarEventItem } from "./event-calendar-item";
import type { CalendarContext, CalendarEvent } from "./event-calendar-model";

/** One day's events as a list: the agenda's rows, and the month's "+N more" panel. */
export const CalendarDayList = (props: { cal: CalendarContext; events: CalendarEvent[]; items: AgendaItem[] }) => (
  <ul class="zen-m-0 zen-flex zen-list-none zen-flex-col zen-gap-0.5 zen-p-0">
    {/* Index: ticking a task updates the row in place instead of re-mounting
        it, so focus stays on the checkbox. */}
    <Index each={props.items}>
      {(item) => {
        const event = () => props.events[item().index];
        return (
          <li class="zen-flex zen-min-w-0 zen-items-center zen-gap-3 zen-rounded-zen-sm hover:zen-bg-zen-muted">
            <span class="zen-w-32 zen-shrink-0 zen-ps-1.5 zen-text-xs zen-tabular-nums zen-text-zen-muted-fg" aria-hidden="true">
              {item().allDay ? props.cal.loc.t("eventCalendar.allDay") : props.cal.timeLabel(event())}
            </span>
            <CalendarEventItem
              cal={props.cal}
              event={event()}
              variant="row"
              continuesBefore={item().continuesBefore}
              continuesAfter={item().continuesAfter}
              class="zen-min-h-8 zen-flex-1"
            />
          </li>
        );
      }}
    </Index>
  </ul>
);

export const CalendarAgenda = (props: { cal: CalendarContext }) => {
  const cal = () => props.cal;
  const events = () => cal().props.events ?? [];
  const groups = createMemo(() =>
    agendaGroups(events(), eventCalendarRange("agenda", cal().anchor(), cal().options())),
  );
  const heading = (d: Date) =>
    new Intl.DateTimeFormat(cal().loc.locale(), { weekday: "long", day: "numeric", month: "long" }).format(d);
  const today = (d: Date) => {
    const n = cal().now();
    return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate();
  };

  return (
    <div class="zen-rounded-zen-md zen-border zen-border-zen-border">
      <Show
        when={groups().length > 0}
        fallback={
          <p class="zen-m-0 zen-py-10 zen-text-center zen-text-sm zen-text-zen-muted-fg">
            {cal().props.emptyMessage ?? cal().loc.t("eventCalendar.noEvents")}
          </p>
        }
      >
        <Index each={groups()}>
          {(group) => (
            <section
              aria-label={heading(group().date)}
              class={cn(
                "zen-flex zen-flex-col zen-gap-1 zen-border-b zen-border-zen-border zen-px-3 zen-py-2 last:zen-border-b-0",
                cal().props.dayClassName?.(group().date),
              )}
            >
              <p
                aria-hidden="true"
                class={cn(
                  "zen-m-0 zen-text-sm zen-font-semibold",
                  today(group().date) ? "zen-text-zen-primary" : "zen-text-zen-foreground",
                )}
              >
                {heading(group().date)}
              </p>
              <CalendarDayList cal={cal()} events={events()} items={group().items} />
            </section>
          )}
        </Index>
      </Show>
    </div>
  );
};
