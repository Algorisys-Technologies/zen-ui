import { InjectionToken, type Signal } from "@angular/core";

/** An attribute FormControl (`zenFormControl`) would otherwise write on its host. */
export type FormControlPart = "id" | "describedBy" | "invalid";

/**
 * What `zenFormControl` (components/form-builder) offers the component it sits
 * on. A component whose real control is inside it (Select's trigger) or that
 * binds one of these attributes itself (Checkbox's aria-invalid) injects this
 * — `{ self: true, optional: true }` — merges the values into its own
 * bindings, and `claim()`s those parts so the directive does not write them
 * too. Its own file, so a Checkbox does not pull the Form module in.
 */
export interface FormControlBinding {
  readonly id: Signal<string>;
  readonly describedBy: Signal<string>;
  readonly invalid: Signal<boolean>;
  claim(parts: readonly FormControlPart[]): void;
}

export const FORM_CONTROL = new InjectionToken<FormControlBinding>("FormControlBinding");
