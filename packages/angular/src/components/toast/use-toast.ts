import { Injectable, TemplateRef, signal, type Signal } from "@angular/core";
import type { ToastVariant } from "./toast";

/**
 * The imperative toast API — the Angular port of React's use-toast.tsx.
 *
 *   import { toast } from "@algorisys/zen-ui-angular";
 *   toast({ title: "Saved", description: "Profile updated." });   // → { id, update, dismiss }
 *   toast("Saved");                                              // → id, the Solid binding's call
 *   toast.success("Profile updated");  toast.error("Couldn't save");
 *   const id = toast.loading("Saving…");  …  toast.success("Saved", { id });
 *   toast.promise(save(), { loading: "Saving…", success: "Saved", error: "Couldn't save" });
 *   toast.dismiss(id);
 *
 * Pair with `<zen-toaster />` mounted once near the root.
 *
 * `toast` is a plain function: it needs no injection context, so a service, a
 * resolver or a promise callback can call it. It reaches the ONE store, which
 * is created on first use rather than at import (no top-level side effect, so
 * an app that never toasts ships none of this — PORTING.md, tree-shaking). The
 * store is also an `@Injectable({ providedIn: "root" })` whose factory returns
 * that same instance, which is how `<zen-toaster>` gets it; a toast fired before
 * any Toaster exists waits in the store and shows when one mounts, as React's
 * module-scoped store does.
 *
 * A message or a title is a string or an `<ng-template>` (`TemplateRef`) —
 * what React takes as a ReactNode. `action` is a template: put a
 * `<button zenToastAction altText="Undo" (click)="undo()">Undo</button>` in
 * it and the button closes its toast, as Radix's ToastAction does.
 */

type Content = string | TemplateRef<unknown>;

export interface ToastDescriptor {
  id: string;
  title?: Content;
  description?: Content;
  action?: TemplateRef<unknown>;
  variant?: ToastVariant;
  /** Time before auto-dismiss, ms. Default 5_000. Pass `Infinity` for sticky. */
  duration?: number;
  /** Work in progress — `toast.loading()`: a spinner beside the title. */
  loading?: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type Action =
  | { type: "ADD"; toast: ToastDescriptor }
  | { type: "UPDATE"; toast: Partial<ToastDescriptor> & { id: string } }
  | { type: "DISMISS"; id?: string }
  | { type: "REMOVE"; id?: string };

const MAX_TOASTS = 5;
const REMOVE_DELAY_MS = 1_000;

let store: ToastStore | undefined;
/** The one store, created on first use. */
function toastStore(): ToastStore {
  return (store ??= new ToastStore());
}

/**
 * The toast list as a signal, with React's reducer. Internal: callers use
 * `toast()` and `useToast()`.
 */
@Injectable({ providedIn: "root", useFactory: toastStore })
export class ToastStore {
  readonly toasts = signal<ToastDescriptor[]>([]);
  private readonly removeTimeouts = new Map<string, ReturnType<typeof setTimeout>>();

  private queueRemove(id: string): void {
    if (this.removeTimeouts.has(id)) return;
    const t = setTimeout(() => {
      this.removeTimeouts.delete(id);
      this.toasts.update((list) => list.filter((x) => x.id !== id));
    }, REMOVE_DELAY_MS);
    this.removeTimeouts.set(id, t);
  }

  private clearRemove(id: string): void {
    const pending = this.removeTimeouts.get(id);
    if (pending) clearTimeout(pending);
    this.removeTimeouts.delete(id);
  }

  dispatch(action: Action): void {
    switch (action.type) {
      case "ADD":
        this.toasts.update((list) => [action.toast, ...list].slice(0, MAX_TOASTS));
        break;
      case "UPDATE":
        this.toasts.update((list) => list.map((t) => (t.id === action.toast.id ? { ...t, ...action.toast } : t)));
        break;
      case "DISMISS": {
        const { id } = action;
        if (id) this.queueRemove(id);
        else this.toasts().forEach((t) => this.queueRemove(t.id));
        this.toasts.update((list) => list.map((t) => (id === undefined || t.id === id ? { ...t, open: false } : t)));
        break;
      }
      case "REMOVE":
        // A pending removal is dropped with the toast: React leaves it running,
        // so an id re-shown within the second after `toast.remove(id)` vanished.
        if (action.id === undefined) {
          for (const id of [...this.removeTimeouts.keys()]) this.clearRemove(id);
          this.toasts.set([]);
        } else {
          this.clearRemove(action.id);
          this.toasts.update((list) => list.filter((t) => t.id !== action.id));
        }
        break;
    }
  }
}

let counter = 0;
const nextId = () => {
  counter = (counter + 1) % Number.MAX_SAFE_INTEGER;
  return String(counter);
};

export interface ToastInput {
  title?: Content;
  description?: Content;
  action?: TemplateRef<unknown>;
  variant?: ToastVariant;
  duration?: number;
  /** Work in progress: a spinner beside the title. */
  loading?: boolean;
}

/**
 * Per-call options for the Solid-style calls — the parts of solid-toast's
 * options that carry across. Reusing an `id` replaces that toast, which is
 * how a "Saving…" toast becomes "Saved" in place.
 */
export interface ToastOptions {
  id?: string;
  /** ms. Default 5_000; `toast.loading` defaults to sticky. */
  duration?: number;
}

/** What `toast.promise` shows for each stage; a function gets the value or error. */
export interface ToastPromiseMessages<T> {
  loading: Content;
  success: Content | ((value: T) => Content);
  error: Content | ((error: unknown) => Content);
}

/** What the object form returns. */
interface ToastHandle {
  id: string;
  update: (next: ToastInput) => void;
  dismiss: () => void;
}

/** Add a toast, or — with an id that is already showing — replace it in place. */
function show(input: ToastInput, id: string = nextId()): ToastHandle {
  const s = toastStore();
  const update = (next: ToastInput) => s.dispatch({ type: "UPDATE", toast: { ...next, id } });
  const dismiss = () => s.dispatch({ type: "DISMISS", id });

  const existing = s.toasts().find((t) => t.id === id);
  if (existing?.open) {
    // Replaced, not merged: a "Saved" that inherited the "Saving…" spinner or
    // its sticky duration would never go away.
    s.dispatch({
      type: "UPDATE",
      toast: {
        title: undefined,
        description: undefined,
        action: undefined,
        variant: undefined,
        duration: undefined,
        loading: undefined,
        ...input,
        id,
      },
    });
    return { id, update, dismiss };
  }
  // Dismissed a moment ago and still on its way out: drop it, and its pending
  // removal, and show the new one fresh.
  if (existing) s.dispatch({ type: "REMOVE", id });
  s.dispatch({
    type: "ADD",
    toast: {
      ...input,
      id,
      open: true,
      onOpenChange: (open) => {
        if (!open) dismiss();
      },
    },
  });
  return { id, update, dismiss };
}

/** A message rather than a descriptor — the Solid call, `toast("Saved")`. */
const isMessage = (input: unknown): input is Content =>
  typeof input !== "object" || input === null || input instanceof TemplateRef;

function message(text: Content, extra: ToastInput, options: ToastOptions = {}): string {
  return show({ title: text, duration: options.duration, ...extra }, options.id).id;
}

function toastFn(input: ToastInput): ToastHandle;
function toastFn(text: Content, options?: ToastOptions): string;
function toastFn(input: ToastInput | Content, options?: ToastOptions): ToastHandle | string {
  if (isMessage(input)) return message(input, {}, options);
  return show(input);
}

const resolve = <A>(m: Content | ((arg: A) => Content), arg: A): Content =>
  typeof m === "function" ? m(arg) : m;

/**
 * Show a toast. Two call shapes, one store — see the file header. The second
 * shape is the Solid binding's (solid-toast's), so a call written for one
 * binding works in the others.
 */
// Pure: Object.assign builds a new callable here, but a bundler cannot know
// that, and a kept call would ship this module in every consumer's app.
export const toast = /* @__PURE__ */ Object.assign(toastFn, {
  success: (text: Content, options?: ToastOptions) => message(text, { variant: "success" }, options),
  error: (text: Content, options?: ToastOptions) => message(text, { variant: "destructive" }, options),
  /** Sticky until replaced (pass its id to success/error) or dismissed — solid-toast's default. */
  loading: (text: Content, options?: ToastOptions) =>
    message(text, { loading: true, duration: options?.duration ?? Infinity }, options),
  /** Close one toast, or every toast with no id. */
  dismiss: (id?: string) => toastStore().dispatch({ type: "DISMISS", id }),
  /** Remove at once, with no exit animation. */
  remove: (id?: string) => toastStore().dispatch({ type: "REMOVE", id }),
  /** A loading toast that becomes success or error when the promise settles. Returns the promise. */
  promise: <T>(promise: Promise<T>, messages: ToastPromiseMessages<T>, options?: ToastOptions): Promise<T> => {
    const id = toast.loading(messages.loading, options);
    promise.then(
      (value) => toast.success(resolve(messages.success, value), { id, duration: options?.duration }),
      (error: unknown) => toast.error(resolve(messages.error, error), { id, duration: options?.duration }),
    );
    return promise;
  },
});

/**
 * React's `useToast()` hook: the open toasts, `toast`, and `dismiss`. Here
 * `toasts` is a signal (read it in a template or a `computed`), where React's
 * hook re-renders with an array. It needs no injection context — the store is
 * the same one `toast()` writes to.
 */
export function useToast(): {
  toasts: Signal<ToastDescriptor[]>;
  toast: typeof toast;
  dismiss: (id?: string) => void;
} {
  const s = toastStore();
  return {
    toasts: s.toasts.asReadonly(),
    toast,
    dismiss: (id?: string) => s.dispatch({ type: "DISMISS", id }),
  };
}
