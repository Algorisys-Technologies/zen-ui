import { ChangeDetectionStrategy, Component, computed, input, output, signal } from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import { PRODUCTION_DRAG_TYPE } from "@algorisys/zen-ui-core/reschedule";
import { durationMessage } from "@algorisys/zen-ui-core/state-timeline";
import { Button } from "../button/button";
import { NativeSelect } from "../native-select/native-select";
import { injectLocale } from "../locale/locale";

/**
 * ScheduleBacklog — the Angular port of React's list of work not yet on the
 * schedule, which a planner places onto a ProductionSchedule.
 *
 *   <zen-schedule-backlog [items]="unplaced" [resources]="machines" (place)="book($event)" />
 *   <zen-production-schedule … (place)="book($event)" />
 *
 * Two ways in, because a drag is not the only way to plan. Each item drags
 * (the payload is its id, under `PRODUCTION_DRAG_TYPE`) onto a ProductionSchedule
 * row that listens to `(place)`; and each has a Place button that asks for a
 * resource and books it at the end — the route a keyboard, a screen reader and
 * a touch screen can take. Overdue work sorts to the top, then by due date.
 *
 * It does not change the plan: `(place)` hands you `{ operationId, resourceId,
 * start? }` (no `start` from the button: "at the end of that resource").
 */

export interface BacklogItem {
  id: string;
  name: string;
  order?: string;
  /** Run length in minutes, shown as a duration. */
  runMinutes?: number;
  due?: Date;
}

@Component({
  selector: "zen-schedule-backlog",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Button, NativeSelect],
  host: { style: "display: contents", "[attr.class]": "null" },
  template: `
    <section [class]="classes()" [attr.aria-label]="loc.t('scheduleBacklog.label')">
      <div class="zen-flex zen-flex-col zen-gap-0.5">
        <h3 class="zen-m-0 zen-text-sm zen-font-semibold zen-text-zen-foreground">{{ loc.t("scheduleBacklog.label") }}</h3>
        @if (items().length) {
          <span class="zen-text-xs zen-text-zen-foreground">{{ loc.t("scheduleBacklog.count", { count: items().length }) }}</span>
          <span class="zen-text-xs zen-text-zen-muted-fg">{{ loc.t("scheduleBacklog.hint") }}</span>
        } @else {
          <span class="zen-text-xs zen-text-zen-muted-fg">{{ loc.t("scheduleBacklog.empty") }}</span>
        }
      </div>
      <ul class="zen-m-0 zen-flex zen-list-none zen-flex-col zen-gap-2 zen-p-0">
        @for (item of sorted(); track item.id) {
          <li
            draggable="true"
            [attr.data-backlog-item]="item.id"
            [class]="itemClass(item)"
            (dragstart)="onDragStart($event, item)"
          >
            <div class="zen-flex zen-items-start zen-justify-between zen-gap-2">
              <div class="zen-flex zen-min-w-0 zen-flex-col">
                <span class="zen-text-sm zen-font-medium zen-text-zen-foreground">{{ item.name }}</span>
                <span class="zen-text-xs zen-tabular-nums zen-text-zen-muted-fg">{{ meta(item) }}</span>
                @if (item.due) {
                  <span [class]="dueClass(item)">{{ dueText(item, item.due) }}</span>
                }
              </div>
              @if (placing() !== item.id) {
                <button zenButton variant="outline" (click)="startPlacing(item.id)">{{ loc.t("scheduleBacklog.place") }}</button>
              }
            </div>
            @if (placing() === item.id) {
              <div class="zen-flex zen-flex-wrap zen-items-end zen-gap-2">
                <label class="zen-flex zen-flex-col zen-gap-1 zen-text-xs zen-font-medium zen-text-zen-muted-fg">
                  {{ loc.t("scheduleBacklog.placeOn") }}
                  <select zenNativeSelect class="zen-min-w-40" (change)="target.set($any($event.target).value)">
                    <option value="" disabled [selected]="target() === ''">—</option>
                    @for (r of resources(); track r.id) {
                      <option [value]="r.id" [selected]="target() === r.id">{{ r.name }}</option>
                    }
                  </select>
                </label>
                <button zenButton [disabled]="!target()" (click)="placeAtEnd(item.id)">{{ loc.t("scheduleBacklog.placeAtEnd") }}</button>
                <button zenButton variant="ghost" (click)="placing.set(undefined)">{{ loc.t("scheduleBacklog.cancel") }}</button>
              </div>
            }
          </li>
        }
      </ul>
    </section>
  `,
})
export class ScheduleBacklog {
  readonly items = input.required<BacklogItem[]>();
  /** Where the Place button can put an item. */
  readonly resources = input.required<{ id: string; name: string }[]>();
  /** What "overdue" is measured against. Default: now. */
  readonly now = input<Date | number>();
  /** The zone the due dates are shown in. Default: the browser's. */
  readonly timeZone = input<string>();
  readonly userClass = input<string>("", { alias: "class" });
  /** React's `onPlace`. `start` is set by a drop, absent from the Place button. */
  readonly place = output<{ operationId: string; resourceId: string; start?: Date }>();

  protected readonly loc = injectLocale();
  protected readonly placing = signal<string | undefined>(undefined);
  protected readonly target = signal("");

  protected readonly classes = computed(() => cn("zen-flex zen-flex-col zen-gap-2", this.userClass()));
  private readonly nowMs = computed(() => +(this.now() ?? Date.now()));

  private overdue(item: BacklogItem): boolean {
    return !!item.due && item.due.getTime() < this.nowMs();
  }
  /** Overdue first, then by due date (none last), then as given. */
  protected readonly sorted = computed(() => {
    const now = this.nowMs();
    const late = (i: BacklogItem) => Number(!!i.due && i.due.getTime() < now);
    return this.items()
      .map((item, index) => ({ item, index }))
      .sort(
        (a, b) =>
          late(b.item) - late(a.item) ||
          (a.item.due?.getTime() ?? Infinity) - (b.item.due?.getTime() ?? Infinity) ||
          a.index - b.index,
      )
      .map((x) => x.item);
  });

  protected itemClass(item: BacklogItem): string {
    return cn(
      "zen-flex zen-flex-col zen-gap-2 zen-rounded-zen-md zen-border zen-border-solid zen-bg-zen-background zen-p-3 zen-cursor-grab active:zen-cursor-grabbing",
      this.overdue(item) ? "zen-border-zen-error" : "zen-border-zen-border",
    );
  }
  protected dueClass(item: BacklogItem): string {
    return cn("zen-text-xs zen-tabular-nums", this.overdue(item) ? "zen-font-medium zen-text-zen-error" : "zen-text-zen-foreground");
  }
  protected meta(item: BacklogItem): string {
    const run = item.runMinutes ? this.run(item.runMinutes) : null;
    return [item.order, run].filter(Boolean).join(" · ");
  }
  private run(min: number): string {
    const d = durationMessage(min * 60_000);
    return this.loc.t(d.key, d.values);
  }
  protected dueText(item: BacklogItem, due: Date): string {
    const date = new Intl.DateTimeFormat(this.loc.locale(), {
      weekday: "short",
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: this.timeZone(),
    }).format(due);
    return (this.overdue(item) ? `${this.loc.t("scheduleBacklog.overdue")} · ` : "") + this.loc.t("scheduleBacklog.due", { date });
  }

  protected onDragStart(e: DragEvent, item: BacklogItem): void {
    if (!e.dataTransfer) return;
    e.dataTransfer.setData(PRODUCTION_DRAG_TYPE, item.id);
    e.dataTransfer.setData("text/plain", item.name);
    e.dataTransfer.effectAllowed = "move";
  }
  protected startPlacing(id: string): void {
    this.placing.set(id);
    this.target.set("");
  }
  protected placeAtEnd(id: string): void {
    this.place.emit({ operationId: id, resourceId: this.target() });
    this.placing.set(undefined);
  }
}
