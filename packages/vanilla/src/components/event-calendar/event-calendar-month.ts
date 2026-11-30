import {
  agendaGroups,
  calendarDayDiff,
  eventCalendarRange,
  eventDayRange,
  isSpanning,
  monthGrid,
  sameTimeDaysLater,
  segmentSpanning,
  weekdayLabels,
} from "@algorisys/zen-ui-core/event-calendar";
import { calendarDayKey, startCalendarGesture } from "@algorisys/zen-ui-core/event-calendar-gesture";
import { cn } from "../../lib/cn";
import { Popover } from "../popover/popover";
import { dayList } from "./event-calendar-agenda";
import { eventItem } from "./event-calendar-item";
import { type CalendarContext, type CalendarViewHandle, el, isRtl, markMoving, relight } from "./event-calendar-model";

/** Height of the row holding the day number, above the event rows. */
const DATE_ROW_PX = 28;

/**
 * The month page: six weeks of seven days, events as rows inside the cells.
 * Every cell has `maxEventsPerDay` rows, so every week is the same height. A
 * day with more shows "+N more", which opens that day's list. The day numbers
 * are one tab stop with arrow keys between them; events are their own.
 */
export function month(cal: CalendarContext): CalendarViewHandle {
  const { loc, props, scope, memory } = cal;
  const events = props.events ?? [];
  const maxSlots = Math.max(1, props.maxEventsPerDay ?? 3);
  const grid = monthGrid(cal.anchor, { ...cal.options, now: cal.now });
  const weekdays = weekdayLabels(cal.options.weekStartsOn ?? 1, loc.locale, "short");
  const rowHeight = DATE_ROW_PX + maxSlots * (cal.rowPx + 2) + 4;
  const longDate = (d: Date) => new Intl.DateTimeFormat(loc.locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d);
  const page = eventCalendarRange("month", cal.anchor, cal.options);
  const inPage = (d: Date) => d >= page.start && d < page.end;

  // The focused day follows the anchor into a new month, at the same date.
  let focused = memory.focusedDay;
  if (!focused || focused.getMonth() !== cal.anchor.getMonth() || focused.getFullYear() !== cal.anchor.getFullYear()) {
    const base = focused ?? cal.anchor;
    const last = new Date(cal.anchor.getFullYear(), cal.anchor.getMonth() + 1, 0).getDate();
    focused = new Date(cal.anchor.getFullYear(), cal.anchor.getMonth(), Math.min(base.getDate(), last));
  }
  memory.focusedDay = focused;

  const dayAction = cal.canGoToDay ? "day" : cal.selectable ? "select" : null;
  const activate = (d: Date) => {
    if (dayAction === "day") cal.goToDay(d);
    else if (dayAction === "select") cal.selectSlot({ start: d, end: sameTimeDaysLater(d, 1), allDay: true });
  };

  const box = el("div", "zen-overflow-x-auto zen-rounded-zen-md zen-border zen-border-zen-border");
  const inner = el("div", "zen-min-w-[560px]");
  box.append(inner);

  const head = el("div", cn("zen-grid zen-grid-cols-7 zen-border-b zen-border-zen-border zen-bg-zen-muted", props.headerClassName));
  for (const label of weekdays) head.append(el("div", "zen-px-2 zen-py-1.5 zen-text-center zen-text-xs zen-font-medium zen-text-zen-muted-fg", label));
  inner.append(head);

  const dayButtons = new Map<string, HTMLButtonElement>();
  const focusDay = (d: Date) => {
    memory.focusedDay = d;
    for (const [key, button] of dayButtons) button.tabIndex = key === calendarDayKey(d) ? 0 : -1;
    const button = dayButtons.get(calendarDayKey(d));
    if (button) button.focus();
    // Off this page: the root re-renders on the new month, then focuses it.
    else {
      memory.focusDayAfterRender = true;
      cal.setDate(d);
    }
  };

  const onDayKey = (e: KeyboardEvent, d: Date, button: HTMLElement) => {
    const rtl = isRtl(button);
    const weekStart = cal.options.weekStartsOn ?? 1;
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
    if (next.getMonth() !== cal.anchor.getMonth() || !inPage(next)) {
      memory.focusedDay = next;
      memory.focusDayAfterRender = true;
      cal.setDate(next);
      return;
    }
    focusDay(next);
  };

  const startSelect = (e: PointerEvent, target: HTMLElement) => {
    if (!cal.selectable) return;
    const hit = e.target as Element;
    if (hit.closest("[data-cal-event]") || hit.closest("button")) return;
    startCalendarGesture({
      event: e,
      target,
      root: cal.root,
      kind: "select",
      surface: "day",
      snap: cal.snap,
      newEventMinutes: props.newEventMinutes ?? 60,
      onPreview: (span) => cal.setPreview(span ? { kind: "select", surface: "day", span } : null),
      onCommit: (span) => cal.selectSlot(span),
      onClick: (span) => span && cal.selectSlot(span),
    });
  };

  const cells: Array<{ node: HTMLElement; base: string; day: Date }> = [];
  let reopen: { open(): void } | null = null;
  grid.forEach((week, rowIndex) => {
    // The divider is the row's own bottom border, which the last row does not
    // have; it gets that pixel back so all six weeks have the same room.
    const row = el("div", "zen-relative zen-border-b zen-border-zen-border last:zen-border-b-0");
    row.style.height = `${rowHeight + (rowIndex < grid.length - 1 ? 1 : 0)}px`;

    const cellLayer = el("div", "zen-absolute zen-inset-0 zen-grid zen-grid-cols-7");
    for (const cell of week) {
      const base = cn(
        "zen-flex zen-items-start zen-justify-end zen-border-s zen-border-zen-border zen-p-1 first:zen-border-s-0",
        cell.nonWorking && "zen-bg-zen-muted",
        cal.selectable && "zen-cursor-cell",
        props.dayClassName?.(cell.date),
      );
      const cellEl = el("div", base);
      cellEl.setAttribute("data-cal-cell", calendarDayKey(cell.date));
      cellEl.setAttribute("data-cal-month-cell", "");
      scope.on(cellEl, "pointerdown", (e) => startSelect(e, cellEl));
      const number = cn(
        "zen-flex zen-h-6 zen-min-w-6 zen-items-center zen-justify-center zen-rounded-zen-full zen-px-1 zen-text-xs zen-font-medium",
        cell.today ? "zen-bg-zen-primary zen-text-zen-primary-fg" : cell.inMonth ? "zen-text-zen-foreground" : "zen-text-zen-muted-fg",
      );
      if (dayAction) {
        const button = el(
          "button",
          cn(number, "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring", !cell.today && "hover:zen-bg-zen-muted"),
          String(cell.date.getDate()),
        );
        button.type = "button";
        button.setAttribute("data-cal-daynum", "");
        button.setAttribute("data-cal-focus", `day:${calendarDayKey(cell.date)}`);
        button.tabIndex = calendarDayDiff(cell.date, focused) === 0 ? 0 : -1;
        button.setAttribute(
          "aria-label",
          dayAction === "day"
            ? loc.t("eventCalendar.goToDay", { date: longDate(cell.date) })
            : loc.t("eventCalendar.newEvent", { time: longDate(cell.date) }),
        );
        if (cell.today) button.setAttribute("aria-current", "date");
        scope.on(button, "click", () => {
          memory.focusedDay = cell.date;
          activate(cell.date);
        });
        scope.on(button, "keydown", (e) => onDayKey(e, cell.date, button));
        dayButtons.set(calendarDayKey(cell.date), button);
        cellEl.append(button);
      } else {
        cellEl.append(el("span", number, String(cell.date.getDate())));
      }
      cells.push({ node: cellEl, base, day: cell.date });
      cellLayer.append(cellEl);
    }
    row.append(cellLayer);

    /* Events over the cells. The layer lets pointer events through to the
       cells (so empty space still selects a day); the events take them back. */
    const layout = segmentSpanning(events, week.map((c) => c.date), { maxSlots });
    const eventLayer = el("div", "zen-pointer-events-none zen-absolute zen-inset-0 zen-grid zen-grid-cols-7 zen-gap-y-0.5 zen-px-px");
    eventLayer.style.gridTemplateRows = `${DATE_ROW_PX}px repeat(${maxSlots}, ${cal.rowPx}px)`; // i18n-ignore (CSS grid value)
    for (const segment of layout.segments) {
      if (!segment.visible) continue;
      const event = events[segment.index];
      // A timed event that crosses midnight covers two cells: a bar, like any multi-day event.
      const bar = isSpanning(event) || segment.endCol - segment.startCol > 1 || segment.continuesBefore || segment.continuesAfter;
      const item = eventItem(cal, event, {
        variant: bar ? "bar" : "chip",
        surface: "day",
        weekRows: true,
        resizable: Boolean(event.allDay) && !segment.continuesAfter,
        continuesBefore: segment.continuesBefore,
        continuesAfter: segment.continuesAfter,
        class: "zen-pointer-events-auto zen-mx-0.5",
      });
      item.style.gridColumn = `${segment.startCol + 1} / ${segment.endCol + 1}`;
      item.style.gridRow = `${segment.slot + 2}`;
      eventLayer.append(item);
    }
    layout.hidden.forEach((count, i) => {
      if (count <= 0) return;
      const date = week[i].date;
      const key = calendarDayKey(date);
      const trigger = el(
        "button",
        "zen-w-full zen-truncate zen-rounded-zen-sm zen-px-1.5 zen-text-start zen-text-xs zen-font-medium zen-text-zen-muted-fg hover:zen-bg-zen-muted hover:zen-text-zen-foreground focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
        loc.t("eventCalendar.more", { count }),
      );
      trigger.type = "button";
      trigger.setAttribute("data-cal-more", "");
      trigger.setAttribute("data-cal-focus", `more:${key}`);
      trigger.setAttribute("aria-label", loc.t("eventCalendar.moreLabel", { count, date: longDate(date) }));
      const panel = el("div");
      // Marks the portaled panel as this calendar's, so focus can be restored into it.
      panel.setAttribute("data-cal-owner", cal.hintId);
      panel.setAttribute("aria-label", loc.t("eventCalendar.eventsOn", { date: longDate(date) }));
      panel.append(
        el("p", "zen-m-0 zen-mb-1 zen-px-1.5 zen-text-sm zen-font-semibold zen-text-zen-foreground", longDate(date)),
        dayList(cal, events, agendaGroups(events, { start: date, end: sameTimeDaysLater(date, 1) })[0]?.items ?? []),
      );
      /* Reopened after a re-render (see mounted): ticking a task in the panel
         passes new events back, and a panel that closed under the user's hand
         would lose their place. */
      const pop = scope.keep(
        Popover({
          trigger,
          children: panel,
          class: "zen-w-80 zen-p-2",
          onOpenChange: (open) => {
            if (open) memory.openMore = key;
            else if (memory.openMore === key) memory.openMore = undefined;
          },
        }),
      );
      if (memory.openMore === key) reopen = pop;
      pop.el.classList.add("zen-pointer-events-auto", "zen-mx-0.5", "zen-min-w-0");
      pop.el.style.gridColumn = `${i + 1}`;
      pop.el.style.gridRow = `${maxSlots + 1}`;
      eventLayer.append(pop.el);
    });
    row.append(eventLayer);
    inner.append(row);
  });

  return {
    el: box,
    /* Reopened once the page is in the document, where the panel can measure
       its trigger: opening it while detached places it at the corner. */
    mounted() {
      reopen?.open();
    },
    applyPreview(preview) {
      markMoving(cal.root, preview?.eventId);
      relight(cells, preview && preview.surface === "day" ? eventDayRange(preview.span) : null);
    },
  };
}
