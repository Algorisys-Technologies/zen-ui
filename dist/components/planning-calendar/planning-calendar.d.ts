import * as React from "react";
import type { IconName } from "../../_core/icons";
import { type PlanningView, type Weekday } from "../../_core/index";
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
/** Row height per lane. A block is 24px tall; lanes stack inside the row. */
import { type Density } from "../../_core/density";
export declare const PlanningCalendar: ({ rows, defaultView, view: viewProp, onViewChange, views, defaultDate, date: dateProp, onDateChange, onAppointmentClick, now: nowProp, hideToolbar, emptyMessage, toolbarActions, onAppointmentChange, canEditAppointment, allowRowChange, snapMinutes, renderAppointment, appointmentClassName, weekStartsOn, dayStartHour, dayEndHour, hourStep, workingHours, nonWorkingDays, laneHeight, density, className, }: PlanningCalendarProps) => React.JSX.Element;
//# sourceMappingURL=planning-calendar.d.ts.map