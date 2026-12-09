import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input, model, numberAttribute } from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import { injectLocale } from "../locale/locale";

/**
 * Pagination — the Angular port of React's standalone page navigator, for the
 * lists, cards and server-driven feeds that paginate without a DataTable.
 *
 *   <nav zenPagination [(page)]="page" [pageCount]="totalPages"></nav>
 *
 * Prev / numbered pages (with ellipses) / Next. `page` is 1-based. React's
 * `page` + `onPageChange` is `[(page)]` here (or `[page]` + `(pageChange)`).
 *
 * React renders one `<nav>`, so the host IS the caller's `<nav>` (as
 * Breadcrumb). React renders nothing at all for one page or fewer; the host
 * cannot remove itself, so it is `hidden` then — out of layout and out of the
 * accessibility tree, so no empty "pagination" landmark is announced.
 */

const DOTS = "dots" as const;

/**
 * The page numbers and ellipsis markers to render. React's hook of the same
 * name; nothing here needs Angular, so it is a plain function — call it from a
 * `computed()` to render your own markup.
 */
export function usePaginationRange({
  page,
  pageCount,
  siblingCount = 1,
  boundaryCount = 1,
}: {
  page: number;
  pageCount: number;
  siblingCount?: number;
  boundaryCount?: number;
}): Array<number | typeof DOTS> {
  const range = (start: number, end: number) =>
    Array.from({ length: Math.max(end - start + 1, 0) }, (_, i) => start + i);

  // Few enough pages: show them all.
  const totalToShow = boundaryCount * 2 + siblingCount * 2 + 3;
  if (pageCount <= totalToShow) return range(1, pageCount);

  const startPages = range(1, boundaryCount);
  const endPages = range(pageCount - boundaryCount + 1, pageCount);

  const siblingsStart = Math.max(
    Math.min(page - siblingCount, pageCount - boundaryCount - siblingCount * 2 - 1),
    boundaryCount + 2,
  );
  const siblingsEnd = Math.min(
    Math.max(page + siblingCount, boundaryCount + siblingCount * 2 + 2),
    endPages.length > 0 ? endPages[0] - 2 : pageCount - 1,
  );

  return [
    ...startPages,
    siblingsStart > boundaryCount + 2 ? DOTS : boundaryCount + 1,
    ...range(siblingsStart, siblingsEnd),
    siblingsEnd < pageCount - boundaryCount - 1 ? DOTS : pageCount - boundaryCount,
    ...endPages,
  ];
}

const ITEM_BASE = [
  "zen-inline-flex zen-h-9 zen-min-w-9 zen-items-center zen-justify-center zen-rounded-zen-md zen-border zen-border-zen-border zen-px-2 zen-text-sm zen-transition-colors",
  "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-offset-2 disabled:zen-pointer-events-none disabled:zen-opacity-50",
];

@Component({
  selector: "nav[zenPagination]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[attr.aria-label]": "label()",
    "[attr.hidden]": "pageCount() <= 1 ? '' : null",
    "[class]": "classes()",
  },
  template: `
    @if (pageCount() > 1) {
      @if (!hidePrevNext()) {
        <button
          type="button"
          [class]="plainItem"
          [disabled]="page() <= 1"
          [attr.aria-label]="locale.t('pagination.previous')"
          (click)="go(page() - 1)"
        >&#8249;</button>
      }
      @for (item of items(); track $index) {
        @if (item === "dots") {
          <span aria-hidden="true" class="zen-inline-flex zen-h-9 zen-min-w-9 zen-items-center zen-justify-center zen-px-1 zen-text-zen-muted-fg">&#8230;</span>
        } @else {
          <button
            type="button"
            [class]="item === page() ? currentItem : plainItem"
            [attr.aria-current]="item === page() ? 'page' : null"
            (click)="go(item)"
          >{{ item }}</button>
        }
      }
      @if (!hidePrevNext()) {
        <button
          type="button"
          [class]="plainItem"
          [disabled]="page() >= pageCount()"
          [attr.aria-label]="locale.t('pagination.next')"
          (click)="go(page() + 1)"
        >&#8250;</button>
      }
    }
  `,
})
export class Pagination {
  /** Current page, 1-based. `[(page)]`; `(pageChange)` is React's `onPageChange`. */
  readonly page = model.required<number>();
  /** Total number of pages. */
  readonly pageCount = input.required<number, unknown>({ transform: numberAttribute });
  /** Pages shown either side of the current page. */
  readonly siblingCount = input(1, { transform: numberAttribute });
  /** Pages pinned at each end. */
  readonly boundaryCount = input(1, { transform: numberAttribute });
  /** Hide the Prev / Next controls. */
  readonly hidePrevNext = input(false, { transform: booleanAttribute });
  /** A caller's own name for the landmark wins, as React spreads props after its own. */
  readonly ariaLabel = input<string | undefined>(undefined, { alias: "aria-label" });
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly locale = injectLocale();
  protected readonly label = computed(() => this.ariaLabel() ?? this.locale.t("pagination.label"));
  protected readonly items = computed(() =>
    usePaginationRange({
      page: this.page(),
      pageCount: this.pageCount(),
      siblingCount: this.siblingCount(),
      boundaryCount: this.boundaryCount(),
    }),
  );
  protected readonly classes = computed(() =>
    this.pageCount() <= 1 ? null : cn("zen-flex zen-items-center zen-gap-1", this.userClass()),
  );
  protected readonly plainItem = cn(ITEM_BASE, "hover:zen-bg-zen-muted");
  protected readonly currentItem = cn(ITEM_BASE, "zen-border-zen-primary zen-bg-zen-primary zen-text-zen-primary-fg");

  protected go(p: number): void {
    const next = Math.min(Math.max(p, 1), this.pageCount());
    if (next !== this.page()) this.page.set(next);
  }
}
