import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  model,
} from "@angular/core";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@algorisys/zen-ui-core/cn";
import { rovingFocus } from "../../lib/roving-focus";
import { uniqueId } from "../../lib/id";

/**
 * Tabs — the Angular port of React's Radix-backed compound Tabs.
 *
 *   <zen-tabs defaultValue="overview">
 *     <zen-tabs-list>
 *       <button zenTabsTrigger value="overview">Overview</button>
 *       <button zenTabsTrigger value="activity">Activity</button>
 *     </zen-tabs-list>
 *     <zen-tabs-content value="overview">…</zen-tabs-content>
 *     <zen-tabs-content value="activity">…</zen-tabs-content>
 *   </zen-tabs>
 *
 * `[(value)]` for controlled use. Same DOM contract as Radix: role=tablist /
 * tab / tabpanel, `data-state="active|inactive"`, one tab stop with arrow keys
 * (flipped in RTL), Home/End, and `activationMode="automatic"` selecting on
 * focus.
 *
 * Inactive panels are `hidden`, not unmounted: Angular instantiates projected
 * content whether or not it is shown. Wrap heavy panel content in `@defer` or
 * an `@if` on the value when that matters.
 *
 * `variant` set on the list reaches its triggers (a trigger's own `variant`
 * still wins). React and Solid make you set it on both — vanilla's port
 * flagged that as a bug, and DI makes the fix free here.
 */

export const tabsListVariants = cva("zen-inline-flex zen-items-stretch", {
  variants: {
    variant: {
      underline: "zen-border-b zen-border-zen-border zen-w-full zen-gap-1",
      pills: "zen-rounded-zen-md zen-bg-zen-muted zen-p-1 zen-gap-1",
    },
    orientation: {
      // flex-wrap so many tabs wrap to more rows instead of clipping.
      horizontal: "zen-flex-row zen-flex-wrap",
      vertical: "zen-flex-col zen-items-start",
    },
  },
  compoundVariants: [
    { variant: "underline", orientation: "vertical", class: "zen-border-b-0 zen-border-r zen-border-zen-border" },
    { variant: "pills", orientation: "vertical", class: "zen-items-stretch" },
  ],
  defaultVariants: { variant: "underline", orientation: "horizontal" },
});

export const tabsTriggerVariants = cva(
  [
    "zen-inline-flex zen-items-center zen-justify-center zen-whitespace-nowrap",
    "zen-text-sm zen-font-medium",
    "zen-border-0 zen-bg-transparent zen-cursor-pointer",
    "zen-transition-colors",
    "disabled:zen-opacity-50 disabled:zen-cursor-not-allowed",
    "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-inset",
  ].join(" "),
  {
    variants: {
      variant: {
        underline: [
          "zen-px-3 zen-py-2 -zen-mb-px zen-text-zen-muted-fg",
          "zen-border-b-2 zen-border-transparent",
          "hover:zen-text-zen-foreground",
          "data-[state=active]:zen-text-zen-primary data-[state=active]:zen-border-zen-primary",
        ].join(" "),
        pills: [
          "zen-px-3 zen-py-1.5 zen-rounded-zen-sm zen-text-zen-muted-fg",
          "hover:zen-text-zen-foreground",
          "data-[state=active]:zen-bg-zen-background data-[state=active]:zen-text-zen-foreground data-[state=active]:zen-shadow-zen-xs",
        ].join(" "),
      },
    },
    defaultVariants: { variant: "underline" },
  },
);

export type TabsListVariant = NonNullable<VariantProps<typeof tabsListVariants>["variant"]>;
export type TabsOrientation = "horizontal" | "vertical";

@Component({
  selector: "zen-tabs",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[attr.data-orientation]": "orientation()",
    "[attr.dir]": "dir() ?? null",
    "[class]": "userClass()",
  },
  template: `<ng-content />`,
})
export class Tabs {
  /** The selected tab. Two-way: `[(value)]`. */
  readonly value = model<string | undefined>(undefined);
  readonly defaultValue = input<string>();
  readonly orientation = input<TabsOrientation>("horizontal");
  readonly dir = input<"ltr" | "rtl">();
  /** `automatic` selects a tab when it receives focus; `manual` waits for Enter/Space/click. */
  readonly activationMode = input<"automatic" | "manual">("automatic");
  readonly userClass = input<string>("", { alias: "class" });

  /** @internal */
  readonly baseId = uniqueId("zen-tabs");
  /** @internal The value in force: the controlled one if given, else internal state. */
  readonly selected = linkedSignal(() => this.value() ?? this.defaultValue());

  /** @internal */
  select(value: string): void {
    this.selected.set(value);
    this.value.set(value);
  }
}

@Component({
  selector: "zen-tabs-list",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: "tablist",
    "[attr.aria-orientation]": "effectiveOrientation()",
    "[attr.data-orientation]": "effectiveOrientation()",
    "[attr.data-variant]": "variant()",
    "[class]": "classes()",
  },
  template: `<ng-content />`,
})
export class TabsList {
  private readonly tabs = inject(Tabs);
  readonly variant = input<TabsListVariant>("underline");
  /** Defaults to the parent `<zen-tabs>`'s orientation. */
  readonly orientation = input<TabsOrientation>();
  readonly loop = input(true, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });

  /** @internal */
  readonly effectiveOrientation = computed(() => this.orientation() ?? this.tabs.orientation());
  protected readonly classes = computed(() =>
    cn(tabsListVariants({ variant: this.variant(), orientation: this.effectiveOrientation() }), this.userClass()),
  );

  constructor() {
    const host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
    const triggers = () =>
      Array.from(host.querySelectorAll<HTMLElement>('[role="tab"]')).filter(
        (t) => !(t as HTMLButtonElement).disabled,
      );
    const roving = rovingFocus(host, {
      items: triggers,
      orientation: this.effectiveOrientation,
      dir: () => (this.tabs.dir() ?? (getComputedStyle(host).direction === "rtl" ? "rtl" : "ltr")),
      loop: this.loop,
      onFocus: (el) => {
        if (this.tabs.activationMode() === "automatic") {
          const v = el.getAttribute("data-value");
          if (v !== null) this.tabs.select(v);
        }
      },
    });
    inject(DestroyRef).onDestroy(roving.cleanup);
    // Keep the single tab stop on the selected trigger as the value changes.
    const sync = () => roving.sync(host.querySelector<HTMLElement>('[role="tab"][data-state="active"]'));
    afterNextRender(sync);
    effect(() => {
      this.tabs.selected();
      queueMicrotask(sync);
    });
  }
}

@Component({
  selector: "button[zenTabsTrigger]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    type: "button",
    role: "tab",
    "[id]": "triggerId()",
    "[attr.aria-controls]": "contentId()",
    "[attr.aria-selected]": "active()",
    "[attr.data-state]": "active() ? 'active' : 'inactive'",
    "[attr.data-value]": "value()",
    "[attr.data-orientation]": "list?.effectiveOrientation() ?? tabs.orientation()",
    "[attr.disabled]": "disabled() ? '' : null",
    "[attr.data-disabled]": "disabled() ? '' : null",
    "[class]": "classes()",
    "(click)": "!disabled() && tabs.select(value())",
  },
  template: `<ng-content />`,
})
export class TabsTrigger {
  protected readonly tabs = inject(Tabs);
  protected readonly list = inject(TabsList, { optional: true });
  readonly value = input.required<string>();
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Defaults to the list's variant. */
  readonly variant = input<TabsListVariant>();
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly active = computed(() => this.tabs.selected() === this.value());
  protected readonly triggerId = computed(() => `${this.tabs.baseId}-trigger-${this.value()}`);
  protected readonly contentId = computed(() => `${this.tabs.baseId}-content-${this.value()}`);
  protected readonly classes = computed(() =>
    cn(tabsTriggerVariants({ variant: this.variant() ?? this.list?.variant() }), this.userClass()),
  );
}

@Component({
  selector: "zen-tabs-content",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: "tabpanel",
    tabindex: "0",
    "[id]": "contentId()",
    "[attr.aria-labelledby]": "triggerId()",
    "[attr.data-state]": "active() ? 'active' : 'inactive'",
    "[attr.data-orientation]": "tabs.orientation()",
    "[hidden]": "!active()",
    "[class]": "classes()",
  },
  template: `<ng-content />`,
})
export class TabsContent {
  protected readonly tabs = inject(Tabs);
  readonly value = input.required<string>();
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly active = computed(() => this.tabs.selected() === this.value());
  protected readonly triggerId = computed(() => `${this.tabs.baseId}-trigger-${this.value()}`);
  protected readonly contentId = computed(() => `${this.tabs.baseId}-content-${this.value()}`);
  protected readonly classes = computed(() =>
    cn(
      "zen-block zen-mt-3 focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring zen-rounded-zen-sm",
      this.userClass(),
      // `hidden` alone loses to any display utility (the UA rule is one
      // attribute selector), including the zen-block above — so the inactive
      // state says it in a class too, last, where cn() lets it win.
      !this.active() && "zen-hidden",
    ),
  );
}
