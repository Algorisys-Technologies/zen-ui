import { calendarFollow, type PendingFollow } from "@algorisys/zen-ui-core/calendar-follow";
import {
  eventCalendarRange,
  eventCalendarTitle,
  formatEventTimeRange,
  shiftEventCalendarAnchor,
  wallMinutes,
  type CalendarProposedSpan,
  type EventCalendarOptions,
  type EventCalendarView,
} from "@algorisys/zen-ui-core/event-calendar";
import { eventHourPx, eventRowPx } from "@algorisys/zen-ui-core/density";
import { cn } from "../../lib/cn";
import { applyProps, Disposer, toNodes, type AnyZenComponent, type ZenComponent } from "../../lib/component";
import { Button } from "../button/button";
import { Icon } from "../icon/icon";
import { useLocale, type MessageKey } from "../locale/locale";
import { agenda } from "./event-calendar-agenda";
import {
  type CalendarContext,
  type CalendarEvent,
  type CalendarMemory,
  type CalendarPreview,
  type CalendarSlot,
  type CalendarViewHandle,
  el,
  type EventCalendarProps,
  type RenderScope,
  sameDay,
} from "./event-calendar-model";
import { month } from "./event-calendar-month";
import { timeGrid } from "./event-calendar-time-grid";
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
 *   const cal = EventCalendar({ events, onEventChange: (c) => { save(c); cal.update({ events: next }); } });
 *   document.body.append(cal.el);
 *
 * Vanilla port of the React reference; same API, same output. It renders and
 * it proposes; it never edits: a drag (or Alt+arrow) calls `onEventChange`
 * with where the event would go, and nothing moves until you call
 * `update({ events })`. The maths and the drag gesture come from
 * @algorisys/zen-ui-core and are shared with every binding.
 *
 * The factory rebuilds its DOM when the data or the view changes, and nothing
 * else: a drag in progress, the slot cursor and the month's focused day update
 * the elements in place, so they keep focus and do not cost a rebuild per
 * frame. What must survive a rebuild (scroll position, cursor, focused day, an
 * open "+N more" panel, focus on the control the user was using) is carried
 * across it.
 */

const VIEW_LABEL: Record<EventCalendarView, MessageKey> = {
  month: "eventCalendar.views.month",
  week: "eventCalendar.views.week",
  workWeek: "eventCalendar.views.workWeek",
  day: "eventCalendar.views.day",
  agenda: "eventCalendar.views.agenda",
};

const DEFAULT_VIEWS: EventCalendarView[] = ["month", "week", "day", "agenda"];

let uid = 0;

export function EventCalendar(props: EventCalendarProps): ZenComponent<EventCalendarProps> {
  let current: EventCalendarProps = { ...props };
  const loc = useLocale();
  const disposer = new Disposer();
  const hintId = `zen-event-calendar-${++uid}`;
  const views = () => (current.views?.length ? current.views : DEFAULT_VIEWS);

  /* Week unless the caller left week out of `views`, in which case the first
     view they did offer: opening on a view the switcher cannot show leaves no
     button pressed and no way back to it. */
  let innerView: EventCalendarView = props.defaultView ?? (views().includes("week") ? "week" : views()[0]);
  let innerDate: Date = props.defaultDate ?? new Date();
  let preview: CalendarPreview | null = null;
  const memory: CalendarMemory = {};
  /** Focus to restore after the next rebuild: the control the user was on. */
  let pendingFocus: { id: string; part: "main" | "checkbox"; until: number } | null = null;

  const root = el("div");
  root.setAttribute("role", "region");
  root.setAttribute("data-cal-owner", hintId);
  const toolbarHost = el("div");
  const bodyHost = el("div");
  const hint = el("span", "zen-sr-only", loc.t("eventCalendar.editHint"));
  hint.id = hintId;
  const slotHint = el("span", "zen-sr-only", loc.t("eventCalendar.slotHint"));
  slotHint.id = `${hintId}-slot`;
  // Kept across rebuilds, so an announcement is not dropped with the DOM it described.
  const live = el("div", "zen-sr-only");
  live.setAttribute("aria-live", "polite");
  live.setAttribute("aria-atomic", "true");
  root.append(toolbarHost, bodyHost, hint, slotHint, live);

  let owned: AnyZenComponent[] = [];
  let cleanups: Array<() => void> = [];
  let viewHandle: CalendarViewHandle | null = null;
  let removeProps: (() => void) | undefined;

  const scope: RenderScope = {
    keep(component) {
      owned.push(component);
      return component;
    },
    on(node, type, listener) {
      node.addEventListener(type, listener as EventListener);
      cleanups.push(() => node.removeEventListener(type, listener as EventListener));
    },
    onRelease(cleanup) {
      cleanups.push(cleanup);
    },
  };
  const release = () => {
    for (const comp of owned) comp.destroy();
    owned = [];
    for (const off of cleanups) off();
    cleanups = [];
  };

  const viewOf = () => current.view ?? innerView;
  const dateOf = () => current.date ?? innerDate;
  const nowOf = () => current.now ?? clock;
  const optionsOf = (): EventCalendarOptions => ({
    weekStartsOn: current.weekStartsOn,
    nonWorkingDays: current.nonWorkingDays,
    agendaDays: current.agendaDays,
    locale: loc.locale,
  });

  /* A keyboard move proposed and not yet seen applied (see `propose`; core's
     calendarFollow decides in update()). Any navigation by the user cancels
     it, so an old move never pulls the view away later; the follow itself uses
     moveTo, which leaves it alone. */
  let pending: PendingFollow | null = null;
  const setView = (next: EventCalendarView) => {
    pending = null;
    if (current.view === undefined) innerView = next;
    current.onViewChange?.(next);
    render();
  };
  const moveTo = (next: Date) => {
    if (current.date === undefined) innerDate = next;
    current.onDateChange?.(next);
  };
  const setDate = (next: Date) => {
    pending = null;
    moveTo(next);
    render();
  };

  const timeLabel = (span: { start: Date; end: Date; allDay?: boolean }) =>
    span.allDay ? loc.t("eventCalendar.allDay") : formatEventTimeRange(span.start, span.end, loc.locale);

  const announce = (text: string) => {
    // Cleared first so the same words twice in a row are still announced.
    live.textContent = "";
    requestAnimationFrame(() => {
      live.textContent = text;
    });
  };

  /* Looks in the calendar AND in the "+N more" panels it owns, which are
     portaled to <body>. */
  const restoreFocus = () => {
    const want = pendingFocus;
    if (!want) return;
    pendingFocus = null;
    if (Date.now() > want.until) return;
    const part = want.part === "main" ? "[data-cal-event-main]" : '[role="checkbox"]';
    const selector = `[data-cal-owner="${hintId}"] [data-cal-event="${CSS.escape(want.id)}"] ${part}`;
    root.ownerDocument.querySelector<HTMLElement>(selector)?.focus({ preventScroll: want.part === "checkbox" });
  };

  /* The real clock, once a minute: the now line moves in place, and only a new
     day rebuilds (today's column changed). Not when the caller pins `now`. */
  let clock = new Date();
  const timer = setInterval(() => {
    if (current.now !== undefined) return;
    const before = clock;
    clock = new Date();
    if (!sameDay(before, clock)) {
      render();
      return;
    }
    for (const line of root.querySelectorAll<HTMLElement>("[data-cal-now]")) {
      line.style.top = `${(wallMinutes(clock) / 1440) * 100}%`;
    }
  }, 60_000);
  disposer.add(() => clearInterval(timer));

  const context = (): CalendarContext => {
    const view = viewOf();
    const anchor = dateOf();
    const options = optionsOf();
    return {
      memory,
      props: current,
      loc,
      scope,
      view,
      anchor,
      now: nowOf(),
      options,
      hourPx: Math.max(24, eventHourPx(current.density, current.hourHeight)),
      rowPx: eventRowPx(current.density),
      snap: Math.max(1, current.snapMinutes ?? 15),
      root,
      hintId,
      preview,
      setPreview: (next) => {
        preview = next;
        viewHandle?.applyPreview(next);
      },
      editable: (event: CalendarEvent) =>
        current.onEventChange !== undefined && !event.readOnly && (current.canEditEvent?.(event) ?? true),
      selectable: current.onSlotSelect !== undefined,
      canGoToDay: views().includes("day"),
      goToDay: (date: Date) => {
        if (current.date === undefined) innerDate = date;
        current.onDateChange?.(date);
        setView("day");
      },
      setDate,
      openEvent: (event: CalendarEvent) => current.onEventClick?.(event),
      toggleTask: (event: CalendarEvent) => {
        // Set before the callback: a caller that calls update() at once rebuilds inside it.
        pendingFocus = { id: event.id, part: "checkbox", until: Date.now() + 1000 };
        current.onTaskToggle?.(event, !event.done);
      },
      selectSlot: (slot: CalendarSlot) => {
        current.onSlotSelect?.(slot);
        announce(loc.t("eventCalendar.newEvent", { time: timeLabel(slot) }));
      },
      propose: (event: CalendarEvent, span: CalendarProposedSpan, kind: "move" | "resize", fromKeyboard: boolean) => {
        if (fromKeyboard) pendingFocus = { id: event.id, part: "main", until: Date.now() + 1000 };
        /* A keyboard move past the edge of the view should take the view with
           it, or the event vanishes and focus with it. But only once the
           caller has APPLIED it: following the proposal at once left a refused
           move (a cancelled confirm) showing a week the event never went to.
           Decided by core's calendarFollow when update({ events }) arrives.
           Recorded BEFORE the callback: a caller that applies synchronously
           calls update() inside it. Same as Solid and React. */
        pending = fromKeyboard ? { id: event.id, from: event.start.getTime() } : null;
        current.onEventChange?.({
          event,
          start: span.start,
          end: span.end,
          allDay: span.allDay,
          kind,
          source: fromKeyboard ? "keyboard" : "pointer",
        });
        announce(loc.t("eventCalendar.proposed", { title: event.title, time: timeLabel(span) }));
        if (fromKeyboard) restoreFocus();
      },
      timeLabel,
      announce,
    };
  };

  /**
   * Which control has focus, as a key that names the same control after a
   * rebuild (`data-cal-focus`). The factory rebuilds its DOM whenever the
   * caller passes new events, and without this every Enter on the slot cursor
   * or press of Next would drop a keyboard user's focus on <body>.
   */
  const focusedKey = (): string | null => {
    const active = root.ownerDocument.activeElement as HTMLElement | null;
    if (!active || !active.closest(`[data-cal-owner="${hintId}"]`)) return null;
    return active.closest<HTMLElement>("[data-cal-focus]")?.getAttribute("data-cal-focus") ?? null;
  };
  const refocusKey = (key: string | null) => {
    if (!key) return;
    const active = root.ownerDocument.activeElement;
    if (active && active !== root.ownerDocument.body && root.contains(active)) return;
    root.ownerDocument
      .querySelector<HTMLElement>(`[data-cal-owner="${hintId}"] [data-cal-focus="${CSS.escape(key)}"]`)
      ?.focus({ preventScroll: true });
  };
  const tag = <T extends AnyZenComponent>(component: T, key: string): T => {
    (component.el as HTMLElement).setAttribute("data-cal-focus", key);
    return component;
  };

  function toolbar(cal: CalendarContext): HTMLElement {
    const bar = el("div", "zen-flex zen-flex-wrap zen-items-center zen-gap-2");
    const prev = scope.keep(
      Button({
        variant: "outline",
        size: "sm",
        "aria-label": loc.t("eventCalendar.previous"),
        children: scope.keep(Icon({ name: "chevron-left", size: 14, class: "rtl:zen-rotate-180" })),
        onClick: () => setDate(shiftEventCalendarAnchor(cal.view, cal.anchor, -1, cal.options)),
      }),
    );
    const today = scope.keep(
      Button({ variant: "outline", size: "sm", children: loc.t("eventCalendar.today"), onClick: () => setDate(cal.now) }),
    );
    const next = scope.keep(
      Button({
        variant: "outline",
        size: "sm",
        "aria-label": loc.t("eventCalendar.next"),
        children: scope.keep(Icon({ name: "chevron-right", size: 14, class: "rtl:zen-rotate-180" })),
        onClick: () => setDate(shiftEventCalendarAnchor(cal.view, cal.anchor, 1, cal.options)),
      }),
    );
    // Announced, so a screen reader hears where Previous / Next landed. Not a
    // heading: the page decides its own heading levels.
    const title = el("span", "zen-mx-1 zen-text-base zen-font-semibold zen-text-zen-foreground", eventCalendarTitle(cal.view, cal.anchor, cal.options));
    title.setAttribute("aria-live", "polite");

    const end = el("div", "zen-ms-auto zen-flex zen-flex-wrap zen-items-center zen-gap-2");
    end.append(...toNodes(current.toolbarActions));
    if (views().length > 1) {
      const switcher = el("div", "zen-flex zen-gap-1");
      switcher.setAttribute("role", "group");
      switcher.setAttribute("aria-label", loc.t("eventCalendar.view"));
      for (const v of views()) {
        const button = scope.keep(
          Button({
            variant: cal.view === v ? "solid" : "outline",
            size: "sm",
            "aria-pressed": String(cal.view === v),
            children: loc.t(VIEW_LABEL[v]),
            onClick: () => setView(v),
          }),
        );
        switcher.append(tag(button, `view:${v}`).el);
      }
      end.append(switcher);
    }
    tag(prev, "tool:prev");
    tag(today, "tool:today");
    tag(next, "tool:next");
    bar.append(prev.el, today.el, next.el, title, end);
    return bar;
  }

  function render(): void {
    const keep = focusedKey();
    release();
    const cal = context();

    const {
      events: _e,
      defaultView: _dv,
      view: _v,
      onViewChange: _ovc,
      views: _vs,
      defaultDate: _dd,
      date: _d,
      onDateChange: _odc,
      now: _n,
      weekStartsOn: _ws,
      nonWorkingDays: _nwd,
      workingHours: _wh,
      agendaDays: _ad,
      scrollToHour: _sth,
      hourHeight: _hh,
      density: _den,
      height: _h,
      snapMinutes: _sm,
      newEventMinutes: _nem,
      maxEventsPerDay: _med,
      onEventClick: _oec,
      onSlotSelect: _oss,
      onEventChange: _oech,
      canEditEvent: _cee,
      onTaskToggle: _ott,
      renderEvent: _re,
      eventClassName: _ecn,
      dayClassName: _dcn,
      headerClassName: _hcn,
      toolbarActions: _ta,
      hideToolbar: _ht,
      emptyMessage: _em,
      class: className,
      children: _children,
      ...rest
    } = current;
    root.className = cn("zen-flex zen-w-full zen-flex-col zen-gap-3", className);
    root.setAttribute("aria-label", loc.t("eventCalendar.calendar"));

    toolbarHost.replaceChildren(...(current.hideToolbar ? [] : [toolbar(cal)]));
    toolbarHost.style.display = current.hideToolbar ? "none" : "";
    viewHandle = cal.view === "month" ? month(cal) : cal.view === "agenda" ? agenda(cal) : timeGrid(cal);
    bodyHost.replaceChildren(viewHandle.el);
    viewHandle.mounted?.();
    if (preview) viewHandle.applyPreview(preview);

    // Keyboard paging in the month moved to a day on another page: focus it there.
    if (cal.view === "month" && memory.focusDayAfterRender && memory.focusedDay) {
      memory.focusDayAfterRender = false;
      const d = memory.focusedDay;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      root.querySelector<HTMLElement>(`[data-cal-cell="${key}"] [data-cal-daynum]`)?.focus();
    }
    refocusKey(keep);
    restoreFocus();

    removeProps?.();
    removeProps = applyProps(root, rest as Record<string, unknown>);
  }

  render();
  disposer.add(() => removeProps?.());
  disposer.add(release);

  return {
    el: root,
    update(next) {
      current = { ...current, ...next };
      if (pending && next.events) {
        const view = viewOf();
        // The agenda is a list from a date, not a range to leave: it never follows.
        const decision =
          view === "agenda"
            ? { done: true, date: null }
            : calendarFollow(pending, next.events, eventCalendarRange(view, dateOf(), optionsOf()));
        if (decision.done) {
          pending = null;
          if (decision.date) moveTo(decision.date);
        }
      }
      // render() puts focus back on the moved event (pendingFocus), in view or not.
      render();
    },
    destroy() {
      disposer.dispose();
      root.remove();
    },
  };
}
