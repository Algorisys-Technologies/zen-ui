import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  InjectionToken,
  Injector,
  Renderer2,
  type Signal,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from "@angular/core";
import { type AbstractControl, ControlContainer, FormGroupDirective, FormResetEvent, NgForm } from "@angular/forms";
import type { FieldTree } from "@angular/forms/signals";
import { cn } from "@algorisys/zen-ui-core/cn";
import { uniqueId } from "../../lib/id";
import { FORM_CONTROL, type FormControlBinding, type FormControlPart } from "../../lib/form-control";

/**
 * Form primitives — React's shadcn pattern (Form / FormField / FormItem /
 * FormLabel / FormControl / FormDescription / FormMessage / useFormField),
 * on ANGULAR's forms instead of react-hook-form.
 *
 * React's store is `useForm()` and its context is RHF's FormProvider. Angular
 * has both built in, so nothing is reimplemented: the store is your FormGroup
 * (reactive forms) or your `form()` (signal forms), and the context is
 * Angular's own ControlContainer. What the primitives add is what React's add:
 * labels, descriptions and messages wired to the right control through `id` /
 * `aria-describedby` / `aria-invalid`, with no per-field hand-wiring.
 *
 *   <form zenForm [formGroup]="profile" (ngSubmit)="save()">
 *     <zen-form-field name="email">
 *       <zen-form-item>
 *         <label zenFormLabel>Email</label>
 *         <input zenInput zenFormControl type="email" formControlName="email" />
 *         <p zenFormDescription>We'll never share it.</p>
 *         <zen-form-message />
 *       </zen-form-item>
 *     </zen-form-field>
 *   </form>
 *
 * Signal forms: `<zen-form-field [field]="f.email">` and `[formField]` on the
 * control. Either way the error shows once the field is touched (React's
 * `mode: "onTouched"`) or the form is submitted — `zenForm` marks every
 * control touched on submit, as RHF validates everything on submit.
 *
 * Error text: a validator's error value that is a string, or has a string
 * `message` (signal forms' errors do; so do `rules` on the Bound* fields), IS
 * the message — the counterpart of a Zod message. Angular's built-in
 * validators carry no text (`{ required: true }`); give those words with
 * `[messages]="{ required: 'Enter your email' }"` on the FormField, or the
 * field is marked invalid with no message, as RHF does for `required: true`.
 */

/** Words for validator keys that carry none (`Validators.required` → `{ required: true }`). */
export type FormMessages = Partial<Record<string, string | ((error: unknown) => string)>>;

/** The field's state, as useFormField() returns it. */
export interface FormFieldState {
  readonly name: Signal<string>;
  /** The message to show, or "" when invalid without one; null when not shown as invalid. */
  readonly error: Signal<string | null>;
  readonly invalid: Signal<boolean>;
}

const FORM_FIELD = new InjectionToken<FormFieldState>("FormFieldState");
const FORM_ITEM = new InjectionToken<{ id: string }>("FormItemIds");
/** @internal */
export const FORM_ROOT = new InjectionToken<{ submitted: Signal<boolean> }>("FormRoot");

/** The message for one error value, or "" when it carries none. */
function messageFor(key: string, value: unknown, messages: FormMessages | undefined): string {
  const given = messages?.[key];
  if (typeof given === "function") return given(value);
  if (typeof given === "string") return given;
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && typeof (value as { message?: unknown }).message === "string") {
    return (value as { message: string }).message;
  }
  return "";
}

/**
 * Form — React's `<Form {...form}>` (RHF's FormProvider). Put it on your
 * `<form>` beside `[formGroup]` / `ngForm`: on submit it marks every control
 * touched, so every invalid field shows its message at once, and it tells the
 * fields the form was submitted.
 */
@Directive({
  selector: "form[zenForm]",
  providers: [{ provide: FORM_ROOT, useExisting: Form }],
  // novalidate: the field messages replace the browser's bubbles. Forms /
  // ReactiveFormsModule add it to every <form>; signal forms do not, and the
  // `required` they put on the input would block the submit outright.
  host: { novalidate: "", "(submit)": "onSubmit($event)" },
})
export class Form {
  private readonly group = inject(FormGroupDirective, { self: true, optional: true });
  private readonly ngForm = inject(NgForm, { self: true, optional: true });
  readonly submitted = signal(false);

  constructor() {
    // A reset (profile.reset(), a reset button) un-submits the form, as RHF's
    // reset() clears its submit state: the messages go with the values.
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      const control = this.group?.control ?? this.ngForm?.control;
      const sub = control?.events.subscribe((e) => {
        if (e instanceof FormResetEvent) this.submitted.set(false);
      });
      destroy.onDestroy(() => sub?.unsubscribe());
    });
  }

  protected onSubmit(e: Event): void {
    const control = this.group?.control ?? this.ngForm?.control;
    // FormGroupDirective / NgForm stop the browser's navigation themselves; a
    // signal-forms <form> has neither, and would reload the page.
    if (!control) e.preventDefault();
    control?.markAllAsTouched();
    this.submitted.set(true);
  }
}

/**
 * One field, whichever forms API holds it: a reactive control found by `name`
 * in the surrounding ControlContainer, or a signal-forms `field`. Everything
 * FormField and the Bound* fields need — value in and out, touched, disabled,
 * and the error as React's FormMessage shows it. Call in an injection context.
 * @internal
 */
export function bindField(opts: {
  name: Signal<string>;
  field: Signal<FieldTree<unknown> | undefined>;
  messages: Signal<FormMessages | undefined>;
}) {
  const container = inject(ControlContainer, { optional: true });
  const root = inject(FORM_ROOT, { optional: true });
  const injector = inject(Injector);
  /** Bumped on every event of the reactive control: its state is not a signal. */
  const version = signal(0);
  const control = signal<AbstractControl | null>(null);

  effect((onCleanup) => {
    const name = opts.name();
    if (opts.field() || !name) return;
    const resolve = () => container?.control?.get(name) ?? null;
    const c = resolve();
    control.set(c);
    if (!c) {
      // The FormGroup may bind after this field is created: try once more.
      afterNextRender(() => control.set(resolve()), { injector });
      return;
    }
    const sub = c.events.subscribe(() => version.update((v) => v + 1));
    onCleanup(() => sub.unsubscribe());
  });

  const reactive = () => {
    version();
    return control();
  };
  const shown = computed(() => {
    const submitted = root?.submitted() ?? false;
    const f = opts.field();
    if (f) {
      const state = f();
      return state.invalid() && (state.touched() || submitted);
    }
    const c = reactive();
    return !!c && c.invalid && (c.touched || submitted);
  });
  const error = computed<string | null>(() => {
    if (!shown()) return null;
    const messages = opts.messages();
    const f = opts.field();
    if (f) {
      for (const e of f().errors()) {
        const m = messageFor(e.kind, e, messages);
        if (m) return m;
      }
      return "";
    }
    for (const [key, value] of Object.entries(reactive()?.errors ?? {})) {
      const m = messageFor(key, value, messages);
      if (m) return m;
    }
    return "";
  });

  return {
    /** The reactive control, when there is one (Bound* add `rules` to it). */
    control: computed(() => reactive()),
    value: computed<unknown>(() => {
      const f = opts.field();
      return f ? f().value() : reactive()?.value;
    }),
    disabled: computed(() => {
      const f = opts.field();
      return f ? f().disabled() : !!reactive()?.disabled;
    }),
    invalid: computed(() => error() !== null),
    error,
    set(v: unknown): void {
      const f = opts.field();
      if (f) f().value.set(v);
      else {
        const c = control();
        c?.setValue(v);
        c?.markAsDirty();
      }
    },
    touch(): void {
      const f = opts.field();
      if (f) f().markAsTouched();
      else control()?.markAsTouched();
    },
  };
}

/**
 * FormField — names the control a FormItem describes: `name` inside a
 * `[formGroup]` (React's `name`), or `[field]` for a signal-forms field. Its
 * state (error, invalid) is what FormLabel / FormControl / FormMessage read.
 * React's `render` prop is the content you project.
 */
@Component({
  selector: "zen-form-field",
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: FORM_FIELD, useExisting: FormField }],
  host: { style: "display: contents" },
  template: `<ng-content />`,
})
export class FormField implements FormFieldState {
  /** The control's name in the surrounding FormGroup (React's `name`). */
  readonly name = input<string>("");
  /** A signal-forms field, instead of `name`. */
  readonly field = input<FieldTree<unknown>>();
  /** Words for validator keys with none (Angular's built-ins). */
  readonly messages = input<FormMessages>();

  private readonly bound = bindField({ name: this.name, field: this.field, messages: this.messages });
  readonly invalid = this.bound.invalid;
  readonly error = this.bound.error;
}

/** FormItem — one field's block, and the ids its parts share. */
@Component({
  selector: "zen-form-item",
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: FORM_ITEM, useFactory: () => ({ id: uniqueId("zen-form") }) }],
  host: { "[class]": "classes()" },
  template: `<ng-content />`,
})
export class FormItem {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly classes = computed(() => cn("zen-block zen-space-y-1.5", this.userClass()));
}

/**
 * useFormField — React's hook: the field's ids and state, from inside a
 * FormField + FormItem. Call it in an injection context (a constructor or a
 * field initialiser).
 */
export function useFormField() {
  const field = inject(FORM_FIELD, { optional: true });
  const item = inject(FORM_ITEM, { optional: true });
  if (!field) throw new Error("useFormField must be used within <zen-form-field>");
  const id = item?.id ?? uniqueId("zen-form");
  return {
    id,
    name: field.name,
    formItemId: `${id}-form-item`,
    formDescriptionId: `${id}-form-item-description`,
    formMessageId: `${id}-form-item-message`,
    error: field.error,
    invalid: field.invalid,
  };
}

/** FormLabel — `<label zenFormLabel>`: for= the control, error colour when invalid. */
@Directive({
  selector: "label[zenFormLabel]",
  host: { "[attr.for]": "f.formItemId", "[class]": "classes()" },
})
export class FormLabel {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly f = useFormField();
  protected readonly classes = computed(() =>
    cn(
      "zen-text-sm zen-font-medium zen-leading-none",
      this.f.error() !== null ? "zen-text-zen-error" : "zen-text-zen-foreground",
      this.userClass(),
    ),
  );
}

/**
 * FormControl — `zenFormControl` on the control itself (React's Slot): it gets
 * the id the label points at, `aria-describedby` (description, and the
 * message while there is one) and `aria-invalid`. A component that keeps its
 * real control inside (Select, Checkbox…) takes these through FORM_CONTROL
 * instead; on anything else they are written to the element.
 */
@Directive({
  selector: "[zenFormControl]",
  providers: [{ provide: FORM_CONTROL, useExisting: FormControl }],
})
export class FormControl implements FormControlBinding {
  private readonly f = useFormField();
  readonly id = computed(() => this.f.formItemId);
  readonly describedBy = computed(() =>
    this.f.error() === null ? this.f.formDescriptionId : `${this.f.formDescriptionId} ${this.f.formMessageId}`,
  );
  readonly invalid = computed(() => this.f.error() !== null);
  private readonly claimed = new Set<FormControlPart>();

  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const r = inject(Renderer2);
    // Written, not host-bound: Checkbox, Switch… bind aria-invalid themselves,
    // and two host bindings on one attribute race on directive order. A part
    // the host component claimed is its to write.
    effect(() => {
      const id = this.id();
      const describedBy = this.describedBy();
      const invalid = this.invalid();
      if (!this.claimed.has("id")) r.setAttribute(el, "id", id);
      if (!this.claimed.has("describedBy")) r.setAttribute(el, "aria-describedby", describedBy);
      if (!this.claimed.has("invalid")) r.setAttribute(el, "aria-invalid", String(invalid));
    });
  }

  /** @internal */
  claim(parts: readonly FormControlPart[]): void {
    for (const p of parts) this.claimed.add(p);
  }
}

/** FormDescription — `<p zenFormDescription>`, the id the control is described by. */
@Directive({
  selector: "[zenFormDescription]",
  host: { "[attr.id]": "f.formDescriptionId", "[class]": "classes()" },
})
export class FormDescription {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly f = useFormField();
  protected readonly classes = computed(() => cn("zen-text-xs zen-text-zen-muted-fg", this.userClass()));
}

/**
 * FormMessage — the field's error message; with no error, what you project
 * (React's children); nothing at all when there is neither.
 */
@Component({
  selector: "zen-form-message",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `
    <p [id]="f.formMessageId" [class]="classes()" [hidden]="!error() && !hasFallback()">{{ error() }}<span #fallback [hidden]="!!error()"><ng-content /></span></p>
  `,
})
export class FormMessage {
  readonly userClass = input<string>("", { alias: "class" });
  protected readonly f = useFormField();
  protected readonly error = computed(() => this.f.error() ?? "");
  private readonly fallback = viewChild.required<ElementRef<HTMLElement>>("fallback");
  protected readonly hasFallback = signal(false);
  protected readonly classes = computed(() => cn("zen-text-xs zen-font-medium zen-text-zen-error", this.userClass()));

  constructor() {
    afterNextRender(() => this.hasFallback.set((this.fallback().nativeElement.textContent ?? "").trim() !== ""));
  }
}
