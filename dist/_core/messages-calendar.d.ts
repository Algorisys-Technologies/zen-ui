/**
 * EventCalendar's, RecurrencePicker's and ReminderPicker's words, and
 * describeRecurrence's / describeReminder's.
 *
 * Kept out of the base catalogue so a component that does not show a calendar
 * does not carry these words. They are registered (message-registry.ts) by the
 * modules that use them, with an explicit `registerMessages(CALENDAR_MESSAGES)`
 * call at load, not a bare side-effect import that a bundler may drop.
 */
export declare const CALENDAR_MESSAGES: {
    readonly "eventCalendar.calendar": "Calendar";
    readonly "eventCalendar.previous": "Previous";
    readonly "eventCalendar.today": "Today";
    readonly "eventCalendar.next": "Next";
    readonly "eventCalendar.view": "View";
    readonly "eventCalendar.views.month": "Month";
    readonly "eventCalendar.views.week": "Week";
    readonly "eventCalendar.views.workWeek": "Work week";
    readonly "eventCalendar.views.day": "Day";
    readonly "eventCalendar.views.agenda": "Agenda";
    readonly "eventCalendar.allDay": "All day";
    readonly "eventCalendar.more": "+{count} more";
    readonly "eventCalendar.moreLabel": "{date}: {count, plural, one {# more event} other {# more events}}";
    readonly "eventCalendar.noEvents": "Nothing scheduled";
    readonly "eventCalendar.goToDay": "Go to {date}";
    readonly "eventCalendar.eventsOn": "Events on {date}";
    readonly "eventCalendar.repeats": "Repeats";
    readonly "eventCalendar.reminders": "{count, plural, one {# reminder} other {# reminders}}";
    readonly "eventCalendar.task": "Task";
    readonly "eventCalendar.done": "Done";
    readonly "eventCalendar.markDone": "Mark {title} done";
    readonly "eventCalendar.markNotDone": "Mark {title} not done";
    readonly "eventCalendar.continues": "continues";
    readonly "eventCalendar.details": ", {details}";
    readonly "eventCalendar.slot": "{date}, {time}";
    readonly "eventCalendar.newEvent": "New event: {time}";
    readonly "eventCalendar.proposed": "{title}: {time}";
    readonly "eventCalendar.editHint": "Alt+arrow keys move, Alt+Shift+Up and Down change the end";
    readonly "eventCalendar.slotHint": "Arrow keys move, Shift+Up and Down change the length, Enter creates, Shift+Enter creates an all-day event";
    readonly "eventCalendar.timeGrid": "Time grid";
    readonly "eventCalendar.allDayEvents": "All-day events";
    readonly "recurrence.none": "Does not repeat";
    readonly "recurrence.custom": "Custom rule";
    readonly "recurrence.everyDays": "{n, plural, one {Every day} other {Every # days}}";
    readonly "recurrence.everyWeeks": "{n, plural, one {Every week} other {Every # weeks}}";
    readonly "recurrence.everyMonths": "{n, plural, one {Every month} other {Every # months}}";
    readonly "recurrence.everyYears": "{n, plural, one {Every year} other {Every # years}}";
    readonly "recurrence.on": "{every} on {when}";
    readonly "recurrence.onDay": "{every} on day {day}";
    readonly "recurrence.onNth": "{every} on the {nth} {weekday}";
    readonly "recurrence.onLastDay": "{every} on the last day";
    readonly "recurrence.nth1": "first";
    readonly "recurrence.nth2": "second";
    readonly "recurrence.nth3": "third";
    readonly "recurrence.nth4": "fourth";
    readonly "recurrence.nthLast": "last";
    readonly "recurrence.times": "{rule}, {count, plural, one {once} other {# times}}";
    readonly "recurrence.until": "{rule}, until {date}";
    readonly "reminder.atStart": "At the start";
    readonly "reminder.minutes": "{n, plural, one {# minute before} other {# minutes before}}";
    readonly "reminder.hours": "{n, plural, one {# hour before} other {# hours before}}";
    readonly "reminder.days": "{n, plural, one {# day before} other {# days before}}";
    readonly "reminder.weeks": "{n, plural, one {# week before} other {# weeks before}}";
    readonly "recurrencePicker.repeat": "Repeat";
    readonly "recurrencePicker.every": "Every";
    readonly "recurrencePicker.unit.days": "{n, plural, one {day} other {days}}";
    readonly "recurrencePicker.unit.weeks": "{n, plural, one {week} other {weeks}}";
    readonly "recurrencePicker.unit.months": "{n, plural, one {month} other {months}}";
    readonly "recurrencePicker.unit.years": "{n, plural, one {year} other {years}}";
    readonly "recurrencePicker.daily": "Daily";
    readonly "recurrencePicker.weekly": "Weekly";
    readonly "recurrencePicker.monthly": "Monthly";
    readonly "recurrencePicker.yearly": "Yearly";
    readonly "recurrencePicker.onDays": "On";
    readonly "recurrencePicker.monthlyOn": "On";
    readonly "recurrencePicker.monthlyDay": "Day {day}";
    readonly "recurrencePicker.monthlyNth": "The {nth} {weekday}";
    readonly "recurrencePicker.monthlyLastDay": "The last day";
    readonly "recurrencePicker.ends": "Ends";
    readonly "recurrencePicker.never": "Never";
    readonly "recurrencePicker.after": "After";
    readonly "recurrencePicker.occurrences": "{n, plural, one {occurrence} other {occurrences}}";
    readonly "recurrencePicker.onDate": "On";
    readonly "recurrencePicker.endDate": "End date";
    readonly "recurrencePicker.replaceCustom": "This rule was set elsewhere and is kept as it is. Choose a repeat above to replace it.";
    readonly "reminderPicker.reminders": "Reminders";
    readonly "reminderPicker.add": "Add reminder";
    readonly "reminderPicker.custom": "Custom…";
    readonly "reminderPicker.remove": "Remove reminder: {label}";
    readonly "reminderPicker.amount": "Amount";
    readonly "reminderPicker.unit": "Unit";
    readonly "reminderPicker.addCustom": "Add";
    readonly "reminderPicker.none": "No reminders";
    readonly "reminderPicker.unit.minutes": "minutes before";
    readonly "reminderPicker.unit.hours": "hours before";
    readonly "reminderPicker.unit.days": "days before";
    readonly "reminderPicker.unit.weeks": "weeks before";
};
