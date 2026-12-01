import { formatEventTime, keyboardEditSpan } from "@algorisys/zen-ui-core/event-calendar";
import { startCalendarGesture } from "@algorisys/zen-ui-core/event-calendar-gesture";
import { cn } from "../../lib/cn";
import { toNodes } from "../../lib/component";
import { Icon } from "../icon/icon";
import {
  applyCustomColor,
  type CalendarContext,
  type CalendarEvent,
  type CalendarEventVariant,
  DOT_CLASS,
  el,
  isRtl,
  MOVING_CLASS,
  STATE_CLASS,
} from "./event-calendar-model";

export interface EventItemOptions {
  variant: CalendarEventVariant;
  /** Where it can be dragged: "time" in a time grid, "day" in a month or the all-day strip, none in lists. */
  surface?: "time" | "day";
  /** The month, where Up and Down move by a week. */
  weekRows?: boolean;
  /** Not tall enough for a second line. */
  compact?: boolean;
  continuesBefore?: boolean;
  continuesAfter?: boolean;
  /** Offer a resize handle (at the bottom in a time grid, at the inline end of an all-day bar). */
  resizable?: boolean;
  class?: string;
}

/**
 * One event, in any view: its box, the task checkbox beside the event button
 * (never inside it: a control inside a button is not reachable and not
 * announced), the content, and the resize handle.
 */
export function eventItem(cal: CalendarContext, event: CalendarEvent, opts: EventItemOptions): HTMLElement {
  const { loc, scope } = cal;
  const { variant, surface, compact } = opts;
  const state = event.state ?? "default";
  const editable = surface !== undefined && cal.editable(event);
  const isTask = event.kind === "task";
  const timeLabel = cal.timeLabel(event);
  const boxed = variant === "block" || variant === "bar";

  const wrap = el(
    "div",
    cn(
      "zen-group zen-relative zen-flex zen-min-w-0 zen-items-stretch zen-text-xs",
      boxed && "zen-overflow-hidden zen-rounded-zen-sm zen-border",
      boxed && !event.color && STATE_CLASS[state],
      variant === "block" && "zen-shadow-zen-sm",
      variant === "chip" && "zen-rounded-zen-sm hover:zen-bg-zen-muted",
      variant === "row" && "zen-rounded-zen-sm",
      opts.continuesBefore && "zen-rounded-s-none zen-border-s-0",
      opts.continuesAfter && "zen-rounded-e-none zen-border-e-0",
      cal.preview?.eventId === event.id && MOVING_CLASS,
      cal.props.eventClassName?.(event),
      opts.class,
    ),
  );
  wrap.setAttribute("data-cal-event", event.id);
  applyCustomColor(wrap, event.color, variant);

  if (isTask) {
    const box = el(
      "button",
      cn(
        "zen-ms-1 zen-flex zen-h-3.5 zen-w-3.5 zen-shrink-0 zen-items-center zen-justify-center zen-rounded-zen-sm zen-border zen-border-current",
        variant === "block" && !compact ? "zen-mt-1 zen-self-start" : "zen-self-center",
        "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring disabled:zen-cursor-default",
        event.done && "zen-bg-current",
      ),
    );
    box.type = "button";
    box.setAttribute("role", "checkbox");
    box.setAttribute("aria-checked", String(Boolean(event.done)));
    box.setAttribute(
      "aria-label",
      loc.t(event.done ? "eventCalendar.markNotDone" : "eventCalendar.markDone", { title: event.title }),
    );
    box.disabled = !cal.props.onTaskToggle;
    box.setAttribute("data-cal-focus", `event:${event.id}:checkbox`);
    if (event.done) box.append(scope.keep(Icon({ name: "check", size: 10, class: "zen-text-zen-background" })).el);
    scope.on(box, "click", () => cal.toggleTask(event));
    wrap.append(box);
  }

  if (variant === "chip" && !isTask) {
    const dot = el("span", cn("zen-ms-1 zen-h-2 zen-w-2 zen-shrink-0 zen-self-center zen-rounded-zen-full", !event.color && DOT_CLASS[state]));
    dot.setAttribute("aria-hidden", "true");
    if (event.color) dot.style.backgroundColor = event.color;
    wrap.append(dot);
  }

  /* A link when the event has an `href`, so middle-click, Ctrl+click and
     "open in new tab" work: a button with a click handler + navigate loses all
     three. Not draggable natively (the gesture owns the drag), and the click
     that ends a drag is swallowed, so a move does not navigate. Same as React
     and Solid. */
  const main: HTMLElement = el(
    event.href ? "a" : "button",
    cn(
      "zen-flex zen-min-w-0 zen-flex-1 zen-gap-1 zen-overflow-hidden zen-text-start",
      variant === "block" && !compact ? "zen-items-start zen-px-1.5 zen-py-0.5" : "zen-items-center zen-px-1.5",
      "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-inset focus-visible:zen-ring-zen-ring",
      editable ? "zen-cursor-grab active:zen-cursor-grabbing" : "zen-cursor-pointer",
    ),
  );
  if (main instanceof HTMLButtonElement) main.type = "button";
  if (main instanceof HTMLAnchorElement && event.href) {
    main.href = event.href;
    main.draggable = false;
  }
  main.setAttribute("data-cal-event-main", "");
  main.setAttribute("data-cal-focus", `event:${event.id}:main`);
  if (editable) main.setAttribute("aria-describedby", cal.hintId);

  const marks = (): Node[] => {
    const out: Node[] = [];
    if (event.recurring) {
      out.push(scope.keep(Icon({ name: "repeat", size: 11, class: "zen-shrink-0 zen-opacity-80" })).el);
      out.push(el("span", "zen-sr-only", loc.t("eventCalendar.repeats")));
    }
    if (event.reminders?.length) {
      out.push(scope.keep(Icon({ name: "bell", size: 11, class: "zen-shrink-0 zen-opacity-80" })).el);
      out.push(el("span", "zen-sr-only", loc.t("eventCalendar.reminders", { count: event.reminders.length })));
    }
    return out;
  };
  const title = () =>
    el(
      "span",
      cn(
        "zen-truncate zen-font-medium",
        // In a narrow month cell the title keeps a few letters and the time gives way.
        variant === "chip" && "zen-min-w-[3ch]",
        isTask && event.done && "zen-line-through zen-opacity-70",
      ),
      event.title,
    );
  const place = (className: string) => {
    const row = el("span", className);
    row.append(scope.keep(Icon({ name: "map-pin", size: 11, class: "zen-shrink-0" })).el, el("span", "zen-truncate", event.location));
    return row;
  };

  if (cal.props.renderEvent) {
    main.append(...toNodes(cal.props.renderEvent(event, { view: cal.view, variant, timeLabel, compact: Boolean(compact) })));
  } else if (variant === "chip") {
    // The start only: a month cell is too narrow for a range, and the title is
    // what someone scanning a month reads. The range is in the accessible name.
    main.append(el("span", "zen-min-w-0 zen-shrink-[3] zen-truncate zen-tabular-nums zen-text-zen-muted-fg", formatEventTime(event.start, loc.locale)), title(), ...marks());
  } else if (variant === "bar" || variant === "row" || compact) {
    main.append(title());
    if (variant === "block") main.append(el("span", "zen-min-w-0 zen-shrink-[4] zen-truncate zen-tabular-nums zen-opacity-80", timeLabel));
    if (variant === "row" && event.location) main.append(place("zen-flex zen-min-w-0 zen-items-center zen-gap-1 zen-text-zen-muted-fg"));
    main.append(...marks());
  } else {
    const column = el("span", "zen-flex zen-min-w-0 zen-flex-col zen-items-start");
    const head = el("span", "zen-flex zen-w-full zen-min-w-0 zen-items-center zen-gap-1");
    head.append(title(), ...marks());
    column.append(head, el("span", "zen-truncate zen-tabular-nums zen-opacity-80", timeLabel));
    if (event.location) column.append(place("zen-flex zen-w-full zen-min-w-0 zen-items-center zen-gap-1 zen-opacity-80"));
    main.append(column);
  }

  /* What a reader cannot get from the box's position: its time (where the
     visible content does not say it), that it is cut at the view's edge, and
     that a task is done. Listed the locale's way, after a separator the
     translation owns. */
  const sr: string[] = [];
  if (variant !== "block" || cal.props.renderEvent) sr.push(timeLabel);
  if (opts.continuesBefore || opts.continuesAfter) sr.push(loc.t("eventCalendar.continues"));
  if (isTask && event.done) sr.push(loc.t("eventCalendar.done"));
  if (sr.length > 0) {
    const details = new Intl.ListFormat(loc.locale, { type: "unit", style: "short" }).format(sr);
    main.append(el("span", "zen-sr-only", loc.t("eventCalendar.details", { details })));
  }

  scope.on(main, "click", () => cal.openEvent(event));

  const begin = (e: PointerEvent, kind: "move" | "resize", target: HTMLElement) => {
    if (!editable || !surface) return;
    e.stopPropagation();
    startCalendarGesture({
      event: e,
      target,
      root: cal.root,
      kind,
      surface,
      span: event,
      snap: cal.snap,
      newEventMinutes: 0,
      scroller: cal.root.querySelector<HTMLElement>("[data-cal-scroller]"),
      onPreview: (span) => cal.setPreview(span ? { kind, surface, eventId: event.id, span } : null),
      onCommit: (span) => cal.propose(event, span, kind, false),
    });
  };

  if (editable && surface) {
    // A long press is how touch starts a drag: no text selection, no iOS callout.
    main.style.userSelect = "none";
    main.style.setProperty("-webkit-touch-callout", "none");
    scope.on(main, "pointerdown", (e) => begin(e, "move", main));
    scope.on(main, "keydown", (e) => {
      if (!e.altKey) return;
      const span = keyboardEditSpan(event, e.key, {
        shift: e.shiftKey,
        rtl: isRtl(main),
        surface,
        snap: cal.snap,
        weekRows: opts.weekRows,
      });
      if (!span) return;
      e.preventDefault();
      e.stopPropagation();
      cal.propose(event, span, e.shiftKey ? "resize" : "move", true);
    });
  }
  wrap.append(main);

  if (opts.resizable && editable) {
    const handle = el(
      "div",
      cn(
        "zen-absolute zen-opacity-0 group-hover:zen-opacity-100",
        surface === "time" ? "zen-inset-x-0 zen-bottom-0 zen-h-1.5 zen-cursor-ns-resize" : "zen-inset-y-0 zen-end-0 zen-w-1.5 zen-cursor-ew-resize",
      ),
    );
    handle.setAttribute("aria-hidden", "true");
    handle.setAttribute("data-cal-resize", "");
    handle.style.userSelect = "none";
    handle.style.setProperty("-webkit-touch-callout", "none");
    // Centred with auto margins, not a 50% offset and a translate: the
    // translate is physical and pushed the grip off-centre under RTL.
    handle.append(
      el(
        "span",
        cn(
          "zen-absolute zen-rounded-zen-full zen-bg-current zen-opacity-60",
          surface === "time" ? "zen-inset-x-0 zen-bottom-0.5 zen-mx-auto zen-h-0.5 zen-w-4" : "zen-inset-y-0 zen-end-0.5 zen-my-auto zen-h-3 zen-w-0.5",
        ),
      ),
    );
    scope.on(handle, "pointerdown", (e) => begin(e, "resize", handle));
    wrap.append(handle);
  }

  return wrap;
}
