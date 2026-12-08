import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { Button } from "../components/button/button";
import {
  Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "../components/dialog/dialog";

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Button, Dialog, DialogTrigger, DialogContent, DialogHeader, DialogFooter, DialogTitle, DialogDescription, DialogClose],
  template: `
    <h1 class="zen-text-2xl zen-font-semibold zen-mb-4">Dialog</h1>
    <zen-dialog [(open)]="open">
      <button zenButton zenDialogTrigger>Edit order</button>
      <ng-template zenDialogContent>
        <zen-dialog-header>
          <h2 zenDialogTitle>Edit order</h2>
          <p zenDialogDescription>Changes apply to every line.</p>
        </zen-dialog-header>
        <input aria-label="Qty" class="zen-border zen-border-zen-border zen-rounded-zen-sm zen-px-2 zen-h-9" />
        <zen-dialog-footer>
          <button zenButton variant="ghost" zenDialogClose>Cancel</button>
          <button zenButton zenDialogClose>Save</button>
        </zen-dialog-footer>
      </ng-template>
    </zen-dialog>
    <p class="zen-mt-4">open: <output>{{ open() }}</output></p>
  `,
})
export default class DialogDemo {
  protected readonly open = signal(false);
}
