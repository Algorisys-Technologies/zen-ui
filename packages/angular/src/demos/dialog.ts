import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../components/dialog/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "../components/dialog/alert-dialog";
import { Button } from "../components/button/button";
import { Input } from "../components/input/input";
import { CodeExample } from "./demo-helpers";

const CODE = {
  basic: `<zen-dialog>
  <button zenButton zenDialogTrigger>Open</button>
  <ng-template zenDialogContent>
    <zen-dialog-header>
      <h2 zenDialogTitle>Settings</h2>
      <p zenDialogDescription>Update your profile.</p>
    </zen-dialog-header>
    <!-- body -->
    <zen-dialog-footer>
      <button zenButton variant="ghost" zenDialogClose>Cancel</button>
      <button zenButton>Save</button>
    </zen-dialog-footer>
  </ng-template>
</zen-dialog>`,
  form: `name = signal("");

<zen-dialog>
  <button zenButton variant="outline" zenDialogTrigger>Edit name</button>
  <ng-template zenDialogContent>
    <zen-dialog-header>
      <h2 zenDialogTitle>Edit name</h2>
    </zen-dialog-header>
    <label class="flex flex-col gap-1">
      <span>Name</span>
      <input zenInput [(ngModel)]="name" />
    </label>
    <zen-dialog-footer>
      <button zenButton variant="ghost" zenDialogClose>Cancel</button>
      <button zenButton zenDialogClose (click)="save()">Save</button>
    </zen-dialog-footer>
  </ng-template>
</zen-dialog>`,
  alert: `<zen-alert-dialog>
  <button zenButton color="error" zenAlertDialogTrigger>Delete account</button>
  <ng-template zenAlertDialogContent>
    <zen-alert-dialog-header>
      <h2 zenAlertDialogTitle>Delete account?</h2>
      <p zenAlertDialogDescription>
        Removes all data permanently. This cannot be undone.
      </p>
    </zen-alert-dialog-header>
    <zen-alert-dialog-footer>
      <button zenButton variant="ghost" zenAlertDialogCancel>Cancel</button>
      <button zenButton color="error" zenAlertDialogAction (click)="deleteAccount()">Delete</button>
    </zen-alert-dialog-footer>
  </ng-template>
</zen-alert-dialog>`,
  controlled: `open = signal(false);

<zen-dialog [(open)]="open">
  <ng-template zenDialogContent>...</ng-template>
</zen-dialog>

<button zenButton (click)="open.set(true)">Open from anywhere</button>`,
};

/**
 * Dialog + AlertDialog demo — the same sections and examples as React's
 * demos/dialog.tsx. The content is an <ng-template>: nothing inside a closed
 * dialog is created.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Dialog,
    DialogTrigger,
    DialogContent,
    DialogHeader,
    DialogFooter,
    DialogTitle,
    DialogDescription,
    DialogClose,
    AlertDialog,
    AlertDialogTrigger,
    AlertDialogContent,
    AlertDialogHeader,
    AlertDialogFooter,
    AlertDialogTitle,
    AlertDialogDescription,
    AlertDialogAction,
    AlertDialogCancel,
    Button,
    Input,
    FormsModule,
    CodeExample,
  ],
  template: `
    <div class="demo-page">
      <h1>Dialog + AlertDialog</h1>
      <p class="lede">
        Two related primitives on the Angular CDK. <code>Dialog</code> for generic modal content (forms, info,
        settings). <code>AlertDialog</code> for irreversible / destructive confirmations — click-outside doesn't
        dismiss; the user must answer.
      </p>

      <section class="demo-section">
        <h2>1. Basic Dialog</h2>
        <zen-code-example title="Compound API + close button auto-rendered" [code]="code.basic">
          <zen-dialog>
            <button zenButton zenDialogTrigger>Open dialog</button>
            <ng-template zenDialogContent>
              <zen-dialog-header>
                <h2 zenDialogTitle>Settings</h2>
                <p zenDialogDescription>Update your profile information.</p>
              </zen-dialog-header>
              <p style="font-size: 0.875rem">Body content lives here. Esc, click-outside, and the X button all dismiss.</p>
              <zen-dialog-footer>
                <button zenButton variant="ghost" color="neutral" zenDialogClose>Cancel</button>
                <button zenButton>Save</button>
              </zen-dialog-footer>
            </ng-template>
          </zen-dialog>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Dialog with form</h2>
        <zen-code-example title="Body can host any content — including a bound form" [code]="code.form">
          <zen-dialog>
            <button zenButton variant="outline" zenDialogTrigger>Edit name (was: {{ name() || "—" }})</button>
            <ng-template zenDialogContent>
              <zen-dialog-header>
                <h2 zenDialogTitle>Edit name</h2>
                <p zenDialogDescription>Save closes the dialog automatically: zenDialogClose sits on the action button.</p>
              </zen-dialog-header>
              <label style="display: flex; flex-direction: column; gap: 6px">
                <span style="font-size: 0.8125rem; font-weight: 500">Name</span>
                <input zenInput [(ngModel)]="name" />
              </label>
              <zen-dialog-footer>
                <button zenButton variant="ghost" color="neutral" zenDialogClose>Cancel</button>
                <button zenButton zenDialogClose>Save</button>
              </zen-dialog-footer>
            </ng-template>
          </zen-dialog>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. AlertDialog — destructive confirm</h2>
        <zen-code-example
          title="Blocks click-outside dismissal; user must answer"
          description="role='alertdialog' announces immediately, and focus opens on Cancel. Esc still closes for keyboard a11y."
          [code]="code.alert"
        >
          <div style="display: flex; flex-direction: column; gap: 12px">
            <zen-alert-dialog>
              <button zenButton color="error" zenAlertDialogTrigger>Delete account</button>
              <ng-template zenAlertDialogContent>
                <zen-alert-dialog-header>
                  <h2 zenAlertDialogTitle>Delete account?</h2>
                  <p zenAlertDialogDescription>Removes all data permanently. This cannot be undone.</p>
                </zen-alert-dialog-header>
                <zen-alert-dialog-footer>
                  <button zenButton variant="ghost" color="neutral" zenAlertDialogCancel>Cancel</button>
                  <button zenButton color="error" zenAlertDialogAction (click)="confirmed.set('deleted')">Delete</button>
                </zen-alert-dialog-footer>
              </ng-template>
            </zen-alert-dialog>
            @if (confirmed(); as c) {
              <span style="font-size: 0.8125rem; color: var(--zen-color-success)">Action confirmed: {{ c }}</span>
            }
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Controlled dialog (open state lifted)</h2>
        <zen-code-example title="[(open)] — useful for navigation-driven modals" [code]="code.controlled">
          <button zenButton (click)="open.set(true)">Open from outside</button>
          <zen-dialog [(open)]="open">
            <ng-template zenDialogContent>
              <zen-dialog-header>
                <h2 zenDialogTitle>Controlled</h2>
                <p zenDialogDescription>Open state lives in the parent. open.set(false) or the X / Esc / click-outside all close.</p>
              </zen-dialog-header>
              <zen-dialog-footer>
                <button zenButton (click)="open.set(false)">Got it</button>
              </zen-dialog-footer>
            </ng-template>
          </zen-dialog>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class DialogDemo {
  protected readonly code = CODE;
  protected readonly name = signal("");
  protected readonly confirmed = signal<string | null>(null);
  protected readonly open = signal(false);
}
