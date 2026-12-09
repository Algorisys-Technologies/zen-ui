import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  booleanAttribute,
  computed,
  inject,
  input,
  linkedSignal,
  model,
  type OnInit,
} from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import { uniqueId } from "../../lib/id";
import { collapsibleHeight, presence } from "../../lib/presence";

/**
 * Collapsible — one region that shows and hides. The Angular port of React's
 * Radix-backed Collapsible.
 *
 *   <zen-collapsible defaultOpen>
 *     <button zenCollapsibleTrigger>Advanced settings</button>
 *     <zen-collapsible-content>…</zen-collapsible-content>
 *   </zen-collapsible>
 *
 * Accordion is the component for a SET of sections that coordinate (one open at
 * a time, or several). Collapsible is the single independent disclosure — a
 * "show more" on a card, an advanced-options block.
 *
 * `[(open)]` for controlled use. Same DOM contract as Radix: the trigger carries
 * `aria-expanded` / `aria-controls`, every part `data-state="open|closed"` and
 * `data-disabled`. Closed content is `hidden` with its children un-projected
 * (Radix unmounts it); `forceMount` keeps the children. A close waits for the
 * exit animation, and the content's height is published as
 * `--zen-collapsible-content-height` for core's keyframes.
 *
 * The trigger renders unstyled by default: the disclosure surface is usually
 * the caller's own row or heading, not a button we should paint. It still gets
 * the button reset, the focus ring and the cursor.
 */
@Component({
  selector: "zen-collapsible",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[attr.data-state]": "isOpen() ? 'open' : 'closed'",
    "[attr.data-disabled]": "disabled() ? '' : null",
    "[class]": "classes()",
  },
  template: `<ng-content />`,
})
export class Collapsible implements OnInit {
  /** Whether the content is shown. Two-way: `[(open)]`; `(openChange)` reports each toggle. */
  readonly open = model<boolean | undefined>(undefined);
  /** Uncontrolled initial state. */
  readonly defaultOpen = input(false, { transform: booleanAttribute });
  /** The trigger stops responding to click and keyboard. */
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });

  /** @internal */
  readonly contentId = uniqueId("zen-collapsible-content");
  /** @internal The state in force: the controlled value if given, else internal. */
  readonly isOpen = linkedSignal(() => this.open() ?? false);
  // A Radix root is a <div>; an unknown element is inline, which a width or a
  // border on the root would not survive. A caller's display class still wins.
  protected readonly classes = computed(() => cn("zen-block", this.userClass()));

  ngOnInit(): void {
    if (this.open() === undefined && this.defaultOpen()) this.isOpen.set(true);
  }

  /** @internal */
  toggle(): void {
    if (this.disabled()) return;
    const next = !this.isOpen();
    this.isOpen.set(next);
    this.open.set(next);
  }
}

@Directive({
  selector: "button[zenCollapsibleTrigger]",
  host: {
    type: "button",
    // As Radix: only while open — a closed content is not in the page to name.
    "[attr.aria-controls]": "collapsible.isOpen() ? collapsible.contentId : null",
    "[attr.aria-expanded]": "collapsible.isOpen()",
    "[attr.data-state]": "collapsible.isOpen() ? 'open' : 'closed'",
    "[attr.data-disabled]": "collapsible.disabled() ? '' : null",
    "[disabled]": "collapsible.disabled()",
    "[class]": "classes()",
    "(click)": "collapsible.toggle()",
  },
})
export class CollapsibleTrigger {
  protected readonly collapsible = inject(Collapsible);
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly classes = computed(() =>
    cn(
      "zen-bg-transparent zen-border-0 zen-p-0 zen-text-inherit zen-cursor-pointer",
      "disabled:zen-cursor-not-allowed disabled:zen-opacity-50",
      "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-offset-2 zen-rounded-zen-sm",
      this.userClass(),
    ),
  );
}

@Component({
  selector: "zen-collapsible-content",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[id]": "collapsible.contentId",
    "[attr.data-state]": "presence.state()",
    "[attr.data-disabled]": "collapsible.disabled() ? '' : null",
    "[attr.hidden]": "presence.present() ? null : ''",
    "[class]": "classes()",
  },
  template: `
    @if (presence.present() || forceMount()) {
      <ng-content />
    }
  `,
})
export class CollapsibleContent {
  protected readonly collapsible = inject(Collapsible);
  /** Keep the children rendered while closed (still `hidden`) — for content that must not lose state. */
  readonly forceMount = input(false, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });

  private readonly host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  protected readonly presence = presence(this.collapsible.isOpen, () => this.host);

  protected readonly classes = computed(() =>
    cn(
      "zen-block zen-overflow-hidden zen-text-sm",
      "data-[state=closed]:zen-anim-accordion-up data-[state=open]:zen-anim-accordion-down",
      this.userClass(),
      // `hidden` alone loses to any display utility (the UA rule is one
      // attribute selector), including the zen-block above — so the absent
      // state says it in a class too, last, where cn() lets it win.
      !this.presence.present() && "zen-hidden",
    ),
  );

  constructor() {
    collapsibleHeight(this.collapsible.isOpen, () => this.host);
  }
}
