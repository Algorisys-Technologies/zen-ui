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
  type PlanningRange,
  type PlanningView,
  type Weekday,
} from "@algorisys/zen-ui-core";
import { cn } from "../../lib/cn";
import { Button } from "../button/button";
import { Icon } from "../icon/icon";
import {
  applyProps,
  Disposer,
  toNodes,
  type AnyZenComponent,
  type BaseProps,
  type Child,
  type ZenComponent,
} from "../../lib/component";
import { useLocale, type MessageKey } from "../locale/locale";

/**
 * PlanningCalendar — who is busy, and when.
 *
 *   PlanningCalendar({ rows: people, defaultView: "week" }).el
 *
 * A resource-by-time grid: one row per person, room or machine, one axis of
 * time, appointments as blocks on it. The question it answers is a comparison
 * ACROSS rows, which is why a month is one long axis of 31 columns rather than a
 * 6×7 page — wrapping it into weeks would give each resource six separate rows.
 *
 * Vanilla port; see the React binding for the reasoning. Same API, same output.
 * All the arithmetic is imported from @algorisys/zen-ui-core/planning and pinned
 * by scripts/check-planning.ts, so four renderers cannot drift on where 09:30
 * is.
 *
 * It PROPOSES moves and never applies them. Pass `onAppointmentChange` and an
 * appointment can be dragged along its row (long press on touch) or moved with
 * Alt+Left / Alt+Right; `allowRowChange` adds other rows (Alt+Up / Alt+Down).
 * You get `{ appointment, row, toRow, start, end, source }` and apply it with
 * `update({ rows })`, or don't. Without `onAppointmentChange` nothing moves.
 * Same API as Solid and React.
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

export interface PlanningCalendarProps extends BaseProps {
  rows: PlanningRow[];
  /** Starting view. The factory owns it after that; call update() to control it. */
  defaultView?: PlanningView;
  view?: PlanningView;
  onViewChange?: (view: PlanningView) => void;
  /** Which views the switcher offers. Default all three. */
  views?: PlanningView[];
  /** Any date inside the range to open on. Default today. */
  defaultDate?: Date;
  date?: Date;
  onDateChange?: (date: Date) => void;
  onAppointmentClick?: (appointment: PlanningAppointment, row: PlanningRow) => void;
  /** Reference "now" for the marker and today highlight. Injectable for tests. */
  now?: Date;
  hideToolbar?: boolean;
  emptyMessage?: Child;
  /**
   * Your own controls, at the end of the toolbar: a group-by switch, a count.
   * With them, the toolbar stays when there are no rows, so a control that
   * emptied the calendar can also bring the rows back.
   */
  toolbarActions?: Child;
  /**
   * Propose a move. With it, appointments can be dragged (touch: long press)
   * and moved with Alt+arrow keys; without it, nothing moves. You apply it:
   * `update({ rows })`, or don't.
   */
  onAppointmentChange?: (change: PlanningAppointmentChange) => void;
  /** Per-appointment gate. A blocked one is not draggable at all, rather than refused on drop. Default: all. */
  canEditAppointment?: (appointment: PlanningAppointment, row: PlanningRow) => boolean;
  /** Let a move land in another row (re-assign, re-status). Default false: moves stay in their row. */
  allowRowChange?: boolean;
  /** Minutes a move snaps to in the day view. Default 15. Week and month move by whole days. */
  snapMinutes?: number;
  /** Replace a block's content. The calendar keeps the box, its placement, colour and controls. */
  renderAppointment?: (appointment: PlanningAppointment, context: PlanningAppointmentRenderContext) => Child;
  /** Extra classes on a block, e.g. a status colour of your own. */
  appointmentClass?: (appointment: PlanningAppointment, row: PlanningRow) => string | undefined;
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
 * render rather than as a busy hour. Under the threshold the block is what it
 * actually is at that zoom: an occupancy mark, with its name and time still in
 * the accessible name and the tooltip.
 */
const TEXT_MIN_WIDTH_PCT = 3;

const el = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

let uid = 0;

export function PlanningCalendar(
  props: PlanningCalendarProps,
): ZenComponent<PlanningCalendarProps> {
  let current: PlanningCalendarProps = { ...props };
  // Never so short that a block (lane − 6px) has no height.
  const lanePx = (): number => Math.max(14, calendarLanePx(current.density, current.laneHeight));
  const loc = useLocale();
  const disposer = new Disposer();
  let removeProps: (() => void) | undefined;

  /* The factory owns the uncontrolled view and date, because there is no state
     hook here — `update({ view })` is how a caller takes control, and passing
     `view` explicitly wins over what the toolbar last set. */
  let innerView: PlanningView = props.defaultView ?? "week";
  let innerDate: Date = props.defaultDate ?? new Date();

  const hintId = `zen-planning-calendar-${++uid}`;
  const root = el("div");
  /* What render() rebuilds lives in `body`, laid out as if its children were
     the root's own (display: contents). The hint and the live region sit
     outside it and survive every rebuild, so an announcement is not dropped
     with the DOM it described. */
  const body = el("div", "zen-contents");
  const hint = el("span", "zen-sr-only");
  hint.id = hintId;
  const live = el("div", "zen-sr-only");
  live.setAttribute("aria-live", "polite");
  live.setAttribute("aria-atomic", "true");
  root.append(body, hint, live);

  /* Handles built by the CURRENT render, destroyed before the next one: a
     Button holds a real listener on a node this component created, and there is
     no unmount here to take it away. Without this every re-render — and the
     toolbar re-renders on every click — leaks a listener per control. */
  let owned: AnyZenComponent[] = [];
  const keep = <T extends AnyZenComponent>(comp: T): T => {
    owned.push(comp);
    return comp;
  };

  /* Listeners on plain nodes this file builds (blocks), released before the
     next render: the Disposer only runs at destroy(), so pushing there would
     grow by one entry per block on EVERY render. */
  let blockCleanups: Array<() => void> = [];
  const on = <K extends keyof HTMLElementEventMap>(
    node: HTMLElement,
    type: K,
    listener: (e: HTMLElementEventMap[K]) => void,
  ) => {
    node.addEventListener(type, listener);
    blockCleanups.push(() => node.removeEventListener(type, listener));
  };

  /* State of the last render the gesture and keyboard need: the axis, and each
     row's lane element (where a ghost is drawn). Not re-rendered during a drag —
     a rebuild per pointermove would cost a full DOM per frame. */
  let axis: PlanningRange = { start: new Date(), end: new Date() };
  let laneById = new Map<string, HTMLElement>();
  let ghost: HTMLElement | null = null;
  let dimmed: HTMLElement | null = null;

  const viewOf = () => current.view ?? innerView;
  const dateOf = () => current.date ?? innerDate;
  const weekStart = (): Weekday => current.weekStartsOn ?? 1;
  const snap = () => Math.max(1, current.snapMinutes ?? 15);

  /** A keyboard move proposed and not yet seen applied (core's calendarFollow decides, in update()). */
  let pending: PendingFollow | null = null;

  // The user navigating is a decision too: an old keyboard move must not pull
  // the view away later. The follow itself uses moveTo, which leaves it alone.
  const setView = (next: PlanningView) => {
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

  const editable = (appointment: PlanningAppointment, row: PlanningRow) =>
    !!current.onAppointmentChange && !appointment.busy && (current.canEditAppointment?.(appointment, row) ?? true);

  const blockFor = (id: string) => body.querySelector<HTMLElement>(`[data-plan-appointment="${CSS.escape(id)}"]`);

  /* A rebuild replaces every block, so focus would fall to <body> on ANY update
     — including a caller applying someone else's save. Remember which block
     had it and put it back on the same appointment. */
  const focusedId = (): string | null => {
    const active = root.ownerDocument.activeElement as HTMLElement | null;
    return active && body.contains(active) ? active.getAttribute("data-plan-appointment") : null;
  };
  /** Set by a keyboard move: refocus this id after the caller's update, which may come a little later. */
  let pendingFocus: { id: string; until: number } | null = null;

  const clearGhost = () => {
    ghost?.remove();
    ghost = null;
    dimmed?.classList.remove("zen-opacity-40");
    dimmed = null;
  };

  const showGhost = (button: HTMLElement, move: PlanningProposedMove | null) => {
    ghost?.remove();
    ghost = null;
    if (!move) {
      clearGhost();
      return;
    }
    if (dimmed !== button) {
      dimmed?.classList.remove("zen-opacity-40");
      dimmed = button;
      button.classList.add("zen-opacity-40");
    }
    const lane = laneById.get(move.rowId);
    const placement = placeAppointment(move, axis);
    if (!lane || !placement) return;
    /* pointer-events: none, or it becomes the element under the pointer and the
       gesture's hit-test finds no lane. */
    const g = el(
      "div",
      "zen-pointer-events-none zen-absolute zen-z-10 zen-flex zen-items-center zen-overflow-hidden zen-rounded-zen-sm zen-border-2 zen-border-dashed zen-border-zen-primary zen-bg-zen-primary-soft zen-px-1.5 zen-text-xs zen-font-medium zen-text-zen-foreground",
    );
    g.setAttribute("aria-hidden", "true");
    g.setAttribute("data-plan-ghost", "");
    g.style.setProperty("inset-inline-start", `${placement.startPct}%`);
    g.style.width = `${placement.widthPct}%`;
    g.style.top = "4px";
    g.style.height = `${lanePx() - 6}px`;
    g.append(el("span", "zen-truncate", formatTimeRange(move.start, move.end)));
    lane.append(g);
    ghost = g;
  };

  const propose = (
    appointment: PlanningAppointment,
    row: PlanningRow,
    move: PlanningProposedMove,
    source: "pointer" | "keyboard",
  ) => {
    const toRow = (current.rows ?? []).find((r) => r.id === move.rowId) ?? row;
    if (source === "keyboard") pendingFocus = { id: appointment.id, until: Date.now() + 2000 };
    /* A keyboard move past the edge of the view should take the view with it,
       or the item vanishes and focus with it. But only once the caller has
       APPLIED it: following the proposal at once left a refused move (a
       cancelled confirm) showing a week the item never went to. Decided by
       core's calendarFollow when update({ rows }) arrives. Recorded BEFORE the
       callback: a caller that applies synchronously calls update() inside it.
       Same as Solid and React. */
    pending = source === "keyboard" ? { id: appointment.id, from: appointment.start.getTime() } : null;
    current.onAppointmentChange?.({ appointment, row, toRow, start: move.start, end: move.end, source });
    const time = formatTimeRange(move.start, move.end);
    live.textContent = "";
    live.textContent =
      toRow.id === row.id
        ? loc.t("planningCalendar.proposed", { title: appointment.title, time })
        : loc.t("planningCalendar.proposedRow", { title: appointment.title, row: toRow.title, time });
  };

  function toolbar(view: PlanningView, anchor: Date, now: Date): HTMLElement {
    const bar = el("div", "zen-flex zen-flex-wrap zen-items-center zen-gap-2");

    const prev = keep(
      Button({
        variant: "outline",
        size: "sm",
        "aria-label": loc.t("planningCalendar.previous"),
        // Logical, not physical: under RTL the axis runs the other way, so a
        // left-pointing chevron would send you forward.
        children: keep(Icon({ name: "chevron-left", size: 14, class: "rtl:zen-rotate-180" })),
        onClick: () => setDate(shiftPlanningAnchor(view, anchor, -1, weekStart())),
      }),
    );
    const today = keep(
      Button({ variant: "outline", size: "sm", children: loc.t("planningCalendar.today"), onClick: () => setDate(now) }),
    );
    const next = keep(
      Button({
        variant: "outline",
        size: "sm",
        "aria-label": loc.t("planningCalendar.next"),
        children: keep(Icon({ name: "chevron-right", size: 14, class: "rtl:zen-rotate-180" })),
        onClick: () => setDate(shiftPlanningAnchor(view, anchor, 1, weekStart())),
      }),
    );

    const label = el(
      "span",
      "zen-mx-1 zen-text-sm zen-font-medium zen-text-zen-foreground",
      planningRangeLabel(view, anchor, weekStart()),
    );

    const switcher = el("div", "zen-ms-auto zen-flex zen-gap-1");
    switcher.setAttribute("role", "group");
    switcher.setAttribute("aria-label", loc.t("planningCalendar.view"));
    for (const v of current.views ?? ALL_VIEWS) {
      switcher.append(
        keep(
          Button({
            variant: view === v ? "solid" : "outline",
            size: "sm",
            "aria-pressed": String(view === v),
            children: loc.t(VIEW_LABEL[v]),
            onClick: () => setView(v),
          }),
        ).el,
      );
    }

    bar.append(prev.el, today.el, next.el, label, switcher);
    if (current.toolbarActions != null) {
      const actions = el("div", "zen-flex zen-flex-wrap zen-items-center zen-gap-2");
      actions.append(...toNodes(current.toolbarActions));
      bar.append(actions);
    }
    return bar;
  }

  function render(): void {
    const hadFocus = focusedId();
    clearGhost();
    for (const comp of owned) comp.destroy();
    owned = [];
    for (const off of blockCleanups) off();
    blockCleanups = [];
    body.replaceChildren();
    laneById = new Map();

    const {
      rows,
      emptyMessage,
      class: className,
      children: _children,
      defaultView: _dv,
      defaultDate: _dd,
      view: _v,
      date: _d,
      views: _vs,
      now: _n,
      hideToolbar: _ht,
      onViewChange: _ovc,
      onDateChange: _odc,
      onAppointmentClick: _oac,
      toolbarActions: _ta,
      onAppointmentChange: _oach,
      canEditAppointment: _cea,
      allowRowChange: _arc,
      snapMinutes: _sm,
      renderAppointment: _ra,
      appointmentClass: _ac,
      weekStartsOn: _ws,
      dayStartHour: _dsh,
      dayEndHour: _deh,
      hourStep: _hs,
      workingHours: _wh,
      nonWorkingDays: _nwd,
      laneHeight: _lh,
      density: _den,
      ...rest
    } = current;

    // w-full, because the grid is a chart: shrink-wrapped to its content it
    // reports a 490px week whose columns are too narrow to read.
    root.className = cn("zen-flex zen-w-full zen-flex-col zen-gap-3", className);
    hint.textContent = loc.t(current.allowRowChange ? "planningCalendar.editHintRows" : "planningCalendar.editHint");

    const view = viewOf();
    const anchor = dateOf();
    const now = current.now ?? new Date();
    const columns = planningColumns(view, anchor, {
      now,
      weekStartsOn: weekStart(),
      dayStartHour: current.dayStartHour,
      dayEndHour: current.dayEndHour,
      hourStep: current.hourStep,
      workingHours: current.workingHours,
      nonWorkingDays: current.nonWorkingDays,
    });
    /* What the lanes DRAW, which is not the view's range once the day view is
       trimmed to working hours: placing against the whole day would put 09:00 a
       third of the way across a grid whose left edge says 08:00. */
    axis = planningAxis(columns, planningRange(view, anchor, weekStart()));
    const marker = nowPct(axis, now);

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

    /* The toolbar is gated on there being rows, not only on `hideToolbar`. With
       no resources and nothing of the caller's in it, Previous / Today / Next
       and the view switcher cannot change anything the user can see. With
       `toolbarActions` it stays: those controls usually decide the rows, and
       hiding them with the rows left the user stuck on an empty calendar.
       Same as Solid and React. */
    if (!current.hideToolbar && (laidOut.length > 0 || current.toolbarActions != null)) {
      body.append(toolbar(view, anchor, now));
    }

    if (laidOut.length === 0) {
      const p = el("p", "zen-m-0 zen-py-6 zen-text-center zen-text-sm zen-text-zen-muted-fg");
      p.append(...toNodes(emptyMessage ?? loc.t("planningCalendar.noResources")));
      body.append(p);
    } else {
      // One horizontal scroller holding the header and every row, so the axis
      // and the blocks under it cannot scroll out of alignment.
      const scroller = el(
        "div",
        "zen-overflow-x-auto zen-rounded-zen-md zen-border zen-border-zen-border",
      );
      const inner = el("div", "zen-min-w-[45rem]");

      const head = el("div", "zen-flex zen-border-b zen-border-zen-border zen-bg-zen-muted");
      head.append(
        el(
          "div",
          "zen-w-40 zen-shrink-0 zen-border-e zen-border-zen-border zen-px-3 zen-py-2 zen-text-xs zen-font-semibold zen-text-zen-muted-fg",
          loc.t("planningCalendar.resource"),
        ),
      );
      const headCols = el("div", "zen-flex zen-flex-1");
      for (const column of columns) {
        const cell = el(
          "div",
          cn(
            "zen-flex-1 zen-border-e zen-border-zen-border zen-px-1 zen-py-2 zen-text-center last:zen-border-e-0",
            column.nonWorking && "zen-bg-zen-muted",
            column.today && "zen-bg-zen-primary-soft",
          ),
        );
        cell.append(el("div", "zen-text-xs zen-font-medium zen-text-zen-foreground", column.label));
        if (column.sublabel) {
          cell.append(el("div", "zen-[font-size:var(--zen-schedule-label-font-size)] zen-text-zen-muted-fg", column.sublabel));
        }
        headCols.append(cell);
      }
      head.append(headCols);
      inner.append(head);

      for (const entry of laidOut) {
        const rowEl = el("div", "zen-flex zen-border-b zen-border-zen-border last:zen-border-b-0");

        const label = el(
          "div",
          "zen-w-40 zen-shrink-0 zen-border-e zen-border-zen-border zen-px-3 zen-py-2",
        );
        label.append(
          el("div", "zen-truncate zen-text-sm zen-font-medium zen-text-zen-foreground", entry.row.title),
        );
        if (entry.row.subtitle) {
          label.append(el("div", "zen-truncate zen-text-xs zen-text-zen-muted-fg", entry.row.subtitle));
        }
        rowEl.append(label);

        /* The lane is the drop target: the gesture hit-tests `data-plan-lane`
           under the pointer, so a block dropped anywhere along its row (or
           another row) lands. */
        const track = el("div", "zen-relative zen-flex-1");
        track.setAttribute("data-plan-lane", entry.row.id);
        track.style.minHeight = `${entry.laneCount * lanePx() + 8}px`;
        laneById.set(entry.row.id, track);

        // The column rules as a background layer rather than as parents of the
        // blocks: a block spanning four hours cannot live inside one column.
        const rules = el("div", "zen-absolute zen-inset-0 zen-flex");
        rules.setAttribute("aria-hidden", "true");
        for (const column of columns) {
          rules.append(
            el(
              "div",
              cn(
                "zen-flex-1 zen-border-e zen-border-zen-border last:zen-border-e-0",
                column.nonWorking && "zen-bg-zen-muted",
                column.today && "zen-bg-zen-primary-soft",
              ),
            ),
          );
        }
        track.append(rules);

        if (marker !== null) {
          const line = el("div", "zen-absolute zen-top-0 zen-bottom-0 zen-w-px zen-bg-zen-error");
          line.setAttribute("aria-hidden", "true");
          line.style.setProperty("inset-inline-start", `${marker}%`);
          track.append(line);
        }

        for (const block of entry.blocks) {
          const { appointment } = block;
          const row = entry.row;
          const canEdit = editable(appointment, row);
          const compact = block.placement.widthPct < TEXT_MIN_WIDTH_PCT;
          /* A real <button> whether or not a handler was passed: these are the
             only things in the grid worth reaching by keyboard, and a div with
             no tabindex takes the whole calendar out of the tab order. */
          const button = document.createElement("button");
          button.type = "button";
          button.setAttribute("data-plan-appointment", appointment.id);
          button.className = cn(
            "zen-absolute zen-flex zen-items-center zen-gap-1 zen-overflow-hidden zen-rounded-zen-sm zen-border zen-px-1.5 zen-text-start zen-text-xs",
            "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
            BLOCK_CLASS[appointment.state ?? "default"],
            // Square off the cut edge so a block continuing past the view does
            // not look like it ends there.
            block.placement.clippedStart && "zen-rounded-s-none zen-border-s-0",
            block.placement.clippedEnd && "zen-rounded-e-none zen-border-e-0",
            current.onAppointmentClick && "hover:zen-brightness-95",
            canEdit && "zen-cursor-grab",
            appointment.busy && "zen-cursor-wait zen-opacity-60",
            current.appointmentClass?.(appointment, row),
          );
          button.style.setProperty("inset-inline-start", `${block.placement.startPct}%`);
          button.style.width = `${block.placement.widthPct}%`;
          button.style.top = `${block.lane * lanePx() + 4}px`;
          button.style.height = `${lanePx() - 6}px`;
          if (canEdit) {
            // A long press starts a touch drag, so it must not select text or
            // open the iOS callout.
            button.style.userSelect = "none";
            button.style.setProperty("-webkit-touch-callout", "none");
            button.setAttribute("aria-describedby", hintId);
            button.setAttribute(
              "aria-keyshortcuts",
              current.allowRowChange
                ? "Alt+ArrowLeft Alt+ArrowRight Alt+ArrowUp Alt+ArrowDown"
                : "Alt+ArrowLeft Alt+ArrowRight",
            );
          }
          if (appointment.busy) button.setAttribute("aria-busy", "true");
          const time = formatTimeRange(appointment.start, appointment.end);
          button.title = `${appointment.title} · ${time}`;

          // The time is in the accessible name, not only the title attribute: a
          // block narrow enough to drop its own label is exactly when someone
          // needs it, and title is not reliably announced.
          button.append(el("span", "zen-sr-only", time));
          if (appointment.busy) button.append(el("span", "zen-sr-only", loc.t("planningCalendar.busy")));

          if (current.renderAppointment) {
            button.append(...toNodes(current.renderAppointment(appointment, { row, compact, timeLabel: time })));
          } else if (!compact) {
            if (appointment.icon) {
              button.append(keep(Icon({ name: appointment.icon, size: 12, class: "zen-shrink-0" })).el);
            }
            button.append(el("span", "zen-truncate zen-font-medium", appointment.title));
            if (appointment.subtitle) {
              button.append(el("span", "zen-truncate zen-opacity-70", appointment.subtitle));
            }
          }

          const handler = current.onAppointmentClick;
          if (handler) on(button, "click", () => handler(appointment, row));

          if (canEdit) {
            on(button, "pointerdown", (e) => {
              startPlanningGesture({
                event: e,
                target: button,
                root,
                axis,
                view,
                snapMinutes: snap(),
                appointment,
                rowId: row.id,
                allowRowChange: !!current.allowRowChange,
                scroller,
                onPreview: (move) => showGhost(button, move),
                onCommit: (move) => propose(appointment, row, move, "pointer"),
              });
            });
            on(button, "keydown", (e) => {
              if (!e.altKey || e.ctrlKey || e.metaKey) return;
              let move: PlanningProposedMove | null = null;
              if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                if (!current.allowRowChange) return;
                const list = current.rows ?? [];
                const next = list[list.findIndex((r) => r.id === row.id) + (e.key === "ArrowDown" ? 1 : -1)];
                if (!next) return;
                move = { start: appointment.start, end: appointment.end, rowId: next.id };
              } else {
                const rtl = getComputedStyle(button).direction === "rtl";
                const at = planningKeyboardMove(appointment, e.key, { view, rtl, snapMinutes: snap() });
                if (!at) return;
                move = { ...at, rowId: row.id };
              }
              e.preventDefault();
              e.stopPropagation();
              propose(appointment, row, move, "keyboard");
            });
          }

          track.append(button);
        }

        rowEl.append(track);
        inner.append(rowEl);
      }

      scroller.append(inner);
      body.append(scroller);
    }

    removeProps?.();
    removeProps = applyProps(root, rest as Record<string, unknown>);

    // Focus back where it was: the block that had it, or the one a keyboard move just proposed.
    const want = pendingFocus && pendingFocus.until > Date.now() ? pendingFocus.id : hadFocus;
    if (want) {
      const target = blockFor(want);
      if (target) {
        target.focus();
        if (pendingFocus?.id === want) pendingFocus = null;
      }
    }
  }

  render();
  disposer.add(() => removeProps?.());
  disposer.add(() => {
    clearGhost();
    for (const comp of owned) comp.destroy();
    owned = [];
    for (const off of blockCleanups) off();
    blockCleanups = [];
  });

  return {
    el: root,
    update(next) {
      current = { ...current, ...next };
      if (pending && next.rows) {
        // Judged against the axis the last render drew: the view has not moved.
        const decision = calendarFollow(pending, next.rows.flatMap((r) => r.appointments), axis);
        if (decision.done) {
          pending = null;
          if (decision.date) moveTo(decision.date);
        }
      }
      // render() puts focus back on the moved block (pendingFocus), in view or not.
      render();
    },
    destroy() {
      disposer.dispose();
      root.remove();
    },
  };
}
