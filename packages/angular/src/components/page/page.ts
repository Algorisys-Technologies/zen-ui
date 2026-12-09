import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input } from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";

/**
 * Page and Bar — the Angular port of React's two small structural pieces of
 * the app frame.
 *
 *   Page — a whole-screen container: header / content / footer, where ONLY the
 *          content scrolls.
 *   Bar  — the three-slot (start / middle / end) row used for headers,
 *          subheaders and footers.
 *
 *   <zen-page>
 *     <zen-bar header design="header"><strong startContent>Orders</strong></zen-bar>
 *     …content…
 *     <zen-bar footer design="footer"><button zenButton endContent>Save</button></zen-bar>
 *   </zen-page>
 *
 * React's ReactNode props are named slots: `header` / `footer` on Page,
 * `startContent` / `middleContent` / `endContent` on Bar. React renders no
 * wrapper at all for an absent header, footer or middle; projection cannot
 * know in the template whether anything matched, so the wrapper is there and
 * `empty:zen-hidden` takes it out of layout — the middle one matters, since
 * Bar's `gap-2` would otherwise count it.
 */

/* -------------------------------- Page --------------------------------- */

@Component({
  selector: "zen-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "classes()" },
  template: `
    <div class="zen-shrink-0 empty:zen-hidden"><ng-content select="[header]" /></div>
    <div [class]="contentClasses()"><ng-content /></div>
    <div class="zen-shrink-0 empty:zen-hidden"><ng-content select="[footer]" /></div>
  `,
})
export class Page {
  /** Removes the content padding — for a full-bleed table or map. */
  readonly flush = input(false, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });

  // `h-full`, not `min-h-full`. min-height is a floor, not a ceiling: a page
  // that grows to fit its content means the content area never scrolls — it
  // just expands — and the overflow lands on whatever ancestor can take it,
  // producing a second scrollbar and a header that scrolls away.
  protected readonly classes = computed(() =>
    cn("zen-flex zen-h-full zen-flex-col zen-overflow-hidden", this.userClass()),
  );
  // min-h-0 is what lets a flex child actually shrink below its content size;
  // without it this pane refuses to become the scroller.
  protected readonly contentClasses = computed(() =>
    cn("zen-min-h-0 zen-flex-1 zen-overflow-y-auto", !this.flush() && "zen-p-4"),
  );
}

/* --------------------------------- Bar --------------------------------- */

export type BarDesign = "header" | "subheader" | "footer";

const BAR_DESIGN = {
  header: "zen-border-b zen-border-zen-border zen-bg-zen-background",
  subheader: "zen-border-b zen-border-zen-border zen-bg-zen-muted",
  footer: "zen-border-t zen-border-zen-border zen-bg-zen-background",
} as const;

@Component({
  selector: "zen-bar",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "classes()" },
  // Equal flex-1 on the outer slots keeps the middle optically centred when
  // start and end differ in width. The outer slots deliberately do NOT carry
  // min-w-0: the actions keep their size and the TITLE yields (min-w-0 +
  // overflow-hidden on the middle) — a truncated heading is readable, an
  // unclickable button is not. See React's page.tsx for the overlap this fixed.
  template: `
    <div class="zen-flex zen-flex-1 zen-items-center zen-gap-2"><ng-content select="[startContent]" /></div>
    <div class="zen-flex zen-min-w-0 zen-items-center zen-gap-2 zen-overflow-hidden empty:zen-hidden"><ng-content select="[middleContent]" /></div>
    <div class="zen-flex zen-flex-1 zen-items-center zen-justify-end zen-gap-2"><ng-content select="[endContent]" /></div>
  `,
})
export class Bar {
  readonly design = input<BarDesign>("header");
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly classes = computed(() =>
    cn(
      "zen-flex zen-w-full zen-items-center zen-gap-2 zen-px-4 zen-py-2",
      BAR_DESIGN[this.design() ?? "header"],
      this.userClass(),
    ),
  );
}
