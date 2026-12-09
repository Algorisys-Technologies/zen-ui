import { ChangeDetectionStrategy, Component, Directive, computed, input } from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";

/**
 * Table primitives — the Angular port of React's `Table*` parts.
 *
 *   <zen-table>
 *     <thead zenTableHeader><tr zenTableRow><th zenTableHead>Name</th></tr></thead>
 *     <tbody zenTableBody><tr zenTableRow><td zenTableCell>Ada</td></tr></tbody>
 *   </zen-table>
 *
 * Every part but the root is an ATTRIBUTE on the native table element: the
 * HTML table model allows no custom elements between <table> and <td> (the
 * web-components port hit exactly this), and a <tr> must stay a <tr> for the
 * browser's table layout and a screen reader's row/column navigation.
 *
 * `<zen-table>` is an element because React's Table renders a scroll container
 * AROUND the <table>; Angular builds the DOM itself rather than parsing HTML,
 * so projecting <thead>/<tbody> into the inner <table> is valid.
 */
@Component({
  selector: "zen-table",
  changeDetection: ChangeDetectionStrategy.OnPush,
  // The host is display: contents and the scroll container is a real <div>, as
  // React renders one. Angular puts a static `class="…"` on the host element even
  // though `class` is an input here; with no box of its own, the host cannot be
  // styled by it, so `class` reaches the <table> only — React's `className`.
  host: { style: "display: contents" },
  template: `<div [class]="containerClasses()" [style]="containerStyle()"><table [class]="tableClasses()"><ng-content /></table></div>`,
})
export class Table {
  /** Classes for the <table> itself — React's `className`, as on every part. */
  readonly userClass = input<string>("", { alias: "class" });
  /** Classes for the scroll container (React's `containerClassName`) — the host. */
  readonly containerClass = input<string>("");
  readonly containerStyle = input<Record<string, string> | string | null>(null);
  protected readonly containerClasses = computed(() =>
    cn("zen-relative zen-w-full zen-overflow-auto", this.containerClass()),
  );
  protected readonly tableClasses = computed(() =>
    cn("zen-w-full zen-caption-bottom zen-text-sm zen-border-collapse", this.userClass()),
  );
}

@Directive({ selector: "thead[zenTableHeader]", host: { "[class]": "classes()" } })
export class TableHeader {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() => cn("[&_tr]:zen-border-b [&_tr]:zen-border-zen-border", this.userClass()));
}

@Directive({ selector: "tbody[zenTableBody]", host: { "[class]": "classes()" } })
export class TableBody {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() => cn("[&_tr:last-child]:zen-border-0", this.userClass()));
}

@Directive({ selector: "tfoot[zenTableFooter]", host: { "[class]": "classes()" } })
export class TableFooter {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() =>
    cn("zen-border-t zen-border-zen-border zen-bg-zen-muted zen-font-medium", this.userClass()),
  );
}

@Directive({ selector: "tr[zenTableRow]", host: { "[class]": "classes()" } })
export class TableRow {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() =>
    cn(
      "zen-border-b zen-border-zen-border",
      "zen-transition-[background-color,box-shadow,outline-color] zen-duration-100",
      "hover:zen-[background-color:var(--zen-table-row-hover)] hover:zen-shadow-zen-sm",
      "data-[state=selected]:zen-bg-zen-primary-soft",
      "data-[state=selected]:zen-[box-shadow:0_4px_12px_0_var(--zen-color-primary-soft)]",
      "data-[state=selected]:zen-outline data-[state=selected]:zen-outline-1 data-[state=selected]:-zen-outline-offset-1 data-[state=selected]:zen-outline-zen-primary",
      this.userClass(),
    ),
  );
}

@Directive({ selector: "th[zenTableHead]", host: { "[class]": "classes()" } })
export class TableHead {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() =>
    cn(
      "zen-h-zen-head zen-[padding-inline:var(--zen-table-cell-padding-x)] zen-py-2 zen-text-start zen-align-middle",
      "zen-[font-size:var(--zen-table-head-font-size)] zen-[line-height:var(--zen-line-height-xs)] zen-[font-weight:var(--zen-table-head-font-weight)]",
      "zen-[text-transform:var(--zen-table-head-text-transform)] zen-[letter-spacing:var(--zen-table-head-letter-spacing)]",
      "zen-text-zen-muted-fg",
      this.userClass(),
    ),
  );
}

@Directive({ selector: "td[zenTableCell]", host: { "[class]": "classes()" } })
export class TableCell {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() =>
    cn(
      "zen-[padding-inline:var(--zen-table-cell-padding-x)] zen-py-zen-cell-y zen-align-middle zen-text-zen-cell zen-text-zen-foreground",
      this.userClass(),
    ),
  );
}

@Directive({ selector: "caption[zenTableCaption]", host: { "[class]": "classes()" } })
export class TableCaption {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() => cn("zen-mt-3 zen-text-sm zen-text-zen-muted-fg", this.userClass()));
}
