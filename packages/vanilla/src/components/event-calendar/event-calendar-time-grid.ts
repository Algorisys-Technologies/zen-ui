import {
  eventCalendarDays,
  eventDayRange,
  formatHourLabel,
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
import { eventItem } from "./event-calendar-item";
import {
  type CalendarContext,
  type CalendarPreview,
  type CalendarViewHandle,
  el,
  isRtl,
  markMoving,
  relight,
  sameDay,
} from "./event-calendar-model";

const GUTTER_PX = 56;
const MIN_COLUMN_PX = 88;
const MINUTES = 1440;

const pct = (minutes: number) => `${(minutes / MINUTES) * 100}%`;

/**
 * Week, work week and day: an all-day strip over a scrolling grid of hours.
 * Positions inside a column are wall-clock minutes (see core), so one hour
 * gutter serves every column, clock-change days included.
 */
export function timeGrid(cal: CalendarContext): CalendarViewHandle {
  const { loc, props, scope, memory } = cal;
  const days = eventCalendarDays(cal.view as "week" | "workWeek" | "day", cal.anchor, cal.options);
  const events = props.events ?? [];
  const timed = events.filter((e) => !isSpanning(e));
  const spanning = events.filter((e) => isSpanning(e));
  const strip = segmentSpanning(spanning, days);
  // A block is at least 20px tall, so a 5-minute event still has a target.
  const minMinutes = Math.ceil((20 / cal.hourPx) * 60);
  const template = `${GUTTER_PX}px repeat(${days.length}, minmax(0, 1fr))`; // i18n-ignore (CSS grid value)
  const weekday = weekdayLabels(0, loc.locale, "short");
  const working = props.workingHours ?? [9, 18];
  const nonWorkingDays = cal.options.nonWorkingDays ?? [0, 6];
  const scrollToHour = props.scrollToHour ?? 8;
  const newEventMinutes = props.newEventMinutes ?? 60;
  const longDay = (d: Date) => new Intl.DateTimeFormat(loc.locale, { weekday: "long", day: "numeric", month: "long" }).format(d);

  const outer = el("div", "zen-overflow-x-auto zen-rounded-zen-md zen-border zen-border-zen-border");
  const inner = el("div");
  inner.style.minWidth = `${GUTTER_PX + days.length * MIN_COLUMN_PX}px`;
  outer.append(inner);

  // Header and all-day strip reserve the scrollbar's width the way the
  // scroller below does, so the columns line up either way.
  const header = el("div", cn("zen-grid zen-overflow-y-hidden zen-border-b zen-border-zen-border zen-bg-zen-muted zen-[scrollbar-gutter:stable]", props.headerClassName));
  header.style.gridTemplateColumns = template;
  header.append(el("div"));
  for (const day of days) {
    const today = sameDay(day, cal.now);
    const cellEl = el("div", cn("zen-flex zen-flex-col zen-items-center zen-gap-0.5 zen-border-s zen-border-zen-border zen-py-1.5", props.dayClassName?.(day)));
    cellEl.append(el("span", "zen-text-xs zen-text-zen-muted-fg", weekday[day.getDay()]));
    const number = cn(
      "zen-flex zen-h-7 zen-min-w-7 zen-items-center zen-justify-center zen-rounded-zen-full zen-px-1 zen-text-sm zen-font-semibold",
      today ? "zen-bg-zen-primary zen-text-zen-primary-fg" : "zen-text-zen-foreground",
    );
    if (cal.canGoToDay && cal.view !== "day") {
      const button = el(
        "button",
        cn(number, "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring", !today && "hover:zen-bg-zen-background"),
        String(day.getDate()),
      );
      button.type = "button";
      button.setAttribute("aria-label", loc.t("eventCalendar.goToDay", { date: longDay(day) }));
      button.setAttribute("data-cal-focus", `head:${calendarDayKey(day)}`);
      if (today) button.setAttribute("aria-current", "date");
      scope.on(button, "click", () => cal.goToDay(day));
      cellEl.append(button);
    } else {
      cellEl.append(el("span", number, String(day.getDate())));
    }
    header.append(cellEl);
  }
  inner.append(header);

  const startSelect = (e: PointerEvent, surface: "time" | "day", target: HTMLElement) => {
    if (!cal.selectable) return;
    if ((e.target as Element).closest("[data-cal-event]")) return;
    startCalendarGesture({
      event: e,
      target,
      root: cal.root,
      kind: "select",
      surface,
      snap: cal.snap,
      newEventMinutes,
      scroller,
      onPreview: (span) => cal.setPreview(span ? { kind: "select", surface, span } : null),
      onCommit: (span) => cal.selectSlot(span),
      onClick: (span) => span && cal.selectSlot(span),
    });
  };

  // ---- all-day strip ----------------------------------------------------
  const allDay = el("div", "zen-grid zen-overflow-y-hidden zen-border-b zen-border-zen-border zen-[scrollbar-gutter:stable]");
  allDay.setAttribute("role", "group");
  allDay.setAttribute("aria-label", loc.t("eventCalendar.allDayEvents"));
  allDay.style.gridTemplateColumns = template;
  allDay.append(el("div", "zen-flex zen-items-center zen-justify-end zen-pe-2 zen-[font-size:var(--zen-schedule-label-font-size)] zen-text-zen-muted-fg", loc.t("eventCalendar.allDay")));
  const stripGrid = el("div", "zen-relative zen-grid zen-gap-y-0.5 zen-py-0.5");
  stripGrid.style.gridColumn = `2 / span ${days.length}`; // i18n-ignore (CSS grid value)
  stripGrid.style.gridTemplateColumns = `repeat(${days.length}, minmax(0, 1fr))`;
  stripGrid.style.gridTemplateRows = `repeat(${Math.max(1, strip.slotCount)}, ${cal.rowPx}px)`;
  const stripCells: Array<{ node: HTMLElement; base: string; day: Date }> = [];
  days.forEach((day, i) => {
    const base = cn("zen-border-s zen-border-zen-border", nonWorkingDays.includes(day.getDay()) && "zen-bg-zen-muted", cal.selectable && "zen-cursor-cell");
    const cellEl = el("div", base);
    cellEl.setAttribute("data-cal-cell", calendarDayKey(day));
    cellEl.style.gridColumn = `${i + 1}`;
    cellEl.style.gridRow = "1 / -1";
    scope.on(cellEl, "pointerdown", (e) => startSelect(e, "day", cellEl));
    stripCells.push({ node: cellEl, base, day });
    stripGrid.append(cellEl);
  });
  for (const segment of strip.segments) {
    const event = spanning[segment.index];
    const item = eventItem(cal, event, {
      variant: "bar",
      surface: "day",
      resizable: Boolean(event.allDay) && !segment.continuesAfter,
      continuesBefore: segment.continuesBefore,
      continuesAfter: segment.continuesAfter,
      class: "zen-mx-0.5",
    });
    item.style.gridColumn = `${segment.startCol + 1} / ${segment.endCol + 1}`;
    item.style.gridRow = `${segment.slot + 1}`;
    stripGrid.append(item);
  }
  allDay.append(stripGrid);
  inner.append(allDay);

  // ---- the scrolling hours ----------------------------------------------
  const scroller = el("div", "zen-relative zen-overflow-y-auto zen-[scrollbar-gutter:stable]");
  scroller.setAttribute("data-cal-scroller", "");
  scroller.style.height = `${props.height ?? 576}px`;
  const body = el("div", "zen-relative zen-grid");
  body.setAttribute("role", "group");
  body.setAttribute("aria-label", loc.t("eventCalendar.timeGrid"));
  body.style.gridTemplateColumns = template;
  body.style.height = `${24 * cal.hourPx}px`;

  const gutter = el("div", "zen-relative");
  gutter.setAttribute("aria-hidden", "true");
  for (let hour = 1; hour < 24; hour++) {
    const label = el("span", "zen-absolute zen-end-2 -zen-translate-y-1/2 zen-[font-size:var(--zen-schedule-label-font-size)] zen-tabular-nums zen-text-zen-muted-fg", formatHourLabel(hour, loc.locale));
    label.style.top = `${hour * cal.hourPx}px`;
    gutter.append(label);
  }
  body.append(gutter);

  /* The keyboard's way into empty time: one tab stop that walks the grid,
     updated in place so it keeps focus. It exists only when selecting a slot
     does something. */
  let cursorEl: HTMLButtonElement | null = null;
  const initialCursor = (): SlotCursor => {
    const todayCol = days.findIndex((d) => sameDay(d, cal.now));
    const from = Math.min(MINUTES - cal.snap, scrollToHour * 60);
    return { col: Math.max(0, todayCol), from, to: Math.min(MINUTES, from + newEventMinutes) };
  };
  const cursor = () => {
    const c = memory.cursor ?? initialCursor();
    return { ...c, col: Math.min(c.col, days.length - 1) };
  };
  const cursorSlot = (c: SlotCursor) => {
    const day = days[c.col];
    return { day, start: minutesToDate(day, c.from), end: minutesToDate(day, c.to) };
  };
  const cursorLabel = (c: SlotCursor) => {
    const slot = cursorSlot(c);
    return loc.t("eventCalendar.slot", { date: longDay(slot.day), time: cal.timeLabel(slot) });
  };
  const placeCursor = () => {
    if (!cursorEl) return;
    const c = cursor();
    cursorEl.style.insetInlineStart = `${(c.col / days.length) * 100}%`;
    cursorEl.style.width = `${100 / days.length}%`;
    cursorEl.style.top = pct(c.from);
    cursorEl.style.height = pct(c.to - c.from);
    cursorEl.setAttribute("aria-label", cursorLabel(c));
  };
  if (cal.selectable) {
    const layer = el("div", "zen-pointer-events-none zen-absolute zen-inset-y-0 zen-z-20");
    layer.style.insetInlineStart = `${GUTTER_PX}px`;
    layer.style.insetInlineEnd = "0";
    const button = el(
      "button",
      "zen-absolute zen-rounded-zen-sm zen-opacity-0 focus-visible:zen-opacity-100 focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-bg-zen-primary-soft",
    );
    button.type = "button";
    button.setAttribute("data-cal-cursor", "");
    button.setAttribute("data-cal-focus", "cursor");
    button.setAttribute("aria-describedby", `${cal.hintId}-slot`);
    scope.on(button, "click", () => {
      const slot = cursorSlot(cursor());
      cal.selectSlot({ start: slot.start, end: slot.end, allDay: false });
    });
    scope.on(button, "keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        const slot = cursorSlot(cursor());
        cal.selectSlot(
          e.shiftKey
            ? { start: slot.day, end: sameTimeDaysLater(slot.day, 1), allDay: true }
            : { start: slot.start, end: slot.end, allDay: false },
        );
        return;
      }
      if (!e.key.startsWith("Arrow")) return; // i18n-ignore (a key name)
      e.preventDefault();
      memory.cursor = moveSlotCursor(cursor(), e.key, { shift: e.shiftKey, rtl: isRtl(button), snap: cal.snap, columns: days.length });
      placeCursor();
      cal.announce(cursorLabel(cursor()));
      requestAnimationFrame(() => button.scrollIntoView({ block: "nearest", inline: "nearest" }));
    });
    cursorEl = button;
    placeCursor();
    layer.append(button);
    body.append(layer);
  }

  const columnEls: Array<{ node: HTMLElement; day: Date }> = [];
  for (const day of days) {
    const column = el(
      "div",
      cn(
        "zen-relative zen-border-s zen-border-zen-border",
        nonWorkingDays.includes(day.getDay()) && "zen-bg-zen-muted",
        cal.selectable && "zen-cursor-cell zen-select-none",
        props.dayClassName?.(day),
      ),
    );
    column.setAttribute("data-cal-col", calendarDayKey(day));
    scope.on(column, "pointerdown", (e) => startSelect(e, "time", column));

    // Outside working hours, then the hour rules over it.
    const early = el("div", "zen-pointer-events-none zen-absolute zen-inset-x-0 zen-top-0 zen-bg-zen-muted");
    early.style.height = `${(working[0] / 24) * 100}%`;
    const late = el("div", "zen-pointer-events-none zen-absolute zen-inset-x-0 zen-bottom-0 zen-bg-zen-muted");
    late.style.height = `${((24 - working[1]) / 24) * 100}%`;
    const rules = el("div", "zen-pointer-events-none zen-absolute zen-inset-0");
    rules.style.backgroundImage = "linear-gradient(to bottom, var(--zen-color-border) 1px, transparent 1px)";
    rules.style.backgroundSize = `100% ${cal.hourPx}px`;
    for (const n of [early, late, rules]) n.setAttribute("aria-hidden", "true");
    column.append(early, late, rules);

    const placements = layoutTimedDay(timed, day, { minMinutes }).sort((a, b) => a.top - b.top || a.column - b.column);
    for (const placement of placements) {
      const event = timed[placement.index];
      const heightPx = ((placement.bottom - placement.top) / 60) * cal.hourPx;
      const item = eventItem(cal, event, {
        variant: "block",
        surface: "time",
        compact: heightPx < 40,
        resizable: !placement.clippedEnd,
        class: cn(
          "zen-absolute",
          placement.clippedStart && "zen-rounded-t-none zen-border-t-0",
          placement.clippedEnd && "zen-rounded-b-none zen-border-b-0",
        ),
      });
      item.style.top = pct(placement.top);
      item.style.height = pct(placement.bottom - placement.top);
      item.style.insetInlineStart = `${(placement.column / placement.columns) * 100}%`;
      item.style.width = `calc(${(placement.span / placement.columns) * 100}% - 3px)`;
      column.append(item);
    }

    if (sameDay(day, cal.now)) {
      const line = el("div", "zen-pointer-events-none zen-absolute zen-inset-x-0 zen-z-10 zen-h-0.5 zen-bg-zen-error");
      line.setAttribute("aria-hidden", "true");
      line.setAttribute("data-cal-now", "");
      line.style.top = pct(wallMinutes(cal.now));
      line.append(el("span", "zen-absolute -zen-start-1 -zen-top-[3px] zen-h-2 zen-w-2 zen-rounded-zen-full zen-bg-zen-error"));
      column.append(line);
    }
    columnEls.push({ node: column, day });
    body.append(column);
  }
  scroller.append(body);
  inner.append(scroller);

  // ---- the preview, drawn in place --------------------------------------
  let ghosts: HTMLElement[] = [];
  const applyPreview = (preview: CalendarPreview | null) => {
    for (const g of ghosts) g.remove();
    ghosts = [];
    markMoving(cal.root, preview?.eventId);
    /* By the surface the drag happens on, not by allDay: a three-day timed
       event dragged along the all-day strip is a day-surface preview. */
    relight(stripCells, preview && preview.surface === "day" ? eventDayRange(preview.span) : null);
    if (!preview || preview.surface !== "time") return;
    for (const { node, day } of columnEls) {
      const ghost = layoutTimedDay([preview.span], day, { minMinutes })[0];
      if (!ghost) continue;
      const g = el(
        "div",
        "zen-pointer-events-none zen-absolute zen-inset-x-0.5 zen-z-10 zen-overflow-hidden zen-rounded-zen-sm zen-border-2 zen-border-dashed zen-border-zen-primary zen-bg-zen-primary-soft zen-px-1.5 zen-py-0.5 zen-text-xs zen-font-medium zen-tabular-nums zen-text-zen-primary-soft-fg",
        cal.timeLabel(preview.span),
      );
      g.setAttribute("aria-hidden", "true");
      g.setAttribute("data-cal-ghost", "");
      g.style.top = pct(ghost.top);
      g.style.height = pct(ghost.bottom - ghost.top);
      node.append(g);
      ghosts.push(g);
    }
  };

  return {
    el: outer,
    applyPreview,
    mounted() {
      /* A re-render for new data keeps the user's scroll position; opening the
         grid or switching views scrolls to the working morning.

         What is remembered is the position we MEANT, not the one read back:
         a factory is usually built before it is in the page, and a detached
         scroller ignores scrollTop and answers 0, which was then saved as the
         user's choice and every later render opened at midnight. So the
         target is applied again as soon as the scroller has a size. */
      const target =
        memory.scrollView === cal.view && memory.scrollTop !== undefined ? memory.scrollTop : Math.max(0, scrollToHour * cal.hourPx);
      memory.scrollView = cal.view;
      memory.scrollTop = target;
      scroller.scrollTop = target;
      if (scroller.clientHeight === 0 && typeof ResizeObserver !== "undefined") {
        const observer = new ResizeObserver(() => {
          if (scroller.clientHeight === 0) return;
          scroller.scrollTop = memory.scrollTop ?? target;
          observer.disconnect();
        });
        observer.observe(scroller);
        scope.onRelease(() => observer.disconnect());
      }
      scope.on(scroller, "scroll", () => {
        if (scroller.clientHeight > 0) memory.scrollTop = scroller.scrollTop;
      });
    },
  };
}
