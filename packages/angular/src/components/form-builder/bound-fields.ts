import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  numberAttribute,
} from "@angular/core";
import type { AbstractControl, ValidationErrors, ValidatorFn } from "@angular/forms";
import type { FieldTree } from "@angular/forms/signals";
import { cn } from "@algorisys/zen-ui-core/cn";
import { uniqueId } from "../../lib/id";
import { Input } from "../input/input";
import { Textarea } from "../textarea/textarea";
import { Select, type SelectOption } from "../select/select";
import { Checkbox } from "../checkbox/checkbox";
import { Switch } from "../switch/switch";
import { RadioGroup, RadioGroupItem } from "../radio-group/radio-group";
import { Slider } from "../slider/slider";
import { type FormMessages, bindField } from "./form";

/**
 * Bound* fields — React's config-driven idiom over the Form primitives: name,
 * label, rules, and the label + control + description + error are drawn for
 * you.
 *
 *   <form zenForm [formGroup]="profile" (ngSubmit)="save()">
 *     <zen-bound-input name="email" label="Email" [rules]="{ required: 'Required' }" />
 *     <zen-bound-select name="plan" label="Plan" [options]="plans" />
 *     <zen-bound-checkbox name="agree" label="I agree to the terms" />
 *   </form>
 *
 * Each finds its control by `name` in the surrounding `[formGroup]` (React's
 * useFormContext()), or takes a signal-forms `[field]`. Like React's
 * Controller, it binds value and change itself rather than putting a forms
 * directive on the inner control — so `disabled` is just an input, with no
 * reactive-forms "disabled attribute" warning.
 *
 * `rules` is react-hook-form's RegisterOptions shape, turned into an Angular
 * validator on the control (added on init, removed on destroy); its messages
 * are what the field shows. With a signal-forms `[field]`, put the rules in
 * the form's schema instead — a schema is fixed when the form is made.
 */

type RuleValue<T> = T | { value: T; message: string };
type ValidateFn = (value: unknown) => boolean | string | undefined | null;

/** react-hook-form's RegisterOptions, the subset a field can enforce. */
export interface BoundRules {
  required?: boolean | string | { value: boolean; message: string };
  minLength?: RuleValue<number>;
  maxLength?: RuleValue<number>;
  min?: RuleValue<number>;
  max?: RuleValue<number>;
  pattern?: RuleValue<RegExp>;
  /** true / undefined = valid, a string = its message, false = invalid without one. */
  validate?: ValidateFn | Record<string, ValidateFn>;
}

const unwrap = <T>(r: RuleValue<T>): [T, string] =>
  r !== null && typeof r === "object" && "value" in (r as object)
    ? [(r as { value: T }).value, (r as { message: string }).message]
    : [r as T, ""];

const isEmpty = (v: unknown) => v === undefined || v === null || v === "" || v === false || (Array.isArray(v) && v.length === 0);

/** RHF rules → one Angular validator whose error values are the messages. */
export function rulesValidator(rules: BoundRules): ValidatorFn {
  return (c: AbstractControl): ValidationErrors | null => {
    const v = c.value as unknown;
    if (rules.required !== undefined) {
      const [on, msg] =
        typeof rules.required === "string" ? [true, rules.required] : unwrap(rules.required as RuleValue<boolean>);
      if (on && isEmpty(v)) return { required: msg };
    }
    // RHF: the shape rules skip an empty value (required covers it); validate always runs.
    const empty = isEmpty(v);
    const len = !empty && (typeof v === "string" || Array.isArray(v)) ? v.length : undefined;
    if (rules.minLength !== undefined && len !== undefined) {
      const [n, msg] = unwrap(rules.minLength);
      if (len < n) return { minlength: msg };
    }
    if (rules.maxLength !== undefined && len !== undefined) {
      const [n, msg] = unwrap(rules.maxLength);
      if (len > n) return { maxlength: msg };
    }
    const num = empty ? NaN : typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
    if (rules.min !== undefined && !Number.isNaN(num)) {
      const [n, msg] = unwrap(rules.min);
      if (num < n) return { min: msg };
    }
    if (rules.max !== undefined && !Number.isNaN(num)) {
      const [n, msg] = unwrap(rules.max);
      if (num > n) return { max: msg };
    }
    if (rules.pattern !== undefined && !empty && typeof v === "string") {
      const [re, msg] = unwrap(rules.pattern);
      if (!new RegExp(re.source, re.flags.replace("g", "")).test(v)) return { pattern: msg };
    }
    const checks = typeof rules.validate === "function" ? { validate: rules.validate } : (rules.validate ?? {});
    for (const [key, fn] of Object.entries(checks)) {
      const r = fn(v);
      if (r === false) return { [key]: "" };
      if (typeof r === "string") return { [key]: r };
    }
    return null;
  };
}

/** Shared by every Bound* field: the control, its state, ids, and `rules`. */
function boundField(self: {
  name: () => string;
  field: () => FieldTree<unknown> | undefined;
  messages: () => FormMessages | undefined;
  rules: () => BoundRules | undefined;
}) {
  const b = bindField({
    name: computed(() => self.name()),
    field: computed(() => self.field()),
    messages: computed(() => self.messages()),
  });
  const auto = uniqueId("zen-bound");
  // React: `${name}-${useId()}` — the name keeps ids readable in the DOM.
  const id = computed(() => `${self.name() || "field"}-${auto}`);
  let added: { control: AbstractControl; fn: ValidatorFn } | null = null;
  const remove = () => {
    if (!added) return;
    added.control.removeValidators(added.fn);
    added.control.updateValueAndValidity({ emitEvent: false });
    added = null;
  };
  effect(() => {
    const control = b.control();
    const rules = self.rules();
    remove();
    if (!control || !rules) return;
    const fn = rulesValidator(rules);
    control.addValidators(fn);
    control.updateValueAndValidity({ emitEvent: false });
    added = { control, fn };
  });
  inject(DestroyRef).onDestroy(remove);
  return { ...b, id, msgId: computed(() => `${id()}-msg`) };
}

/**
 * The frame every stacked Bound* field draws (React's BoundFieldFrame): the
 * label (with a `*` for required), the control you project, then the
 * description — or, while there is one, the error, announced. The paragraph
 * carries `${id}-msg`, the id the control is described by (React points
 * aria-describedby there but gives no element that id).
 * @internal
 */
@Component({
  selector: "div[zenBoundFieldFrame]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "classes()" },
  template: `
    @if (label()) {
      <label [attr.for]="labelId() ? null : id()" [attr.id]="labelId() ?? null" [class]="labelClasses()">{{ label() }}@if (required()) {<span aria-hidden="true" class="zen-ml-0.5 zen-text-zen-error">*</span>}</label>
    }
    <ng-content />
    @if (error()) {
      <p [id]="id() + '-msg'" class="zen-text-xs zen-font-medium zen-text-zen-error" role="alert">{{ error() }}</p>
    } @else if (description()) {
      <p [id]="id() + '-msg'" class="zen-text-xs zen-text-zen-muted-fg">{{ description() }}</p>
    }
  `,
})
export class BoundFieldFrame {
  /** The control's id: the label's `for`, and the base of `${id}-msg`. */
  readonly id = input.required<string>();
  /** For a control that is not labelable (a radio group is a div): the label takes this id, for the control's aria-labelledby, instead of a `for` that would point at nothing. */
  readonly labelId = input<string>();
  readonly label = input<string>();
  readonly description = input<string>();
  /** The message; "" is invalid without one (the description stays). */
  readonly error = input<string | null>(null);
  readonly required = input(false, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() => cn("zen-flex zen-flex-col zen-gap-1.5", this.userClass()));
  protected readonly labelClasses = computed(() =>
    cn("zen-text-sm zen-font-medium zen-leading-none", this.error() !== null ? "zen-text-zen-error" : "zen-text-zen-foreground"),
  );
}

/**
 * Inputs every Bound* field has. Exported (not from the package) so
 * check:props can follow `extends` and compare the full member list.
 * @internal
 */
@Directive()
export abstract class BoundBase {
  readonly name = input<string>("");
  /** A signal-forms field, instead of `name`. */
  readonly field = input<FieldTree<unknown>>();
  readonly label = input<string>();
  readonly description = input<string>();
  readonly rules = input<BoundRules>();
  /** Words for validator keys with none (Angular's built-in validators). */
  readonly messages = input<FormMessages>();
  /** Classes for the frame around label + control + message (React's fieldClassName). */
  readonly fieldClass = input<string>("");

  protected readonly f = boundField({
    name: () => this.name(),
    field: () => this.field(),
    messages: () => this.messages(),
    rules: () => this.rules(),
  });
  protected readonly describedBy = computed(() => (this.description() || this.f.error() ? this.f.msgId() : null));
  /** Overridden where the field has a `required` input. */
  readonly required = input(false, { transform: booleanAttribute });
}

const HOST = { style: "display: contents" };

/** BoundInput — label + `<input zenInput>` + description / error. */
@Component({
  selector: "zen-bound-input",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BoundFieldFrame, Input],
  host: HOST,
  template: `
    <div zenBoundFieldFrame [id]="f.id()" [label]="label()" [description]="description()" [error]="f.error()" [required]="required()" [class]="fieldClass()">
    <input
      zenInput
      [id]="f.id()"
      [attr.name]="name() || null"
      [attr.type]="type()"
      [attr.placeholder]="placeholder() ?? null"
      [attr.autocomplete]="autocomplete() ?? null"
      [attr.inputmode]="inputMode() ?? null"
      [attr.aria-invalid]="f.invalid() || null"
      [attr.aria-describedby]="describedBy()"
      [class]="userClass()"
      [value]="f.value() ?? ''"
      [disabled]="disabled() || f.disabled()"
      (input)="f.set($any($event.target).value)"
      (blur)="f.touch()"
    />
    </div>
  `,
})
export class BoundInput extends BoundBase {
  readonly type = input<string>("text");
  readonly placeholder = input<string>();
  readonly autocomplete = input<string>();
  readonly inputMode = input<string>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });
}

/** BoundTextarea — label + `<textarea zenTextarea>` + description / error. */
@Component({
  selector: "zen-bound-textarea",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BoundFieldFrame, Textarea],
  host: HOST,
  template: `
    <div zenBoundFieldFrame [id]="f.id()" [label]="label()" [description]="description()" [error]="f.error()" [required]="required()" [class]="fieldClass()">
    <textarea
      zenTextarea
      [id]="f.id()"
      [attr.name]="name() || null"
      [attr.placeholder]="placeholder() ?? null"
      [attr.rows]="rows() ?? null"
      [attr.aria-invalid]="f.invalid() || null"
      [attr.aria-describedby]="describedBy()"
      [class]="userClass()"
      [value]="f.value() ?? ''"
      [disabled]="disabled() || f.disabled()"
      (input)="f.set($any($event.target).value)"
      (blur)="f.touch()"
    ></textarea>
    </div>
  `,
})
export class BoundTextarea extends BoundBase {
  readonly placeholder = input<string>();
  readonly rows = input<number | undefined, unknown>(undefined, { transform: (v: unknown) => (v == null ? undefined : numberAttribute(v)) });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });
}

/** BoundSelect — label + the data-driven Select + description / error. */
@Component({
  selector: "zen-bound-select",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BoundFieldFrame, Select],
  host: HOST,
  template: `
    <div zenBoundFieldFrame [id]="f.id()" [label]="label()" [description]="description()" [error]="f.error()" [required]="required()" [class]="fieldClass()">
    <zen-select
      [id]="f.id()"
      [options]="options()"
      [placeholder]="placeholder()"
      [invalid]="f.invalid()"
      [disabled]="disabled() || f.disabled()"
      [value]="$any(f.value()) ?? null"
      (valueChange)="f.set($event)"
      (touchedChange)="$event && f.touch()"
    />
    </div>
  `,
})
export class BoundSelect extends BoundBase {
  readonly options = input<SelectOption[]>([]);
  readonly placeholder = input<string>();
  readonly disabled = input(false, { transform: booleanAttribute });
}

/** BoundCheckbox — the checkbox inside its label, then description / error. */
@Component({
  selector: "zen-bound-checkbox",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Checkbox],
  host: HOST,
  template: `
    <div [class]="checkboxFrameClasses()">
      <label [attr.for]="f.id()" class="zen-inline-flex zen-items-center zen-gap-2 zen-cursor-pointer zen-text-sm">
        <button
          zenCheckbox
          [id]="f.id()"
          [checked]="f.value() === true"
          [invalid]="f.invalid()"
          [disabled]="disabled() || f.disabled()"
          [attr.aria-describedby]="describedBy()"
          (checkedChange)="f.set($event === true)"
          (touchedChange)="$event && f.touch()"
        ></button>
        <span>{{ label() }}</span>
      </label>
      @if (f.error()) {
        <p [id]="f.msgId()" class="zen-text-xs zen-font-medium zen-text-zen-error zen-pl-6" role="alert">{{ f.error() }}</p>
      } @else if (description()) {
        <p [id]="f.msgId()" class="zen-text-xs zen-text-zen-muted-fg zen-pl-6">{{ description() }}</p>
      }
    </div>
  `,
})
export class BoundCheckbox extends BoundBase {
  readonly disabled = input(false, { transform: booleanAttribute });
  protected readonly checkboxFrameClasses = computed(() => cn("zen-flex zen-flex-col zen-gap-1.5", this.fieldClass()));
}

/** BoundSwitch — label and description beside the switch. */
@Component({
  selector: "zen-bound-switch",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Switch],
  host: HOST,
  template: `
    <div [class]="switchFrameClasses()">
      <div>
        @if (label()) {
          <label [attr.for]="f.id()" class="zen-text-sm zen-font-medium zen-cursor-pointer">{{ label() }}</label>
        }
        @if (description()) {
          <p [id]="f.msgId() + '-desc'" class="zen-text-xs zen-text-zen-muted-fg">{{ description() }}</p>
        }
        @if (f.error()) {
          <p [id]="f.msgId()" class="zen-text-xs zen-font-medium zen-text-zen-error" role="alert">{{ f.error() }}</p>
        }
      </div>
      <button
        zenSwitch
        [id]="f.id()"
        [checked]="!!f.value()"
        [invalid]="f.invalid()"
        [disabled]="disabled() || f.disabled()"
        [attr.aria-describedby]="switchDescribedBy()"
        (checkedChange)="f.set($event)"
        (touchedChange)="$event && f.touch()"
      ></button>
    </div>
  `,
})
export class BoundSwitch extends BoundBase {
  readonly disabled = input(false, { transform: booleanAttribute });
  protected readonly switchFrameClasses = computed(() =>
    cn("zen-flex zen-items-center zen-justify-between zen-gap-3", this.fieldClass()),
  );
  /** React shows the description AND the error here; both describe the switch. */
  protected readonly switchDescribedBy = computed(
    () => [this.description() ? this.f.msgId() + "-desc" : null, this.f.error() ? this.f.msgId() : null].filter(Boolean).join(" ") || null,
  );
}

/** BoundRadioGroup — a labelled radio group, one labelled radio per option. */
@Component({
  selector: "zen-bound-radio-group",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BoundFieldFrame, RadioGroup, RadioGroupItem],
  host: HOST,
  template: `
    <div zenBoundFieldFrame [id]="f.id()" [labelId]="f.id() + '-label'" [label]="label()" [description]="description()" [error]="f.error()" [required]="required()" [class]="fieldClass()">
    <zen-radio-group
      [aria-labelledby]="label() ? f.id() + '-label' : undefined"
      [aria-describedby]="describedBy() ?? undefined"
      [value]="$any(f.value()) ?? ''"
      [invalid]="f.invalid()"
      [disabled]="disabled() || f.disabled()"
      [style]="orientation() === 'horizontal' ? 'display: flex; flex-direction: row; gap: var(--zen-space-3)' : null"
      (valueChange)="f.set($event)"
      (touchedChange)="$event && f.touch()"
    >
      @for (opt of options(); track opt.value) {
        <label [attr.for]="f.id() + '-' + opt.value" class="zen-inline-flex zen-items-center zen-gap-2 zen-cursor-pointer zen-text-sm">
          <zen-radio-group-item [id]="f.id() + '-' + opt.value" [value]="opt.value" [disabled]="!!opt.disabled" />
          <span>{{ opt.label }}</span>
        </label>
      }
    </zen-radio-group>
    </div>
  `,
})
export class BoundRadioGroup extends BoundBase {
  readonly options = input<SelectOption[]>([]);
  readonly orientation = input<"horizontal" | "vertical">("vertical");
  readonly disabled = input(false, { transform: booleanAttribute });
}

/** BoundSlider — label + Slider; a single number in the form becomes [n]. */
@Component({
  selector: "zen-bound-slider",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BoundFieldFrame, Slider],
  host: HOST,
  template: `
    <div zenBoundFieldFrame [id]="f.id()" [labelId]="f.id() + '-label'" [label]="label()" [description]="description()" [error]="f.error()" [required]="required()" [class]="fieldClass()">
    <zen-slider
      [id]="f.id()"
      [aria-labelledby]="label() ? f.id() + '-label' : undefined"
      [value]="sliderValue()"
      [min]="min()"
      [max]="max()"
      [step]="step()"
      [invalid]="f.invalid()"
      [disabled]="disabled() || f.disabled()"
      (valueChange)="f.set($event)"
      (touchedChange)="$event && f.touch()"
    />
    </div>
  `,
})
export class BoundSlider extends BoundBase {
  readonly min = input(0, { transform: numberAttribute });
  readonly max = input(100, { transform: numberAttribute });
  readonly step = input(1, { transform: numberAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  protected readonly sliderValue = computed(() => {
    const v = this.f.value();
    return Array.isArray(v) ? (v as number[]) : [Number(v ?? this.min())];
  });
}
