import { createEffect, createMemo, createSignal, For, Index, on, Show } from "solid-js";
import {
  eventCalendarDays,
  formatHourLabel,
  eventDayRange,
  isSpanning,
  layoutTimedDay,
  minutesToDate,
  moveSlotCursor,
  sameTimeDaysLater,
  segmentSpanning,
  wallMinutes,
  weekdayLabels,
  type SlotCursor,
} from "@algorisys/zen-ui-core/event-calendar";
import { calendarDayKey, startCalendarGesture } from "@algorisys/zen-ui-core/event-calendar-gesture";
import { cn } from "../../lib/cn";
import { CalendarEventItem } from "./event-calendar-item";
import { type CalendarContext, isRtl } from "./event-calendar-model";

const GUTTER_PX = 56;
const MIN_COLUMN_PX = 88;
const MINUTES = 1440;

const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/**
 * Week, work week and day: an all-day strip over a scrolling grid of hours.
 *
 * Positions inside a column are wall-clock minutes (see core), so one hour
 * gutter serves every column, clock-change days included. Every block is placed
 * in percent of the day, so nothing is measured on resize.
 */
export const CalendarTimeGrid = (props: { cal: CalendarContext }) => {
  const cal = () => props.cal;
  const days = createMemo(() =>
    eventCalendarDays(cal().view() as "week" | "workWeek" | "day", cal().anchor(), cal().options()),
  );
  const events = () => cal().props.events ?? [];
  const timed = createMemo(() => events().filter((e) => !isSpanning(e)));
  const spanning = createMemo(() => events().filter((e) => isSpanning(e)));
  const strip = createMemo(() => segmentSpanning(spanning(), days()));
  /* A block is at least 20px tall, whatever the hour height, so a 5-minute
     event still has a line of text and a target. */
  const minMinutes = () => Math.ceil((20 / cal().hourPx()) * 60);
  const columns = createMemo(() =>
    days().map((day) => ({
      day,
      placements: layoutTimedDay(timed(), day, { minMinutes: minMinutes() }).sort((a, b) => a.top - b.top || a.column - b.column),
    })),
  );
  const template = () => `${GUTTER_PX}px repeat(${days().length}, minmax(0, 1fr))`; // i18n-ignore (CSS grid value)
  const hours = Array.from({ length: 24 }, (_, h) => h);
  const weekdays = createMemo(() => {
    const labels = weekdayLabels(0, cal().loc.locale(), "short");
    return (d: Date) => labels[d.getDay()];
  });
  const working = () => cal().props.workingHours ?? [9, 18];
  const nonWorkingDays = () => cal().options().nonWorkingDays ?? [0, 6];

  let scroller: HTMLDivElement | undefined;
  let cursorEl: HTMLButtonElement | undefined;

  /* Scroll to the working morning when the grid opens or the view changes, not
     on every re-render: a user who scrolled to the evening keeps the evening
     while they page through weeks. */
  createEffect(
    on(
      () => cal().view(),
      () => {
        if (scroller) scroller.scrollTop = Math.max(0, (cal().props.scrollToHour ?? 8) * cal().hourPx());
      },
    ),
  );

  const preview = () => cal().preview();
  /* By the surface the drag happens on, not by allDay: a three-day timed
     event dragged along the all-day strip is a day-surface preview, and
     drawing it as a time ghost filled every column it touched top to bottom. */
  const timePreview = () => {
    const p = preview();
    return p && p.surface === "time" ? p : null;
  };
  const dayPreviewRange = createMemo(() => {
    const p = preview();
    return p && p.surface === "day" ? eventDayRange(p.span) : null;
  });
  const dayPreviewCovers = (d: Date) => {
    const r = dayPreviewRange();
    return r !== null && d >= r.start && d < r.end;
  };

  const ghostIn = (day: Date) => {
    const p = timePreview();
    if (!p) return null;
    return layoutTimedDay([p.span], day, { minMinutes: minMinutes() })[0] ?? null;
  };

  const startSelect = (e: PointerEvent, surface: "time" | "day") => {
    const root = cal().root();
    if (!root || !cal().selectable()) return;
    if ((e.target as Element).closest("[data-cal-event]")) return;
    startCalendarGesture({
      event: e,
      root,
      kind: "select",
      surface,
      snap: cal().snap(),
      newEventMinutes: cal().props.newEventMinutes ?? 60,
      scroller,
      onPreview: (span) => cal().setPreview(span ? { kind: "select", surface, span } : null),
      onCommit: (span) => cal().selectSlot(span),
      onClick: (span) => span && cal().selectSlot(span),
    });
  };

  /* The keyboard's way into empty time: one tab stop that walks the grid. It
     exists only when selecting a slot does something. */
  const initialCursor = (): SlotCursor => {
    const todayCol = days().findIndex((d) => sameDay(d, cal().now()));
    const from = Math.min(MINUTES - cal().snap(), (cal().props.scrollToHour ?? 8) * 60);
    return { col: Math.max(0, todayCol), from, to: Math.min(MINUTES, from + (cal().props.newEventMinutes ?? 60)) };
  };
  const [cursor, setCursor] = createSignal<SlotCursor>(initialCursor());
  createEffect(on(days, () => setCursor((c) => ({ ...c, col: Math.min(c.col, days().length - 1) })), { defer: true }));
  const cursorSlot = () => {
    const c = cursor();
    const day = days()[c.col] ?? days()[0];
    return { day, start: minutesToDate(day, c.from), end: minutesToDate(day, c.to) };
  };
  const cursorLabel = () => {
    const slot = cursorSlot();
    const date = new Intl.DateTimeFormat(cal().loc.locale(), { weekday: "long", day: "numeric", month: "long" }).format(slot.day);
    return cal().loc.t("eventCalendar.slot", { date, time: cal().timeLabel(slot) });
  };
  const onCursorKey = (e: KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const slot = cursorSlot();
      cal().selectSlot(
        e.shiftKey
          ? { start: slot.day, end: sameTimeDaysLater(slot.day, 1), allDay: true }
          : { start: slot.start, end: slot.end, allDay: false },
      );
      return;
    }
    if (!e.key.startsWith("Arrow")) return;
    e.preventDefault();
    setCursor(moveSlotCursor(cursor(), e.key, { shift: e.shiftKey, rtl: isRtl(cursorEl), snap: cal().snap(), columns: days().length }));
    cal().announce(cursorLabel());
    queueMicrotask(() => cursorEl?.scrollIntoView({ block: "nearest", inline: "nearest" }));
  };

  const nowMinutes = () => wallMinutes(cal().now());

  return (
    <div class="zen-overflow-x-auto zen-rounded-zen-md zen-border zen-border-zen-border">
      <div style={{ "min-width": `${GUTTER_PX + days().length * MIN_COLUMN_PX}px` }}>
        {/* Header and all-day strip reserve the scrollbar's width the way the
            scroller below does, so the columns line up whether or not the
            platform draws a scrollbar. */}
        <div
          class={cn(
            "zen-grid zen-overflow-y-hidden zen-border-b zen-border-zen-border zen-bg-zen-muted zen-[scrollbar-gutter:stable]",
            cal().props.headerClassName,
          )}
          style={{ "grid-template-columns": template() }}
        >
          <div />
          <Index each={days()}>
            {(dayOf) => {
              const day = () => dayOf();
              return (
              <div
                class={cn(
                  "zen-flex zen-flex-col zen-items-center zen-gap-0.5 zen-border-s zen-border-zen-border zen-py-1.5",
                  cal().props.dayClassName?.(day()),
                )}
              >
                <span class="zen-text-xs zen-text-zen-muted-fg">{weekdays()(day())}</span>
                <Show
                  when={cal().canGoToDay() && cal().view() !== "day"}
                  fallback={
                    <span
                      class={cn(
                        "zen-flex zen-h-7 zen-min-w-7 zen-items-center zen-justify-center zen-rounded-zen-full zen-px-1 zen-text-sm zen-font-semibold",
                        sameDay(day(), cal().now()) ? "zen-bg-zen-primary zen-text-zen-primary-fg" : "zen-text-zen-foreground",
                      )}
                    >
                      {day().getDate()}
                    </span>
                  }
                >
                  <button
                    type="button"
                    aria-label={cal().loc.t("eventCalendar.goToDay", {
                      date: new Intl.DateTimeFormat(cal().loc.locale(), { weekday: "long", day: "numeric", month: "long" }).format(day()),
                    })}
                    aria-current={sameDay(day(), cal().now()) ? "date" : undefined}
                    onClick={() => cal().goToDay(day())}
                    class={cn(
                      "zen-flex zen-h-7 zen-min-w-7 zen-items-center zen-justify-center zen-rounded-zen-full zen-px-1 zen-text-sm zen-font-semibold",
                      "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
                      sameDay(day(), cal().now())
                        ? "zen-bg-zen-primary zen-text-zen-primary-fg"
                        : "zen-text-zen-foreground hover:zen-bg-zen-background",
                    )}
                  >
                    {day().getDate()}
                  </button>
                </Show>
              </div>
              );
            }}
          </Index>
        </div>

        <div
          role="group"
          aria-label={cal().loc.t("eventCalendar.allDayEvents")}
          class="zen-grid zen-overflow-y-hidden zen-border-b zen-border-zen-border zen-[scrollbar-gutter:stable]"
          style={{ "grid-template-columns": template() }}
        >
          <div class="zen-flex zen-items-center zen-justify-end zen-pe-2 zen-[font-size:var(--zen-schedule-label-font-size)] zen-text-zen-muted-fg">
            {cal().loc.t("eventCalendar.allDay")}
          </div>
          <div
            class="zen-relative zen-grid zen-gap-y-0.5 zen-py-0.5"
            style={{
              "grid-column": `2 / span ${days().length}`, // i18n-ignore (CSS grid value)
              "grid-template-columns": `repeat(${days().length}, minmax(0, 1fr))`,
              "grid-template-rows": `repeat(${Math.max(1, strip().slotCount)}, ${cal().rowPx()}px)`,
            }}
          >
            <Index each={days()}>
              {(day, col) => (
                <div
                  data-cal-cell={calendarDayKey(day())}
                  onPointerDown={(e) => startSelect(e, "day")}
                  class={cn(
                    "zen-border-s zen-border-zen-border",
                    nonWorkingDays().includes(day().getDay()) && "zen-bg-zen-muted",
                    dayPreviewCovers(day()) && "zen-bg-zen-primary-soft",
                    cal().selectable() && "zen-cursor-cell",
                  )}
                  style={{ "grid-column": `${col + 1}`, "grid-row": "1 / -1" }}
                />
              )}
            </Index>
            {/* Index, not For, here and for every list of events: the layout
                is rebuilt whenever `events` changes, and For would re-mount
                every item, dropping focus (a ticked task) and orphaning a drag
                in progress. Index keeps the elements and updates them. */}
            <Index each={strip().segments}>
              {(segment) => (
                <CalendarEventItem
                  cal={cal()}
                  event={spanning()[segment().index]}
                  variant="bar"
                  surface="day"
                  resizable={Boolean(spanning()[segment().index].allDay) && !segment().continuesAfter}
                  continuesBefore={segment().continuesBefore}
                  continuesAfter={segment().continuesAfter}
                  class="zen-mx-0.5"
                  style={{
                    "grid-column": `${segment().startCol + 1} / ${segment().endCol + 1}`,
                    "grid-row": `${segment().slot + 1}`,
                  }}
                />
              )}
            </Index>
          </div>
        </div>

        <div
          ref={scroller}
          data-cal-scroller=""
          class="zen-relative zen-overflow-y-auto zen-[scrollbar-gutter:stable]"
          style={{ height: `${cal().props.height ?? 576}px` }}
        >
          <div
            role="group"
            aria-label={cal().loc.t("eventCalendar.timeGrid")}
            class="zen-relative zen-grid"
            style={{ "grid-template-columns": template(), height: `${24 * cal().hourPx()}px` }}
          >
            <div aria-hidden="true" class="zen-relative">
              <For each={hours.slice(1)}>
                {(hour) => (
                  <span
                    class="zen-absolute zen-end-2 -zen-translate-y-1/2 zen-[font-size:var(--zen-schedule-label-font-size)] zen-tabular-nums zen-text-zen-muted-fg"
                    style={{ top: `${hour * cal().hourPx()}px` }}
                  >
                    {formatHourLabel(hour, cal().loc.locale())}
                  </span>
                )}
              </For>
            </div>

            {/* The keyboard cursor sits over the columns as one element that
                moves, rather than one per column, so moving between days does
                not re-mount it and drop focus. */}
            <Show when={cal().selectable()}>
              <div class="zen-pointer-events-none zen-absolute zen-inset-y-0 zen-z-20" style={{ "inset-inline-start": `${GUTTER_PX}px`, "inset-inline-end": "0" }}>
                <button
                  ref={cursorEl}
                  type="button"
                  data-cal-cursor=""
                  aria-label={cursorLabel()}
                  aria-describedby={`${cal().hintId}-slot`}
                  onKeyDown={onCursorKey}
                  onClick={() => {
                    const slot = cursorSlot();
                    cal().selectSlot({ start: slot.start, end: slot.end, allDay: false });
                  }}
                  class="zen-absolute zen-rounded-zen-sm zen-opacity-0 focus-visible:zen-opacity-100 focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-bg-zen-primary-soft"
                  style={{
                    "inset-inline-start": `${(cursor().col / days().length) * 100}%`,
                    width: `${100 / days().length}%`,
                    top: `${(cursor().from / MINUTES) * 100}%`,
                    height: `${((cursor().to - cursor().from) / MINUTES) * 100}%`,
                  }}
                />
              </div>
            </Show>

            <Index each={columns()}>
              {(column) => (
                <div
                  data-cal-col={calendarDayKey(column().day)}
                  onPointerDown={(e) => startSelect(e, "time")}
                  class={cn(
                    "zen-relative zen-border-s zen-border-zen-border",
                    nonWorkingDays().includes(column().day.getDay()) && "zen-bg-zen-muted",
                    cal().selectable() && "zen-cursor-cell zen-select-none",
                    cal().props.dayClassName?.(column().day),
                  )}
                >
                  {/* Outside working hours, then the hour rules over it. */}
                  <div aria-hidden="true" class="zen-pointer-events-none zen-absolute zen-inset-x-0 zen-top-0 zen-bg-zen-muted" style={{ height: `${(working()[0] / 24) * 100}%` }} />
                  <div aria-hidden="true" class="zen-pointer-events-none zen-absolute zen-inset-x-0 zen-bottom-0 zen-bg-zen-muted" style={{ height: `${((24 - working()[1]) / 24) * 100}%` }} />
                  <div
                    aria-hidden="true"
                    class="zen-pointer-events-none zen-absolute zen-inset-0"
                    style={{
                      "background-image": "linear-gradient(to bottom, var(--zen-color-border) 1px, transparent 1px)",
                      "background-size": `100% ${cal().hourPx()}px`,
                    }}
                  />

                  <Index each={column().placements}>
                    {(placement) => {
                      const event = () => timed()[placement().index];
                      const heightPx = () => ((placement().bottom - placement().top) / 60) * cal().hourPx();
                      return (
                        <CalendarEventItem
                          cal={cal()}
                          event={event()}
                          variant="block"
                          surface="time"
                          compact={heightPx() < 40}
                          resizable={!placement().clippedEnd}
                          class={cn(
                            "zen-absolute",
                            placement().clippedStart && "zen-rounded-t-none zen-border-t-0",
                            placement().clippedEnd && "zen-rounded-b-none zen-border-b-0",
                          )}
                          style={{
                            top: `${(placement().top / MINUTES) * 100}%`,
                            height: `${((placement().bottom - placement().top) / MINUTES) * 100}%`,
                            "inset-inline-start": `${(placement().column / placement().columns) * 100}%`,
                            width: `calc(${(placement().span / placement().columns) * 100}% - 3px)`,
                          }}
                        />
                      );
                    }}
                  </Index>

                  <Show when={ghostIn(column().day)}>
                    {(ghost) => (
                      <div
                        aria-hidden="true"
                        data-cal-ghost=""
                        class="zen-pointer-events-none zen-absolute zen-inset-x-0.5 zen-z-10 zen-overflow-hidden zen-rounded-zen-sm zen-border-2 zen-border-dashed zen-border-zen-primary zen-bg-zen-primary-soft zen-px-1.5 zen-py-0.5 zen-text-xs zen-font-medium zen-tabular-nums zen-text-zen-primary-soft-fg"
                        style={{
                          top: `${(ghost().top / MINUTES) * 100}%`,
                          height: `${((ghost().bottom - ghost().top) / MINUTES) * 100}%`,
                        }}
                      >
                        {cal().timeLabel(timePreview()!.span)}
                      </div>
                    )}
                  </Show>

                  <Show when={sameDay(column().day, cal().now())}>
                    <div
                      aria-hidden="true"
                      data-cal-now=""
                      class="zen-pointer-events-none zen-absolute zen-inset-x-0 zen-z-10 zen-h-0.5 zen-bg-zen-error"
                      style={{ top: `${(nowMinutes() / MINUTES) * 100}%` }}
                    >
                      <span class="zen-absolute -zen-start-1 -zen-top-[3px] zen-h-2 zen-w-2 zen-rounded-zen-full zen-bg-zen-error" />
                    </div>
                  </Show>
                </div>
              )}
            </Index>
          </div>
        </div>
      </div>
    </div>
  );
};
