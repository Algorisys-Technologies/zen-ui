import { ChangeDetectionStrategy, Component, computed, inject, input, numberAttribute } from "@angular/core";
import { DomSanitizer } from "@angular/platform-browser";
import { ZEN_ICONS, ZEN_ICON_NAMES, type IconName } from "@algorisys/zen-ui-core/icons";
import { cn } from "@algorisys/zen-ui-core/cn";

const escapeXml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * Icon — the Angular port of React's `<Icon>`, drawn from core's icon set.
 *
 *   <svg zenIcon name="search"></svg>
 *   <svg zenIcon name="alert-triangle" [size]="20" title="Warning"></svg>
 *
 * On the native `<svg>` (an attribute, like every one-element component here).
 * Decorative (aria-hidden) unless it has a `title`, which makes it role=img
 * with that name.
 *
 * The markup is core's own constant, never caller input — the only string a
 * caller supplies, `title`, is XML-escaped — so it is marked trusted.
 */
@Component({
  selector: "svg[zenIcon]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "2",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    "[attr.width]": "size()",
    "[attr.height]": "size()",
    "[attr.role]": "title() ? 'img' : null",
    "[attr.aria-hidden]": "title() ? null : 'true'",
    "[attr.aria-label]": "title() ?? null",
    "[class]": "classes()",
    "[innerHTML]": "markup()",
  },
  template: ``,
})
export class Icon {
  readonly name = input.required<IconName>();
  readonly size = input(16, { transform: numberAttribute });
  readonly title = input<string>();
  readonly userClass = input<string>("", { alias: "class" });

  private readonly sanitizer = inject(DomSanitizer);
  protected readonly classes = computed(() => cn("zen-inline-block zen-shrink-0", this.userClass()));
  protected readonly markup = computed(() => {
    const t = this.title();
    const body = ZEN_ICONS[this.name()] ?? "";
    return this.sanitizer.bypassSecurityTrustHtml(t ? `<title>${escapeXml(t)}</title>${body}` : body);
  });
}

export { ZEN_ICON_NAMES };
export type { IconName };
