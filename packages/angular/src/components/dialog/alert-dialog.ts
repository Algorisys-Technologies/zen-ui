import { ChangeDetectionStrategy, Component, Directive, computed, forwardRef, inject, input } from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "./dialog";

/**
 * AlertDialog — the Angular port of React's Radix AlertDialog: a Dialog for an
 * irreversible answer.
 *
 *   <zen-alert-dialog>
 *     <button zenButton color="error" zenAlertDialogTrigger>Delete account</button>
 *     <ng-template zenAlertDialogContent>
 *       <zen-alert-dialog-header>
 *         <h2 zenAlertDialogTitle>Delete account?</h2>
 *         <p zenAlertDialogDescription>This cannot be undone.</p>
 *       </zen-alert-dialog-header>
 *       <zen-alert-dialog-footer>
 *         <button zenButton variant="ghost" zenAlertDialogCancel>Cancel</button>
 *         <button zenButton color="error" zenAlertDialogAction (click)="remove()">Delete</button>
 *       </zen-alert-dialog-footer>
 *     </ng-template>
 *   </zen-alert-dialog>
 *
 * Differs from Dialog exactly where Radix's does: role="alertdialog", a click
 * outside does NOT dismiss (the user must answer), no ✕ button, and focus
 * opens on Cancel — the safe answer — rather than on the first control. Esc
 * still closes, for keyboard users.
 *
 * It IS a Dialog (registered as one), so the parts share Dialog's code.
 */
@Component({
  selector: "zen-alert-dialog",
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: Dialog, useExisting: forwardRef(() => AlertDialog) }],
  host: { style: "display: contents" },
  template: `<ng-content />`,
})
export class AlertDialog extends Dialog {
  override dismissible = false;
  override role = "alertdialog" as const;
  override initialFocus = "[data-zen-alert-cancel]";
}

@Directive({ selector: "[zenAlertDialogTrigger]" })
export class AlertDialogTrigger extends DialogTrigger {}

@Directive({ selector: "ng-template[zenAlertDialogContent]" })
export class AlertDialogContent extends DialogContent {}

@Directive({ selector: "[zenAlertDialogTitle]" })
export class AlertDialogTitle extends DialogTitle {}

@Directive({ selector: "[zenAlertDialogDescription]" })
export class AlertDialogDescription extends DialogDescription {}

@Component({
  selector: "zen-alert-dialog-header",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "classes()" },
  template: `<ng-content />`,
})
export class AlertDialogHeader {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() => cn("zen-flex zen-flex-col zen-gap-1 zen-text-start zen-mb-3", this.userClass()));
}

@Component({
  selector: "zen-alert-dialog-footer",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "classes()" },
  template: `<ng-content />`,
})
export class AlertDialogFooter {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() =>
    cn("zen-flex zen-flex-col-reverse sm:zen-flex-row sm:zen-justify-end zen-gap-2 zen-mt-5", this.userClass()),
  );
}

/** The confirming answer: closes the dialog on click, after your own (click) runs. */
@Directive({ selector: "[zenAlertDialogAction]", host: { "(click)": "dialog.setOpen(false)" } })
export class AlertDialogAction {
  protected readonly dialog = inject(Dialog);
}

/** The safe answer: closes the dialog on click, and has focus when it opens. */
@Directive({
  selector: "[zenAlertDialogCancel]",
  host: { "data-zen-alert-cancel": "", "(click)": "dialog.setOpen(false)" },
})
export class AlertDialogCancel {
  protected readonly dialog = inject(Dialog);
}
