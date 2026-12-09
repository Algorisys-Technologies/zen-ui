import {
  ChangeDetectionStrategy,
  Component,
  TemplateRef,
  booleanAttribute,
  computed,
  effect,
  input,
  numberAttribute,
  output,
  signal,
  untracked,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { cn } from "@algorisys/zen-ui-core/cn";
import { Icon, type IconName } from "../icon/icon";
import { injectLocale, type MessageKey } from "../locale/locale";
import { Popover, PopoverContent, PopoverTrigger } from "../popover/popover";

/**
 * MessagePopover — the Angular port of React's aggregated validation summary.
 *
 *   <zen-message-popover [messages]="messages" (messageSelect)="openTab($event)" />
 *
 * One button that counts the messages and shows the WORST severity present;
 * its Popover lists them, filterable by severity when more than one kind is
 * there. A message with a `targetId` closes the panel and moves focus to that
 * element (scrolling it into view) — the navigation is the point.
 *
 * Built on Popover. The navigation runs in PopoverContent's (closeAutoFocus)
 * and calls `preventDefault()`, as React's onCloseAutoFocus does: that is the
 * hook that runs before Popover returns focus to the trigger, so the field
 * keeps it. React's `className` lands on the trigger (the host is
 * `display: contents`, as ColorPicker's).
 *
 * React's ReactNode `title` / `subtitle` / `description` take a string or a
 * template here, given the message as `$implicit` (a ReactNode inside data is
 * a template — see PORTING.md, Combobox).
 */

/** Severity. Mirrors ObjectState minus "none" — a message always has one. */
export type MessageType = "error" | "warning" | "success" | "info";

/** Text, or a template rendered with the message as `$implicit`. */
type MessageContent = string | TemplateRef<{ $implicit: Message }>;

export interface Message {
  id: string;
  type: MessageType;
  /** The message itself. Keep it short; it is a list row. */
  title: MessageContent;
  /** Usually the field label, so the user knows WHERE the problem is. */
  subtitle?: MessageContent;
  /** Longer explanation, shown under the title. */
  description?: MessageContent;
  /**
   * `id` of the form control this message belongs to. When set, activating the
   * row focuses and scrolls to it. A non-focusable element gets a temporary
   * `tabindex="-1"`, removed on blur.
   */
  targetId?: string;
}

interface Severity {
  type: MessageType;
  icon: IconName;
  label: MessageKey;
  text: string;
}

/* The ORDER is the priority order: the trigger shows the worst thing present.
 * A function rather than a module constant: nothing at module scope (PORTING.md). */
const severities = (): Severity[] => [
  { type: "error", icon: "error", label: "messagePopover.severity.error", text: "zen-text-zen-error" },
  { type: "warning", icon: "warn", label: "messagePopover.severity.warning", text: "zen-text-zen-warning" },
  { type: "success", icon: "check-circle", label: "messagePopover.severity.success", text: "zen-text-zen-success" },
  { type: "info", icon: "info", label: "messagePopover.severity.info", text: "zen-text-zen-info" },
];

/** Focus and reveal the element a message points at (React's navigateTo). */
function navigateTo(targetId: string): void {
  const el = document.getElementById(targetId);
  if (!el) return;
  el.scrollIntoView({ block: "center", behavior: "smooth" });
  if (el.tabIndex < 0 && !el.hasAttribute("tabindex")) {
    el.setAttribute("tabindex", "-1");
    el.addEventListener("blur", () => el.removeAttribute("tabindex"), { once: true });
  }
  el.focus({ preventScroll: true });
}

@Component({
  selector: "zen-message-popover",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Popover, PopoverTrigger, PopoverContent, Icon, NgTemplateOutlet],
  host: { style: "display: contents", "[attr.class]": "null" },
  template: `
    <zen-popover [(open)]="open">
      <button type="button" zenPopoverTrigger [attr.aria-label]="label()" [class]="triggerClasses()">
        <svg zenIcon [name]="worst()?.icon ?? 'info'" [size]="16" [class]="worst()?.text ?? 'zen-text-zen-muted-fg'"></svg>
        <span class="zen-font-medium">{{ messages().length }}</span>
      </button>
      <ng-template zenPopoverContent align="start" panelClass="zen-w-80 zen-p-0" (closeAutoFocus)="onCloseAutoFocus($event)">
        @if (present().length > 1) {
          <div
            role="group"
            [attr.aria-label]="loc.t('messagePopover.filterBySeverity')"
            class="zen-flex zen-flex-wrap zen-gap-1 zen-border-b zen-border-zen-border zen-p-2"
          >
            <button type="button" [attr.aria-pressed]="filter() === 'all'" [class]="chipClass(filter() === 'all')" (click)="filter.set('all')">
              {{ loc.t("messagePopover.all", { count: messages().length }) }}
            </button>
            @for (s of present(); track s.type) {
              <button type="button" [attr.aria-pressed]="filter() === s.type" [class]="chipClass(filter() === s.type)" (click)="filter.set(s.type)">
                <svg zenIcon [name]="s.icon" [size]="12" [class]="s.text"></svg>
                {{ counts()[s.type] }}
              </button>
            }
          </div>
        }
        <div class="zen-overflow-y-auto" [style.max-height.px]="maxBodyHeight()">
          @if (shown().length === 0) {
            <p class="zen-m-0 zen-px-4 zen-py-6 zen-text-center zen-text-sm zen-text-zen-muted-fg">
              {{ emptyMessage() ?? loc.t("messagePopover.noMessages") }}
            </p>
          } @else {
            <ul class="zen-m-0 zen-list-none zen-p-0">
              @for (m of shown(); track m.id) {
                <li class="zen-border-b zen-border-zen-border last:zen-border-b-0">
                  <button type="button" [class]="rowClass(m)" (click)="activate(m)">
                    <svg zenIcon [name]="meta(m.type).icon" [size]="16" [class]="'zen-mt-0.5 zen-shrink-0 ' + meta(m.type).text"></svg>
                    <span class="zen-min-w-0 zen-flex-1">
                      <span class="zen-block zen-font-medium zen-text-zen-foreground">
                        <ng-container [ngTemplateOutlet]="part" [ngTemplateOutletContext]="{ $implicit: m.title, m }" />
                      </span>
                      @if (m.subtitle) {
                        <span class="zen-block zen-text-xs zen-text-zen-muted-fg">
                          <ng-container [ngTemplateOutlet]="part" [ngTemplateOutletContext]="{ $implicit: m.subtitle, m }" />
                        </span>
                      }
                      @if (m.description) {
                        <span class="zen-mt-1 zen-block zen-text-xs zen-leading-relaxed zen-text-zen-muted-fg">
                          <ng-container [ngTemplateOutlet]="part" [ngTemplateOutletContext]="{ $implicit: m.description, m }" />
                        </span>
                      }
                    </span>
                    @if (interactive(m)) {
                      <svg zenIcon name="chevron-right" [size]="14" class="zen-mt-0.5 zen-shrink-0 zen-text-zen-muted-fg"></svg>
                    }
                  </button>
                </li>
              }
            </ul>
          }
        </div>
      </ng-template>
    </zen-popover>

    <ng-template #part let-c let-m="m">
      @if (isTemplate(c)) {
        <ng-container [ngTemplateOutlet]="c" [ngTemplateOutletContext]="{ $implicit: m }" />
      } @else {
        {{ c }}
      }
    </ng-template>
  `,
})
export class MessagePopover {
  readonly messages = input.required<Message[]>();
  /** Turn off the focus/scroll behaviour and handle it entirely yourself. */
  readonly disableNavigation = input(false, { transform: booleanAttribute });
  /** Shown when `messages` (or the filtered list) is empty. Default "No messages". */
  readonly emptyMessage = input<string>();
  /** Max scrollable body height in px. Default 320. */
  readonly maxBodyHeight = input(320, { transform: numberAttribute });
  /** aria-label for the trigger. Default describes the counts. */
  readonly triggerLabel = input<string>();
  /** Classes for the trigger button — React's `className`. */
  readonly userClass = input<string>("", { alias: "class" });
  /**
   * A row was activated. Additive with the default navigation: open a tab or an
   * accordion here AND still land on the field.
   */
  readonly messageSelect = output<Message>();

  protected readonly loc = injectLocale();
  protected readonly open = signal<boolean | undefined>(false);
  protected readonly filter = signal<MessageType | "all">("all");
  private readonly severity = severities();
  /** Where to send focus once the popover has finished closing. */
  private pendingTarget: string | null = null;

  protected readonly counts = computed(() => {
    const c: Record<MessageType, number> = { error: 0, warning: 0, success: 0, info: 0 };
    for (const m of this.messages()) c[m.type]++;
    return c;
  });
  protected readonly worst = computed(() => this.severity.find((s) => this.counts()[s.type] > 0));
  protected readonly present = computed(() => this.severity.filter((s) => this.counts()[s.type] > 0));
  protected readonly shown = computed(() => {
    const f = this.filter();
    return f === "all" ? this.messages() : this.messages().filter((m) => m.type === f);
  });
  protected readonly label = computed(() => {
    const own = this.triggerLabel();
    if (own) return own;
    const n = this.messages().length;
    if (n === 0) return this.loc.t("messagePopover.noMessages");
    const messages = this.loc.t("messagePopover.count", { count: n });
    const worst = this.worst();
    return worst
      ? this.loc.t("messagePopover.countMostSevere", { messages, severity: this.loc.t(worst.label) })
      : messages;
  });
  protected readonly triggerClasses = computed(() =>
    cn(
      "zen-inline-flex zen-items-center zen-gap-2 zen-rounded-zen-md zen-border zen-border-zen-border",
      "zen-bg-zen-background zen-px-3 zen-py-1.5 zen-text-sm zen-cursor-pointer",
      "hover:zen-bg-zen-muted focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
      this.userClass(),
    ),
  );

  constructor() {
    // A filter for a severity that has just disappeared would show an empty
    // list with no way back except "All", so it resets itself (as React's).
    effect(() => {
      const f = this.filter();
      const c = this.counts();
      if (f !== "all" && c[f] === 0) untracked(() => this.filter.set("all"));
    });
  }

  protected meta(type: MessageType): Severity {
    return this.severity.find((s) => s.type === type)!;
  }

  protected interactive(m: Message): boolean {
    return !this.disableNavigation() && !!m.targetId;
  }

  protected isTemplate(c: unknown): c is TemplateRef<unknown> {
    return c instanceof TemplateRef;
  }

  protected rowClass(m: Message): string {
    return cn(
      "zen-flex zen-w-full zen-items-start zen-gap-2.5 zen-border-0 zen-bg-transparent",
      "zen-px-4 zen-py-2.5 zen-text-start zen-text-sm",
      "focus-visible:zen-outline-none focus-visible:zen-bg-zen-muted",
      this.interactive(m) ? "zen-cursor-pointer hover:zen-bg-zen-muted" : "zen-cursor-default",
    );
  }

  protected chipClass(active: boolean): string {
    return cn(
      "zen-inline-flex zen-items-center zen-gap-1 zen-rounded-zen-full zen-border zen-px-2 zen-py-0.5",
      "zen-text-xs zen-cursor-pointer focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
      active
        ? "zen-border-zen-primary zen-bg-zen-primary-soft zen-text-zen-primary-soft-fg"
        : "zen-border-zen-border zen-bg-zen-background zen-text-zen-muted-fg hover:zen-bg-zen-muted",
    );
  }

  protected activate(m: Message): void {
    this.messageSelect.emit(m);
    if (!this.disableNavigation() && m.targetId) {
      this.pendingTarget = m.targetId;
      this.open.set(false);
    }
  }

  /**
   * Navigate here, as React does in onCloseAutoFocus: it runs before Popover
   * restores focus, and preventDefault() opts out of that restoration. (This
   * Popover already skips restoring once focus has left the panel, so the
   * call is the contract rather than the fix — measured by a negative control
   * that removed it and still passed; React's Radix needs it.)
   */
  protected onCloseAutoFocus(e: Event): void {
    const target = this.pendingTarget;
    this.pendingTarget = null;
    if (!target) return;
    e.preventDefault();
    navigateTo(target);
  }
}
