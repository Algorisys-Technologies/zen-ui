import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  EventEmitter,
  computed,
  effect,
  forwardRef,
  inject,
  input,
  linkedSignal,
  signal,
  untracked,
} from "@angular/core";
import { Directionality } from "@angular/cdk/bidi";

/** Reading direction — core's `Direction`. */
export type Direction = "ltr" | "rtl";

/*
 * core/src/direction.ts's readDocumentDirection / observeDocumentDirection,
 * restated: core exposes them only from its root entry, and importing that
 * pulls every core module into Angular's stricter type-check (measured: TS4111
 * in state-timeline.ts and shifts.ts). Ten lines are cheaper than a new core
 * subpath for one caller. Exported for the components that redraw on a
 * direction flip (GenealogyGraph, RoutingGraph): importing core's root entry
 * instead put gantt.ts and planning.ts into a Button-only app (measured by
 * check-bundle-size.mjs angular).
 */
const readDocumentDirection = (): Direction =>
  typeof document !== "undefined" && document.documentElement.getAttribute("dir") === "rtl" ? "rtl" : "ltr";

export function observeDocumentDirection(onChange: (dir: Direction) => void): () => void {
  if (typeof document === "undefined") return () => {};
  const observer = new MutationObserver(() => onChange(readDocumentDirection()));
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["dir"] });
  return () => observer.disconnect();
}

/**
 * DirectionProvider — the Angular port of React's: tells everything inside it
 * which way the page reads.
 *
 *   <zen-direction-provider>             <!-- follows <html dir>, live -->
 *     <router-outlet />
 *   </zen-direction-provider>
 *
 *   <zen-direction-provider dir="rtl">…</zen-direction-provider>   <!-- a subtree -->
 *
 * React's renders no element and only feeds Radix's JS context, because Radix
 * ignores the DOM. Here the two readers are different, so it does both jobs:
 *
 *  - zen-ui's Angular components (Tabs, Slider, RadioGroup, Accordion,
 *    DropdownMenu's submenus, Rating/NPS/Likert, ScrollArea) resolve direction
 *    from the DOM, as core's `directionOf()` does. So `dir` lands on this
 *    element, which is `display: contents` — it never becomes a box, so it
 *    cannot affect layout, while `direction` still inherits through it.
 *  - CDK reads `Directionality` from DI (Tooltip and Popover place their
 *    overlays with it). This element provides one, as CDK's own `[dir]`
 *    directive does, so the overlays and the DOM agree.
 *
 * Without `dir` it writes no attribute and reports the document's direction,
 * kept in sync as `<html dir>` changes (an app that switches locale at runtime).
 */
@Component({
  selector: "zen-direction-provider",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents", "[attr.dir]": "dir() ?? null" },
  providers: [{ provide: Directionality, useExisting: forwardRef(() => DirectionProvider) }],
  template: `<ng-content />`,
})
export class DirectionProvider {
  /** Reading direction for everything inside. Omit it to follow `<html dir>`. */
  readonly dir = input<Direction>();

  private readonly documentDir = signal<Direction>(readDocumentDirection());
  private readonly resolved = computed<Direction>(() => this.dir() ?? this.documentDir());

  /** @internal CDK's `Directionality` shape: the current direction. */
  readonly valueSignal = linkedSignal<Direction>(() => this.resolved());
  /** @internal */
  get value(): Direction {
    return this.valueSignal();
  }
  /** @internal CDK's `Directionality` shape: emits on every change. */
  readonly change = new EventEmitter<Direction>();

  constructor() {
    const stop = observeDocumentDirection((d) => this.documentDir.set(d));
    // CDK's [dir] emits on changes only, never for the first value.
    let last: Direction | undefined;
    effect(() => {
      const next = this.valueSignal();
      if (last !== undefined && next !== last) untracked(() => this.change.emit(next));
      last = next;
    });
    inject(DestroyRef).onDestroy(() => {
      stop();
      this.change.complete();
    });
  }
}
