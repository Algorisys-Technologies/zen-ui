import { Directive, ElementRef, type OnInit, computed, inject, input } from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";

/**
 * Input — the Angular port of React's `<Input>`: a styled native <input>.
 *
 *   <input zenInput type="email" placeholder="you@algorisys.com" />
 *   <input zenInput [formControl]="email" />     <input zenInput [(ngModel)]="q" />
 *   <input zenInput [formField]="f.email" />
 *
 * A directive on the native element, so every Angular form API already works
 * on it — Angular's own value accessors and signal forms' native-input support
 * do the binding; nothing here re-implements them. No label / error / icon
 * scaffolding, as in React: compose those at the call site.
 *
 * `defaultValue` is React's uncontrolled seed (`<Input disabled
 * defaultValue="Disabled" />`): written to the element's DEFAULT once in
 * ngOnInit, as Textarea does, so a form reset returns to it and a form that
 * owns the value always wins.
 */
@Directive({
  selector: "input[zenInput]",
  host: { "[class]": "classes()" },
})
export class Input implements OnInit {
  readonly userClass = input<string>("", { alias: "class" });
  /** Seeds the value once for an uncontrolled field. */
  readonly defaultValue = input<string>();

  private readonly el = inject<ElementRef<HTMLInputElement>>(ElementRef);
  protected readonly classes = computed(() =>
    cn(
      "zen-flex zen-h-zen-control zen-w-full zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-background zen-px-zen-control-x zen-py-2 zen-text-sm",
      "placeholder:zen-text-zen-muted-fg",
      "focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring focus-visible:zen-ring-offset-2",
      "disabled:zen-cursor-not-allowed disabled:zen-opacity-50",
      // Marked invalid by the form (aria-invalid="true"): the error border,
      // as Select and Combobox show theirs.
      "aria-[invalid=true]:zen-border-zen-error",
      "file:zen-border-0 file:zen-bg-transparent file:zen-text-sm file:zen-font-medium",
      this.userClass(),
    ),
  );

  ngOnInit(): void {
    const d = this.defaultValue();
    // The value ATTRIBUTE (the default), not `value`: an Angular form writes
    // `value`, which marks the input dirty, after which the default no longer shows.
    if (d !== undefined) this.el.nativeElement.defaultValue = d;
  }
}
