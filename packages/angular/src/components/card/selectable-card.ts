import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  booleanAttribute,
  computed,
  inject,
  input,
  viewChild,
  type OnInit,
} from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import { provideValueAccessor } from "../../lib/value-accessor";
import { RadioGroup, type RadioGroupOption } from "../radio-group/radio-group";

/**
 * SelectableCardGroup + SelectableCard — the radio-as-a-card pattern for
 * onboarding "pick one" questions (goal, plan, use-case pickers): a bigger
 * target, room for an icon and a description.
 *
 *   <zen-selectable-card-group [(value)]="goal" aria-label="What do you want to do first?">
 *     <zen-selectable-card value="invoice" title="Send invoices">
 *       <svg icon …></svg>
 *       Bill customers and track payments.
 *     </zen-selectable-card>
 *   </zen-selectable-card-group>
 *
 * The group IS a RadioGroup (React builds both on Radix RadioGroup): one tab
 * stop, arrows move and select (Left/Right flipped in RTL), Space selects,
 * `disabled` per card or for the group, `[(value)]` / `defaultValue`, and
 * reactive, template and signal forms. Each card is one
 * `<button role="radio">` holding the whole surface.
 */
@Component({
  selector: "zen-selectable-card-group",
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [provideValueAccessor(SelectableCardGroup), { provide: RadioGroup, useExisting: SelectableCardGroup }],
  template: `<ng-content />`,
})
export class SelectableCardGroup extends RadioGroup {
  protected override readonly classes = computed(() => cn("zen-grid zen-gap-3", this.userClass()));
}

/**
 * One choice. The host is `display: contents`, so `id`, `aria-*` and `class`
 * land on the `<button role="radio">`, as on React's Radix item. `title` is
 * the card's heading (never a native tooltip); project `[icon]` and `[badge]`
 * elements for those slots, and anything else is the description.
 */
@Component({
  selector: "zen-selectable-card",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    style: "display: contents",
    "[attr.id]": "null",
    "[attr.title]": "null",
    "[attr.aria-label]": "null",
    "[attr.aria-labelledby]": "null",
  },
  template: `
    <button
      #btn
      type="button"
      role="radio"
      [attr.id]="id() ?? null"
      [attr.aria-label]="ariaLabel() ?? null"
      [attr.aria-labelledby]="ariaLabelledby() ?? null"
      [attr.aria-checked]="checked()"
      [attr.data-state]="checked() ? 'checked' : 'unchecked'"
      [attr.data-disabled]="isDisabled() ? '' : null"
      [disabled]="isDisabled()"
      [attr.value]="value()"
      [attr.tabindex]="group.tabStop() === this ? 0 : -1"
      [class]="classes()"
      (click)="group.select(value())"
      (focus)="group.itemFocused(this)"
      (keydown.enter)="$event.preventDefault()"
    >
      <div class="zen-flex zen-items-start zen-gap-3">
        <!-- Hidden while nothing is projected: React renders the slot only when given. -->
        <span
          aria-hidden="true"
          class="zen-inline-flex zen-items-center zen-justify-center zen-flex-shrink-0 zen-h-8 zen-w-8 zen-rounded-zen-sm zen-bg-zen-muted zen-text-zen-muted-fg group-data-[state=checked]:zen-bg-zen-primary group-data-[state=checked]:zen-text-zen-primary-fg empty:zen-hidden"
          ><ng-content select="[icon]"
        /></span>
        <div class="zen-flex-1 zen-min-w-0">
          <div class="zen-flex zen-items-center zen-gap-2">
            @if (title()) {
              <span class="zen-text-sm zen-font-semibold zen-text-zen-foreground">{{ title() }}</span>
            }
            <span class="zen-ml-auto empty:zen-hidden"><ng-content select="[badge]" /></span>
          </div>
          <div class="zen-text-xs zen-text-zen-muted-fg zen-mt-1 zen-leading-relaxed empty:zen-hidden"><ng-content /></div>
        </div>
      </div>
      @if (checked()) {
        <span
          data-state="checked"
          class="zen-absolute zen-top-2.5 zen-end-2.5 zen-inline-flex zen-items-center zen-justify-center zen-h-5 zen-w-5 zen-rounded-zen-full zen-bg-zen-primary zen-text-zen-primary-fg"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </span>
      }
    </button>
  `,
})
export class SelectableCard implements OnInit, RadioGroupOption {
  protected readonly group = inject(RadioGroup);
  /** @internal */
  readonly host = inject(ElementRef).nativeElement as HTMLElement;
  readonly value = input.required<string>();
  /** The card's heading. */
  readonly title = input<string>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly id = input<string>();
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly ariaLabelledby = input<string>(undefined, { alias: "aria-labelledby" });
  readonly userClass = input<string>("", { alias: "class" });

  private readonly btn = viewChild<ElementRef<HTMLButtonElement>>("btn");
  /** @internal */
  readonly isDisabled = computed(() => this.group.isDisabled() || this.disabled());
  protected readonly checked = computed(() => this.group.selected() === this.value());
  protected readonly classes = computed(() =>
    cn(
      "zen-group zen-relative zen-w-full zen-text-start",
      "zen-rounded-zen-md zen-border-2 zen-border-zen-border zen-bg-zen-background",
      "zen-p-4 zen-cursor-pointer zen-transition-colors",
      "hover:zen-border-zen-muted-fg",
      "data-[state=checked]:zen-border-zen-primary data-[state=checked]:zen-bg-zen-primary-soft",
      "disabled:zen-cursor-not-allowed disabled:zen-opacity-50 disabled:hover:zen-border-zen-border",
      "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-offset-2",
      this.userClass(),
    ),
  );

  constructor() {
    inject(DestroyRef).onDestroy(() => this.group.unregister(this));
  }

  /** Registered once its inputs are set: the group reads `value()`. */
  ngOnInit(): void {
    this.group.register(this);
  }

  /** @internal */
  button(): HTMLButtonElement | undefined {
    return this.btn()?.nativeElement;
  }

  /** Focus the card. */
  focus(): void {
    this.button()?.focus();
  }
}
