import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  Injector,
  TemplateRef,
  ViewContainerRef,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  model,
  signal,
  untracked,
} from "@angular/core";
import { Dialog as CdkDialog, CdkDialogContainer, DialogRef } from "@angular/cdk/dialog";
import { CdkPortalOutlet } from "@angular/cdk/portal";
import { hasModifierKey } from "@angular/cdk/keycodes";
import { cn } from "@algorisys/zen-ui-core/cn";
import { injectLocale } from "../locale/locale";
import { uniqueId } from "../../lib/id";

/**
 * Dialog — the Angular port of React's Radix-backed compound Dialog, on
 * `@angular/cdk/dialog` (focus trap, scroll lock, Esc, outside-click dismissal,
 * focus restore, aria-modal).
 *
 *   <zen-dialog [(open)]="editing">
 *     <button zenButton zenDialogTrigger>Edit</button>
 *     <ng-template zenDialogContent>
 *       <zen-dialog-header>
 *         <h2 zenDialogTitle>Edit order</h2>
 *         <p zenDialogDescription>Changes apply to every line.</p>
 *       </zen-dialog-header>
 *       …
 *       <zen-dialog-footer>
 *         <button zenButton variant="ghost" zenDialogClose>Cancel</button>
 *         <button zenButton (click)="save()">Save</button>
 *       </zen-dialog-footer>
 *     </ng-template>
 *   </zen-dialog>
 *
 * The content is an `<ng-template>`, so nothing inside a closed dialog is
 * instantiated — an ERP form in a dialog does not run its `ngOnInit` at page
 * load. React's `DialogPortal` and `DialogOverlay` have no Angular part: the
 * content always renders in a portal over a backdrop.
 *
 * Needs the CDK overlay structural CSS, which `@algorisys/zen-ui-angular/styles`
 * includes.
 */

const CLOSE_CLASSES = cn(
  "zen-absolute zen-end-3 zen-top-3 zen-h-7 zen-w-7 zen-inline-flex zen-items-center zen-justify-center",
  "zen-rounded-zen-sm zen-bg-transparent zen-border-0 zen-cursor-pointer zen-text-zen-muted-fg",
  "hover:zen-text-zen-foreground hover:zen-bg-zen-muted",
  "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
);

export type DialogContentVariant = "default" | "paper";

/** What a DialogContent hands its container. */
interface PanelData {
  classes: () => string;
  showClose: () => boolean;
  closeLabel: () => string;
  dialog: Dialog;
}

/**
 * The element with role=dialog. Extends CDK's container so focus trapping,
 * initial focus and restore stay CDK's; adds the zen panel classes and the
 * close button, which Radix renders inside Content.
 */
@Component({
  selector: "zen-dialog-container",
  // CdkDialogContainer attaches the content portal imperatively and relies on
  // default checking to render it, as CDK's own container does; OnPush here left
  // the panel empty until the next event.
  // eslint-disable-next-line @angular-eslint/prefer-on-push-component-change-detection
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [CdkPortalOutlet],
  host: {
    tabindex: "-1",
    "[attr.id]": "_config.id || null",
    "[attr.role]": "_config.role",
    "[attr.aria-modal]": "_config.ariaModal",
    "[attr.aria-labelledby]": "_config.ariaLabel ? null : _ariaLabelledByQueue[0]",
    "[attr.aria-label]": "_config.ariaLabel",
    "[attr.aria-describedby]": "panel.dialog.descriptionId() || _config.ariaDescribedBy || null",
    "[attr.data-state]": "'open'",
    "[class]": "panel.classes()",
  },
  template: `
    <ng-template cdkPortalOutlet />
    @if (panel.showClose()) {
      <button type="button" [class]="closeClasses" [attr.aria-label]="panel.closeLabel()" (click)="panel.dialog.setOpen(false)">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
      </button>
    }
  `,
})
export class DialogContainer extends CdkDialogContainer {
  protected readonly panel = this._config.data as PanelData;
  protected readonly closeClasses = CLOSE_CLASSES;
}

@Component({
  selector: "zen-dialog",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `<ng-content />`,
})
export class Dialog {
  /** Two-way: `[(open)]`. */
  readonly open = model<boolean | undefined>(undefined);
  readonly defaultOpen = input(false, { transform: booleanAttribute });
  /** `false` renders without a backdrop and without trapping focus. */
  readonly modal = input(true, { transform: booleanAttribute });

  /** @internal */
  readonly isOpen = linkedSignal(() => this.open() ?? this.defaultOpen());
  /** @internal */
  readonly contentId = uniqueId("zen-dialog-content");
  /** @internal */
  readonly titleId = signal<string | null>(null);
  /** @internal */
  readonly descriptionId = signal<string | null>(null);
  /** @internal The element that opened it, for focus restore. */
  trigger: HTMLElement | null = null;
  /** @internal Set by DialogContent. */
  content: DialogContent | null = null;
  /** @internal Locks outside-click; Esc still closes (AlertDialog, as Radix). */
  dismissible = true;
  /** @internal The panel's role — AlertDialog says "alertdialog". */
  role: "dialog" | "alertdialog" = "dialog";
  /** @internal Where focus lands on open: CDK's autoFocus (a target or a CSS selector). */
  initialFocus = "first-tabbable";

  private readonly cdk = inject(CdkDialog);
  private readonly injector = inject(Injector);
  private readonly vcr = inject(ViewContainerRef);
  private ref: DialogRef<unknown, unknown> | null = null;

  constructor() {
    effect(() => {
      const open = this.isOpen();
      untracked(() => (open ? this.show() : this.hide()));
    });
    inject(DestroyRef).onDestroy(() => this.ref?.close());
  }

  /** @internal */
  setOpen(open: boolean): void {
    this.isOpen.set(open);
    this.open.set(open);
  }

  private show(): void {
    if (this.ref || !this.content) return;
    const content = this.content;
    const modal = this.modal();
    const ref = this.cdk.open(content.template, {
      container: DialogContainer,
      id: this.contentId,
      viewContainerRef: this.vcr,
      injector: this.injector,
      role: this.role,
      ariaModal: modal,
      hasBackdrop: modal,
      // React's DialogOverlay classes, on CDK's backdrop element.
      backdropClass: ["zen-fixed", "zen-inset-0", "zen-bg-black/50"],
      panelClass: content.paneClasses(),
      disableClose: !this.dismissible,
      restoreFocus: this.trigger ?? true,
      autoFocus: this.initialFocus,
      data: {
        classes: content.classes,
        showClose: () => this.dismissible && content.showClose(),
        closeLabel: content.closeLabel,
        dialog: this,
      } satisfies PanelData,
    });
    this.ref = ref;
    // The title registers before the container exists; hand it over now.
    const title = this.titleId();
    if (title) (ref.containerInstance as CdkDialogContainer)._ariaLabelledByQueue.push(title);
    // disableClose blocks Esc along with outside-click; Radix's AlertDialog
    // keeps Esc (keyboard users must always have a way out), so put it back.
    if (!this.dismissible) {
      ref.keydownEvents.subscribe((e) => {
        if (e.key === "Escape" && !hasModifierKey(e)) {
          e.preventDefault();
          this.setOpen(false);
        }
      });
    }
    ref.closed.subscribe(() => {
      this.ref = null;
      if (this.isOpen()) this.setOpen(false);
    });
  }

  private hide(): void {
    this.ref?.close();
    this.ref = null;
  }
}

/**
 * Opens its dialog on click. Put it on the button that should do so:
 * `<button zenButton zenDialogTrigger>`.
 */
@Directive({
  selector: "[zenDialogTrigger]",
  host: {
    "aria-haspopup": "dialog",
    "[attr.aria-expanded]": "dialog.isOpen()",
    "[attr.aria-controls]": "dialog.isOpen() ? dialog.contentId : null",
    "[attr.data-state]": "dialog.isOpen() ? 'open' : 'closed'",
    "(click)": "open()",
  },
})
export class DialogTrigger {
  protected readonly dialog = inject(Dialog);
  private readonly el = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  protected open(): void {
    this.dialog.trigger = this.el;
    this.dialog.setOpen(true);
  }
}

/** The dialog's content, as a template: `<ng-template zenDialogContent>…</ng-template>`. */
@Directive({ selector: "ng-template[zenDialogContent]" })
export class DialogContent {
  /** `paper` is a top-anchored document sheet that scrolls the viewport (see React's note). */
  readonly variant = input<DialogContentVariant>("default");
  /** Hide the built-in ✕ (keep Esc and the footer's own Close). */
  readonly hideClose = input(false, { transform: booleanAttribute });
  /**
   * Classes for the panel (the role=dialog element) — React's `className` on
   * DialogContent. Not `class`: Angular silently drops a static `class` on an
   * `<ng-template>` before any directive can read it (measured: neither an
   * input nor HostAttributeToken sees it). `panelClass` is CDK's and
   * Material's word for the same thing.
   */
  readonly panelClass = input<string>("");

  /** @internal */
  readonly template = inject(TemplateRef<unknown>);
  private readonly locale = injectLocale();

  /** @internal */
  readonly showClose = computed(() => !this.hideClose());
  /** @internal */
  readonly closeLabel = () => this.locale.t("common.close");
  /** @internal */
  readonly classes = computed(() =>
    cn(
      "zen-z-50 focus:zen-outline-none",
      this.variant() === "paper"
        ? [
            "zen-relative zen-block zen-mx-auto zen-my-12 zen-w-full zen-max-w-3xl",
            "zen-rounded-zen-sm zen-bg-zen-background zen-text-zen-foreground zen-p-12 zen-shadow-zen-xl",
          ]
        : [
            "zen-fixed zen-left-1/2 zen-top-1/2 -zen-translate-x-1/2 -zen-translate-y-1/2",
            "zen-block zen-w-full zen-max-w-lg zen-max-h-[85vh] zen-overflow-y-auto",
            "zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-background zen-text-zen-foreground zen-p-6 zen-shadow-zen-lg",
          ],
      this.panelClass(),
    ),
  );
  /**
   * @internal Paper scrolls the VIEWPORT: the pane becomes the scroll container
   * (Radix renders overlay and content as siblings, so React wraps the panel in
   * a fixed scroller for the same reason).
   */
  paneClasses(): string[] {
    return this.variant() === "paper" ? ["zen-fixed", "zen-inset-0", "zen-overflow-y-auto", "zen-block"] : [];
  }

  constructor() {
    const dialog = inject(Dialog);
    dialog.content = this;
    // An initially-open dialog was waiting for its content.
    queueMicrotask(() => {
      if (dialog.isOpen()) dialog.setOpen(true);
    });
  }
}

/** Closes its dialog on click: `<button zenButton zenDialogClose>Cancel</button>`. */
@Directive({ selector: "[zenDialogClose]", host: { "(click)": "dialog.setOpen(false)" } })
export class DialogClose {
  protected readonly dialog = inject(Dialog);
}

@Component({
  selector: "zen-dialog-header",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "classes()" },
  template: `<ng-content />`,
})
export class DialogHeader {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() =>
    cn("zen-flex zen-flex-col zen-gap-1 zen-text-start zen-mb-3 zen-pe-8", this.userClass()),
  );
}

@Component({
  selector: "zen-dialog-footer",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "classes()" },
  template: `<ng-content />`,
})
export class DialogFooter {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() =>
    cn("zen-flex zen-flex-col-reverse sm:zen-flex-row sm:zen-justify-end zen-gap-2 zen-mt-5", this.userClass()),
  );
}

/** Names the dialog (aria-labelledby). Put it on the heading: `<h2 zenDialogTitle>`. */
@Directive({
  selector: "[zenDialogTitle]",
  host: { "[id]": "id", "[class]": "classes()" },
})
export class DialogTitle {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly id = uniqueId("zen-dialog-title");
  protected readonly classes = computed(() =>
    cn("zen-text-lg zen-font-semibold zen-leading-tight zen-text-zen-foreground", this.userClass()),
  );
  constructor() {
    const dialog = inject(Dialog);
    dialog.titleId.set(this.id);
    const container = inject(CdkDialogContainer, { optional: true });
    container?._ariaLabelledByQueue.push(this.id);
    inject(DestroyRef).onDestroy(() => {
      if (dialog.titleId() === this.id) dialog.titleId.set(null);
    });
  }
}

/** Describes the dialog (aria-describedby): `<p zenDialogDescription>`. */
@Directive({
  selector: "[zenDialogDescription]",
  host: { "[id]": "id", "[class]": "classes()" },
})
export class DialogDescription {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly id = uniqueId("zen-dialog-description");
  protected readonly classes = computed(() =>
    cn("zen-text-sm zen-text-zen-muted-fg zen-leading-snug", this.userClass()),
  );
  constructor() {
    const dialog = inject(Dialog);
    dialog.descriptionId.set(this.id);
    inject(DestroyRef).onDestroy(() => {
      if (dialog.descriptionId() === this.id) dialog.descriptionId.set(null);
    });
  }
}
