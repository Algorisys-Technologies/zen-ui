import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input } from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import type { ThemeName } from "@algorisys/zen-ui-core/theme";

/**
 * Theme — the Angular port of React's `<Theme>`: scopes a zen-ui theme to a
 * subtree.
 *
 *   <zen-theme name="dark">
 *     <zen-card>…</zen-card>
 *   </zen-theme>
 *
 * `applyTheme()` sets `data-theme` on <html> and themes the whole document;
 * this puts the same attribute on one element. tokens.css declares each theme
 * as an unanchored `[data-theme="…"]` block and custom properties inherit, so
 * the nearest themed ancestor wins and nesting needs no bookkeeping — and no
 * JavaScript runs on a theme change.
 *
 * React renders a `<div>`; the host is the element here, so it adds
 * `zen-block` (a custom element is inline by default). `transparent` makes it
 * `display: contents`, as React's does.
 *
 * KNOWN LIMITATION, as in React: overlay content (Dialog, Popover, Tooltip,
 * DropdownMenu) renders in the CDK overlay container under <body>, outside
 * this element, so it keeps the document theme.
 */
@Component({
  selector: "zen-theme",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[attr.data-theme]": "name()", "[class]": "classes()" },
  template: `<ng-content />`,
})
export class Theme {
  /** The theme to apply to this subtree. */
  readonly name = input.required<ThemeName>();
  /** Render as `display: contents`, so the wrapper is not a box in its parent's layout. */
  readonly transparent = input(false, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() =>
    cn(this.transparent() ? "zen-contents" : "zen-block", this.userClass()),
  );
}
