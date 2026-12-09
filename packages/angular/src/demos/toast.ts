import { ChangeDetectionStrategy, Component, TemplateRef, viewChild } from "@angular/core";
import { Button } from "../components/button/button";
import { ToastAction } from "../components/toast/toast";
import { toast } from "../components/toast/use-toast";
import { CodeExample } from "./demo-helpers";

const CODE = {
  basic: `import { toast } from "@algorisys/zen-ui-angular";

toast({
  title: "Saved",
  description: "Profile updated.",
});`,
  variants: `toast({ variant: "success",     title: "Verified" });
toast({ variant: "warning",     title: "Storage 80% full" });
toast({ variant: "destructive", title: "Couldn't save" });
toast({ variant: "info",        title: "Update available" });`,
  action: `<ng-template #undo>
  <button zenToastAction altText="Undo" (click)="undo()">Undo</button>
</ng-template>

readonly undoTpl = viewChild.required<TemplateRef<unknown>>("undo");

toast({
  title: "Item deleted",
  description: "It's gone — for now.",
  action: this.undoTpl(),
});`,
  sticky: `toast({
  title: "Connection lost",
  description: "Reconnecting…",
  duration: Infinity,        // user must dismiss manually
});`,
  update: `const t = toast({ title: "Uploading…" });
upload.on("progress", (pct) => t.update({ description: \`\${pct}%\` }));
upload.on("done", () => t.update({ variant: "success", title: "Uploaded" }));`,
  solid: `toast("Saved");
toast.success("Profile updated");
toast.error("Couldn't save");

const id = toast.loading("Uploading…");
// later, the same toast becomes the result:
toast.success("Uploaded", { id });

toast.promise(save(), {
  loading: "Saving…",
  success: "Saved",
  error: (err) => \`Couldn't save: \${err.message}\`,
});

<zen-toaster position="bottom-right" />`,
};

/**
 * Toast demo — the same sections and examples as React's demos/toast.tsx. The
 * `<zen-toaster />` is already mounted in the app shell (app.ts); this page
 * only fires toasts.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Button, ToastAction, CodeExample],
  template: `
    <div class="demo-page">
      <h1>Toast (new — Radix-backed)</h1>
      <p class="lede">
        Transient notification banners. Imperative <code>toast()</code> helper pairs with
        <code>&lt;zen-toaster /&gt;</code> mounted once near the root (already on this demo). Radix's behaviour, ported:
        queuing, swipe-to-dismiss, hover-to-pause, ARIA live region.
      </p>

      <section class="demo-section">
        <h2>1. Basic</h2>
        <zen-code-example title="toast({ title, description })" [code]="code.basic">
          <button zenButton (click)="basic()">Show toast</button>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Variants</h2>
        <zen-code-example title="default · success · warning · destructive · info" [code]="code.variants">
          <div style="display: flex; gap: 8px; flex-wrap: wrap">
            <button zenButton color="success" (click)="variant('success')">success</button>
            <button zenButton color="warning" (click)="variant('warning')">warning</button>
            <button zenButton color="error" (click)="variant('destructive')">destructive</button>
            <button zenButton color="info" (click)="variant('info')">info</button>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. With action button</h2>
        <zen-code-example title="Use ToastAction for an inline action (Undo / Retry)" [code]="code.action">
          <ng-template #undo>
            <button zenToastAction altText="Undo" (click)="restore()">Undo</button>
          </ng-template>
          <button zenButton (click)="withUndo()">Delete (with undo)</button>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Sticky (no auto-dismiss)</h2>
        <zen-code-example title="duration: Infinity" [code]="code.sticky">
          <button zenButton color="warning" (click)="sticky()">Sticky toast</button>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Update an existing toast</h2>
        <zen-code-example title="toast() returns { id, update, dismiss }" [code]="code.update">
          <button zenButton (click)="upload()">Simulate upload</button>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. The Solid binding's calls</h2>
        <zen-code-example
          title='toast("Saved") · toast.success · toast.error · toast.loading · toast.promise'
          description="The same calls the Solid binding takes, so code moves between the bindings unchanged. toast with a message, rather than an object, shows it as the title and returns the toast's id. success and error pick the variant. loading shows a spinner and stays until you replace it: pass its id to success or error and that toast changes in place. promise does that for you when a promise settles. dismiss closes one toast, or all of them with no id. The object form above still works."
          [code]="code.solid"
        >
          <div class="zen-flex zen-flex-wrap zen-gap-2" data-testid="toast-solid-calls">
            <button zenButton (click)="toast('Saved')">Default</button>
            <button zenButton color="success" (click)="toast.success('Profile updated')">Success</button>
            <button zenButton color="error" (click)="couldNotSave()">Error</button>
            <button zenButton variant="outline" (click)="loadingThenDone()">Loading, then done</button>
            <button zenButton variant="outline" (click)="promise()">Promise</button>
            <button zenButton variant="ghost" (click)="toast.dismiss()">Dismiss all</button>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class ToastDemo {
  protected readonly code = CODE;
  protected readonly toast = toast;
  private readonly undoTpl = viewChild.required<TemplateRef<unknown>>("undo");

  protected basic(): void {
    toast({ title: "Saved", description: "Profile updated." });
  }

  protected variant(v: "success" | "warning" | "destructive" | "info"): void {
    const copy = {
      success: ["Verified", "Your ID has been verified."],
      warning: ["Storage 80% full", "Consider upgrading your plan."],
      destructive: ["Couldn't save", "Check your connection and try again."],
      info: ["Update available", "v3.0.0 is ready."],
    } as const;
    const [title, description] = copy[v];
    toast({ variant: v, title, description });
  }

  protected withUndo(): void {
    toast({ title: "Item deleted", description: "It's gone — for now.", action: this.undoTpl() });
  }

  protected restore(): void {
    toast({ title: "Restored" });
  }

  protected sticky(): void {
    toast({ variant: "warning", title: "Connection lost", description: "Reconnecting…", duration: Infinity });
  }

  protected upload(): void {
    const t = toast({ title: "Uploading…", description: "0%", duration: Infinity });
    let pct = 0;
    const id = setInterval(() => {
      pct += 20;
      if (pct < 100) {
        t.update({ description: `${pct}%` });
      } else {
        clearInterval(id);
        t.update({ variant: "success", title: "Uploaded", description: "All files saved.", duration: 4000 });
      }
    }, 350);
  }

  protected couldNotSave(): void {
    toast.error("Couldn't save");
  }

  protected loadingThenDone(): void {
    const id = toast.loading("Uploading…");
    setTimeout(() => toast.success("Uploaded", { id }), 1500);
  }

  protected promise(): void {
    void toast.promise(new Promise((resolve) => setTimeout(resolve, 1500)), {
      loading: "Saving…",
      success: "Saved",
      error: "Couldn't save",
    });
  }
}
