import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import { type NavItem, isNew, isUpdated } from "../nav";

/**
 * The demo site's "New" / "Updated" mark beside a catalogue entry, from its
 * `since` / `updated` in nav.ts. One component, so the sidebar and the
 * catalogue cards cannot disagree. Mirrors the React and Solid NavTag.
 */
@Component({
  selector: "zen-nav-tag",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    @if (isNew(item())) {
      <span [class]="cls('zen-bg-zen-success-soft zen-text-zen-success-soft-fg')">New</span>
    } @else if (isUpdated(item())) {
      <span [class]="cls('zen-bg-zen-warning-soft zen-text-zen-warning-soft-fg')">Updated</span>
    }
  `,
})
export class NavTag {
  readonly item = input.required<NavItem>();
  readonly extraClass = input<string>("");
  protected readonly isNew = isNew;
  protected readonly isUpdated = isUpdated;
  protected cls(tone: string): string {
    return cn("zen-rounded-zen-sm zen-px-1.5 zen-py-px zen-text-xs zen-font-medium", tone, this.extraClass());
  }
}
