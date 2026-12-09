import { Directive, ElementRef, computed, inject, input, type OnInit } from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";

/**
 * Textarea — the Angular port of React's `<Textarea>`: a styled native
 * <textarea>, Input's shape with a taller minimum height.
 *
 *   <textarea zenTextarea placeholder="Tell us more…" rows="4"></textarea>
 *   <textarea zenTextarea [formControl]="bio"></textarea>    <textarea zenTextarea [(ngModel)]="bio"></textarea>
 *   <textarea zenTextarea [formField]="f.bio"></textarea>
 *
 * A directive on the native element, like `input[zenInput]`: Angular's own
 * DefaultValueAccessor and signal forms' native-control support bind it, so
 * reactive, template and signal forms all work with nothing re-implemented,
 * and every native attribute (`rows`, `maxlength`, `readonly`, `name`) is the
 * platform's. No label / counter / error scaffolding, as in React.
 *
 * `defaultValue` is React's uncontrolled seed: written to the element once in
 * ngOnInit. A form that owns the value wins over it (see ngOnInit).
 */
@Directive({
  selector: "textarea[zenTextarea]",
  host: { "[class]": "classes()" },
})
export class Textarea implements OnInit {
  readonly userClass = input<string>("", { alias: "class" });
  /** Seeds the value once for an uncontrolled field. */
  readonly defaultValue = input<string>();

  private readonly el = inject<ElementRef<HTMLTextAreaElement>>(ElementRef);

  protected readonly classes = computed(() =>
    cn(
      "zen-flex zen-min-h-20 zen-w-full zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-background zen-px-zen-control-x zen-py-2 zen-text-sm",
      "placeholder:zen-text-zen-muted-fg",
      "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-offset-2",
      "disabled:zen-cursor-not-allowed disabled:zen-opacity-50",
      this.userClass(),
    ),
  );

  ngOnInit(): void {
    const d = this.defaultValue();
    if (d === undefined) return;
    // The DEFAULT value (the element's text), not `value`: it is what a form
    // reset returns to, and a form that owns the field always wins — writing
    // `value` (as every Angular form does) sets the textarea's dirty flag,
    // after which the default no longer shows, in either order.
    this.el.nativeElement.defaultValue = d;
  }
}
