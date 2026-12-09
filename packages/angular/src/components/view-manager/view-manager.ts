import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  type OnInit,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import {
  encodeView,
  freeViewName,
  isViewModified,
  viewNameProblem,
  type SavedView,
} from "@algorisys/zen-ui-core/views";
import { Button } from "../button/button";
import { Input } from "../input/input";
import { Checkbox } from "../checkbox/checkbox";
import { Icon } from "../icon/icon";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../dialog/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../dropdown-menu/dropdown-menu";
import { injectLocale } from "../locale/locale";
import { uniqueId } from "../../lib/id";
import { isListened } from "../../lib/listened";

export type { SavedView } from "@algorisys/zen-ui-core/views";

type MaybePromise = void | Promise<void>;

const STANDARD = "__zen_standard_view__";

let seq = 0;
const newId = () => `view-${Date.now().toString(36)}-${(++seq).toString(36)}`;
const errorText = (e: unknown) => String((e as Error)?.message ?? e);

/** A view's row label in the menu: name, then Shared / Default. */
@Component({
  selector: "zen-view-manager-label",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "zen-flex zen-w-full zen-items-center zen-gap-2" },
  template: `
    <span class="zen-min-w-0 zen-flex-1 zen-truncate">{{ name() }}</span>
    @if (shared()) {
      <span class="zen-text-xs zen-text-zen-muted-fg">{{ locale.t("viewManager.shared") }}</span>
    }
    @if (isDefault()) {
      <span class="zen-text-xs zen-text-zen-muted-fg">{{ locale.t("viewManager.default") }}</span>
    }
  `,
})
class ViewLabel {
  readonly name = input.required<string>();
  readonly isDefault = input(false);
  readonly shared = input(false);
  protected readonly locale = injectLocale();
}

/** Save as: a name (checked as you type once you have tried), and whether it opens by default. */
@Component({
  selector: "zen-view-manager-save-as",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DialogHeader, DialogTitle, DialogDescription, DialogFooter, Input, Checkbox, Button],
  host: { style: "display: contents" },
  template: `
    <zen-dialog-header>
      <h2 zenDialogTitle>{{ locale.t("viewManager.saveAsTitle") }}</h2>
      <p zenDialogDescription>{{ locale.t("viewManager.saveAsDescription") }}</p>
    </zen-dialog-header>
    <form class="zen-flex zen-flex-col zen-gap-3" (submit)="onSubmit($event)">
      <div class="zen-flex zen-flex-col zen-gap-1.5">
        <label [for]="id + '-name'" class="zen-text-sm zen-font-medium">{{ locale.t("viewManager.name") }}</label>
        <input
          zenInput
          [id]="id + '-name'"
          [value]="name()"
          [attr.aria-invalid]="tried() && problem() ? 'true' : null"
          [attr.aria-describedby]="id + '-problem'"
          (input)="name.set($any($event.target).value)"
        />
        <p [id]="id + '-problem'" class="zen-m-0 zen-min-h-5 zen-text-sm zen-text-zen-error" aria-live="polite">{{ (tried() && problem()) || failure() }}</p>
      </div>
      @if (canDefault()) {
        <label class="zen-inline-flex zen-items-center zen-gap-2 zen-self-start">
          <button zenCheckbox [(checked)]="asDefault"></button>
          <span class="zen-text-sm">{{ locale.t("viewManager.openByDefault") }}</span>
        </label>
      }
      <zen-dialog-footer>
        <button zenButton type="button" variant="outline" color="neutral" (click)="close()()">{{ locale.t("common.cancel") }}</button>
        <button zenButton type="submit" [loading]="pending()">{{ locale.t("viewManager.save") }}</button>
      </zen-dialog-footer>
    </form>
  `,
})
class SaveAsContent implements OnInit {
  readonly views = input.required<SavedView[]>();
  readonly suggested = input.required<string>();
  readonly canDefault = input(false);
  readonly save = input.required<(name: string, asDefault: boolean) => Promise<void>>();
  readonly close = input.required<() => void>();

  protected readonly locale = injectLocale();
  protected readonly id = uniqueId("zen-view-save-as");
  // Initialised once per opening: this part exists only while the dialog is open.
  protected readonly name = signal("");
  protected readonly asDefault = signal(false);
  protected readonly tried = signal(false);
  protected readonly pending = signal(false);
  protected readonly failure = signal("");
  protected readonly problem = computed(() => viewNameProblem(this.name(), this.views()));

  ngOnInit(): void {
    this.name.set(this.suggested());
  }

  protected onSubmit(e: Event): void {
    e.preventDefault();
    void this.submit();
  }

  private async submit(): Promise<void> {
    this.tried.set(true);
    if (this.problem() || this.pending()) return;
    this.pending.set(true);
    this.failure.set("");
    try {
      await this.save()(this.name(), this.asDefault());
      this.close()();
    } catch (e) {
      this.failure.set(this.locale.t("viewManager.notSaved", { error: errorText(e) }));
      this.pending.set(false);
    }
  }
}

/** Rename, delete and pick the default, one row per view. Read-only views are listed but not editable. */
@Component({
  selector: "zen-view-manager-manage",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DialogHeader, DialogTitle, DialogDescription, DialogFooter, Input, Button, Icon],
  host: { style: "display: contents" },
  template: `
    <zen-dialog-header>
      <h2 zenDialogTitle>{{ locale.t("viewManager.manageTitle") }}</h2>
      <p zenDialogDescription>{{ locale.t("viewManager.manageDescription") }}</p>
    </zen-dialog-header>
    <table class="zen-w-full zen-border-collapse zen-text-sm">
      <thead>
        <tr class="zen-text-xs zen-text-zen-muted-fg">
          <th class="zen-py-1.5 zen-text-start zen-font-medium">{{ locale.t("viewManager.name") }}</th>
          @if (onDefaultChange()) {
            <th class="zen-w-20 zen-py-1.5 zen-text-center zen-font-medium">{{ locale.t("viewManager.default") }}</th>
          }
          @if (onDelete()) {
            <th class="zen-w-12 zen-py-1.5"><span class="zen-sr-only">{{ locale.t("common.delete") }}</span></th>
          }
        </tr>
      </thead>
      <tbody>
        @if (onDefaultChange()) {
          <tr class="zen-border-0 zen-border-t zen-border-solid zen-border-zen-border">
            <td class="zen-py-1.5 zen-text-zen-muted-fg">{{ standardName() }}</td>
            <td class="zen-py-1.5 zen-text-center">
              <input
                type="radio"
                [name]="id + '-default'"
                [attr.aria-label]="locale.t('viewManager.openWith', { name: standardName() })"
                [checked]="standardIsDefault()"
                (change)="onDefaultChange()?.(null)"
              />
            </td>
            @if (onDelete()) {
              <td></td>
            }
          </tr>
        }
        <!-- Rows tracked by id, and the name field written only when the name changes: a rename builds a new view object. -->
        @for (v of views(); track v.id) {
          <tr class="zen-border-0 zen-border-t zen-border-solid zen-border-zen-border" [attr.data-view-row]="v.id">
            <td class="zen-py-1.5 zen-pe-3">
              @if (!v.readOnly && onRename()) {
                <input
                  zenInput
                  [value]="v.name"
                  [attr.aria-label]="locale.t('viewManager.nameOf', { name: v.name })"
                  [attr.aria-invalid]="problems()[v.id] ? 'true' : null"
                  (keydown)="onNameKeydown($event, v.id)"
                  (blur)="rename(v.id, $any($event.target))"
                />
                @if (problems()[v.id]) {
                  <p class="zen-m-0 zen-mt-1 zen-text-xs zen-text-zen-error" role="alert">{{ problems()[v.id] }}</p>
                }
              } @else {
                <span>{{ v.name }}&ngsp;<span class="zen-text-xs zen-text-zen-muted-fg">{{
                    v.shared ? locale.t("viewManager.sharedWithYou") : locale.t("viewManager.readOnly")
                  }}</span></span>
              }
            </td>
            @if (onDefaultChange()) {
              <td class="zen-py-1.5 zen-text-center">
                <input
                  type="radio"
                  [name]="id + '-default'"
                  [attr.aria-label]="locale.t('viewManager.openWithQuoted', { name: v.name })"
                  [checked]="!!v.isDefault"
                  (change)="onDefaultChange()?.(v.id)"
                />
              </td>
            }
            @if (onDelete()) {
              <td class="zen-py-1.5 zen-text-end">
                @if (!v.readOnly) {
                  <!-- One button that changes in place: swapping in a separate confirm button
                       removes the focused element, focus moves, and the blur cancels the
                       confirmation it had just asked for. -->
                  <button
                    zenButton
                    size="sm"
                    [variant]="confirming() === v.id ? 'soft' : 'ghost'"
                    [color]="confirming() === v.id ? 'error' : 'neutral'"
                    [shape]="confirming() === v.id ? undefined : 'square'"
                    [attr.aria-label]="
                      confirming() === v.id
                        ? locale.t('viewManager.confirmDelete', { name: v.name })
                        : locale.t('viewManager.deleteView', { name: v.name })
                    "
                    [attr.title]="confirming() === v.id ? locale.t('viewManager.pressAgain') : locale.t('common.delete')"
                    (blur)="confirming.set(null)"
                    (keydown)="onDeleteKeydown($event)"
                    (click)="confirming() === v.id ? remove(v.id) : confirming.set(v.id)"
                  >
                    @if (confirming() === v.id) {
                      {{ locale.t("common.delete") }}
                    } @else {
                      <svg zenIcon name="trash" [size]="16"></svg>
                    }
                  </button>
                }
              </td>
            }
          </tr>
        }
      </tbody>
    </table>
    <zen-dialog-footer>
      <button #done zenButton type="button" (click)="close()()">{{ locale.t("common.done") }}</button>
    </zen-dialog-footer>
  `,
})
class ManageContent {
  readonly views = input.required<SavedView[]>();
  readonly standardName = input.required<string>();
  readonly onRename = input<(id: string, name: string) => MaybePromise>();
  readonly onDelete = input<(id: string) => MaybePromise>();
  readonly onDefaultChange = input<(id: string | null) => MaybePromise>();
  readonly close = input.required<() => void>();

  protected readonly locale = injectLocale();
  protected readonly id = uniqueId("zen-view-manage");
  protected readonly problems = signal<Record<string, string>>({});
  /** The row whose Delete was pressed once: the second press deletes. */
  protected readonly confirming = signal<string | null>(null);
  protected readonly standardIsDefault = computed(() => !this.views().some((v) => v.isDefault));
  private readonly done = viewChild.required("done", { read: ElementRef<HTMLButtonElement> });

  /**
   * Esc while a delete awaits its second press backs out of the delete only,
   * not out of the dialog. The confirming button has focus (its blur cancels),
   * so the key is stopped here, before CDK's dispatcher on <body> hears it.
   */
  protected onDeleteKeydown(e: KeyboardEvent): void {
    if (e.key !== "Escape" || this.confirming() === null) return;
    e.preventDefault();
    e.stopPropagation();
    this.confirming.set(null);
  }

  protected onNameKeydown(e: KeyboardEvent, id: string): void {
    if (e.key !== "Enter") return;
    e.preventDefault();
    void this.rename(id, e.target as HTMLInputElement);
  }

  protected async remove(viewId: string): Promise<void> {
    this.confirming.set(null);
    await this.onDelete()?.(viewId);
    this.done().nativeElement.focus();
  }

  /** The views as they are NOW (an input reads the latest): Enter and the blur that follows must not rename twice. */
  protected async rename(viewId: string, field: HTMLInputElement): Promise<void> {
    const next = field.value;
    const v = this.views().find((x) => x.id === viewId);
    if (!v || next.trim() === v.name) return;
    const problem = viewNameProblem(next, this.views(), v.id);
    if (problem) {
      this.problems.update((x) => ({ ...x, [v.id]: problem }));
      return;
    }
    try {
      await this.onRename()?.(v.id, next.trim());
      this.problems.update((x) => ({ ...x, [v.id]: "" }));
    } catch (e) {
      this.problems.update((x) => ({ ...x, [v.id]: this.locale.t("viewManager.notRenamed", { error: errorText(e) }) }));
      field.value = v.name;
    }
  }
}

/**
 * ViewManager — the Angular port of React's `<ViewManager>`: named list setups
 * a person keeps and returns to ("My overdue invoices, this quarter, these
 * columns"), as a picker beside the page title.
 *
 *   <zen-view-manager
 *     [views]="views" [activeId]="active" [state]="screenState"
 *     (select)="apply($event?.state ?? standard)"
 *     [onSave]="save" [onCreate]="create" [onRename]="rename" [onDelete]="remove"
 *     [onDefaultChange]="setDefault" (share)="copy(url + '?view=' + $event.token)"
 *   />
 *
 * The state is one serialisable object of the app's choosing; this picker never
 * looks inside it. It says when the screen has drifted from the view (key order
 * is not a change), and storage is the app's. The storage callbacks are INPUTS
 * keeping React's names (`[onSave]`, …), because their return value matters:
 * each may return a Promise, a dialog waits for it, and shows the error if it
 * fails rather than closing on a save that did not happen. Without one, its
 * menu entry is not drawn (React). `(select)` and `(share)` are outputs; Copy
 * link is drawn only when `(share)` is bound. React's two-argument
 * `onShare(view, token)` emits `{ view, token }`. A view marked readOnly can be
 * used and copied, not saved over, renamed or deleted. The pure half is
 * @algorisys/zen-ui-core/views (which also reads share links back: decodeView).
 */
@Component({
  selector: "zen-view-manager",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DropdownMenu,
    DropdownMenuTrigger,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuSeparator,
    Dialog,
    DialogContent,
    Icon,
    ViewLabel,
    SaveAsContent,
    ManageContent,
  ],
  host: { "[class]": "classes()", "[attr.aria-label]": "null" },
  template: `
    <zen-dropdown-menu>
      <button
        #trigger
        type="button"
        zenDropdownMenuTrigger
        [attr.aria-label]="triggerLabel()"
        class="zen-inline-flex zen-cursor-pointer zen-items-center zen-gap-1.5 zen-rounded-zen-md zen-border-0 zen-bg-transparent zen-px-1.5 zen-py-1 zen-text-zen-foreground hover:zen-bg-zen-muted focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring"
      >
        <span class="zen-text-lg zen-font-semibold" data-view-name="">{{ name() }}</span>
        @if (modified()) {
          <span class="zen-rounded-zen-sm zen-bg-zen-muted zen-px-1.5 zen-py-0.5 zen-text-xs zen-font-medium zen-text-zen-muted-fg" data-view-modified="">{{
            locale.t("viewManager.modified")
          }}</span>
        }
        <svg zenIcon name="chevron-down" [size]="16" class="zen-text-zen-muted-fg"></svg>
      </button>
      <ng-template zenDropdownMenuContent panelClass="zen-min-w-64">
        <zen-dropdown-menu-label>{{ locale.t("viewManager.views") }}</zen-dropdown-menu-label>
        <zen-dropdown-menu-radio-group [value]="radioValue()" (valueChange)="onPick($event)">
          <zen-dropdown-menu-radio-item [value]="standardKey">
            <zen-view-manager-label [name]="standardText()" [isDefault]="standardIsDefault()" />
          </zen-dropdown-menu-radio-item>
          @for (v of views(); track v.id) {
            <zen-dropdown-menu-radio-item [value]="v.id">
              <zen-view-manager-label [name]="v.name" [isDefault]="!!v.isDefault" [shared]="!!v.shared" />
            </zen-dropdown-menu-radio-item>
          }
        </zen-dropdown-menu-radio-group>
        <zen-dropdown-menu-separator />
        @if (onSave()) {
          <zen-dropdown-menu-item [disabled]="!active() || !!active()?.readOnly || !modified()" (select)="save()">{{
            locale.t("viewManager.save")
          }}</zen-dropdown-menu-item>
        }
        @if (onCreate()) {
          <zen-dropdown-menu-item (select)="openDialog('saveAs')">{{ locale.t("viewManager.saveAs") }}</zen-dropdown-menu-item>
        }
        @if (onDefaultChange()) {
          <zen-dropdown-menu-item [disabled]="isDefault()" (select)="makeDefault()">{{
            active() ? locale.t("viewManager.openWithThis") : locale.t("viewManager.openWith", { name: standardText() })
          }}</zen-dropdown-menu-item>
        }
        @if (hasShare) {
          <zen-dropdown-menu-item (select)="doShare()">{{ locale.t("viewManager.copyLink") }}</zen-dropdown-menu-item>
        }
        @if (onRename() || onDelete() || onDefaultChange()) {
          <zen-dropdown-menu-separator />
          <zen-dropdown-menu-item [disabled]="views().length === 0" (select)="openDialog('manage')">{{
            locale.t("viewManager.manage")
          }}</zen-dropdown-menu-item>
        }
      </ng-template>
    </zen-dropdown-menu>
    <span class="zen-sr-only" role="status">{{ status() }}</span>

    <!-- The content exists only while open, so each opening starts from fresh state. -->
    <zen-dialog #saveAsDialog [(open)]="saveAsOpen">
      <ng-template zenDialogContent panelClass="zen-max-w-md">
        <zen-view-manager-save-as
          [views]="anyViews()"
          [suggested]="suggested()"
          [canDefault]="!!onDefaultChange()"
          [save]="saveAs"
          [close]="closeSaveAs"
        />
      </ng-template>
    </zen-dialog>
    <zen-dialog #manageDialog [(open)]="manageOpen">
      <ng-template zenDialogContent panelClass="zen-max-w-lg">
        <zen-view-manager-manage
          [views]="anyViews()"
          [standardName]="standardText()"
          [onRename]="onRename()"
          [onDelete]="onDelete()"
          [onDefaultChange]="onDefaultChange()"
          [close]="closeManage"
        />
      </ng-template>
    </zen-dialog>
  `,
})
export class ViewManager<S = unknown> implements OnInit {
  readonly views = input<SavedView<S>[]>([]);
  /** The view on screen; null for the standard (unsaved) one. */
  readonly activeId = input<string | null>(null);
  /** The screen's state now, to tell when it has drifted from the view. */
  readonly state = input<S>(undefined as S);
  /** The state with no view applied: with it, "Standard" shows Modified too. */
  readonly standardState = input<S>();
  /** Default "Standard". */
  readonly standardName = input<string>();
  /** Save: the active view, with the current state. Without it, no Save. */
  readonly onSave = input<(view: SavedView<S>) => MaybePromise>();
  /** Save as: a new view of the current state. Without it, no Save as. */
  readonly onCreate = input<(view: SavedView<S>) => MaybePromise>();
  readonly onRename = input<(id: string, name: string) => MaybePromise>();
  readonly onDelete = input<(id: string) => MaybePromise>();
  /** The view the screen opens with changed (null: the standard one). */
  readonly onDefaultChange = input<(id: string | null) => MaybePromise>();
  /** Names the trigger for assistive tech, before the view name. Default "View". */
  readonly ariaLabel = input<string>(undefined, { alias: "aria-label" });
  readonly userClass = input<string>("", { alias: "class" });
  /** React's `onSelect`: a view was chosen (null: the standard one). Apply its state. */
  // eslint-disable-next-line @angular-eslint/no-output-native -- React's name; the host holds no element that fires a native select (menu and dialogs portal out).
  readonly select = output<SavedView<S> | null>();
  /** React's `onShare(view, token)`: the view with the current state, and it as a URL-safe token. Without a listener, no Copy link. */
  readonly share = output<{ view: SavedView<S>; token: string }>();

  protected readonly locale = injectLocale();
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly triggerRef = viewChild.required<ElementRef<HTMLButtonElement>>("trigger");
  private readonly saveAsDialog = viewChild.required<Dialog>("saveAsDialog");
  private readonly manageDialog = viewChild.required<Dialog>("manageDialog");

  protected readonly standardKey = STANDARD;
  protected hasShare = false;
  protected readonly saveAsOpen = signal(false);
  protected readonly manageOpen = signal(false);
  protected readonly status = signal("");

  protected readonly classes = computed(() => cn("zen-inline-flex zen-items-center", this.userClass()));
  protected readonly active = computed(() => this.views().find((v) => v.id === this.activeId()) ?? null);
  protected readonly standardText = computed(() => this.standardName() ?? this.locale.t("viewManager.standard"));
  protected readonly name = computed(() => this.active()?.name ?? this.standardText());
  protected readonly modified = computed(() => isViewModified(this.state(), this.active(), this.standardState()));
  protected readonly standardIsDefault = computed(() => !this.views().some((v) => v.isDefault));
  protected readonly isDefault = computed(() => {
    const a = this.active();
    return a ? !!a.isDefault : this.standardIsDefault();
  });
  protected readonly radioValue = computed(() => this.activeId() ?? STANDARD);
  protected readonly triggerLabel = computed(() =>
    this.locale.t(this.modified() ? "viewManager.triggerModified" : "viewManager.trigger", {
      label: this.ariaLabel() ?? this.locale.t("viewManager.label"),
      name: this.name(),
    }),
  );
  protected readonly suggested = computed(() =>
    freeViewName(this.active()?.name ?? this.locale.t("viewManager.newView"), this.views()),
  );
  protected readonly anyViews = computed(() => this.views() as SavedView[]);

  ngOnInit(): void {
    this.hasShare = isListened(this.share);
  }

  /** Cleared first and committed, so the same words said twice are announced twice. */
  private announce(s: string): void {
    this.status.set("");
    this.cdr.detectChanges();
    this.status.set(s);
  }

  protected onPick(id: string | undefined): void {
    if (id === undefined || id === this.radioValue()) return;
    this.select.emit(id === STANDARD ? null : (this.views().find((v) => v.id === id) ?? null));
  }

  protected async save(): Promise<void> {
    const v = this.active();
    const onSave = this.onSave();
    if (!v || v.readOnly || !onSave) return;
    try {
      await onSave({ ...v, state: this.state() });
      this.announce(this.locale.t("viewManager.saved", { name: v.name }));
    } catch (e) {
      this.announce(this.locale.t("viewManager.saveFailed", { name: v.name, error: errorText(e) }));
    }
  }

  protected makeDefault(): void {
    void this.onDefaultChange()?.(this.active()?.id ?? null);
  }

  protected doShare(): void {
    const state = this.state();
    const v = this.active() ?? { id: STANDARD, name: this.standardText(), state };
    this.share.emit({ view: { ...v, state }, token: encodeView({ name: v.name, state }) });
    this.announce(this.locale.t("viewManager.linkCopied", { name: v.name }));
  }

  /**
   * A dialog opened from the menu has no trigger of its own to go back to (the
   * menu item it was opened from is gone), so closing it returns to the picker.
   */
  protected openDialog(which: "saveAs" | "manage"): void {
    const dialog = which === "saveAs" ? this.saveAsDialog() : this.manageDialog();
    dialog.trigger = this.triggerRef().nativeElement;
    (which === "saveAs" ? this.saveAsOpen : this.manageOpen).set(true);
  }

  /** Save as: the state is the one on screen when Save was pressed. */
  protected readonly saveAs = async (viewName: string, asDefault: boolean): Promise<void> => {
    const view: SavedView<S> = { id: newId(), name: viewName.trim(), state: this.state() };
    await this.onCreate()!(view);
    if (asDefault) await this.onDefaultChange()?.(view.id);
    this.announce(this.locale.t("viewManager.saved", { name: view.name }));
  };
  protected readonly closeSaveAs = (): void => this.saveAsOpen.set(false);
  protected readonly closeManage = (): void => this.manageOpen.set(false);
}
