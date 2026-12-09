import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  booleanAttribute,
  computed,
  inject,
  input,
  linkedSignal,
  model,
  viewChild,
  type OnInit,
} from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import { uniqueId } from "../../lib/id";
import { collapsibleHeight, presence } from "../../lib/presence";

/**
 * Accordion — the Angular port of React's Radix-backed collapsible-section list.
 * Use for FAQ-style disclosures, long forms split into expandable sections,
 * settings pages with grouped subsections, and "review your details" screens.
 *
 *   <zen-accordion type="single" collapsible defaultValue="basic">
 *     <zen-accordion-item value="basic">
 *       <zen-accordion-trigger>Basic info</zen-accordion-trigger>
 *       <zen-accordion-content>…</zen-accordion-content>
 *     </zen-accordion-item>
 *   </zen-accordion>
 *
 * `type="single" collapsible` allows one section open at a time and collapsing
 * the active one; `type="multiple"` lets several be open at once. `[(value)]`
 * for controlled use: a string for single ("" when none is open, as Radix), a
 * string[] for multiple.
 *
 * Same DOM contract as Radix: each trigger is a `<button>` inside an `<h3>`, with
 * `aria-expanded` / `aria-controls`; each content is a `role="region"` labelled
 * by its trigger; every part carries `data-state="open|closed"` and
 * `data-orientation`. Arrow keys (Up/Down, or Left/Right when horizontal,
 * flipped in RTL) and Home/End move between triggers, wrapping; every trigger
 * stays a Tab stop, as in Radix and the WAI-ARIA accordion pattern.
 *
 * Closed content is `hidden` with its children un-projected (Radix unmounts
 * it); a close waits for the exit animation, and the content's height is
 * published as `--zen-collapsible-content-height` for core's keyframes.
 */

export type AccordionType = "single" | "multiple";
export type AccordionOrientation = "vertical" | "horizontal";

const toArray = (v: string | string[] | undefined | null): string[] =>
  v == null ? [] : Array.isArray(v) ? v : v === "" ? [] : [v];

@Component({
  selector: "zen-accordion",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[attr.data-orientation]": "orientation()",
    "[class]": "classes()",
    "(keydown)": "onKeydown($event)",
  },
  template: `<ng-content />`,
})
export class Accordion implements OnInit {
  /** "single": one open at a time. "multiple": any number. */
  readonly type = input<AccordionType>("single");
  /** The open item(s). Two-way: `[(value)]` — a string for single, string[] for multiple. */
  readonly value = model<string | string[] | undefined>(undefined);
  /** Uncontrolled initial value. */
  readonly defaultValue = input<string | string[]>();
  /** single only: allow closing the open item. Radix's default is false. */
  readonly collapsible = input(false, { transform: booleanAttribute });
  /** Disables every item. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Reading direction for the horizontal arrows. Defaults to the computed `direction`. */
  readonly dir = input<"ltr" | "rtl">();
  readonly orientation = input<AccordionOrientation>("vertical");
  readonly userClass = input<string>("", { alias: "class" });

  /** @internal The open values in force: the controlled value if given, else internal state. */
  readonly openValues = linkedSignal(() => toArray(this.value()));
  protected readonly classes = computed(() => cn("zen-block", this.userClass()));

  private readonly host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  private readonly triggers = new Set<() => HTMLButtonElement | undefined>();

  ngOnInit(): void {
    if (this.value() === undefined && this.defaultValue() !== undefined) {
      this.openValues.set(toArray(this.defaultValue()));
    }
  }

  /** @internal */
  isOpen(value: string): boolean {
    return this.openValues().includes(value);
  }

  /** @internal Can this item's open state change from a click? */
  canClose(): boolean {
    return this.type() === "multiple" || this.collapsible();
  }

  /** @internal */
  toggle(value: string): void {
    const open = this.openValues();
    let next: string[];
    if (open.includes(value)) {
      // single, not collapsible: the open item cannot be closed, as in Radix.
      if (!this.canClose()) return;
      next = open.filter((v) => v !== value);
    } else {
      next = this.type() === "multiple" ? [...open, value] : [value];
    }
    this.openValues.set(next);
    this.value.set(this.type() === "multiple" ? next : (next[0] ?? ""));
  }

  /** @internal Triggers register so arrow keys can find them without a marker attribute in the DOM. */
  register(button: () => HTMLButtonElement | undefined): () => void {
    this.triggers.add(button);
    return () => this.triggers.delete(button);
  }

  protected onKeydown(e: KeyboardEvent): void {
    const items = [...this.triggers]
      .map((t) => t())
      .filter((b): b is HTMLButtonElement => !!b && !b.disabled)
      .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    // Only OUR triggers: a nested accordion's keys bubble through here too.
    const current = items.indexOf(e.target as HTMLButtonElement);
    if (current === -1) return;
    const vertical = this.orientation() === "vertical";
    const rtl = (this.dir() ?? getComputedStyle(this.host).direction) === "rtl";
    let next: number | null = null;
    switch (e.key) {
      case "Home":
        next = 0;
        break;
      case "End":
        next = items.length - 1;
        break;
      case "ArrowDown":
        if (vertical) next = current + 1;
        break;
      case "ArrowUp":
        if (vertical) next = current - 1;
        break;
      case "ArrowRight":
        if (!vertical) next = rtl ? current - 1 : current + 1;
        break;
      case "ArrowLeft":
        if (!vertical) next = rtl ? current + 1 : current - 1;
        break;
    }
    if (next === null) return;
    e.preventDefault();
    items[(next + items.length) % items.length]!.focus();
  }
}

@Component({
  selector: "zen-accordion-item",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[attr.data-state]": "open() ? 'open' : 'closed'",
    "[attr.data-disabled]": "isDisabled() ? '' : null",
    "[attr.data-orientation]": "accordion.orientation()",
    "[class]": "classes()",
  },
  template: `<ng-content />`,
})
export class AccordionItem {
  protected readonly accordion = inject(Accordion);
  readonly value = input.required<string>();
  /** Locks this section closed. */
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });

  private readonly baseId = uniqueId("zen-accordion");
  /** @internal */
  readonly triggerId = `${this.baseId}-trigger`;
  /** @internal */
  readonly contentId = `${this.baseId}-content`;
  /** @internal */
  readonly open = computed(() => this.accordion.isOpen(this.value()));
  /** @internal */
  readonly isDisabled = computed(() => this.accordion.disabled() || this.disabled());
  protected readonly classes = computed(() =>
    cn("zen-block zen-border-b zen-border-zen-border last:zen-border-b-0", this.userClass()),
  );
}

/**
 * The host is `display: contents` around Radix's `<h3><button>`: a caller's
 * `class` belongs on the button, as React puts it, and the host's own (static)
 * copy is stripped so it styles nothing twice.
 */
@Component({
  selector: "zen-accordion-trigger",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents", "[attr.class]": "null" },
  template: `
    <h3
      class="zen-flex"
      [attr.data-orientation]="accordion.orientation()"
      [attr.data-state]="state()"
      [attr.data-disabled]="item.isDisabled() ? '' : null"
    >
      <button
        #button
        type="button"
        [id]="item.triggerId"
        [attr.aria-controls]="item.open() ? item.contentId : null"
        [attr.aria-expanded]="item.open()"
        [attr.aria-disabled]="item.open() && !accordion.canClose() ? 'true' : null"
        [attr.data-state]="state()"
        [attr.data-disabled]="item.isDisabled() ? '' : null"
        [attr.data-orientation]="accordion.orientation()"
        [disabled]="item.isDisabled()"
        [class]="classes()"
        (click)="accordion.toggle(item.value())"
      >
        <ng-content />
        <svg
          class="zen-acc-chevron zen-transition-transform zen-duration-200 zen-text-zen-muted-fg zen-flex-shrink-0"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>
    </h3>
  `,
})
export class AccordionTrigger {
  protected readonly accordion = inject(Accordion);
  protected readonly item = inject(AccordionItem);
  readonly userClass = input<string>("", { alias: "class" });

  private readonly button = viewChild.required<ElementRef<HTMLButtonElement>>("button");
  protected readonly state = computed(() => (this.item.open() ? "open" : "closed"));
  protected readonly classes = computed(() =>
    cn(
      "zen-flex zen-flex-1 zen-items-center zen-justify-between zen-gap-2",
      "zen-py-3 zen-px-1 zen-text-sm zen-font-medium zen-text-start",
      "zen-bg-transparent zen-border-0 zen-cursor-pointer",
      "zen-transition-colors hover:zen-text-zen-foreground",
      "zen-text-zen-foreground",
      "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-inset zen-rounded-zen-sm",
      // Rotate the trailing chevron when open via data-state.
      "[&[data-state=open]>svg.zen-acc-chevron]:zen-rotate-180",
      this.userClass(),
    ),
  );

  constructor() {
    inject(DestroyRef).onDestroy(this.accordion.register(() => this.button().nativeElement));
  }
}

/**
 * The host IS Radix's content region. A caller's `class` goes on the inner
 * padding div, as React puts it — `[attr.class]` writes the region's classes
 * whole, so the static copy Angular would otherwise leave on the host is
 * replaced. A caller's `style` stays on the region, as in React.
 */
@Component({
  selector: "zen-accordion-content",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: "region",
    "[id]": "item.contentId",
    "[attr.aria-labelledby]": "item.triggerId",
    "[attr.data-state]": "presence.state()",
    "[attr.data-disabled]": "item.isDisabled() ? '' : null",
    "[attr.data-orientation]": "accordion.orientation()",
    "[attr.hidden]": "presence.present() ? null : ''",
    "[attr.class]": "regionClasses()",
  },
  template: `
    @if (presence.present() || forceMount()) {
      <div [class]="innerClasses()"><ng-content /></div>
    }
  `,
})
export class AccordionContent {
  protected readonly accordion = inject(Accordion);
  protected readonly item = inject(AccordionItem);
  /** Keep the children rendered while closed (still `hidden`). */
  readonly forceMount = input(false, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });

  private readonly host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  protected readonly presence = presence(this.item.open, () => this.host);

  protected readonly regionClasses = computed(() =>
    cn(
      "zen-block zen-overflow-hidden zen-text-sm",
      "data-[state=closed]:zen-anim-accordion-up data-[state=open]:zen-anim-accordion-down",
      // `hidden` alone loses to the zen-block above; the absent state says it in a class too.
      !this.presence.present() && "zen-hidden",
    ),
  );
  protected readonly innerClasses = computed(() =>
    cn("zen-pb-3 zen-px-1 zen-pt-0 zen-text-zen-foreground", this.userClass()),
  );

  constructor() {
    collapsibleHeight(this.item.open, () => this.host);
  }
}
