import {
  ChangeDetectionStrategy,
  Component,
  type OnInit,
  booleanAttribute,
  computed,
  effect,
  input,
  model,
  signal,
  untracked,
} from "@angular/core";
import type { ControlValueAccessor } from "@angular/forms";
import type { FormValueControl } from "@angular/forms/signals";
import { cn } from "@algorisys/zen-ui-core/cn";
import { type ColorOption, colorLabel, normalizeHex, toColorOption } from "@algorisys/zen-ui-core/color";
import { Button } from "../button/button";
import { Input } from "../input/input";
import { injectLocale, type MessageKey } from "../locale/locale";
import { Popover, PopoverContent, PopoverTrigger } from "../popover/popover";
import { provideValueAccessor } from "../../lib/value-accessor";
import { seedModel } from "../../lib/seed-model";
import { ColorPalette } from "./color-palette";

// The default swatches name their colour through the catalogue, so a translated
// app announces "Rot", not "Red". Resolved where a locale is in scope.
const DEFAULT_COLORS: { value: string; key: MessageKey }[] = [
  { value: "#ef4444", key: "colorPicker.red" },
  { value: "#f97316", key: "colorPicker.orange" },
  { value: "#facc15", key: "colorPicker.yellow" },
  { value: "#22c55e", key: "colorPicker.green" },
  { value: "#3b82f6", key: "colorPicker.blue" },
  { value: "#6366f1", key: "colorPicker.indigo" },
  { value: "#a855f7", key: "colorPicker.purple" },
  { value: "#ec4899", key: "colorPicker.pink" },
  { value: "#78716c", key: "colorPicker.stone" },
  { value: "#000000", key: "colorPicker.black" },
];

/**
 * ColorPicker — the Angular port of React's `<ColorPicker>`: a swatch button
 * that opens a Popover with a ColorPalette, the platform's own picker and a hex
 * field. Hex in, hex out, normalised (core's `color` module, shared by every
 * binding).
 *
 *   <zen-color-picker [(value)]="brand" />
 *   <zen-color-picker [colors]="BRAND" [allowCustom]="false" [formControl]="accent" />
 *
 * The gradient area is the OS picker (`<input type="color">`), not a
 * hand-rolled canvas, exactly as in React: keyboard-accessible,
 * screen-reader-labelled, eyedropper-equipped and localised for free. So there
 * is no colour area or slider to drive here — the palette (a radiogroup) and
 * the hex field are the keyboard paths. `allowCustom=false` removes both
 * custom routes when a brand palette is the whole point.
 *
 * Measured on React's and reproduced: an outline/neutral Button trigger named
 * by `label` (aria-haspopup="dialog"), its 16px swatch and the colour's name —
 * the palette label, else the hex, else the muted placeholder; the panel 4px
 * under it, start-aligned, auto width, a 12px column; focus opens on the
 * chosen swatch; a swatch click commits and leaves the panel open.
 *
 * One deliberate difference: React's hex field resets to the committed value
 * on every commit, so typing "#3b8" (already valid: #33bb88) rewrites the field
 * mid-word and "#3b82f6" comes out "#33bb882f6" (measured). Its own comment
 * says the field must not fight the typing; here the field keeps what was
 * typed and resyncs when the value changes from elsewhere or the panel opens.
 *
 * The host renders no box (React renders the button alone); `class` lands on
 * the trigger, as React's `className` does.
 */
@Component({
  selector: "zen-color-picker",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Button, Input, Popover, PopoverContent, PopoverTrigger, ColorPalette],
  providers: [provideValueAccessor(ColorPicker)],
  host: { style: "display: contents", "[attr.class]": "null", "[attr.aria-label]": "null" },
  template: `
    <zen-popover [open]="open()" (openChange)="onOpenChange($event)">
      <button
        zenButton
        zenPopoverTrigger
        variant="outline"
        color="neutral"
        [disabled]="isDisabled()"
        [attr.aria-label]="labelText()"
        [class]="triggerClass()"
      >
        <span aria-hidden="true" class="zen-h-4 zen-w-4 zen-shrink-0 zen-rounded-zen-sm zen-border zen-border-zen-border" [style.background-color]="current() || 'transparent'"></span>
        <span [class]="current() ? '' : 'zen-text-zen-muted-fg'">{{ shownText() }}</span>
      </button>
      <ng-template zenPopoverContent align="start" panelClass="zen-w-auto zen-flex zen-flex-col zen-gap-3">
        @if (options().length) {
          <zen-color-palette [colors]="options()" [value]="current()" [label]="labelText()" (valueChange)="update($event)" />
        }
        @if (allowCustom()) {
          <div class="zen-flex zen-items-center zen-gap-2">
            <!-- The platform's picker inside its own label: a native colour swatch is unlabelled and near-impossible to style. -->
            <label
              class="zen-relative zen-inline-flex zen-h-8 zen-w-8 zen-shrink-0 zen-cursor-pointer zen-items-center zen-justify-center zen-overflow-hidden zen-rounded-zen-sm zen-border zen-border-zen-border"
              [style.background-color]="current() || 'transparent'"
              [attr.title]="customText()"
            >
              <span class="zen-sr-only">{{ customText() }}</span>
              <input
                type="color"
                class="zen-absolute zen-inset-0 zen-cursor-pointer zen-opacity-0"
                [value]="current() || '#000000'"
                [disabled]="isDisabled()"
                (input)="update($any($event.target).value)"
              />
            </label>
            <input
              zenInput
              class="zen-h-8 zen-w-28 zen-font-mono zen-text-xs"
              placeholder="#3b82f6"
              spellcheck="false"
              autocomplete="off"
              [attr.aria-label]="hexText()"
              [value]="draft()"
              (input)="onHexInput($any($event.target).value)"
            />
          </div>
        }
      </ng-template>
    </zen-popover>
  `,
})
export class ColorPicker implements OnInit, ControlValueAccessor, FormValueControl<string> {
  /** Two-way: `[(value)]`. "" when nothing is chosen. */
  readonly value = model<string>("");
  readonly defaultValue = input<string>();
  /** The palette inside the popover. `[]` for none. */
  readonly colors = input<(string | ColorOption)[]>();
  /** The hex field + the platform picker. Default true. */
  readonly allowCustom = input(true, { transform: booleanAttribute });
  /** Accessible name for the trigger (and the palette). */
  readonly label = input<string>();
  /** Text when nothing is chosen yet. */
  readonly placeholder = input<string>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly touched = model(false);
  readonly userClass = input<string>("", { alias: "class" });

  private readonly locale = injectLocale();
  private readonly formDisabled = signal(false);
  protected readonly open = signal(false);
  /** What the hex field holds: what is being TYPED, which is not always a colour yet. */
  protected readonly draft = signal("");
  /** The last value the field itself committed: a change from elsewhere resyncs it. */
  private typedCommit: string | null = null;

  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly current = computed(() => normalizeHex(this.value()) ?? "");
  protected readonly options = computed<(string | ColorOption)[]>(
    () => this.colors() ?? DEFAULT_COLORS.map((c) => ({ value: c.value, label: this.locale.t(c.key) })),
  );
  protected readonly labelText = computed(() => this.label() ?? this.locale.t("colorPicker.chooseAColour"));
  protected readonly customText = computed(() => this.locale.t("colorPicker.customColour"));
  protected readonly hexText = computed(() => this.locale.t("colorPicker.hexColour"));
  protected readonly shownText = computed(() => {
    const v = this.current();
    if (!v) return this.placeholder() ?? this.locale.t("colorPicker.pickAColour");
    const named = this.options()
      .map(toColorOption)
      .find((c) => normalizeHex(c.value) === v);
    return named ? colorLabel(named) : v;
  });
  protected readonly triggerClass = computed(() => cn("zen-justify-start zen-gap-2 zen-font-normal", this.userClass()));

  private onChange: (v: string) => void = () => {};
  private onTouched: () => void = () => {};

  constructor() {
    // A value that did not come from the field (a swatch, the platform picker,
    // the form) shows in the field; one the field just committed leaves the typing alone.
    effect(() => {
      const v = this.current();
      untracked(() => {
        if (v !== this.typedCommit) this.draft.set(v);
      });
    });
  }

  ngOnInit(): void {
    // defaultValue seeds an uncontrolled picker once; it does not emit, as in React.
    const d = this.defaultValue();
    if (d !== undefined && this.value() === "") seedModel(this.value, normalizeHex(d) ?? "");
  }

  protected onOpenChange(open: boolean | undefined): void {
    open = !!open;
    this.open.set(open);
    if (open) {
      this.draft.set(this.current());
      this.typedCommit = null;
    } else {
      this.touched.set(true);
      this.onTouched();
    }
  }

  /** Commit a colour that parses; anything else is ignored, so the value is never nonsense. */
  protected update(hex: string, fromField = false): void {
    const next = normalizeHex(hex);
    if (!fromField) this.typedCommit = null;
    if (!next || next === this.value()) return;
    this.value.set(next);
    this.onChange(next);
  }

  protected onHexInput(text: string): void {
    this.draft.set(text);
    this.typedCommit = normalizeHex(text);
    this.update(text, true);
  }

  writeValue(v: unknown): void {
    this.value.set(typeof v === "string" ? v : "");
  }
  registerOnChange(fn: (v: string) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.formDisabled.set(d);
  }
}
