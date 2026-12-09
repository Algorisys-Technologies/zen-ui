import { NgTemplateOutlet } from "@angular/common";
import { ChangeDetectionStrategy, Component, TemplateRef, computed, input } from "@angular/core";
import { computeDiff, parseSnapshot, isKeyed, type DiffKind, type DiffRow } from "@algorisys/zen-ui-core/diff";
import { cn } from "@algorisys/zen-ui-core/cn";
import { injectLocale } from "../locale/locale";

const AFTER_CLASS: Record<DiffKind, string> = {
  added: "zen-text-zen-success",
  removed: "zen-text-zen-muted-fg",
  changed: "zen-text-zen-foreground",
  unchanged: "zen-text-zen-muted-fg",
};

/** A value drawn by `format`: a string, or a template given the value and its key. */
type DiffFormat =
  | ((value: unknown, key: string) => string)
  | TemplateRef<{ $implicit: unknown; key: string }>;

/** What a cell shows: React's default format, or the caller's. */
type Drawn =
  | { kind: "null" }
  | { kind: "text"; text: string }
  | { kind: "template"; tpl: TemplateRef<{ $implicit: unknown; key: string }>; ctx: { $implicit: unknown; key: string } };

const defaultText = (value: unknown): string => {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean" || typeof value === "bigint") return String(value);
  if (value instanceof Date) return value.toISOString();
  return JSON.stringify(value);
};

/**
 * DiffView — the Angular port of React's `<DiffView>`: what changed between two
 * snapshots of the same record (an audit payload, a revision, a form's dirty
 * state), as a TABLE — the fields are rows and the two snapshots are columns.
 *
 *   <zen-diff-view [before]="previous" [after]="current" />
 *
 * The diffing is core's `computeDiff` (scripts/check-diff.ts), shared by every
 * binding; this file only decides how a row looks. Kind is never signalled by
 * colour alone: a replaced value is struck through and an absent one is a dash
 * with a screen-reader word.
 *
 * React's `format` returns a ReactNode; here it is a function returning a
 * string, or an `<ng-template let-value let-key="key">` for anything richer
 * (a Badge). React's `emptyMessage` ReactNode is a string, as Timeline's is.
 *
 * The host is `display: contents`; React's root (the `<p>`, the panes' `<div>`
 * or the table's scroller) is rendered inside it and takes `class`.
 */
@Component({
  selector: "zen-diff-view",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  host: { style: "display: contents", "[attr.class]": "null" },
  template: `
    <ng-template #absent><span aria-hidden="true" class="zen-text-zen-muted-fg">—</span><span class="zen-sr-only">{{ locale.t("diffView.notSet") }}</span></ng-template>
    <ng-template #drawn let-d>@switch (d.kind) {
        @case ("null") {<span class="zen-italic">null</span>}
        @case ("text") {<ng-container>{{ d.text }}</ng-container>}
        @case ("template") {<ng-container [ngTemplateOutlet]="d.tpl" [ngTemplateOutletContext]="d.ctx" />}
      }</ng-template>
    <ng-template #pane let-heading="heading" let-value="value" let-tone="tone">
      <div class="zen-flex zen-min-w-0 zen-flex-1 zen-flex-col zen-gap-1">
        <span class="zen-text-xs zen-font-semibold zen-uppercase zen-tracking-wide zen-text-zen-muted-fg">{{ heading }}</span>
        @if (value === undefined) {
          <p class="zen-m-0 zen-text-sm"><ng-container [ngTemplateOutlet]="absent" /></p>
        } @else {
          <pre [class]="preClass(tone)">{{ whole(value) }}</pre>
        }
      </div>
    </ng-template>

    @if (empty()) {
      <p [class]="emptyClass()">{{ emptyMessage() ?? locale.t("diffView.noChanges") }}</p>
    } @else if (!keyed()) {
      <div [class]="panesClass()">
        <ng-container [ngTemplateOutlet]="pane" [ngTemplateOutletContext]="{ heading: headings()?.before ?? locale.t('diffView.before'), value: left(), tone: 'zen-text-zen-muted-fg' }" />
        <ng-container [ngTemplateOutlet]="pane" [ngTemplateOutletContext]="{ heading: headings()?.after ?? locale.t('diffView.after'), value: right(), tone: 'zen-text-zen-foreground' }" />
      </div>
    } @else {
      <div [class]="tableClass()">
        <table class="zen-w-full zen-border-collapse zen-text-start zen-text-sm">
          <thead>
            <tr class="zen-border-b zen-border-zen-border zen-bg-zen-muted">
              <th scope="col" [class]="headClass()">{{ headings()?.key ?? locale.t("diffView.field") }}</th>
              <th scope="col" [class]="headClass()">{{ headings()?.before ?? locale.t("diffView.before") }}</th>
              <th scope="col" [class]="headClass()">{{ headings()?.after ?? locale.t("diffView.after") }}</th>
            </tr>
          </thead>
          <tbody>
            @for (row of rows(); track row.key) {
              <tr class="zen-border-b zen-border-zen-border last:zen-border-b-0">
                <th scope="row" [class]="rowHeadClass()">{{ row.label }}</th>
                <td [class]="beforeClass()">
                  @if (row.kind === "added") {
                    <ng-container [ngTemplateOutlet]="absent" />
                  } @else {
                    <span [class]="row.kind === 'unchanged' ? null : 'zen-line-through'"><ng-container [ngTemplateOutlet]="drawn" [ngTemplateOutletContext]="{ $implicit: draw(row.before, row.key) }" /></span>
                  }
                </td>
                <td [class]="afterClass(row)">
                  @if (row.kind === "removed") {
                    <ng-container [ngTemplateOutlet]="absent" />
                  } @else {
                    <ng-container [ngTemplateOutlet]="drawn" [ngTemplateOutletContext]="{ $implicit: draw(row.after, row.key) }" />
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
})
export class DiffView {
  /**
   * Either snapshot, in whatever shape the audit column holds: an object, a JSON
   * string, a bare array, plain prose, or empty for "there was no before".
   */
  readonly before = input<unknown>();
  /** As `before`. Omit for a record that was deleted. */
  readonly after = input<unknown>();
  /** Override how a raw string becomes a value. Defaults to a JSON parse that never throws. */
  readonly parse = input<(raw: string) => unknown>();
  /** Which keys to compare, in this order. Omitted compares every key on either side. */
  readonly keys = input<string[]>();
  /** Display names for keys. Unlisted keys render verbatim. */
  readonly labels = input<Record<string, string>>();
  /** Default `true` — an audit entry is about what changed. */
  readonly changedOnly = input<boolean | undefined, unknown>(undefined, {
    transform: (v: unknown) => (v === undefined || v === null ? undefined : v !== false && v !== "false"),
  });
  /** How a value becomes something to look at: a function returning text, or a template. */
  readonly format = input<DiffFormat>();
  /** Column headings. Defaults to "Field" / "Before" / "After". */
  readonly headings = input<{ key?: string; before?: string; after?: string }>();
  /** `"compact"` tightens the rows for a Timeline slot or a popover. */
  readonly density = input<"default" | "compact">();
  /** Shown when nothing changed — the common case in an audit log, not an error. */
  readonly emptyMessage = input<string>();
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly locale = injectLocale();

  private side(raw: unknown): unknown {
    const parse = this.parse();
    return typeof raw === "string" && parse ? parse(raw) : parseSnapshot(raw);
  }
  protected readonly left = computed(() => this.side(this.before()));
  protected readonly right = computed(() => this.side(this.after()));

  /** Field-by-field only when there are fields on both sides worth naming. */
  protected readonly keyed = computed(() => {
    const sides = [this.left(), this.right()].filter((v) => v !== undefined);
    return sides.length > 0 && sides.every(isKeyed);
  });

  protected readonly rows = computed<DiffRow[]>(() =>
    this.keyed()
      ? computeDiff(this.left() as Record<string, unknown> | undefined, this.right() as Record<string, unknown> | undefined, {
          keys: this.keys(),
          labels: this.labels(),
          changedOnly: this.changedOnly(),
        })
      : [],
  );

  /** Both sides absent is genuinely nothing to show, whatever the shape. */
  protected readonly empty = computed(() =>
    this.keyed() ? this.rows().length === 0 : this.left() === undefined && this.right() === undefined,
  );

  private readonly cell = computed(() =>
    cn("zen-align-top", this.density() === "compact" ? "zen-px-2 zen-py-1" : "zen-px-3 zen-py-2"),
  );
  protected readonly headClass = computed(() => cn(this.cell(), "zen-text-start zen-font-medium zen-text-zen-muted-fg"));
  protected readonly rowHeadClass = computed(() => cn(this.cell(), "zen-text-start zen-font-medium zen-text-zen-foreground"));
  protected readonly beforeClass = computed(() => cn(this.cell(), "zen-text-zen-muted-fg"));
  protected afterClass(row: DiffRow): string {
    return cn(this.cell(), AFTER_CLASS[row.kind]);
  }
  protected readonly emptyClass = computed(() => cn("zen-m-0 zen-py-3 zen-text-sm zen-text-zen-muted-fg", this.userClass()));
  protected readonly panesClass = computed(() => cn("zen-flex zen-w-full zen-flex-wrap zen-gap-4", this.userClass()));
  protected readonly tableClass = computed(() =>
    cn("zen-w-full zen-overflow-x-auto zen-rounded-zen-md zen-border zen-border-zen-border", this.userClass()),
  );
  protected preClass(tone: string): string {
    return cn(
      "zen-m-0 zen-max-h-64 zen-overflow-auto zen-whitespace-pre-wrap zen-break-words zen-rounded-zen-sm zen-bg-zen-muted zen-p-2 zen-text-xs",
      tone,
    );
  }

  protected whole(value: unknown): string {
    return typeof value === "string" ? value : JSON.stringify(value, null, 2);
  }

  protected draw(value: unknown, key: string): Drawn {
    const format = this.format();
    if (format instanceof TemplateRef) return { kind: "template", tpl: format, ctx: { $implicit: value, key } };
    if (format) return { kind: "text", text: format(value, key) };
    if (value === null) return { kind: "null" };
    return { kind: "text", text: defaultText(value) };
  }
}
