import * as React from "react";
import type { Weekday } from "../../_core/event-calendar";
/**
 * RecurrencePicker — "Every 2 weeks on Monday and Wednesday, until 31 August".
 *
 *   <RecurrencePicker start={event.start} value={rule} onChange={setRule} />
 *
 * A form over an iCalendar RRULE string (no "RRULE:" prefix), relative to the
 * event's `start`; `null` is "does not repeat". Pair the value with
 * `expandRecurrence` to draw the occurrences in EventCalendar.
 *
 * It never rewrites a rule it cannot show: a rule set elsewhere that this form
 * cannot represent is kept exactly as it was and labelled "Custom rule" until
 * the user picks something else. The mapping is core's recurrence-form.
 */
export interface RecurrencePickerProps {
    /** The first occurrence: what weekly, monthly and yearly are measured from. */
    start: Date;
    /** Controlled RRULE, or null for "does not repeat". */
    value?: string | null;
    defaultValue?: string | null;
    onChange?: (rule: string | null) => void;
    /** The field's name. Default "Repeat". */
    label?: string;
    disabled?: boolean;
    /** Order of the weekday buttons. Default 1 (Monday). */
    weekStartsOn?: Weekday;
    className?: string;
}
export declare function RecurrencePicker({ start, value: valueProp, defaultValue, onChange, label, disabled, weekStartsOn, className, }: RecurrencePickerProps): React.JSX.Element;
//# sourceMappingURL=recurrence-picker.d.ts.map