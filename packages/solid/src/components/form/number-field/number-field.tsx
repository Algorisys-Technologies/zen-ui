import { type JSX, createMemo, createSignal, splitProps } from "solid-js";
import { cn } from "../../../lib/cn";
import { useLocale } from "../../locale/locale";

/**
 * NumberField — shadcn-style number input with optional stepper buttons.
 *
 *   <NumberField value={n()} onValueChange={setN} min={0} max={100} />
 *
 * Buttons clamp to min/max, disabled state propagates, native keyboard
 * arrows still work. Pass `step="any"` to disable stepper logic.
 *
 * Typing does NOT clamp per keystroke: with min={70}, the "1" of "18" would
 * become 70 before the "8" arrived. While typing, only an in-range value is
 * reported; an out-of-range one stays on screen as typed and is clamped on
 * blur or Enter.
 */

export type NumberFieldProps = Omit<
  JSX.InputHTMLAttributes<HTMLInputElement>,
  "value" | "defaultValue" | "type" | "onChange" | "onInput"
> & {
  value?: number | null;
  defaultValue?: number;
  min?: number;
  max?: number;
  step?: number;
  /** Called with the new numeric value (null when input is cleared). */
  onValueChange?: (value: number | null) => void;
};

export const NumberField = (props: NumberFieldProps) => {
  const loc = useLocale();
  const [local, rest] = splitProps(props, [
    "class",
    "value",
    "defaultValue",
    "min",
    "max",
    "step",
    "onValueChange",
    "disabled",
    "onBlur",
    "onKeyDown",
  ]);
  const step = () => local.step ?? 1;
  const isControlled = () => local.value !== undefined;

  const [inner, setInner] = createSignal<number | null>(local.defaultValue ?? null);
  const current = createMemo<number | null>(() =>
    isControlled() ? (local.value as number | null) : inner(),
  );

  const update = (next: number | null) => {
    if (!isControlled()) setInner(next);
    local.onValueChange?.(next);
  };

  const clamp = (n: number) => {
    if (typeof local.min === "number" && n < local.min) return local.min;
    if (typeof local.max === "number" && n > local.max) return local.max;
    return n;
  };

  const inRange = (n: number) =>
    (typeof local.min !== "number" || n >= local.min) &&
    (typeof local.max !== "number" || n <= local.max);

  // Clamp what the user typed and write it back. The write is explicit: when
  // the clamped value equals the current one the signal does not change, so
  // Solid would leave the out-of-range text on screen.
  const commit = (input: HTMLInputElement) => {
    if (input.value === "") return;
    const n = Number(input.value);
    if (!Number.isFinite(n)) return;
    const next = clamp(n);
    if (next !== current()) update(next);
    input.value = String(next);
  };

  // A caller's handler may be a function or Solid's bound [fn, data] form.
  const callHandler = (h: unknown, e: Event) => {
    if (typeof h === "function") (h as (e: Event) => void)(e);
    else if (Array.isArray(h)) (h[0] as (data: unknown, e: Event) => void)(h[1], e);
  };

  const dec = () => {
    const base = current() ?? local.min ?? 0;
    update(clamp(base - step()));
  };
  const inc = () => {
    const base = current() ?? local.min ?? 0;
    update(clamp(base + step()));
  };

  const atMin = () =>
    typeof local.min === "number" && current() !== null && (current() as number) <= local.min;
  const atMax = () =>
    typeof local.max === "number" && current() !== null && (current() as number) >= local.max;

  return (
    <div
      class={cn(
        "zen-inline-flex zen-h-zen-control zen-items-stretch zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-background zen-overflow-hidden",
        local.disabled && "zen-opacity-50 zen-cursor-not-allowed",
        local.class,
      )}
    >
      <button
        type="button"
        aria-label={loc.t("numberField.decrement")}
        onClick={dec}
        disabled={local.disabled || atMin()}
        class={cn(
          "zen-px-3 zen-text-base zen-text-zen-foreground zen-bg-transparent",
          "hover:zen-bg-zen-muted disabled:zen-opacity-50 disabled:zen-cursor-not-allowed",
          "focus-visible:zen-outline-none focus-visible:zen-bg-zen-muted",
        )}
      >
        −
      </button>
      <input
        type="number"
        inputMode="decimal"
        value={current() ?? ""}
        min={local.min}
        max={local.max}
        step={step()}
        disabled={local.disabled}
        onInput={(e) => {
          const v = e.currentTarget.value;
          if (v === "") {
            update(null);
            return;
          }
          const n = Number(v);
          if (Number.isFinite(n) && inRange(n)) update(n);
        }}
        onBlur={(e) => {
          commit(e.currentTarget);
          callHandler(local.onBlur, e);
        }}
        onKeyDown={(e) => {
          // Commit first, so a caller that saves on Enter reads the clamped value.
          if (e.key === "Enter") commit(e.currentTarget);
          callHandler(local.onKeyDown, e);
        }}
        class={cn(
          "zen-min-w-0 zen-flex-1 zen-text-center zen-text-sm zen-bg-transparent",
          "zen-border-x zen-border-zen-border",
          "focus:zen-outline-none focus-visible:zen-bg-zen-primary-soft",
          "disabled:zen-cursor-not-allowed",
          "zen-[appearance:textfield] [&::-webkit-inner-spin-button]:zen-appearance-none [&::-webkit-outer-spin-button]:zen-appearance-none",
        )}
        {...rest}
      />
      <button
        type="button"
        aria-label={loc.t("numberField.increment")}
        onClick={inc}
        disabled={local.disabled || atMax()}
        class={cn(
          "zen-px-3 zen-text-base zen-text-zen-foreground zen-bg-transparent",
          "hover:zen-bg-zen-muted disabled:zen-opacity-50 disabled:zen-cursor-not-allowed",
          "focus-visible:zen-outline-none focus-visible:zen-bg-zen-muted",
        )}
      >
        +
      </button>
    </div>
  );
};
