import { ChangeDetectionStrategy, Component, Directive, computed, input, numberAttribute } from "@angular/core";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@algorisys/zen-ui-core/cn";

/**
 * Paper — the Angular port of React's `<Paper>`: a document surface. A sheet
 * you read, not a box you put things in.
 *
 *   <zen-paper>
 *     <zen-paper-header>
 *       <h2 zenPaperTitle>Kickoff notes</h2>
 *       <p zenPaperDescription>Rajesh · 14 August</p>
 *     </zen-paper-header>
 *     <zen-paper-content><p>Long-form content.</p></zen-paper-content>
 *     <zen-paper-footer><button zenButton>Reply</button></zen-paper-footer>
 *   </zen-paper>
 *
 * The same compound shape as Card. What Card cannot express: `measure` caps the
 * sheet at a readable line length (in `ch`, so it tracks the font), and the
 * document typography is set here rather than inherited, so Paper reads the same
 * under every theme. See React's paper.tsx for the full rationale.
 *
 * `stack` draws 1 or 2 sheet edges behind this one as box-shadows — pseudo
 * elements at a negative z-index paint under the page, and real child divs paint
 * over the sheet. Because `elevation` also owns `box-shadow`, the combinations
 * are enumerated LITERALLY: UnoCSS scans source text, so a class assembled from
 * pieces generates no CSS.
 */
const STACK_SHADOW = {
  "1-flat": "zen-shadow-[6px_6px_0_-1px_var(--zen-color-background),6px_6px_0_0_var(--zen-color-border)]",
  "1-raised":
    "zen-shadow-[6px_6px_0_-1px_var(--zen-color-background),6px_6px_0_0_var(--zen-color-border),var(--zen-shadow-sm)]",
  "1-lifted":
    "zen-shadow-[6px_6px_0_-1px_var(--zen-color-background),6px_6px_0_0_var(--zen-color-border),var(--zen-shadow-lg)]",
  "2-flat":
    "zen-shadow-[6px_6px_0_-1px_var(--zen-color-background),6px_6px_0_0_var(--zen-color-border),12px_12px_0_-1px_var(--zen-color-background),12px_12px_0_0_var(--zen-color-border)]",
  "2-raised":
    "zen-shadow-[6px_6px_0_-1px_var(--zen-color-background),6px_6px_0_0_var(--zen-color-border),12px_12px_0_-1px_var(--zen-color-background),12px_12px_0_0_var(--zen-color-border),var(--zen-shadow-sm)]",
  "2-lifted":
    "zen-shadow-[6px_6px_0_-1px_var(--zen-color-background),6px_6px_0_0_var(--zen-color-border),12px_12px_0_-1px_var(--zen-color-background),12px_12px_0_0_var(--zen-color-border),var(--zen-shadow-lg)]",
} as const;

const paperVariants = cva(
  [
    // Centring is part of `measure`: a capped width that hugs the left edge
    // reads as a broken layout rather than a page.
    "zen-mx-auto zen-w-full",
    // Keeps Paper a positioning context for anything a caller places inside.
    "zen-relative",
    "zen-bg-zen-background zen-text-zen-foreground",
    // Paper corners are cut, not moulded; `sm` tracks the theme.
    "zen-rounded-zen-sm",
  ],
  {
    variants: {
      /** Reading width, in `ch` so it is a line length rather than a box. */
      measure: {
        prose: "zen-max-w-[65ch]",
        wide: "zen-max-w-[80ch]",
        full: "zen-max-w-full",
      },
      elevation: {
        flat: "zen-border zen-border-zen-border",
        /* No border: the shadow IS the edge. */
        raised: "zen-shadow-zen-sm",
        lifted: "zen-shadow-zen-lg",
      },
      /** Document margins. Larger than Card's throughout — that is the point. */
      padding: {
        none: "",
        sm: "zen-p-5",
        md: "zen-p-8",
        lg: "zen-p-12",
      },
    },
    defaultVariants: {
      measure: "prose",
      elevation: "raised",
      padding: "md",
    },
  },
);

export type PaperVariantProps = VariantProps<typeof paperVariants>;
export type PaperStack = 1 | 2;

/** `stack="1"` from a static attribute arrives as a string. */
const toStack = (v: unknown): PaperStack | undefined => {
  const n = numberAttribute(v, 0);
  return n === 1 || n === 2 ? n : undefined;
};

@Component({
  selector: "zen-paper",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "classes()" },
  template: `<ng-content />`,
})
export class Paper {
  readonly measure = input<PaperVariantProps["measure"]>();
  readonly elevation = input<PaperVariantProps["elevation"]>();
  readonly padding = input<PaperVariantProps["padding"]>();
  /**
   * Draw 1 or 2 sheet edges behind this one — a pile rather than a sheet.
   * Purely decorative: the edges are box-shadows, so nothing enters the DOM or
   * the accessibility tree.
   */
  readonly stack = input<PaperStack | undefined, unknown>(undefined, { transform: toStack });
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() => {
    const stack = this.stack();
    return cn(
      // A custom element is inline by default; React's <div> is a block.
      "zen-block",
      paperVariants({ measure: this.measure(), elevation: this.elevation(), padding: this.padding() }),
      // After the variant classes, so tailwind-merge drops the plain elevation
      // shadow in favour of the combined one, which already carries it.
      stack ? STACK_SHADOW[`${stack}-${this.elevation() ?? "raised"}`] : undefined,
      this.userClass(),
    );
  });
}

@Component({
  selector: "zen-paper-header",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "classes()" },
  template: `<ng-content />`,
})
export class PaperHeader {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() => cn("zen-flex zen-flex-col zen-gap-1 zen-mb-6", this.userClass()));
}

/**
 * The document's heading. React renders an `<h2>`: `<h2 zenPaperTitle>…</h2>`.
 * Headings tighten while body opens up; the leading is set here, not inherited.
 */
@Directive({ selector: "[zenPaperTitle]", host: { "[class]": "classes()" } })
export class PaperTitle {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() =>
    cn(
      "zen-m-0 zen-text-2xl zen-font-semibold zen-leading-tight zen-tracking-tight zen-text-zen-foreground",
      this.userClass(),
    ),
  );
}

/** Byline / supporting text under the title: `<p zenPaperDescription>…</p>`. */
@Directive({ selector: "[zenPaperDescription]", host: { "[class]": "classes()" } })
export class PaperDescription {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() => cn("zen-m-0 zen-text-sm zen-text-zen-muted-fg", this.userClass()));
}

/**
 * The prose region. `leading-relaxed` here rather than on the sheet, so a table
 * or figure in a Paper does not inherit body leading it does not want.
 */
@Component({
  selector: "zen-paper-content",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "classes()" },
  template: `<ng-content />`,
})
export class PaperContent {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() =>
    cn("zen-block zen-text-base zen-leading-relaxed zen-text-zen-foreground", this.userClass()),
  );
}

@Component({
  selector: "zen-paper-footer",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "classes()" },
  template: `<ng-content />`,
})
export class PaperFooter {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() =>
    cn(
      "zen-mt-8 zen-flex zen-flex-wrap zen-items-center zen-gap-2 zen-border-t zen-border-zen-border zen-pt-5",
      this.userClass(),
    ),
  );
}
