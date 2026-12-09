import { forwardRef, type Provider, type Type } from "@angular/core";
import { NG_VALUE_ACCESSOR } from "@angular/forms";

/**
 * Register a component as its own ControlValueAccessor, so it works with
 * `formControlName`, `[formControl]` and `[(ngModel)]` — the forms most
 * existing Angular ERP code is written in. Signal forms (`[formField]`) bind
 * the component's `model()` directly and do not go through this.
 */
export function provideValueAccessor(component: Type<unknown>): Provider {
  return { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => component), multi: true };
}
