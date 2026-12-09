import type { ModelSignal } from "@angular/core";
import { SIGNAL, signalSetFn, type SignalNode } from "@angular/core/primitives/signals";

/**
 * Write a `model()` WITHOUT emitting its change output — React's
 * `defaultValue`, which seeds the state and does not call `onValueChange`.
 *
 * Seeding a `linkedSignal` of the model instead (Search, Rating) leaves the
 * model itself at its initial value, so a later edit BACK to that value
 * (clearing a seeded field to "" / null) does not change the model and never
 * emits: `[defaultValue]="4" (valueChange)="…"` cleared reported nothing
 * (measured on NumberField). `ModelSignal.set` emits only on change, and the
 * signal node underneath is the only way to change it without the emit.
 */
export function seedModel<T>(model: ModelSignal<T>, value: T): void {
  const node = (model as unknown as { [SIGNAL]?: SignalNode<T> })[SIGNAL];
  // `primitives/signals` is Angular's semi-internal entry point (ngrx and the
  // Angular team's own packages build on it). If a future version stops
  // exposing the node, degrade to one extra (valueChange) at init — never a crash.
  if (node) signalSetFn(node, value);
  else model.set(value);
}
