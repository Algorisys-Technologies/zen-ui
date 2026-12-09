import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  Injector,
  TemplateRef,
  ViewContainerRef,
  computed,
  effect,
  inject,
  input,
} from "@angular/core";
import { Toast, ToastClose, ToastDescription, ToastProvider, ToastTitle, ToastViewport } from "./toast";
import { ToastStore } from "./use-toast";

/**
 * Toaster — mount once near the root of the app. Renders every toast in the
 * store `toast()` writes to.
 *
 *   <!-- app.ts -->
 *   <router-outlet />
 *   <zen-toaster position="bottom-right" />
 *
 *   // anywhere — a component, a service, a promise callback
 *   import { toast } from "@algorisys/zen-ui-angular";
 *   toast({ title: "Saved" });
 *   toast.success("Saved");          // the Solid binding's call works too
 */

export type ToasterPosition = "top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right";

/** Where the stack sits — the Solid binding's `position` values. A function, not a table: nothing at module scope. */
function positionClass(position: ToasterPosition): string {
  switch (position) {
    case "top-left":
      return "zen-top-0 zen-left-0 zen-right-auto";
    case "top-center":
      return "zen-top-0 zen-left-1/2 zen-right-auto -zen-translate-x-1/2";
    case "top-right":
      return "zen-top-0 zen-right-0";
    case "bottom-left":
      return "zen-top-auto zen-bottom-0 zen-left-0 zen-right-auto";
    case "bottom-center":
      return "zen-top-auto zen-bottom-0 zen-left-1/2 zen-right-auto -zen-translate-x-1/2";
    case "bottom-right":
      return "zen-top-auto zen-bottom-0 zen-right-0";
  }
}

/**
 * Renders a toast's template content INSIDE the toast's injector, so a
 * `<button zenToastAction>` in an `action` template finds the toast it closes
 * (a template otherwise resolves from where it was declared). Internal.
 */
@Directive({ selector: "[zenToastSlot]" })
export class ToastSlot {
  readonly zenToastSlot = input.required<TemplateRef<unknown>>();
  constructor() {
    const vcr = inject(ViewContainerRef);
    const injector = inject(Injector);
    effect((onCleanup) => {
      const ref = vcr.createEmbeddedView(this.zenToastSlot(), {}, { injector });
      onCleanup(() => ref.destroy());
    });
  }
}

@Component({
  selector: "zen-toaster",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ToastProvider, ToastViewport, Toast, ToastTitle, ToastDescription, ToastClose, ToastSlot],
  host: { style: "display: contents" },
  template: `
    <zen-toast-provider>
      <zen-toast-viewport [class]="viewportClass()">
        @for (t of ordered(); track t.id) {
          <li zenToast [variant]="t.variant" [duration]="t.duration" [open]="t.open" (openChange)="t.onOpenChange(!!$event)">
            @if (t.loading) {
              <svg
                aria-hidden="true"
                class="zen-mt-0.5 zen-h-4 zen-w-4 zen-shrink-0 zen-animate-spin"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
              >
                <path d="M21 12a9 9 0 1 1-6.219-8.56" />
              </svg>
            }
            <div style="display: grid; gap: 4px; flex: 1; min-width: 0">
              @if (t.title) {
                <div zenToastTitle>
                  @if (isTemplate(t.title)) {
                    <ng-container [zenToastSlot]="t.title" />
                  } @else {
                    {{ t.title }}
                  }
                </div>
              }
              @if (t.description) {
                <div zenToastDescription>
                  @if (isTemplate(t.description)) {
                    <ng-container [zenToastSlot]="t.description" />
                  } @else {
                    {{ t.description }}
                  }
                </div>
              }
            </div>
            @if (t.action) {
              <ng-container [zenToastSlot]="t.action" />
            }
            <button zenToastClose></button>
          </li>
        }
      </zen-toast-viewport>
    </zen-toast-provider>
  `,
})
export class Toaster {
  /** Where the toasts stack. Default "top-right". */
  readonly position = input<ToasterPosition>("top-right");

  private readonly store = inject(ToastStore);
  protected readonly viewportClass = computed(() => positionClass(this.position()));
  /**
   * Oldest first, newest last — the DOM order React's portals produce (each
   * new toast is appended to the viewport), so the newest sits at the bottom
   * of a top stack and Tab reaches it first.
   */
  protected readonly ordered = computed(() => [...this.store.toasts()].reverse());

  protected isTemplate(c: unknown): c is TemplateRef<unknown> {
    return c instanceof TemplateRef;
  }
}
