import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  type OnInit,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
} from "@angular/core";
import { Input } from "../input/input";
import { NumberField } from "../number-field/number-field";
import { Select } from "../select/select";
import type { EditVariant } from "./types";

const editorWrapClass =
  "zen-flex zen-items-center zen-w-full zen-h-full -zen-m-2 zen-p-1.6 zen-bg-zen-background zen-ring-2 zen-ring-zen-ring zen-rounded-zen-sm";
const editorFieldClass = "zen-h-7 zen-text-sm zen-border-0 zen-ring-0 focus-visible:zen-ring-0 zen-px-1";

/**
 * The editor an editable cell opens (React's TextEditor / NumberEditor /
 * SelectEditor): focused on open, Enter or blur commits, Escape cancels, and
 * the edit ends exactly once — a blur after Enter does not commit twice.
 * @internal
 */
@Component({
  selector: "zen-data-table-editor",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Input, NumberField, Select],
  host: { style: "display: contents" },
  template: `
    @switch (variant()) {
      @case ("number") {
        <div [class]="wrapClass" tabindex="-1" (keydown)="onNumberKey($event)" (focusout)="onNumberBlur($event)">
          <zen-number-field [value]="numberValue()" (valueChange)="numberValue.set($event)" [class]="fieldClass" />
        </div>
      }
      @case ("select") {
        <!-- eslint-disable-next-line @angular-eslint/template/interactive-supports-focus -- Escape bubbling from the Select inside; the wrapper is not a control -->
        <div [class]="wrapClass" (keydown.escape)="$event.preventDefault(); cancel()">
          <zen-select [options]="options()" [value]="selectValue()" defaultOpen class="zen-h-7 zen-text-sm"
            (change)="commit($event)" (openChange)="!$event && cancel()" />
        </div>
      }
      @default {
        <div [class]="wrapClass">
          <input zenInput [value]="text()" (input)="onTextInput($event)" (keydown)="onTextKey($event)" (blur)="commit(text())" [class]="fieldClass" />
        </div>
      }
    }
  `,
})
export class DataTableEditor implements OnInit {
  readonly variant = input<EditVariant>("text");
  readonly initialValue = input<unknown>();
  /** Opened by typing a character: the caret goes after it instead of selecting the text. */
  readonly seeded = input(false);
  readonly options = input<{ label: string; value: string }[]>([]);
  readonly committed = output<unknown>();
  readonly cancelled = output<void>();

  protected readonly wrapClass = editorWrapClass;
  protected readonly fieldClass = editorFieldClass;
  protected readonly text = signal("");
  protected readonly numberValue = signal<number | null>(null);
  protected readonly selectValue = computed(() => String(this.initialValue() ?? ""));
  private done = false;
  private focused = false;
  private readonly el: HTMLElement = inject(ElementRef<HTMLElement>).nativeElement;

  constructor() {
    // Focused after the render, not during it: a focus inside Angular's tick
    // re-enters change detection through any focus listener that runs it. The
    // grid normally focuses it sooner (startEdit); this is the fallback.
    afterNextRender(() => queueMicrotask(() => this.focusField()));
  }

  /**
   * Focuses the field, once. Called by the grid straight after it renders the
   * editor, outside change detection, and again after the next render, where
   * it does nothing: selecting a second time would replace what was typed.
   */
  focusField(): void {
    if (this.focused) return;
    const field = this.el.querySelector<HTMLInputElement>("input");
    if (!field || this.variant() === "select") return;
    this.focused = true;
    field.focus();
    // The number variant's field is an <input type="number">, which has
    // setSelectionRange and throws when it is called. Seeded by a typed
    // digit, it is only focused: selecting would let the next digit replace
    // the first. Only the text editor places the caret, as in the other bindings.
    if (!this.seeded()) field.select();
    else if (this.variant() !== "number") field.setSelectionRange(field.value.length, field.value.length);
  }

  ngOnInit(): void {
    const v = this.initialValue();
    this.text.set(String(v ?? ""));
    const n = typeof v === "number" ? v : v === "" || v === null || v === undefined ? null : Number(v);
    this.numberValue.set(n === null || Number.isNaN(n) ? null : n);
  }

  protected commit(value: unknown): void {
    if (this.done) return;
    this.done = true;
    this.committed.emit(value);
  }
  protected cancel(): void {
    if (this.done) return;
    this.done = true;
    this.cancelled.emit();
  }
  protected onTextInput(e: Event): void {
    this.text.set((e.target as HTMLInputElement).value);
  }
  protected onTextKey(e: KeyboardEvent): void {
    if (e.key === "Enter") {
      e.preventDefault();
      this.commit(this.text());
    } else if (e.key === "Escape") {
      e.preventDefault();
      this.cancel();
    }
  }
  protected onNumberKey(e: KeyboardEvent): void {
    if (e.key === "Enter") {
      e.preventDefault();
      // NumberField commits its typed text on Enter too, from its own listener,
      // which runs before this one (it is on the input, this on the wrapper).
      this.commit(this.numberValue());
    } else if (e.key === "Escape") {
      e.preventDefault();
      this.cancel();
    }
  }
  protected onNumberBlur(e: FocusEvent): void {
    const to = e.relatedTarget as Node | null;
    if (to && (e.currentTarget as HTMLElement).contains(to)) return;
    // Let NumberField's own blur commit the typed text first.
    queueMicrotask(() => this.commit(this.numberValue()));
  }
}
