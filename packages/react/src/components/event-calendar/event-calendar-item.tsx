import * as React from "react";
import { formatEventTime, keyboardEditSpan } from "@algorisys/zen-ui-core/event-calendar";
import { startCalendarGesture } from "@algorisys/zen-ui-core/event-calendar-gesture";
import { cn } from "../../lib/cn";
import { Icon } from "../icon/icon";
import {
  type CalendarContext,
  type CalendarEvent,
  type CalendarEventVariant,
  customColorStyle,
  DOT_CLASS,
  isRtl,
  STATE_CLASS,
} from "./event-calendar-model";

const NO_CALLOUT = { userSelect: "none", WebkitTouchCallout: "none" } as React.CSSProperties;

export interface CalendarEventItemProps {
  cal: CalendarContext;
  event: CalendarEvent;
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
  className?: string;
  style?: React.CSSProperties;
}

/**
 * One event, in any view: its box, the task checkbox beside the event button
 * (never inside it: a control inside a button is not reachable and not
 * announced), the content, and the resize handle.
 */
export function CalendarEventItem({
  cal,
  event,
  variant,
  surface,
  weekRows,
  compact,
  continuesBefore,
  continuesAfter,
  resizable,
  className,
  style,
}: CalendarEventItemProps) {
  const { loc } = cal;
  const state = event.state ?? "default";
  const editable = surface !== undefined && cal.editable(event);
  const isTask = event.kind === "task";
  const timeLabel = cal.timeLabel(event);
  const moving = cal.preview !== null && cal.preview.eventId === event.id;
  const mainRef = React.useRef<HTMLElement>(null);
  const MainTag = (event.href ? "a" : "button") as React.ElementType;

  const begin = (e: React.PointerEvent<HTMLElement>, kind: "move" | "resize") => {
    const root = cal.root();
    if (!root || !editable || !surface) return;
    e.stopPropagation();
    startCalendarGesture({
      event: e.nativeEvent,
      target: e.currentTarget,
      root,
      kind,
      surface,
      span: event,
      snap: cal.snap,
      newEventMinutes: 0,
      scroller: root.querySelector<HTMLElement>("[data-cal-scroller]"),
      onPreview: (span) => cal.setPreview(span ? { kind, surface, eventId: event.id, span } : null),
      onCommit: (span) => cal.propose(event, span, kind, false),
    });
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!e.altKey || !editable || !surface) return;
    const span = keyboardEditSpan(event, e.key, {
      shift: e.shiftKey,
      rtl: isRtl(mainRef.current),
      surface,
      snap: cal.snap,
      weekRows,
    });
    if (!span) return;
    e.preventDefault();
    e.stopPropagation();
    cal.propose(event, span, e.shiftKey ? "resize" : "move", true);
  };

  const marks = (
    <>
      {event.recurring && (
        <>
          <Icon name="repeat" size={11} className="zen-shrink-0 zen-opacity-80" aria-hidden="true" />
          <span className="zen-sr-only">{loc.t("eventCalendar.repeats")}</span>
        </>
      )}
      {event.reminders?.length ? (
        <>
          <Icon name="bell" size={11} className="zen-shrink-0 zen-opacity-80" aria-hidden="true" />
          <span className="zen-sr-only">{loc.t("eventCalendar.reminders", { count: event.reminders.length })}</span>
        </>
      ) : null}
    </>
  );

  const title = (
    <span
      className={cn(
        "zen-truncate zen-font-medium",
        // In a narrow month cell the title keeps a few letters and the time gives way.
        variant === "chip" && "zen-min-w-[3ch]",
        isTask && event.done && "zen-line-through zen-opacity-70",
      )}
    >
      {event.title}
    </span>
  );

  let content: React.ReactNode;
  if (cal.props.renderEvent) {
    content = cal.props.renderEvent(event, { view: cal.view, variant, timeLabel, compact: Boolean(compact) });
  } else if (variant === "chip") {
    /* The start only: a month cell is too narrow for a range, and the title is
       what someone scanning a month is reading. The range is in the
       accessible name. */
    content = (
      <>
        <span className="zen-min-w-0 zen-shrink-[3] zen-truncate zen-tabular-nums zen-text-zen-muted-fg">
          {formatEventTime(event.start, loc.locale)}
        </span>
        {title}
        {marks}
      </>
    );
  } else if (variant === "bar" || variant === "row" || compact) {
    content = (
      <>
        {title}
        {variant === "block" && (
          <span className="zen-min-w-0 zen-shrink-[4] zen-truncate zen-tabular-nums zen-opacity-80">{timeLabel}</span>
        )}
        {variant === "row" && event.location && (
          <span className="zen-flex zen-min-w-0 zen-items-center zen-gap-1 zen-text-zen-muted-fg">
            <Icon name="map-pin" size={11} className="zen-shrink-0" aria-hidden="true" />
            <span className="zen-truncate">{event.location}</span>
          </span>
        )}
        {marks}
      </>
    );
  } else {
    content = (
      <span className="zen-flex zen-min-w-0 zen-flex-col zen-items-start">
        <span className="zen-flex zen-w-full zen-min-w-0 zen-items-center zen-gap-1">
          {title}
          {marks}
        </span>
        <span className="zen-truncate zen-tabular-nums zen-opacity-80">{timeLabel}</span>
        {event.location && (
          <span className="zen-flex zen-w-full zen-min-w-0 zen-items-center zen-gap-1 zen-opacity-80">
            <Icon name="map-pin" size={11} className="zen-shrink-0" aria-hidden="true" />
            <span className="zen-truncate">{event.location}</span>
          </span>
        )}
      </span>
    );
  }

  /* What a reader cannot get from the box's position: its time (where the
     visible content does not say it), that it is cut at the view's edge, and
     that a task is done. Listed the locale's way, after a separator the
     translation owns. */
  const srParts: string[] = [];
  if (variant !== "block" || cal.props.renderEvent) srParts.push(timeLabel);
  if (continuesBefore || continuesAfter) srParts.push(loc.t("eventCalendar.continues"));
  if (isTask && event.done) srParts.push(loc.t("eventCalendar.done"));
  const srExtra =
    srParts.length === 0
      ? ""
      : loc.t("eventCalendar.details", {
          details: new Intl.ListFormat(loc.locale, { type: "unit", style: "short" }).format(srParts),
        });

  const boxed = variant === "block" || variant === "bar";

  return (
    <div
      data-cal-event={event.id}
      className={cn(
        "zen-group zen-relative zen-flex zen-min-w-0 zen-items-stretch zen-text-xs",
        boxed && "zen-overflow-hidden zen-rounded-zen-sm zen-border",
        boxed && !event.color && STATE_CLASS[state],
        variant === "block" && "zen-shadow-zen-sm",
        variant === "chip" && "zen-rounded-zen-sm hover:zen-bg-zen-muted",
        variant === "row" && "zen-rounded-zen-sm",
        continuesBefore && "zen-rounded-s-none zen-border-s-0",
        continuesAfter && "zen-rounded-e-none zen-border-e-0",
        moving && "zen-opacity-40",
        cal.props.eventClassName?.(event),
        className,
      )}
      style={{ ...customColorStyle(event.color, variant), ...style }}
    >
      {isTask && (
        <button
          type="button"
          role="checkbox"
          aria-checked={Boolean(event.done)}
          aria-label={loc.t(event.done ? "eventCalendar.markNotDone" : "eventCalendar.markDone", { title: event.title })}
          disabled={!cal.props.onTaskToggle}
          onClick={() => cal.toggleTask(event)}
          className={cn(
            "zen-ms-1 zen-flex zen-h-3.5 zen-w-3.5 zen-shrink-0 zen-items-center zen-justify-center zen-rounded-zen-sm zen-border zen-border-current",
            variant === "block" && !compact ? "zen-mt-1 zen-self-start" : "zen-self-center",
            "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring disabled:zen-cursor-default",
            event.done && "zen-bg-current",
          )}
        >
          {event.done && <Icon name="check" size={10} className="zen-text-zen-background" aria-hidden="true" />}
        </button>
      )}

      {variant === "chip" && !isTask && (
        <span
          aria-hidden="true"
          className={cn("zen-ms-1 zen-h-2 zen-w-2 zen-shrink-0 zen-self-center zen-rounded-zen-full", !event.color && DOT_CLASS[state])}
          style={event.color ? { backgroundColor: event.color } : undefined}
        />
      )}

      {/* A link when the event has an `href`, so middle-click, Ctrl+click and
          "open in new tab" work: a button with onClick + navigate loses all
          three. Not draggable natively (the gesture owns the drag), and the
          click that ends a drag is swallowed, so a move does not navigate.
          Same as the Solid binding. */}
      <MainTag
        ref={mainRef}
        type={event.href ? undefined : "button"}
        href={event.href}
        draggable={event.href ? false : undefined}
        data-cal-event-main=""
        aria-describedby={editable ? cal.hintId : undefined}
        onClick={() => cal.openEvent(event)}
        onPointerDown={(e: React.PointerEvent<HTMLElement>) => begin(e, "move")}
        onKeyDown={onKeyDown}
        /* A long press is how touch starts a drag, so it must not select text
           or open the iOS callout over the event being dragged. */
        style={editable ? NO_CALLOUT : undefined}
        className={cn(
          "zen-flex zen-min-w-0 zen-flex-1 zen-gap-1 zen-overflow-hidden zen-text-start",
          variant === "block" && !compact ? "zen-items-start zen-px-1.5 zen-py-0.5" : "zen-items-center zen-px-1.5",
          "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-inset focus-visible:zen-ring-zen-ring",
          editable ? "zen-cursor-grab active:zen-cursor-grabbing" : "zen-cursor-pointer",
        )}
      >
        {content}
        {srExtra && <span className="zen-sr-only">{srExtra}</span>}
      </MainTag>

      {resizable && editable && (
        <div
          aria-hidden="true"
          data-cal-resize=""
          onPointerDown={(e) => begin(e, "resize")}
          style={NO_CALLOUT}
          className={cn(
            "zen-absolute zen-opacity-0 group-hover:zen-opacity-100",
            surface === "time"
              ? "zen-inset-x-0 zen-bottom-0 zen-h-1.5 zen-cursor-ns-resize"
              : "zen-inset-y-0 zen-end-0 zen-w-1.5 zen-cursor-ew-resize",
          )}
        >
          {/* Centred with auto margins, not a 50% offset and a translate: the
              translate is physical and pushed the grip off-centre under RTL. */}
          <span
            className={cn(
              "zen-absolute zen-rounded-zen-full zen-bg-current zen-opacity-60",
              surface === "time"
                ? "zen-inset-x-0 zen-bottom-0.5 zen-mx-auto zen-h-0.5 zen-w-4"
                : "zen-inset-y-0 zen-end-0.5 zen-my-auto zen-h-3 zen-w-0.5",
            )}
          />
        </div>
      )}
    </div>
  );
}
