import * as React from "react";
import type { IconName } from "@algorisys/zen-ui-core/icons";
import {
  formatTimeRange,
  layoutLanes,
  nowPct,
  placeAppointment,
  planningAxis,
  planningColumns,
  planningKeyboardMove,
  planningRange,
  planningRangeLabel,
  shiftPlanningAnchor,
  startPlanningGesture,
  calendarFollow,
  type PendingFollow,
  type PlanningPlacement,
  type PlanningProposedMove,
  type PlanningView,
  type Weekday,
} from "@algorisys/zen-ui-core";
import { cn } from "../../lib/cn";
import { Button } from "../button/button";
import { Icon } from "../icon/icon";
import { useLocale, type MessageKey } from "../locale/locale";

/**
 * PlanningCalendar — who is busy, and when.
 *
 *   <PlanningCalendar rows={people} view="week" />
 *
 * A resource-by-time grid: one row per person, room or machine, one axis of
 * time, appointments as blocks on it. The question it answers is a comparison
 * ACROSS rows — who is free on Thursday, which room is double-booked — which is
 * why a month is one long axis of 31 columns rather than a 6×7 page. Wrapping
 * the month into weeks would give each resource six separate rows and destroy
 * the only comparison the component exists to make. For a single month page,
 * that is `Calendar`.
 *
 * All the arithmetic — ranges, columns, block placement, overlap lanes, the now
 * line — is in @algorisys/zen-ui-core/planning and pinned by
 * scripts/check-planning.ts, so four renderers cannot drift on where 09:30 is.
 *
 * It PROPOSES moves and never applies them. Pass `onAppointmentChange` and an
 * appointment can be dragged along its row (whole days in a week or month,
 * `snapMinutes` in a day), long-pressed and dragged on touch, or moved with
 * Alt+Left / Alt+Right from the keyboard; `allowRowChange` lets it move to
 * another row too (Alt+Up / Alt+Down). Each gesture hands you
 * `{ appointment, row, toRow, start, end }`; confirming, saving, rolling back
 * and refusing a conflict are yours, because they need a policy that belongs to
 * your domain. EventCalendar works the same way. Until 14.0 this component did
 * not edit at all; without `onAppointmentChange` it still does not. There is
 * no drag-to-create and no resize. Same as the Solid binding.
 *
 * Times are the caller's local `Date`s, deliberately unconverted — see the
 * module's note in core.
 */

export type PlanningAppointmentState = "default" | "info" | "success" | "warning" | "error";

const BLOCK_CLASS: Record<PlanningAppointmentState, string> = {
  default: "zen-bg-zen-muted zen-text-zen-foreground zen-border-zen-border",
  info: "zen-bg-zen-info-soft zen-text-zen-info zen-border-zen-info",
  success: "zen-bg-zen-success-soft zen-text-zen-success zen-border-zen-success",
  warning: "zen-bg-zen-warning-soft zen-text-zen-warning zen-border-zen-warning",
  error: "zen-bg-zen-error-soft zen-text-zen-error zen-border-zen-error",
};

export interface PlanningAppointment {
  id: string;
  start: Date;
  end: Date;
  title: string;
  /** Second line, when the block is wide enough to show it. */
  subtitle?: string;
  state?: PlanningAppointmentState;
  icon?: IconName;
  /**
   * A save is in flight (an optimistic move, say). The block is dimmed,
   * announced as busy, and cannot be moved again until it clears.
   */
  busy?: boolean;
}

/** A move the calendar proposes. Nothing has changed until you apply it. */
export interface PlanningAppointmentChange {
  appointment: PlanningAppointment;
  /** The row it is in now. */
  row: PlanningRow;
  /** The row it would move to: `row` unless `allowRowChange` let it cross. */
  toRow: PlanningRow;
  start: Date;
  end: Date;
  /** How it was proposed. A keyboard move fires once per key press. */
  source: "pointer" | "keyboard";
}

export interface PlanningAppointmentRenderContext {
  row: PlanningRow;
  /** Too narrow for text (under ~3% of the axis): render a mark, not a label. */
  compact: boolean;
  /** "09:00 – 10:30", the same text the block's accessible name carries. */
  timeLabel: string;
}

export interface PlanningRow {
  id: string;
  /** The resource: a person, a room, a machine. */
  title: string;
  subtitle?: string;
  appointments: PlanningAppointment[];
}

export interface PlanningCalendarProps {
  rows: PlanningRow[];
  /** Uncontrolled starting view. */
  defaultView?: PlanningView;
  /** Controlled view; pair with `onViewChange`. */
  view?: PlanningView;
  onViewChange?: (view: PlanningView) => void;
  /** Which views the switcher offers. Default all three. */
  views?: PlanningView[];
  /** Any date inside the range to open on. Default today. */
  defaultDate?: Date;
  /** Controlled anchor date; pair with `onDateChange`. */
  date?: Date;
  onDateChange?: (date: Date) => void;
  onAppointmentClick?: (appointment: PlanningAppointment, row: PlanningRow) => void;
  /** Reference "now" for the marker and today highlight. Injectable for tests. */
  now?: Date;
  /** Hide the toolbar when your page already has one. */
  hideToolbar?: boolean;
  /** Message when there are no resources. */
  emptyMessage?: React.ReactNode;
  /**
   * Your own controls, at the end of the toolbar: a group-by switch, a count.
   * With them, the toolbar stays when there are no rows, so a control that
   * emptied the calendar can also bring the rows back.
   */
  toolbarActions?: React.ReactNode;
  /**
   * Propose a move. With it, appointments can be dragged (touch: long press)
   * and moved with Alt+arrow keys; without it, nothing moves. You apply it:
   * update `rows`, or don't.
   */
  onAppointmentChange?: (change: PlanningAppointmentChange) => void;
  /** Per-appointment gate. A blocked one is not draggable at all, rather than refused on drop. Default: all. */
  canEditAppointment?: (appointment: PlanningAppointment, row: PlanningRow) => boolean;
  /** Let a move land in another row (re-assign, re-status). Default false: moves stay in their row. */
  allowRowChange?: boolean;
  /** Minutes a move snaps to in the day view. Default 15. Week and month move by whole days. */
  snapMinutes?: number;
  /** Replace a block's content. The calendar keeps the box, its placement, colour and controls. */
  renderAppointment?: (appointment: PlanningAppointment, context: PlanningAppointmentRenderContext) => React.ReactNode;
  /** Extra classes on a block, e.g. a status colour of your own. */
  appointmentClassName?: (appointment: PlanningAppointment, row: PlanningRow) => string | undefined;
  /** First column of a week view (0 = Sunday). Default 1, Monday. */
  weekStartsOn?: Weekday;
  /** First hour the day view draws. Default 0. */
  dayStartHour?: number;
  /** Hour the day view stops at (exclusive). Default 24. */
  dayEndHour?: number;
  /** Hours per column in the day view. Default 1. */
  hourStep?: number;
  /** [from, to) hours drawn unshaded in the day view. Default [9, 18]. */
  workingHours?: [number, number];
  /** Days shaded as non-working (0 = Sunday). Default [0, 6]. */
  nonWorkingDays?: number[];
  /** Height of one lane in px (appointments stack in lanes inside a row). Default 30. */
  laneHeight?: number;
  /**
   * How much room a lane takes: "compact", "comfortable" (the default, and the
   * size it always was) or "touch" (48px targets, for shop-floor tablets).
   * Opt-in: it does not follow data-density, so setting that on a page moves
   * nothing here. An explicit size prop wins over it.
   */
  density?: Density;
  className?: string;
}

const VIEW_LABEL: Record<PlanningView, MessageKey> = {
  day: "planningCalendar.views.day",
  week: "planningCalendar.views.week",
  month: "planningCalendar.views.month",
};

const ALL_VIEWS: PlanningView[] = ["day", "week", "month"];

/** Row height per lane. A block is 24px tall; lanes stack inside the row. */
import { calendarLanePx, type Density } from "@algorisys/zen-ui-core/density";

/**
 * Below this width, a block renders no text at all.
 *
 * A 90-minute meeting is 0.9% of a week. At that size a label is not "clipped",
 * it is an empty bordered pill — which reads as a component that failed to
 * render rather than as a busy hour. Under the threshold the block becomes what
 * it actually is at that zoom: an occupancy mark, with its name and time still
 * in the accessible name and the tooltip, and the day view a click away.
 *
 * 3% is ~5 hours of a week and ~45 minutes of a day, so a real meeting keeps its
 * label in the view meant for reading meetings and loses it in the view meant
 * for comparing people.
 */
const TEXT_MIN_WIDTH_PCT = 3;

export const PlanningCalendar = ({
  rows,
  defaultView,
  view: viewProp,
  onViewChange,
  views,
  defaultDate,
  date: dateProp,
  onDateChange,
  onAppointmentClick,
  now: nowProp,
  hideToolbar,
  emptyMessage,
  toolbarActions,
  onAppointmentChange,
  canEditAppointment,
  allowRowChange,
  snapMinutes,
  renderAppointment,
  appointmentClassName,
  weekStartsOn = 1,
  dayStartHour,
  dayEndHour,
  hourStep,
  workingHours,
  nonWorkingDays,
  laneHeight,
  density,
  className,
}: PlanningCalendarProps) => {
  const loc = useLocale();
  // Never so short that a block (lane − 6px) has no height.
  const lanePx = Math.max(14, calendarLanePx(density, laneHeight));
  const [innerView, setInnerView] = React.useState<PlanningView>(defaultView ?? "week");
  const [innerDate, setInnerDate] = React.useState<Date>(defaultDate ?? new Date());
  const hintId = React.useId();
  const rootRef = React.useRef<HTMLDivElement>(null);
  const scrollerRef = React.useRef<HTMLDivElement>(null);

  const view = viewProp ?? innerView;
  const anchor = dateProp ?? innerDate;
  /* Read once per render rather than per call site: two `new Date()`s in one
     render can straddle a millisecond, and the marker and the today column
     would then disagree about which one it is. */
  const now = nowProp ?? new Date();
  const snap = Math.max(1, snapMinutes ?? 15);

  const setView = (next: PlanningView) => {
    if (viewProp === undefined) setInnerView(next);
    onViewChange?.(next);
  };
  const setDate = (next: Date) => {
    if (dateProp === undefined) setInnerDate(next);
    onDateChange?.(next);
  };

  const columns = planningColumns(view, anchor, {
    now,
    weekStartsOn,
    dayStartHour,
    dayEndHour,
    hourStep,
    workingHours,
    nonWorkingDays,
  });
  /* What the lanes DRAW, which is not the view's range once the day view is
     trimmed to working hours: placing against the whole day would put 09:00 a
     third of the way across a grid whose left edge says 08:00. */
  const axis = planningAxis(columns, planningRange(view, anchor, weekStartsOn));
  const marker = nowPct(axis, now);

  /* Placement and lanes are computed once per row rather than inside the block
     loop, which would re-run the whole lane assignment for every appointment —
     O(n²) on a row with a busy day. */
  const laidOut = (rows ?? []).map((row) => {
    const visible = row.appointments
      .map((appointment) => ({ appointment, placement: placeAppointment(appointment, axis) }))
      .filter((entry): entry is { appointment: PlanningAppointment; placement: PlanningPlacement } =>
        entry.placement !== null,
      );
    const { lanes, laneCount } = layoutLanes(visible.map((v) => v.appointment));
    return {
      row,
      blocks: visible.map((v, i) => ({ ...v, lane: lanes[i] })),
      laneCount: Math.max(laneCount, 1),
    };
  });

  const editable = (appointment: PlanningAppointment, row: PlanningRow) =>
    !!onAppointmentChange && !appointment.busy && (canEditAppointment?.(appointment, row) ?? true);

  /* ---- editing: the calendar proposes, the caller applies ---------------- */

  /** The ghost of a move in progress: where it would land, drawn while dragging. */
  const [preview, setPreview] = React.useState<{ id: string; move: PlanningProposedMove } | null>(null);
  const [announcement, setAnnouncement] = React.useState("");
  /** A keyboard move proposed and not yet seen applied (core's calendarFollow decides). */
  const pending = React.useRef<PendingFollow | null>(null);

  /* After the caller applies a change the block may re-render in another row
     (a new element); put focus back on it. Retries a few frames, since a
     caller may hand back new `rows` a little later than the same tick. */
  const refocus = (id: string) => {
    let tries = 0;
    const attempt = () => {
      const root = rootRef.current;
      if (!root) return;
      const target = root.querySelector<HTMLElement>(`[data-plan-appointment="${CSS.escape(id)}"]`);
      const active = root.ownerDocument.activeElement;
      if (target && active === target) return;
      if (active && active !== root.ownerDocument.body && !root.contains(active)) return;
      if (target) {
        target.focus();
        return;
      }
      if (++tries < 6) requestAnimationFrame(attempt);
    };
    requestAnimationFrame(attempt);
  };

  const propose = (
    appointment: PlanningAppointment,
    row: PlanningRow,
    move: PlanningProposedMove,
    source: "pointer" | "keyboard",
  ) => {
    const toRow = (rows ?? []).find((r) => r.id === move.rowId) ?? row;
    /* A keyboard move past the edge of the view should take the view with it,
       or the item vanishes and focus with it. But only once the caller has
       APPLIED it: following the proposal at once left a refused move (a
       cancelled confirm) showing a week the item never went to. Decided by
       core's calendarFollow when the next rows arrive. Recorded BEFORE the
       callback: a caller that applies synchronously hands back new rows inside
       it. Same as Solid. */
    pending.current = source === "keyboard" ? { id: appointment.id, from: appointment.start.getTime() } : null;
    onAppointmentChange?.({ appointment, row, toRow, start: move.start, end: move.end, source });
    const time = formatTimeRange(move.start, move.end);
    setAnnouncement(
      toRow.id === row.id
        ? loc.t("planningCalendar.proposed", { title: appointment.title, time })
        : loc.t("planningCalendar.proposedRow", { title: appointment.title, row: toRow.title, time }),
    );
    if (source === "keyboard") refocus(appointment.id);
  };

  React.useEffect(() => {
    const p = pending.current;
    if (!p) return;
    const decision = calendarFollow(p, (rows ?? []).flatMap((r) => r.appointments), axis);
    if (!decision.done) return;
    pending.current = null;
    if (decision.date) {
      setDate(decision.date);
      refocus(p.id);
    }
    // Only a new `rows` array can show the move applied.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows]);

  /* The user navigating is a decision too: an old keyboard move must not pull
     the view away later. */
  const navigate = (next: Date) => {
    pending.current = null;
    setDate(next);
  };

  const beginDrag = (e: React.PointerEvent<HTMLButtonElement>, appointment: PlanningAppointment, row: PlanningRow) => {
    const root = rootRef.current;
    if (!root || !editable(appointment, row)) return;
    startPlanningGesture({
      // React's synthetic event: the native one, and the element pressed
      // (the native currentTarget is React's root, not the block).
      event: e.nativeEvent,
      target: e.currentTarget,
      root,
      axis,
      view,
      snapMinutes: snap,
      appointment,
      rowId: row.id,
      allowRowChange: !!allowRowChange,
      scroller: scrollerRef.current,
      onPreview: (move) => setPreview(move ? { id: appointment.id, move } : null),
      onCommit: (move) => propose(appointment, row, move, "pointer"),
    });
  };

  const onBlockKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, appointment: PlanningAppointment, row: PlanningRow) => {
    if (!e.altKey || e.ctrlKey || e.metaKey || !editable(appointment, row)) return;
    let move: PlanningProposedMove | null = null;
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      if (!allowRowChange) return;
      const list = rows ?? [];
      const next = list[list.findIndex((r) => r.id === row.id) + (e.key === "ArrowDown" ? 1 : -1)];
      if (!next) return;
      move = { start: appointment.start, end: appointment.end, rowId: next.id };
    } else {
      const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
      const at = planningKeyboardMove(appointment, e.key, { view, rtl, snapMinutes: snap });
      if (!at) return;
      move = { ...at, rowId: row.id };
    }
    e.preventDefault();
    e.stopPropagation();
    propose(appointment, row, move, "keyboard");
  };

  const ghostFor = (rowId: string) => {
    if (!preview || preview.move.rowId !== rowId) return null;
    const placement = placeAppointment(preview.move, axis);
    return placement ? { ...preview, placement } : null;
  };

  return (
    /* w-full, because the grid is a chart: shrink-wrapped to its content it
       reports a 490px week whose columns are too narrow to read, and the caller
       cannot fix that from outside without knowing the internals. */
    <div ref={rootRef} className={cn("zen-flex zen-w-full zen-flex-col zen-gap-3", className)}>
      {/* The toolbar is gated on there being rows, not only on `hideToolbar`.
          With no resources and nothing of the caller's in it, Previous / Today
          / Next and the view switcher cannot change anything the user can see.
          With `toolbarActions` it stays: those are the caller's controls, and
          they usually decide the rows (a group-by switch, a filter). Hiding them
          with the rows left the user stuck on an empty calendar with no way to
          switch back. Same as Solid. */}
      {!hideToolbar && (laidOut.length > 0 || !!toolbarActions) && (
        <div className="zen-flex zen-flex-wrap zen-items-center zen-gap-2">
          <Button
            variant="outline"
            size="sm"
            aria-label={loc.t("planningCalendar.previous")}
            onClick={() => navigate(shiftPlanningAnchor(view, anchor, -1, weekStartsOn))}
          >
            {/* Logical, not physical: under RTL the axis runs the other way, so
                a left-pointing chevron would send you forward. */}
            <Icon name="chevron-left" size={14} className="rtl:zen-rotate-180" />
          </Button>
          <Button variant="outline" size="sm" onClick={() => navigate(now)}>
            {loc.t("planningCalendar.today")}
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-label={loc.t("planningCalendar.next")}
            onClick={() => navigate(shiftPlanningAnchor(view, anchor, 1, weekStartsOn))}
          >
            <Icon name="chevron-right" size={14} className="rtl:zen-rotate-180" />
          </Button>

          <span className="zen-mx-1 zen-text-sm zen-font-medium zen-text-zen-foreground">
            {planningRangeLabel(view, anchor, weekStartsOn)}
          </span>

          <div className="zen-ms-auto zen-flex zen-gap-1" role="group" aria-label={loc.t("planningCalendar.view")}>
            {(views ?? ALL_VIEWS).map((v) => (
              <Button
                key={v}
                variant={view === v ? "solid" : "outline"}
                size="sm"
                aria-pressed={view === v}
                onClick={() => {
                  pending.current = null;
                  setView(v);
                }}
              >
                {loc.t(VIEW_LABEL[v])}
              </Button>
            ))}
          </div>
          {toolbarActions ? (
            <div className="zen-flex zen-flex-wrap zen-items-center zen-gap-2">{toolbarActions}</div>
          ) : null}
        </div>
      )}

      {laidOut.length === 0 ? (
        <p className="zen-m-0 zen-py-6 zen-text-center zen-text-sm zen-text-zen-muted-fg">
          {emptyMessage ?? loc.t("planningCalendar.noResources")}
        </p>
      ) : (
        /* One horizontal scroller holding the header and every row, so the time
           axis and the blocks under it cannot scroll out of alignment — the
           failure you get from scrolling them as two panes. */
        <div ref={scrollerRef} className="zen-overflow-x-auto zen-rounded-zen-md zen-border zen-border-zen-border">
          <div className="zen-min-w-[45rem]">
            <div className="zen-flex zen-border-b zen-border-zen-border zen-bg-zen-muted">
              <div className="zen-w-40 zen-shrink-0 zen-border-e zen-border-zen-border zen-px-3 zen-py-2 zen-text-xs zen-font-semibold zen-text-zen-muted-fg">
                {loc.t("planningCalendar.resource")}
              </div>
              <div className="zen-flex zen-flex-1">
                {columns.map((column) => (
                  <div
                    key={column.start.getTime()}
                    className={cn(
                      "zen-flex-1 zen-border-e zen-border-zen-border zen-px-1 zen-py-2 zen-text-center last:zen-border-e-0",
                      column.nonWorking && "zen-bg-zen-muted",
                      column.today && "zen-bg-zen-primary-soft",
                    )}
                  >
                    <div className="zen-text-xs zen-font-medium zen-text-zen-foreground">
                      {column.label}
                    </div>
                    {column.sublabel && (
                      <div className="zen-[font-size:var(--zen-schedule-label-font-size)] zen-text-zen-muted-fg">{column.sublabel}</div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {laidOut.map((entry) => {
              const ghost = ghostFor(entry.row.id);
              return (
                <div
                  key={entry.row.id}
                  className="zen-flex zen-border-b zen-border-zen-border last:zen-border-b-0"
                >
                  <div className="zen-w-40 zen-shrink-0 zen-border-e zen-border-zen-border zen-px-3 zen-py-2">
                    <div className="zen-truncate zen-text-sm zen-font-medium zen-text-zen-foreground">
                      {entry.row.title}
                    </div>
                    {entry.row.subtitle && (
                      <div className="zen-truncate zen-text-xs zen-text-zen-muted-fg">
                        {entry.row.subtitle}
                      </div>
                    )}
                  </div>

                  {/* The lane is the drop target: the gesture hit-tests
                      `data-plan-lane` under the pointer, so a block dropped
                      anywhere along its row (or another row) lands. */}
                  <div
                    data-plan-lane={entry.row.id}
                    className="zen-relative zen-flex-1"
                    style={{ minHeight: `${entry.laneCount * lanePx + 8}px` }}
                  >
                    {/* The column rules, drawn as a background layer rather than as
                        parents of the blocks: a block spanning four hours cannot
                        live inside one column's box. */}
                    <div aria-hidden="true" className="zen-absolute zen-inset-0 zen-flex">
                      {columns.map((column) => (
                        <div
                          key={column.start.getTime()}
                          className={cn(
                            "zen-flex-1 zen-border-e zen-border-zen-border last:zen-border-e-0",
                            column.nonWorking && "zen-bg-zen-muted",
                            column.today && "zen-bg-zen-primary-soft",
                          )}
                        />
                      ))}
                    </div>

                    {marker !== null && (
                      <div
                        aria-hidden="true"
                        className="zen-absolute zen-top-0 zen-bottom-0 zen-w-px zen-bg-zen-error"
                        style={{ insetInlineStart: `${marker}%` }}
                      />
                    )}

                    {entry.blocks.map((block) => {
                      const { appointment } = block;
                      const canEdit = editable(appointment, entry.row);
                      const compact = block.placement.widthPct < TEXT_MIN_WIDTH_PCT;
                      const timeLabel = formatTimeRange(appointment.start, appointment.end);
                      return (
                        <button
                          key={appointment.id}
                          type="button"
                          data-plan-appointment={appointment.id}
                          onClick={() => onAppointmentClick?.(appointment, entry.row)}
                          onPointerDown={(e) => beginDrag(e, appointment, entry.row)}
                          onKeyDown={(e) => onBlockKeyDown(e, appointment, entry.row)}
                          aria-describedby={canEdit ? hintId : undefined}
                          aria-keyshortcuts={
                            canEdit
                              ? allowRowChange
                                ? "Alt+ArrowLeft Alt+ArrowRight Alt+ArrowUp Alt+ArrowDown"
                                : "Alt+ArrowLeft Alt+ArrowRight"
                              : undefined
                          }
                          aria-busy={appointment.busy || undefined}
                          /* A button whether or not a handler was passed: these are
                             the only things in the grid worth reaching by keyboard,
                             and a div with no tabindex takes the whole calendar out
                             of the tab order. Without a handler it is inert but
                             still focusable and still readable. */
                          className={cn(
                            "zen-absolute zen-flex zen-items-center zen-gap-1 zen-overflow-hidden zen-rounded-zen-sm zen-border zen-px-1.5 zen-text-start zen-text-xs",
                            "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
                            BLOCK_CLASS[appointment.state ?? "default"],
                            /* Square off the cut edge so a block continuing past the
                               view does not look like it ends there. */
                            block.placement.clippedStart && "zen-rounded-s-none zen-border-s-0",
                            block.placement.clippedEnd && "zen-rounded-e-none zen-border-e-0",
                            onAppointmentClick && "hover:zen-brightness-95",
                            canEdit && "zen-cursor-grab",
                            appointment.busy && "zen-cursor-wait zen-opacity-60",
                            preview?.id === appointment.id && "zen-opacity-40",
                            appointmentClassName?.(appointment, entry.row),
                          )}
                          style={{
                            insetInlineStart: `${block.placement.startPct}%`,
                            width: `${block.placement.widthPct}%`,
                            top: `${block.lane * lanePx + 4}px`,
                            height: `${lanePx - 6}px`,
                            /* A long press starts a touch drag, so it must not
                               select text or open the iOS callout. */
                            ...(canEdit ? { userSelect: "none" as const, WebkitTouchCallout: "none" as const } : {}),
                          }}
                          title={`${appointment.title} · ${timeLabel}`}
                        >
                          {/* The time is in the accessible name, not only the title
                              attribute: a block narrow enough to drop its own label
                              is exactly when someone needs it, and title is not
                              reliably announced. */}
                          <span className="zen-sr-only">{timeLabel}</span>
                          {appointment.busy && <span className="zen-sr-only">{loc.t("planningCalendar.busy")}</span>}
                          {renderAppointment
                            ? renderAppointment(appointment, { row: entry.row, compact, timeLabel })
                            : !compact && (
                                <>
                                  {appointment.icon && (
                                    <Icon name={appointment.icon} size={12} className="zen-shrink-0" />
                                  )}
                                  <span className="zen-truncate zen-font-medium">{appointment.title}</span>
                                  {appointment.subtitle && (
                                    <span className="zen-truncate zen-opacity-70">{appointment.subtitle}</span>
                                  )}
                                </>
                              )}
                        </button>
                      );
                    })}

                    {/* Where the move would land. pointer-events: none, or it
                        becomes the element under the pointer and the gesture's
                        hit-test finds no lane. */}
                    {ghost && (
                      <div
                        aria-hidden="true"
                        data-plan-ghost=""
                        className="zen-pointer-events-none zen-absolute zen-z-10 zen-flex zen-items-center zen-overflow-hidden zen-rounded-zen-sm zen-border-2 zen-border-dashed zen-border-zen-primary zen-bg-zen-primary-soft zen-px-1.5 zen-text-xs zen-font-medium zen-text-zen-foreground"
                        style={{
                          insetInlineStart: `${ghost.placement.startPct}%`,
                          width: `${ghost.placement.widthPct}%`,
                          top: "4px",
                          height: `${lanePx - 6}px`,
                        }}
                      >
                        <span className="zen-truncate">{formatTimeRange(ghost.move.start, ghost.move.end)}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <span id={hintId} className="zen-sr-only">
        {loc.t(allowRowChange ? "planningCalendar.editHintRows" : "planningCalendar.editHint")}
      </span>
      <div className="zen-sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
    </div>
  );
};
