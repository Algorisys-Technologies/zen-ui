import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  TemplateRef,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  output,
} from "@angular/core";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@algorisys/zen-ui-core/cn";
import { injectLocale } from "../locale/locale";
import { Dialog, DialogClose, DialogDescription, DialogTitle, DialogTrigger, type DialogPanel } from "../dialog/dialog";

/**
 * Sheet — the Angular port of React's Sheet: a slide-in side panel on the same
 * machinery as Dialog (CDK Dialog: focus trap, scroll lock, Esc, outside-click,
 * focus restore). Use it when a Dialog is too modal for the task — filter
 * panels, edit screens that want the list beside them, document review.
 *
 *   <zen-sheet>
 *     <button zenButton zenSheetTrigger>Filters</button>
 *     <ng-template zenSheetContent side="right">
 *       <zen-sheet-header>
 *         <h2 zenSheetTitle>Filters</h2>
 *         <p zenSheetDescription>Narrow the dashboard.</p>
 *       </zen-sheet-header>
 *       …
 *       <zen-sheet-footer>
 *         <button zenButton variant="outline" zenSheetClose>Cancel</button>
 *         <button zenButton>Apply</button>
 *       </zen-sheet-footer>
 *     </ng-template>
 *   </zen-sheet>
 *
 * It IS a Dialog (registered as one, as AlertDialog is), so the parts share
 * Dialog's code. The panel and the overlay key their slide and fade off
 * `data-state`, and a close keeps both on screen until the exit animation has
 * played (lib/presence.ts), as Radix's Presence does.
 *
 * `side` is PHYSICAL, as in React (Radix): `right` is the right edge in RTL too.
 * React's SheetPortal / SheetOverlay have no part here: the content always
 * portals over CDK's backdrop, which carries SheetOverlay's classes.
 */

export const sheetContentVariants = cva(
  [
    "zen-fixed zen-z-[var(--zen-z-overlay,50)] zen-flex zen-flex-col zen-gap-4 zen-bg-zen-background zen-text-zen-foreground zen-p-6 zen-shadow-zen-lg",
    "zen-transition zen-ease-in-out",
    "focus-visible:zen-outline-none",
  ],
  {
    variants: {
      side: {
        right: [
          "zen-inset-y-0 zen-right-0 zen-h-full zen-w-3/4 zen-max-w-md zen-border-l zen-border-zen-border",
          "data-[state=open]:zen-anim-slide-in-right",
          "data-[state=closed]:zen-anim-slide-out-right",
        ],
        left: [
          "zen-inset-y-0 zen-left-0 zen-h-full zen-w-3/4 zen-max-w-md zen-border-r zen-border-zen-border",
          "data-[state=open]:zen-anim-slide-in-left",
          "data-[state=closed]:zen-anim-slide-out-left",
        ],
        top: [
          "zen-inset-x-0 zen-top-0 zen-w-full zen-max-h-[80vh] zen-border-b zen-border-zen-border",
          "data-[state=open]:zen-anim-slide-in-top",
          "data-[state=closed]:zen-anim-slide-out-top",
        ],
        bottom: [
          "zen-inset-x-0 zen-bottom-0 zen-w-full zen-max-h-[80vh] zen-border-t zen-border-zen-border",
          "zen-rounded-t-zen-lg",
          "data-[state=open]:zen-anim-slide-in-bottom",
          "data-[state=closed]:zen-anim-slide-out-bottom",
        ],
      },
    },
    defaultVariants: {
      side: "right",
    },
  },
);

/** The root: `<zen-sheet [(open)]>`. Same inputs as Dialog (`open`, `defaultOpen`, `modal`). */
@Component({
  selector: "zen-sheet",
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: Dialog, useExisting: forwardRef(() => Sheet) }],
  host: { style: "display: contents" },
  template: `<ng-content />`,
})
export class Sheet extends Dialog {
  // React's SheetOverlay.
  override overlayClasses = [
    "zen-fixed",
    "zen-inset-0",
    "zen-z-[var(--zen-z-overlay,50)]",
    "zen-bg-black/40",
    "data-[state=open]:zen-anim-fade-in",
    "data-[state=closed]:zen-anim-fade-out",
  ];
  override animatedOverlay = true;
}

/** Opens its sheet on click: `<button zenButton zenSheetTrigger>`. */
@Directive({ selector: "[zenSheetTrigger]" })
export class SheetTrigger extends DialogTrigger {}

/** Closes its sheet on click: `<button zenButton zenSheetClose>Cancel</button>`. */
@Directive({ selector: "[zenSheetClose]" })
export class SheetClose extends DialogClose {}

/** The sheet's content, as a template: `<ng-template zenSheetContent side="left">…</ng-template>`. */
@Directive({ selector: "ng-template[zenSheetContent]" })
export class SheetContent implements DialogPanel {
  /** Which edge the panel slides from. Physical, as in React. */
  readonly side = input<NonNullable<VariantProps<typeof sheetContentVariants>["side"]>>("right");
  /** Show the built-in ✕ in the top end corner. */
  readonly showCloseButton = input(true, { transform: booleanAttribute });
  /** Before focus moves into the sheet. `preventDefault()` to place it yourself. */
  readonly openAutoFocus = output<Event>();
  /** Before focus returns to the opener. `preventDefault()` to place it yourself. */
  readonly closeAutoFocus = output<Event>();
  /**
   * Classes for the panel — React's `className` on SheetContent. Not `class`:
   * Angular drops a static `class` on an `<ng-template>` (see DialogContent).
   */
  readonly panelClass = input<string>("");

  /** @internal */
  readonly template = inject(TemplateRef<unknown>);
  private readonly locale = injectLocale();
  /** @internal */
  readonly showClose = computed(() => this.showCloseButton());
  /** @internal */
  readonly closeLabel = () => this.locale.t("sheet.closeSheet");
  /** @internal */
  readonly closeStroke = 2.5;
  /** @internal */
  readonly classes = computed(() => cn(sheetContentVariants({ side: this.side() }), this.panelClass()));
  /** @internal */
  paneClasses(): string[] {
    return [];
  }

  constructor() {
    const dialog = inject(Dialog);
    dialog.content = this;
    // An initially-open sheet was waiting for its content.
    queueMicrotask(() => {
      if (dialog.isOpen()) dialog.setOpen(true);
    });
  }
}

@Component({
  selector: "zen-sheet-header",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "classes()" },
  template: `<ng-content />`,
})
export class SheetHeader {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() => cn("zen-flex zen-flex-col zen-gap-1.5", this.userClass()));
}

@Component({
  selector: "zen-sheet-footer",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "classes()" },
  template: `<ng-content />`,
})
export class SheetFooter {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() =>
    cn("zen-mt-auto zen-flex zen-flex-col-reverse zen-gap-2 sm:zen-flex-row sm:zen-justify-end", this.userClass()),
  );
}

/** Names the sheet (aria-labelledby). Put it on the heading: `<h2 zenSheetTitle>`. */
@Directive({ selector: "[zenSheetTitle]" })
export class SheetTitle extends DialogTitle {
  protected override readonly classes = computed(() =>
    cn("zen-text-base zen-font-semibold zen-leading-tight zen-text-zen-foreground zen-m-0", this.userClass()),
  );
}

/** Describes the sheet (aria-describedby): `<p zenSheetDescription>`. */
@Directive({ selector: "[zenSheetDescription]" })
export class SheetDescription extends DialogDescription {
  protected override readonly classes = computed(() =>
    cn("zen-text-sm zen-text-zen-muted-fg zen-m-0", this.userClass()),
  );
}
