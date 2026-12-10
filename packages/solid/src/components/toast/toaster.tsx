import type { JSX } from "solid-js";
import { Toaster as SolidToaster, toast as solidToast, resolveValue } from "solid-toast";
import { cn } from "../../lib/cn";
import { useLocale } from "../locale/locale";

/**
 * Toaster + imperative `toast()` API — backed by solid-toast (the
 * Solid equivalent of react-hot-toast, which is what the React binding
 * uses).
 *
 *   import { Toaster, toast } from "@algorisys/zen-ui-solid";
 *   render(() => (<><App /><Toaster /></>), document.body);
 *
 *   toast.success("Saved");
 *   toast.error("Couldn't save");
 *   toast("Generic message");
 *
 * The Toaster component is themed via --zen-* CSS variables passed
 * through toastOptions.style.
 *
 * Every toast carries a dismiss button (✕), as it does in the other three
 * bindings. solid-toast has no slot for one, so `toast` here is solid-toast's
 * with each message wrapped: the message becomes a function of the toast that
 * renders the caller's content followed by the button. `toast.custom` is left
 * alone — a custom toast owns its whole render, close button included.
 */

/** Where the toasts stack — the same six values every binding's Toaster takes. */
export type ToasterPosition = "top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right";

/** Per-call options: `toast.success("Saved", { id, duration })`. solid-toast's own type. */
export type ToastOptions = NonNullable<Parameters<typeof solidToast>[1]>;

/** What `toast.promise` shows for each stage; a function gets the value or error. */
export interface ToastPromiseMessages<T> {
  loading: JSX.Element | string;
  success: JSX.Element | string | ((value: T) => JSX.Element | string);
  error: JSX.Element | string | ((error: unknown) => JSX.Element | string);
}

export const Toaster = (props: { position?: ToasterPosition }) => (
  <SolidToaster
    position={props.position ?? "top-right"}
    toastOptions={{
      // solid-toast uses a single options object for all toast types
      // (unlike react-hot-toast). Per-type icon themes can be passed at
      // the call site: `toast.success("Saved", { iconTheme: {...} })`.
      style: {
        background: "var(--zen-color-background)",
        color: "var(--zen-color-foreground)",
        border: "1px solid var(--zen-color-border)",
        "border-radius": "var(--zen-radius-md)",
        // solid-toast takes a style object, not classes, so these use the
        // spacing tokens directly. The values were authored as `0.75rem 1rem`
        // / `0.875rem` — the standard 12/16px and 14px steps — but the app used
        // to force `html { font-size: 62.5% }`, which silently rendered them at
        // 7.5/10px with an unreadable 8.75px font. With that rule gone they now
        // mean what they say.
        padding: "var(--zen-space-3) var(--zen-space-4)",
        "box-shadow": "var(--zen-shadow-md)",
        "font-size": "0.875rem",
      },
    }}
  />
);

type Message = Parameters<typeof solidToast>[0];

const XIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

const ToastClose = (props: { id: string }) => {
  const loc = useLocale();
  return (
    <button
      type="button"
      toast-close=""
      aria-label={loc.t("common.close")}
      onClick={() => solidToast.dismiss(props.id)}
      class={cn(
        "zen-inline-flex zen-h-6 zen-w-6 zen-shrink-0 zen-items-center zen-justify-center -zen-me-1",
        "zen-rounded-zen-sm zen-bg-transparent zen-border-0 zen-p-0 zen-cursor-pointer zen-text-current zen-opacity-70",
        // A 10% tint of the text colour. Not the "/10" opacity shorthand on bg-current: UnoCSS cannot
        // apply an alpha to currentColor and emits a SOLID fill, which hid the icon.
        "hover:zen-opacity-100 hover:zen-bg-[color-mix(in_srgb,currentColor_10%,transparent)]",
        "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring",
      )}
    >
      <XIcon />
    </button>
  );
};

// solid-toast resolves a function message against the live toast on every
// update, so the wrapper re-renders when `toast.success(…, { id })` replaces a
// loading toast's text — and the button always dismisses the right id.
const withClose = (message: Message): Message => (t) => (
  <div style={{ display: "flex", "align-items": "center", gap: "var(--zen-space-3)", flex: "1 1 auto", "min-width": "0" }}>
    <div style={{ flex: "1 1 auto", "min-width": "0" }}>{resolveValue(message, t)}</div>
    <ToastClose id={t.id} />
  </div>
);

const blank = (message: Message, options?: ToastOptions) => solidToast(withClose(message), options);

/**
 * solid-toast's `toast()`, with a dismiss button on every toast. Same calls,
 * same options, same returned id.
 */
export const toast: typeof solidToast = Object.assign(blank, {
  success: (message: Message, options?: ToastOptions) => solidToast.success(withClose(message), options),
  error: (message: Message, options?: ToastOptions) => solidToast.error(withClose(message), options),
  loading: (message: Message, options?: ToastOptions) => solidToast.loading(withClose(message), options),
  custom: solidToast.custom,
  dismiss: solidToast.dismiss,
  remove: solidToast.remove,
  // Re-implemented rather than delegated: solid-toast's own promise() calls
  // its internal success/error, which would skip the wrapper above.
  promise: <T,>(promise: Promise<T>, msgs: ToastPromiseMessages<T>, options?: ToastOptions): Promise<T> => {
    const id = toast.loading(msgs.loading, { ...options });
    promise.then(
      (value) => toast.success(resolveValue(msgs.success, value), { id, ...options }),
      (error) => toast.error(resolveValue(msgs.error, error), { id, ...options }),
    );
    return promise;
  },
});
