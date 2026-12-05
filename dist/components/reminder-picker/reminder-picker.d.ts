import * as React from "react";
/**
 * ReminderPicker — "10 minutes before, 1 day before".
 *
 *   <ReminderPicker value={reminders} onChange={setReminders} />
 *
 * Edits a list of minutes-before-the-start, the shape EventCalendar's
 * `reminders` takes. The list it hands back is always sorted, de-duplicated and
 * whole. Presets cover the usual choices; "Custom…" takes any amount of
 * minutes, hours, days or weeks. It edits reminders; it does not send them.
 */
export interface ReminderPickerProps {
    /** Controlled list, in minutes before the start. */
    value?: number[];
    defaultValue?: number[];
    onChange?: (minutes: number[]) => void;
    /** What the Add list offers, in minutes. Default 0, 5, 10, 15, 30 minutes, 1 and 2 hours, 1 and 2 days, 1 week. */
    presets?: number[];
    /** Most reminders allowed; Add disappears at the limit. Default 5. */
    max?: number;
    /** The field's name. Default "Reminders". */
    label?: string;
    disabled?: boolean;
    className?: string;
}
export declare function ReminderPicker({ value: valueProp, defaultValue, onChange, presets, max: maxProp, label: fieldLabel, disabled, className, }: ReminderPickerProps): React.JSX.Element;
//# sourceMappingURL=reminder-picker.d.ts.map