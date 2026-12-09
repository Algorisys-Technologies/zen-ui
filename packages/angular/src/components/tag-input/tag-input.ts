import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  type OnInit,
  TemplateRef,
  booleanAttribute,
  computed,
  input,
  model,
  signal,
  viewChild,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import type { ControlValueAccessor } from "@angular/forms";
import type { FormValueControl } from "@angular/forms/signals";
import { cn } from "@algorisys/zen-ui-core/cn";
import { injectLocale } from "../locale/locale";
import { provideValueAccessor } from "../../lib/value-accessor";
import { seedModel } from "../../lib/seed-model";

/** What a `renderTag` template receives: `let-tag let-remove="remove"`. */
interface TagContext {
  $implicit: string;
  remove: () => void;
  index: number;
}

const FRAME = [
  "zen-flex zen-flex-wrap zen-items-center zen-gap-1.5",
  "zen-min-h-10 zen-w-full zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-background",
  "zen-px-2 zen-py-1.5 zen-text-sm",
  "focus-within:zen-outline-none focus-within:zen-ring-2 focus-within:zen-ring-zen-ring focus-within:zen-ring-offset-2",
];

/** React's `normalize` default. */
const trim = (s: string): string => s.trim();
const optionalCount = (v: unknown): number | undefined => {
  const n = typeof v === "string" && v !== "" ? Number(v) : v;
  return typeof n === "number" && !Number.isNaN(n) ? n : undefined;
};
const escapeClass = (d: string): string => `\\${d}`;

/**
 * TagInput — the Angular port of React's `<TagInput>`: type-and-press-Enter
 * chips ahead of a text field, the whole frame behaving like one field.
 *
 *   <zen-tag-input [(value)]="skills" placeholder="Add a skill…" inputAriaLabel="Skills" />
 *   <zen-tag-input [formControl]="tags" />   ·   <zen-tag-input [formField]="f.tags" />
 *
 * Behaviour measured on React's demo and reproduced: Enter, Tab (with text)
 * and each `delimiters` key commit the field; Tab with text keeps focus there,
 * Tab on an empty field moves on; a delimiter on an empty field is typed;
 * Backspace on an empty field removes the last chip; a paste with more than one
 * token (split on the delimiters, newlines and tabs) adds each, a single token
 * lands in the field; blur commits; a click on the frame focuses the field.
 * `unique` consumes a duplicate without adding it; `max` and a rejecting
 * `validate` leave the candidate in the field so the typing is not lost.
 *
 * `renderTag` is an `<ng-template let-tag let-remove="remove">` (React's
 * `(tag, remove) => node`). React's `onValueChange` is `(valueChange)`.
 */
@Component({
  selector: "zen-tag-input",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  providers: [provideValueAccessor(TagInput)],
  host: {
    "[class]": "hostClasses()",
    "(click)": "onFrameClick($event)",
  },
  template: `
    @for (tag of value(); track $index; let i = $index) {
      @if (renderTag(); as tpl) {
        <ng-container [ngTemplateOutlet]="tpl" [ngTemplateOutletContext]="contextFor(tag, i)" />
      } @else {
        <span [class]="chipClass">
          <span>{{ tag }}</span>
          <button type="button" [attr.aria-label]="removeLabel(tag)" [disabled]="isDisabled()" [class]="removeClass" (click)="removeAt(i)">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
          </button>
        </span>
      }
    }
    <input
      #field
      [value]="draft()"
      [attr.placeholder]="value().length === 0 ? placeholderText() : ''"
      [disabled]="isDisabled()"
      [attr.aria-label]="inputAriaLabel() ?? null"
      [class]="fieldClass"
      (input)="draft.set($any($event.target).value)"
      (keydown)="onKeydown($event)"
      (paste)="onPaste($event)"
      (blur)="onBlur()"
    />
  `,
})
export class TagInput implements OnInit, ControlValueAccessor, FormValueControl<string[]> {
  /** Two-way: `[(value)]`. */
  readonly value = model<string[]>([]);
  readonly defaultValue = input<string[]>();
  readonly placeholder = input<string>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly touched = model(false);
  /**
   * Maximum number of tags accepted; further commits are no-ops. `max` is a
   * name signal forms reserve (typed as the control's value), so the member is
   * `maxTags` under React's name, and anything but a number reads as no cap.
   */
  readonly maxTags = input<number | undefined, unknown>(undefined, { alias: "max", transform: optionalCount });
  /** Characters that commit, in addition to Enter / Tab. Default `,`. */
  readonly delimiters = input<string[]>([","]);
  /** Drop duplicates silently. Default true. */
  readonly unique = input(true, { transform: booleanAttribute });
  /** Per-tag validator: false (or a promise of false) keeps the candidate in the field. */
  readonly validate = input<(candidate: string) => boolean | Promise<boolean>>();
  /** Normalize before commit. Defaults to trim. */
  readonly normalize = input<(raw: string) => string>(trim);
  /** Replaces each chip: `<ng-template let-tag let-remove="remove">`. */
  readonly renderTag = input<TemplateRef<TagContext>>();
  /** aria-label for the text field. */
  readonly inputAriaLabel = input<string>();
  readonly userClass = input<string>("", { alias: "class" });

  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>("field");
  private readonly locale = injectLocale();
  private readonly formDisabled = signal(false);
  /** What is typed but not committed yet. */
  protected readonly draft = signal("");
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly placeholderText = computed(() => this.placeholder() ?? this.locale.t("tagInput.placeholder"));
  protected readonly hostClasses = computed(() =>
    cn(FRAME, this.isDisabled() && "zen-opacity-50 zen-cursor-not-allowed", this.userClass()),
  );
  protected readonly chipClass = cn(
    "zen-inline-flex zen-items-center zen-gap-1 zen-px-2 zen-py-0.5",
    "zen-text-xs zen-font-medium",
    "zen-rounded-zen-full zen-bg-zen-primary-soft zen-text-zen-primary-soft-fg",
  );
  protected readonly removeClass = cn(
    "zen-inline-flex zen-items-center zen-justify-center",
    "zen-h-4 zen-w-4 zen-rounded-zen-full zen-bg-transparent zen-border-0 zen-cursor-pointer",
    "zen-text-current zen-opacity-70 hover:zen-opacity-100 hover:zen-bg-black/10",
    "focus-visible:zen-outline-none focus-visible:zen-ring-1 focus-visible:zen-ring-zen-ring",
    "disabled:zen-cursor-not-allowed",
  );
  protected readonly fieldClass = cn(
    "zen-flex-1 zen-min-w-[6rem] zen-bg-transparent zen-border-0",
    "zen-text-sm zen-outline-none placeholder:zen-text-zen-muted-fg",
    "disabled:zen-cursor-not-allowed",
  );

  private onChange: (v: string[]) => void = () => {};
  private onTouched: () => void = () => {};

  ngOnInit(): void {
    // defaultValue seeds an uncontrolled field once; it does not emit, as in React.
    const d = this.defaultValue();
    if (d !== undefined && this.value().length === 0) seedModel(this.value, d);
  }

  /** Focus the text field. */
  focus(): void {
    this.field().nativeElement.focus();
  }

  protected removeLabel(tag: string): string {
    return this.locale.t("tagInput.remove", { tag });
  }

  protected contextFor(tag: string, index: number): TagContext {
    return { $implicit: tag, index, remove: () => this.removeAt(index) };
  }

  private setTags(next: string[]): void {
    this.value.set(next);
    this.onChange(next);
  }

  protected removeAt(index: number): void {
    const next = this.value().slice();
    next.splice(index, 1);
    this.setTags(next);
  }

  /**
   * Commit `raw`; true when the field should clear (added, or a duplicate
   * consumed). Synchronous unless `validate` returns a promise — so Tab's
   * preventDefault still lands before the browser moves focus.
   */
  private commit(raw: string): boolean | Promise<boolean> {
    const candidate = this.normalize()(raw);
    if (!candidate) return false;
    const tags = this.value();
    if (this.unique() && tags.includes(candidate)) return true;
    const max = this.maxTags();
    if (max !== undefined && tags.length >= max) return false;
    const validate = this.validate();
    const add = (ok: boolean): boolean => {
      if (!ok) return false;
      this.setTags([...this.value(), candidate]);
      return true;
    };
    if (!validate) return add(true);
    const ok = validate(candidate);
    return typeof ok === "boolean" ? add(ok) : ok.then((v) => add(!!v));
  }

  /** Commit what is typed and clear the field when it took. */
  private commitDraft(): boolean | Promise<boolean> {
    const typed = this.draft();
    const done = (ok: boolean): boolean => {
      // Only clear what was committed: the user may have typed on meanwhile.
      if (ok && this.draft() === typed) this.setDraft("");
      return ok;
    };
    const r = this.commit(typed);
    return typeof r === "boolean" ? done(r) : r.then(done);
  }

  private setDraft(v: string): void {
    this.draft.set(v);
    // The [value] binding does not re-render when the signal was already "".
    this.field().nativeElement.value = v;
  }

  protected onKeydown(e: KeyboardEvent): void {
    const typed = this.draft();
    if (e.key === "Enter") {
      e.preventDefault();
      void this.commitDraft();
    } else if (e.key === "Tab" && typed.trim().length > 0) {
      // Tab commits too; when the commit takes, focus stays to type the next one.
      const r = this.commitDraft();
      if (r === true) e.preventDefault();
    } else if (e.key === "Backspace" && typed.length === 0 && this.value().length > 0) {
      this.removeAt(this.value().length - 1);
    } else if (this.delimiters().includes(e.key) && typed.trim().length > 0) {
      e.preventDefault();
      void this.commitDraft();
    }
  }

  protected async onPaste(e: ClipboardEvent): Promise<void> {
    const text = e.clipboardData?.getData("text");
    if (!text) return;
    const pattern = new RegExp(`[${this.delimiters().map(escapeClass).join("")}\\n\\r\\t]+`);
    const normalize = this.normalize();
    const parts = text.split(pattern).map(normalize).filter(Boolean);
    if (parts.length <= 1) return; // a single token lands in the field as typed
    e.preventDefault();
    const max = this.maxTags();
    const validate = this.validate();
    let next = this.value();
    for (const part of parts) {
      if (max !== undefined && next.length >= max) break;
      if (this.unique() && next.includes(part)) continue;
      if (validate && !(await validate(part))) continue;
      next = [...next, part];
    }
    this.setTags(next);
  }

  protected onBlur(): void {
    this.touched.set(true);
    this.onTouched();
    if (this.draft().trim().length === 0) return;
    void this.commitDraft();
  }

  /** A click anywhere in the frame focuses the field: the tile is one big text field. */
  protected onFrameClick(e: MouseEvent): void {
    const target = e.target as HTMLElement;
    if (target.tagName !== "BUTTON" && target.tagName !== "INPUT") this.field().nativeElement.focus();
  }

  writeValue(v: unknown): void {
    this.value.set(Array.isArray(v) ? (v as string[]) : []);
  }
  registerOnChange(fn: (v: string[]) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.formDisabled.set(d);
  }
}
