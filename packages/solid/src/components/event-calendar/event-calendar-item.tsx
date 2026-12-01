import { Dynamic } from "solid-js/web";
import { type JSX, Show } from "solid-js";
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
  class?: string;
  style?: JSX.CSSProperties;
}

/**
 * One event, in any view: its box, the task checkbox beside the event button
 * (never inside it: a control inside a button is not reachable and not
 * announced), the content, and the resize handle.
 */
export const CalendarEventItem = (props: CalendarEventItemProps) => {
  const loc = () => props.cal.loc;
  const state = () => props.event.state ?? "default";
  const editable = () => props.surface !== undefined && props.cal.editable(props.event);
  const isTask = () => props.event.kind === "task";
  const timeLabel = () => props.cal.timeLabel(props.event);
  const moving = () => {
    const p = props.cal.preview();
    return p !== null && p.eventId === props.event.id;
  };

  let main: HTMLElement | undefined;

  const begin = (e: PointerEvent, kind: "move" | "resize") => {
    const root = props.cal.root();
    if (!root || !editable() || !props.surface) return;
    e.stopPropagation();
    startCalendarGesture({
      event: e,
      root,
      kind,
      surface: props.surface,
      span: props.event,
      snap: props.cal.snap(),
      newEventMinutes: 0,
      scroller: root.querySelector<HTMLElement>("[data-cal-scroller]"),
      onPreview: (span) =>
        props.cal.setPreview(span && props.surface ? { kind, surface: props.surface, eventId: props.event.id, span } : null),
      onCommit: (span) => props.cal.propose(props.event, span, kind, false),
    });
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (!e.altKey || !editable() || !props.surface) return;
    const span = keyboardEditSpan(props.event, e.key, {
      shift: e.shiftKey,
      rtl: isRtl(main),
      surface: props.surface,
      snap: props.cal.snap(),
      weekRows: props.weekRows,
    });
    if (!span) return;
    e.preventDefault();
    e.stopPropagation();
    props.cal.propose(props.event, span, e.shiftKey ? "resize" : "move", true);
  };

  const marks = () => (
    <>
      <Show when={props.event.recurring}>
        <Icon name="repeat" size={11} class="zen-shrink-0 zen-opacity-80" aria-hidden="true" />
        <span class="zen-sr-only">{loc().t("eventCalendar.repeats")}</span>
      </Show>
      <Show when={props.event.reminders?.length}>
        <Icon name="bell" size={11} class="zen-shrink-0 zen-opacity-80" aria-hidden="true" />
        <span class="zen-sr-only">{loc().t("eventCalendar.reminders", { count: props.event.reminders!.length })}</span>
      </Show>
    </>
  );

  const content = () => {
    if (props.cal.props.renderEvent) {
      return props.cal.props.renderEvent(props.event, {
        view: props.cal.view(),
        variant: props.variant,
        timeLabel: timeLabel(),
        compact: Boolean(props.compact),
      });
    }
    const title = (
      <span
        class={cn(
          "zen-truncate zen-font-medium",
          // In a narrow month cell the title keeps a few letters and the time gives way.
          props.variant === "chip" && "zen-min-w-[3ch]",
          isTask() && props.event.done && "zen-line-through zen-opacity-70",
        )}
      >
        {props.event.title}
      </span>
    );
    if (props.variant === "chip") {
      /* The start only: a month cell is too narrow for a range, and the title
         is what someone scanning a month is reading. The range is in the
         accessible name. */
      return (
        <>
          <span class="zen-min-w-0 zen-shrink-[3] zen-truncate zen-tabular-nums zen-text-zen-muted-fg">
            {formatEventTime(props.event.start, loc().locale())}
          </span>
          {title}
          {marks()}
        </>
      );
    }
    if (props.variant === "bar" || props.variant === "row" || props.compact) {
      return (
        <>
          {title}
          <Show when={props.variant === "block"}>
            <span class="zen-min-w-0 zen-shrink-[4] zen-truncate zen-tabular-nums zen-opacity-80">{timeLabel()}</span>
          </Show>
          <Show when={props.variant === "row" && props.event.location}>
            <span class="zen-flex zen-min-w-0 zen-items-center zen-gap-1 zen-text-zen-muted-fg">
              <Icon name="map-pin" size={11} class="zen-shrink-0" aria-hidden="true" />
              <span class="zen-truncate">{props.event.location}</span>
            </span>
          </Show>
          {marks()}
        </>
      );
    }
    return (
      <span class="zen-flex zen-min-w-0 zen-flex-col zen-items-start">
        <span class="zen-flex zen-w-full zen-min-w-0 zen-items-center zen-gap-1">
          {title}
          {marks()}
        </span>
        <span class="zen-truncate zen-tabular-nums zen-opacity-80">{timeLabel()}</span>
        <Show when={props.event.location}>
          <span class="zen-flex zen-w-full zen-min-w-0 zen-items-center zen-gap-1 zen-opacity-80">
            <Icon name="map-pin" size={11} class="zen-shrink-0" aria-hidden="true" />
            <span class="zen-truncate">{props.event.location}</span>
          </span>
        </Show>
      </span>
    );
  };

  /* What a reader cannot get from the box's position: its time (where the
     visible content does not say it), that it is cut at the view's edge, and
     that a task is done. Listed the locale's way, after a separator the
     translation owns. */
  const srExtra = () => {
    const parts: string[] = [];
    if (props.variant !== "block" || props.cal.props.renderEvent) parts.push(timeLabel());
    if (props.continuesBefore || props.continuesAfter) parts.push(loc().t("eventCalendar.continues"));
    if (isTask() && props.event.done) parts.push(loc().t("eventCalendar.done"));
    if (parts.length === 0) return "";
    const details = new Intl.ListFormat(loc().locale(), { type: "unit", style: "short" }).format(parts);
    return loc().t("eventCalendar.details", { details });
  };

  const boxed = () => props.variant === "block" || props.variant === "bar";

  return (
    <div
      data-cal-event={props.event.id}
      class={cn(
        "zen-group zen-relative zen-flex zen-min-w-0 zen-items-stretch zen-text-xs",
        boxed() && "zen-overflow-hidden zen-rounded-zen-sm zen-border",
        boxed() && !props.event.color && STATE_CLASS[state()],
        props.variant === "block" && "zen-shadow-zen-sm",
        props.variant === "chip" && "zen-rounded-zen-sm hover:zen-bg-zen-muted",
        props.variant === "row" && "zen-rounded-zen-sm",
        props.continuesBefore && "zen-rounded-s-none zen-border-s-0",
        props.continuesAfter && "zen-rounded-e-none zen-border-e-0",
        moving() && "zen-opacity-40",
        props.cal.props.eventClassName?.(props.event),
        props.class,
      )}
      style={{ ...customColorStyle(props.event.color, props.variant), ...props.style }}
    >
      <Show when={isTask()}>
        <button
          type="button"
          role="checkbox"
          aria-checked={Boolean(props.event.done)}
          aria-label={loc().t(props.event.done ? "eventCalendar.markNotDone" : "eventCalendar.markDone", { title: props.event.title })}
          disabled={!props.cal.props.onTaskToggle}
          onClick={() => props.cal.toggleTask(props.event)}
          class={cn(
            "zen-ms-1 zen-flex zen-h-3.5 zen-w-3.5 zen-shrink-0 zen-items-center zen-justify-center zen-rounded-zen-sm zen-border zen-border-current",
            props.variant === "block" && !props.compact ? "zen-mt-1 zen-self-start" : "zen-self-center",
            "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring disabled:zen-cursor-default",
            props.event.done && "zen-bg-current",
          )}
        >
          <Show when={props.event.done}>
            <Icon name="check" size={10} class="zen-text-zen-background" aria-hidden="true" />
          </Show>
        </button>
      </Show>

      <Show when={props.variant === "chip" && !isTask()}>
        <span
          aria-hidden="true"
          class={cn("zen-ms-1 zen-h-2 zen-w-2 zen-shrink-0 zen-self-center zen-rounded-zen-full", !props.event.color && DOT_CLASS[state()])}
          style={props.event.color ? { "background-color": props.event.color } : undefined}
        />
      </Show>

      {/* A link when the event has an `href`, so middle-click, Ctrl+click and
          "open in new tab" work: a button with onClick + navigate loses all
          three. Not draggable natively (the gesture owns the drag), and the
          click that ends a drag is swallowed, so a move does not navigate. */}
      <Dynamic
        component={props.event.href ? "a" : "button"}
        ref={(el: HTMLElement) => (main = el)}
        type={props.event.href ? undefined : "button"}
        href={props.event.href}
        draggable={props.event.href ? false : undefined}
        data-cal-event-main=""
        aria-describedby={editable() ? props.cal.hintId : undefined}
        onClick={() => props.cal.openEvent(props.event)}
        onPointerDown={(e: PointerEvent) => begin(e, "move")}
        onKeyDown={onKeyDown}
        /* A long press is how touch starts a drag, so it must not select text
           or open the iOS callout over the event being dragged. */
        style={editable() ? { "user-select": "none", "-webkit-touch-callout": "none" } : undefined}
        class={cn(
          "zen-flex zen-min-w-0 zen-flex-1 zen-gap-1 zen-overflow-hidden zen-text-start",
          props.variant === "block" && !props.compact ? "zen-items-start zen-px-1.5 zen-py-0.5" : "zen-items-center zen-px-1.5",
          "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-inset focus-visible:zen-ring-zen-ring",
          editable() ? "zen-cursor-grab active:zen-cursor-grabbing" : "zen-cursor-pointer",
        )}
      >
        {content()}
        {/* The time and the cut edges, for a reader that cannot see the box's
            position: a bar's place in the week IS its date range. */}
        <Show when={srExtra()}>
          <span class="zen-sr-only">{srExtra()}</span>
        </Show>
      </Dynamic>

      <Show when={props.resizable && editable()}>
        <div
          aria-hidden="true"
          data-cal-resize=""
          onPointerDown={(e) => begin(e, "resize")}
          style={{ "user-select": "none", "-webkit-touch-callout": "none" }}
          class={cn(
            "zen-absolute zen-opacity-0 group-hover:zen-opacity-100",
            props.surface === "time"
              ? "zen-inset-x-0 zen-bottom-0 zen-h-1.5 zen-cursor-ns-resize"
              : "zen-inset-y-0 zen-end-0 zen-w-1.5 zen-cursor-ew-resize",
          )}
        >
          <span
            class={cn(
              "zen-absolute zen-rounded-zen-full zen-bg-current zen-opacity-60",
              /* Centred with auto margins, not a 50% offset and a translate:
                 the translate is physical and pushed the grip off-centre under RTL. */
              props.surface === "time"
                ? "zen-inset-x-0 zen-bottom-0.5 zen-mx-auto zen-h-0.5 zen-w-4"
                : "zen-inset-y-0 zen-end-0.5 zen-my-auto zen-h-3 zen-w-0.5",
            )}
          />
        </div>
      </Show>
    </div>
  );
};
