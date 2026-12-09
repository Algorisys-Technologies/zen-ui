import type { OutputEmitterRef } from "@angular/core";

/**
 * Whether anyone listens to an `output()` — React's "was `onClose` passed?",
 * which decides whether a control is drawn at all (DocumentTabs' close and pin
 * buttons). A template's `(close)="…"` subscribes when the host element is
 * created, before the component's first render, so this is settled by the
 * time a template reads it.
 *
 * Reads `OutputEmitterRef`'s `listeners` field: Angular exposes no public
 * "is bound" API. If a future version renames the field, this answers TRUE
 * (draw the control) rather than hiding a working feature.
 */
export function isListened(output: OutputEmitterRef<never> | OutputEmitterRef<unknown>): boolean {
  const listeners = (output as unknown as { listeners?: unknown[] | null }).listeners;
  return listeners === undefined ? true : (listeners?.length ?? 0) > 0;
}
