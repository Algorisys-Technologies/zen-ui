import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import { agendaGroups, eventCalendarRange, type AgendaItem } from "@algorisys/zen-ui-core/event-calendar";
import { CalendarEventItem } from "./event-calendar-item";
import { CalendarContext, type CalendarEvent, sameDay } from "./event-calendar-model";

/** One day's events as a list: the agenda's rows, and the month's "+N more" panel. */
@Component({
  selector: "ul[zenCalendarDayList]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CalendarEventItem],
  host: { class: "zen-m-0 zen-flex zen-list-none zen-flex-col zen-gap-0.5 zen-p-0" },
  template: `
    @for (row of rows(); track row.event.id) {
      <li class="zen-flex zen-min-w-0 zen-items-center zen-gap-3 zen-rounded-zen-sm hover:zen-bg-zen-muted">
        <span class="zen-w-32 zen-shrink-0 zen-ps-1.5 zen-text-xs zen-tabular-nums zen-text-zen-muted-fg" aria-hidden="true">{{
          row.item.allDay ? ctx.loc.t("eventCalendar.allDay") : ctx.timeLabel(row.event)
        }}</span>
        <div
          zenCalendarEventItem
          [event]="row.event"
          variant="row"
          [continuesBefore]="row.item.continuesBefore"
          [continuesAfter]="row.item.continuesAfter"
          class="zen-min-h-8 zen-flex-1"
        ></div>
      </li>
    }
  `,
})
export class CalendarDayList {
  protected readonly ctx = inject(CalendarContext);
  readonly events = input.required<CalendarEvent[]>();
  readonly items = input.required<AgendaItem[]>();
  protected readonly rows = computed(() => this.items().map((item) => ({ item, event: this.events()[item.index] })));
}

@Component({
  selector: "zen-event-calendar-agenda",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CalendarDayList],
  host: { class: "zen-block zen-rounded-zen-md zen-border zen-border-zen-border" },
  template: `
    @for (group of groups(); track group.date.getTime()) {
      <section [attr.aria-label]="heading(group.date)" [class]="sectionClass(group.date)">
        <p aria-hidden="true" [class]="headingClass(group.date)">{{ heading(group.date) }}</p>
        <ul zenCalendarDayList [events]="ctx.events()" [items]="group.items"></ul>
      </section>
    } @empty {
      <p class="zen-m-0 zen-py-10 zen-text-center zen-text-sm zen-text-zen-muted-fg">{{
        ctx.emptyMessage() ?? ctx.loc.t("eventCalendar.noEvents")
      }}</p>
    }
  `,
})
export class CalendarAgenda {
  protected readonly ctx = inject(CalendarContext);
  protected readonly groups = computed(() =>
    agendaGroups(this.ctx.events(), eventCalendarRange("agenda", this.ctx.anchor(), this.ctx.options())),
  );
  private readonly headingFormat = computed(
    () => new Intl.DateTimeFormat(this.ctx.loc.locale(), { weekday: "long", day: "numeric", month: "long" }),
  );

  protected heading(d: Date): string {
    return this.headingFormat().format(d);
  }

  protected sectionClass(d: Date): string {
    return cn(
      "zen-flex zen-flex-col zen-gap-1 zen-border-b zen-border-zen-border zen-px-3 zen-py-2 last:zen-border-b-0",
      this.ctx.dayClass()?.(d),
    );
  }

  protected headingClass(d: Date): string {
    return cn(
      "zen-m-0 zen-text-sm zen-font-semibold",
      sameDay(d, this.ctx.nowDate()) ? "zen-text-zen-primary" : "zen-text-zen-foreground",
    );
  }
}
