import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input, numberAttribute } from "@angular/core";
import { cva } from "class-variance-authority";
import { cn } from "@algorisys/zen-ui-core/cn";
import { formatAmount, formatNumber } from "@algorisys/zen-ui-core/number-format";
import type { MessageKey } from "@algorisys/zen-ui-core/messages";
import { Icon, type IconName } from "../icon/icon";
import { injectLocale } from "../locale/locale";

/**
 * Object atoms — the Angular port of React's object.tsx: the small semantic
 * display elements object pages, list reports and tables are built out of.
 *
 *   <zen-object-status state="success">Approved</zen-object-status>
 *   <zen-object-number [number]="1234.5" currency="EUR" />
 *   <zen-object-identifier title="Acme Corporation" text="Customer · 1000473" />
 *   <zen-object-marker type="draft" showLabel />
 *
 * Each is an element (React's <span>/<div>) whose host carries React's
 * classes, so it lays out as that element did. `state` maps onto the existing
 * `--zen-color-{success,warning,error,info}` roles, so these retheme with
 * everything else.
 */

export type ObjectState = "none" | "success" | "warning" | "error" | "info";

const STATE_TEXT: Record<ObjectState, string> = {
  none: "zen-text-zen-foreground",
  success: "zen-text-zen-success",
  warning: "zen-text-zen-warning-text",
  error: "zen-text-zen-error",
  info: "zen-text-zen-info",
};

/** Icon used when `icon` is omitted but a state is set. */
const STATE_ICON: Record<Exclude<ObjectState, "none">, IconName> = {
  success: "check-circle",
  warning: "warn",
  error: "error",
  info: "info",
};

/* ---------------------------- ObjectStatus ----------------------------- */

const objectStatusVariants = cva(
  // `relative` is load-bearing: `stateAnnouncement` renders an `sr-only`
  // span, which is `position: absolute`; without a positioned ancestor it
  // escapes any scroll container it sits in (React's comment has the story).
  ["zen-relative zen-inline-flex zen-items-center zen-gap-1 zen-text-sm zen-leading-snug"],
  {
    variants: {
      inverted: {
        // The "inverted" status: filled pill rather than coloured text.
        true: "zen-rounded-zen-sm zen-px-2 zen-py-0.5 zen-font-medium",
        false: "",
      },
    },
    defaultVariants: { inverted: false },
  },
);

const STATE_INVERTED: Record<ObjectState, string> = {
  none: "zen-bg-zen-neutral-soft zen-text-zen-neutral-soft-fg",
  success: "zen-bg-zen-success-soft zen-text-zen-success-soft-fg",
  warning: "zen-bg-zen-warning-soft zen-text-zen-warning-soft-fg",
  error: "zen-bg-zen-error-soft zen-text-zen-error-soft-fg",
  info: "zen-bg-zen-info-soft zen-text-zen-info-soft-fg",
};

// The soft-fg colours, not the plain state colours: warning's plain colour is
// 1.77:1 on white, unreadable as text; its soft-fg is 5.23:1.
const STAMP_TEXT: Record<ObjectState, string> = {
  none: "zen-text-zen-muted-fg",
  success: "zen-text-zen-success-soft-fg",
  warning: "zen-text-zen-warning-soft-fg",
  error: "zen-text-zen-error-soft-fg",
  info: "zen-text-zen-info-soft-fg",
};

/**
 * State-coloured text with an optional icon ("Approved"). `[icon]="null"`
 * drops the state's default icon; `stamp` draws a document's status as a
 * ruled, uppercase box (DRAFT, PAID), with no icon unless one is given.
 */
@Component({
  selector: "zen-object-status",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  host: { "[class]": "classes()" },
  template: `
    @if (resolvedIcon(); as name) {
      <svg zenIcon [name]="name" [size]="14"></svg>
    }
    <ng-content />
    @if (stateAnnouncement()) {
      <span class="zen-sr-only">{{ stateAnnouncement() }}</span>
    }
  `,
})
export class ObjectStatus {
  /** Semantic state. Drives colour and the default icon. */
  readonly state = input<ObjectState>("none");
  /** Override the state's default icon, or `null` for no icon. */
  readonly icon = input<IconName | null>();
  readonly inverted = input(false, { transform: booleanAttribute });
  /** Screen-reader text naming the state, e.g. "Approved" — colour alone must not carry meaning. */
  readonly stateAnnouncement = input<string>();
  /** A document's status as a stamp: ruled, uppercase, letter-spaced, never rotated. */
  readonly stamp = input(false, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly resolvedIcon = computed<IconName | null>(() => {
    const icon = this.icon();
    const state = this.state();
    if (icon === null || (this.stamp() && icon === undefined)) return null;
    return icon ?? (state === "none" ? null : STATE_ICON[state]);
  });

  protected readonly classes = computed(() => {
    const state = this.state();
    const inverted = this.inverted();
    return cn(
      objectStatusVariants({ inverted }),
      this.stamp()
        ? cn(
            "zen-rounded-zen-sm zen-border zen-border-solid zen-border-current zen-px-1.5 zen-py-px",
            "zen-text-xs zen-font-semibold zen-uppercase zen-tracking-wider",
            STAMP_TEXT[state],
          )
        : inverted
          ? STATE_INVERTED[state]
          : STATE_TEXT[state],
      this.userClass(),
    );
  });
}

/* ---------------------------- ObjectNumber ----------------------------- */

/**
 * A number with its unit, state-coloured ("1,234.56 EUR"). `value` is shown
 * as given (pre-formatted); `number` (with `currency`) is formatted here in
 * the locale — the `locale` input, else LocaleProvider's, else the browser's.
 */
@Component({
  selector: "zen-object-number",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "classes()" },
  template: `
    <span>{{ shown() }}</span>
    @if (shownUnit()) {
      <span class="zen-text-xs zen-font-normal zen-opacity-80">{{ shownUnit() }}</span>
    }
  `,
})
export class ObjectNumber {
  /** Shown as given: pre-formatted for the user's locale. */
  readonly value = input<string | number>();
  /** A number to format in the locale; used only when `value` is not given. */
  readonly number = input<number | undefined, unknown>(undefined, {
    transform: (v: unknown) => (v == null || v === "" ? undefined : numberAttribute(v)),
  });
  /** ISO 4217. Sets the precision and, without a `unit`, is shown as the unit. */
  readonly currency = input<string>();
  /** Decimal places for `number`. Default: the currency's, else as many as it has. */
  readonly precision = input<number | undefined, unknown>(undefined, {
    transform: (v: unknown) => (v == null || v === "" ? undefined : numberAttribute(v)),
  });
  readonly locale = input<string>();
  readonly unit = input<string | number>();
  readonly state = input<ObjectState>("none");
  /** Larger and bolder — for the headline figure on an object page. */
  readonly emphasized = input(false, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });

  private readonly ctx = injectLocale();
  private readonly formatting = computed(() => this.value() === undefined && this.number() !== undefined);
  protected readonly shown = computed(() => {
    const n = this.number();
    if (!this.formatting() || n === undefined) return this.value();
    const loc = this.locale() ?? this.ctx.locale();
    const currency = this.currency();
    const precision = this.precision();
    return currency
      ? formatAmount(n, currency, { locale: loc, display: "none", precision })
      : formatNumber(n, { locale: loc, precision });
  });
  protected readonly shownUnit = computed(() => this.unit() ?? (this.formatting() ? this.currency() : undefined));
  protected readonly classes = computed(() =>
    cn(
      "zen-inline-flex zen-items-baseline zen-gap-1 zen-tabular-nums",
      this.emphasized() ? "zen-text-lg zen-font-semibold" : "zen-text-sm zen-font-medium",
      STATE_TEXT[this.state()],
      this.userClass(),
    ),
  );
}

/* -------------------------- ObjectIdentifier --------------------------- */

/**
 * The title/subtitle pair that names an object. `title` is not the HTML
 * tooltip attribute here: the host drops it.
 */
@Component({
  selector: "zen-object-identifier",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "classes()", "[attr.title]": "null" },
  template: `
    <span class="zen-text-sm zen-font-semibold zen-text-zen-foreground">{{ title() }}</span>
    @if (text()) {
      <span class="zen-text-xs zen-text-zen-muted-fg">{{ text() }}</span>
    }
  `,
})
export class ObjectIdentifier {
  readonly title = input.required<string>();
  /** Secondary line — an ID, a category, whatever names the object. */
  readonly text = input<string>();
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() => cn("zen-flex zen-flex-col zen-gap-0.5", this.userClass()));
}

/* ---------------------------- ObjectMarker ----------------------------- */

export type ObjectMarkerType = "flagged" | "favorite" | "draft" | "locked" | "unsaved";

const MARKER: Record<ObjectMarkerType, { icon: IconName; label: MessageKey }> = {
  flagged: { icon: "flag", label: "objectMarker.flagged" },
  favorite: { icon: "star", label: "objectMarker.favorite" },
  draft: { icon: "draft", label: "objectMarker.draft" },
  locked: { icon: "lock", label: "objectMarker.locked" },
  unsaved: { icon: "edit", label: "objectMarker.unsaved" },
};

/** Flag / favourite / draft / locked / unsaved indicator. Icon-only stays named for assistive tech. */
@Component({
  selector: "zen-object-marker",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  host: { "[class]": "classes()" },
  template: `
    <!-- Icon-only markers still need a name: the glyph is the whole message. -->
    <svg zenIcon [name]="icon()" [size]="12" [title]="showLabel() ? undefined : text()"></svg>
    @if (showLabel()) {
      <span>{{ text() }}</span>
    }
  `,
})
export class ObjectMarker {
  readonly type = input.required<ObjectMarkerType>();
  /** Show the label next to the icon. */
  readonly showLabel = input(false, { transform: booleanAttribute });
  /** Override the default label ("Flagged", "Draft", …). */
  readonly label = input<string>();
  readonly userClass = input<string>("", { alias: "class" });

  private readonly loc = injectLocale();
  protected readonly icon = computed(() => MARKER[this.type()].icon);
  protected readonly text = computed(() => this.label() ?? this.loc.t(MARKER[this.type()].label));
  protected readonly classes = computed(() =>
    cn("zen-inline-flex zen-items-center zen-gap-1 zen-text-xs zen-text-zen-muted-fg", this.userClass()),
  );
}

export { objectStatusVariants };
