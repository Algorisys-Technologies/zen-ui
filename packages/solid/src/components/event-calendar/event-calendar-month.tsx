import { createEffect, createMemo, createSignal, For, Index, on, Show } from "solid-js";
import {
  agendaGroups,
  calendarDayDiff,
  eventDayRange,
  eventCalendarRange,
  isSpanning,
  monthGrid,
  sameTimeDaysLater,
  segmentSpanning,
  weekdayLabels,
} from "@algorisys/zen-ui-core/event-calendar";
import { calendarDayKey, startCalendarGesture } from "@algorisys/zen-ui-core/event-calendar-gesture";
import { cn } from "../../lib/cn";
import { Popover, PopoverContent, PopoverTrigger } from "../popover/popover";
import { CalendarDayList } from "./event-calendar-agenda";
import { CalendarEventItem } from "./event-calendar-item";
import { type CalendarContext, isRtl } from "./event-calendar-model";

/** Height of the row holding the day number, above the event rows. */
const DATE_ROW_PX = 28;

/**
 * The month page: six weeks of seven days, events as rows inside the cells.
 *
 * Every cell has the same number of event rows (`maxEventsPerDay`), so every
 * week is the same height and the page does not reflow as you page through
 * months. Multi-day events are bars that line up across the cells; a day with
 * more than fits shows "+N more", which opens that day's list.
 *
 * Keyboard: the day numbers are one tab stop with arrow keys between them
 * (Home / End for the week, Page Up / Page Down for the month). Enter opens the
 * day; events are their own tab stops.
 */
export const CalendarMonth = (props: { cal: CalendarContext }) => {
  const cal = () => props.cal;
  const events = () => cal().props.events ?? [];
  const maxSlots = () => Math.max(1, cal().props.maxEventsPerDay ?? 3);
  const grid = createMemo(() => monthGrid(cal().anchor(), { ...cal().options(), now: cal().now() }));
  const rows = createMemo(() =>
    grid().map((week) => ({
      week,
      layout: segmentSpanning(events(), week.map((c) => c.date), { maxSlots: maxSlots() }),
    })),
  );
  const weekdays = createMemo(() => weekdayLabels(cal().options().weekStartsOn ?? 1, cal().loc.locale(), "short"));
  const rowHeight = () => DATE_ROW_PX + maxSlots() * (cal().rowPx() + 2) + 4;
  const longDate = (d: Date) =>
    new Intl.DateTimeFormat(cal().loc.locale(), { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d);

  let root: HTMLDivElement | undefined;

  const inPage = (d: Date) => {
    const r = eventCalendarRange("month", cal().anchor(), cal().options());
    return d >= r.start && d < r.end;
  };
  const [focused, setFocused] = createSignal<Date>(cal().anchor());
  // Paging moves the cursor with it, to the same place in the new month.
  createEffect(
    on(
      () => cal().anchor(),
      (anchor) => {
        if (!inPage(focused()) || focused().getMonth() !== anchor.getMonth()) {
          setFocused(new Date(anchor.getFullYear(), anchor.getMonth(), Math.min(focused().getDate(), new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0).getDate())));
        }
      },
      { defer: true },
    ),
  );
  const isFocused = (d: Date) => calendarDayDiff(d, focused()) === 0;

  const dayAction = () => (cal().canGoToDay() ? "day" : cal().selectable() ? "select" : null);
  const activate = (d: Date) => {
    if (dayAction() === "day") cal().goToDay(d);
    else if (dayAction() === "select") cal().selectSlot({ start: d, end: sameTimeDaysLater(d, 1), allDay: true });
  };

  const onDayKey = (e: KeyboardEvent, d: Date) => {
    const rtl = isRtl(e.currentTarget as Element);
    const weekStart = cal().options().weekStartsOn ?? 1;
    let next: Date | null = null;
    if (e.key === "ArrowRight") next = sameTimeDaysLater(d, rtl ? -1 : 1);
    else if (e.key === "ArrowLeft") next = sameTimeDaysLater(d, rtl ? 1 : -1);
    else if (e.key === "ArrowDown") next = sameTimeDaysLater(d, 7);
    else if (e.key === "ArrowUp") next = sameTimeDaysLater(d, -7);
    else if (e.key === "Home") next = sameTimeDaysLater(d, -((d.getDay() - weekStart + 7) % 7));
    else if (e.key === "End") next = sameTimeDaysLater(d, 6 - ((d.getDay() - weekStart + 7) % 7));
    else if (e.key === "PageUp" || e.key === "PageDown") {
      const target = new Date(d.getFullYear(), d.getMonth() + (e.key === "PageDown" ? 1 : -1), 1);
      const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
      next = new Date(target.getFullYear(), target.getMonth(), Math.min(d.getDate(), last));
    }
    if (!next) return;
    e.preventDefault();
    setFocused(next);
    if (next.getMonth() !== cal().anchor().getMonth() || !inPage(next)) cal().setDate(next);
    const key = calendarDayKey(next);
    requestAnimationFrame(() => root?.querySelector<HTMLElement>(`[data-cal-cell="${key}"] [data-cal-daynum]`)?.focus());
  };

  const startSelect = (e: PointerEvent) => {
    const r = cal().root();
    if (!r || !cal().selectable()) return;
    const target = e.target as Element;
    if (target.closest("[data-cal-event]") || target.closest("button")) return;
    startCalendarGesture({
      event: e,
      root: r,
      kind: "select",
      surface: "day",
      snap: cal().snap(),
      newEventMinutes: cal().props.newEventMinutes ?? 60,
      onPreview: (span) => cal().setPreview(span ? { kind: "select", surface: "day", span } : null),
      onCommit: (span) => cal().selectSlot(span),
      onClick: (span) => span && cal().selectSlot(span),
    });
  };

  const previewRange = createMemo(() => {
    const p = cal().preview();
    return p && p.surface === "day" ? eventDayRange(p.span) : null;
  });
  const previewCovers = (d: Date) => {
    const r = previewRange();
    return r !== null && d >= r.start && d < r.end;
  };


  return (
    <div ref={root} class="zen-overflow-x-auto zen-rounded-zen-md zen-border zen-border-zen-border">
      <div class="zen-min-w-[560px]">
        <div
          class={cn("zen-grid zen-grid-cols-7 zen-border-b zen-border-zen-border zen-bg-zen-muted", cal().props.headerClassName)}
        >
          <For each={weekdays()}>
            {(label) => (
              <div class="zen-px-2 zen-py-1.5 zen-text-center zen-text-xs zen-font-medium zen-text-zen-muted-fg">{label}</div>
            )}
          </For>
        </div>

        {/* Index, not For: the layout is rebuilt whenever `events` changes, and
            For would re-mount all six weeks, dropping focus from the day you
            were on and closing a "+N more" panel you were working in. */}
        <Index each={rows()}>
          {(row, index) => (
            /* The divider is the row's own bottom border, which the last row
               does not have; it gets that pixel back so all six weeks have the
               same room inside. */
            <div
              class="zen-relative zen-border-b zen-border-zen-border last:zen-border-b-0"
              style={{ height: `${rowHeight() + (index < rows().length - 1 ? 1 : 0)}px` }}
            >
              <div class="zen-absolute zen-inset-0 zen-grid zen-grid-cols-7">
                <Index each={row().week}>
                  {(cellOf) => {
                    const cell = cellOf;
                    return (
                    <div
                      data-cal-cell={calendarDayKey(cell().date)}
                      data-cal-month-cell=""
                      onPointerDown={startSelect}
                      class={cn(
                        "zen-flex zen-items-start zen-justify-end zen-border-s zen-border-zen-border zen-p-1 first:zen-border-s-0",
                        cell().nonWorking && "zen-bg-zen-muted",
                        previewCovers(cell().date) && "zen-bg-zen-primary-soft",
                        cal().selectable() && "zen-cursor-cell",
                        cal().props.dayClassName?.(cell().date),
                      )}
                    >
                      <Show
                        when={dayAction()}
                        fallback={
                          <span
                            class={cn(
                              "zen-flex zen-h-6 zen-min-w-6 zen-items-center zen-justify-center zen-rounded-zen-full zen-px-1 zen-text-xs zen-font-medium",
                              cell().today ? "zen-bg-zen-primary zen-text-zen-primary-fg" : cell().inMonth ? "zen-text-zen-foreground" : "zen-text-zen-muted-fg",
                            )}
                          >
                            {cell().date.getDate()}
                          </span>
                        }
                      >
                        <button
                          type="button"
                          data-cal-daynum=""
                          tabindex={isFocused(cell().date) ? 0 : -1}
                          aria-label={dayAction() === "day" ? cal().loc.t("eventCalendar.goToDay", { date: longDate(cell().date) }) : cal().loc.t("eventCalendar.newEvent", { time: longDate(cell().date) })}
                          aria-current={cell().today ? "date" : undefined}
                          onClick={() => {
                            setFocused(cell().date);
                            activate(cell().date);
                          }}
                          onKeyDown={(e) => onDayKey(e, cell().date)}
                          class={cn(
                            "zen-flex zen-h-6 zen-min-w-6 zen-items-center zen-justify-center zen-rounded-zen-full zen-px-1 zen-text-xs zen-font-medium",
                            "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
                            cell().today
                              ? "zen-bg-zen-primary zen-text-zen-primary-fg"
                              : cn(cell().inMonth ? "zen-text-zen-foreground" : "zen-text-zen-muted-fg", "hover:zen-bg-zen-muted"),
                          )}
                        >
                          {cell().date.getDate()}
                        </button>
                      </Show>
                    </div>
                    );
                  }}
                </Index>
              </div>

              {/* Events over the cells. The layer lets pointer events through to
                  the cells (so empty space still selects a day); the events
                  themselves take them back. */}
              <div
                class="zen-pointer-events-none zen-absolute zen-inset-0 zen-grid zen-grid-cols-7 zen-gap-y-0.5 zen-px-px"
                style={{ "grid-template-rows": `${DATE_ROW_PX}px repeat(${maxSlots()}, ${cal().rowPx()}px)` }} // i18n-ignore (CSS grid value)
              >
                <Index each={row().layout.segments.filter((s) => s.visible)}>
                  {(segment) => {
                    const event = () => events()[segment().index];
                    // A timed event that crosses midnight covers two cells: a bar, like any multi-day event.
                    const bar = () =>
                      isSpanning(event()) || segment().endCol - segment().startCol > 1 || segment().continuesBefore || segment().continuesAfter;
                    return (
                      <CalendarEventItem
                        cal={cal()}
                        event={event()}
                        variant={bar() ? "bar" : "chip"}
                        surface="day"
                        weekRows
                        resizable={Boolean(event().allDay) && !segment().continuesAfter}
                        continuesBefore={segment().continuesBefore}
                        continuesAfter={segment().continuesAfter}
                        class="zen-pointer-events-auto zen-mx-0.5"
                        style={{
                          "grid-column": `${segment().startCol + 1} / ${segment().endCol + 1}`,
                          "grid-row": `${segment().slot + 2}`,
                        }}
                      />
                    );
                  }}
                </Index>
                <Index each={row().layout.hidden}>
                  {(count, col) => (
                    <Show when={count() > 0}>
                      <Popover>
                        <PopoverTrigger
                          type="button"
                          data-cal-more=""
                          aria-label={cal().loc.t("eventCalendar.moreLabel", { count: count(), date: longDate(row().week[col].date) })}
                          class="zen-pointer-events-auto zen-mx-0.5 zen-truncate zen-rounded-zen-sm zen-px-1.5 zen-text-start zen-text-xs zen-font-medium zen-text-zen-muted-fg hover:zen-bg-zen-muted hover:zen-text-zen-foreground focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring"
                          style={{ "grid-column": `${col + 1}`, "grid-row": `${maxSlots() + 1}` }}
                        >
                          {cal().loc.t("eventCalendar.more", { count: count() })}
                        </PopoverTrigger>
                        <PopoverContent
                          class="zen-w-80 zen-p-2"
                          aria-label={cal().loc.t("eventCalendar.eventsOn", { date: longDate(row().week[col].date) })}
                        >
                          <p class="zen-m-0 zen-mb-1 zen-px-1.5 zen-text-sm zen-font-semibold zen-text-zen-foreground">
                            {longDate(row().week[col].date)}
                          </p>
                          <CalendarDayList
                            cal={cal()}
                            events={events()}
                            items={
                              agendaGroups(events(), {
                                start: row().week[col].date,
                                end: sameTimeDaysLater(row().week[col].date, 1),
                              })[0]?.items ?? []
                            }
                          />
                        </PopoverContent>
                      </Popover>
                    </Show>
                  )}
                </Index>
              </div>
            </div>
          )}
        </Index>
      </div>
    </div>
  );
};
