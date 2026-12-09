import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  type OnInit,
  afterRenderEffect,
  booleanAttribute,
  computed,
  input,
  output,
  signal,
  viewChild,
} from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import { Button } from "../button/button";
import { Icon } from "../icon/icon";
import { Progress } from "../progress/progress";
import { injectLocale } from "../locale/locale";
import { isListened } from "../../lib/listened";

export type UploadStatus = "pending" | "uploading" | "complete" | "error";

export interface UploadItem {
  id: string;
  name: string;
  /** Bytes. Omit for a file the server described without one. */
  size?: number;
  /** MIME type, when you have it. Used for the icon only. */
  type?: string;
  /** Defaults to "complete" — a list of already-uploaded files is the common case. */
  status?: UploadStatus;
  /** 0–100, while `status` is "uploading". Omitted renders the state in words. */
  progress?: number;
  /** What went wrong. Shown in place of the meta line when `status` is "error". */
  error?: string;
  /** When set, the name becomes a link — a download or a preview. */
  url?: string;
  /** Shown beside the size. A display string, for the same reason Timeline's is. */
  uploadedAt?: string;
  uploadedBy?: string;
  /** An image src to show instead of the file icon. */
  thumbnail?: string;
}

const formatBytes = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
};

/**
 * UploadCollection — the Angular port of React's `<UploadCollection>`: the
 * list of files that have been uploaded, or are on their way.
 *
 *   <zen-upload-collection [items]="files" (remove)="drop($event)" (retry)="send($event)"
 *     (rename)="rename($event.item, $event.name)" />
 *
 * FileUpload is the input; this is the result. It does NOT own the upload: it
 * takes `status` and `progress` per item and renders them, and `(retry)` hands
 * the item back to you.
 *
 * Every affordance is presence-gated, as React's is on `onRemove` / `onRetry`
 * / `onRename`: no `(remove)` listener, no delete button (`isListened`, read in
 * ngOnInit). React's `onRename(item, name)` is `(rename)` emitting
 * `{ item, name }` — the name already trimmed.
 *
 * An uploading item with no percentage says so in words rather than drawing an
 * indeterminate bar. An UNORDERED list: a set of attachments has no sequence.
 */
@Component({
  selector: "zen-upload-collection",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Button, Icon, Progress],
  // React renders a <p> when empty and a <ul> otherwise, `className` on either.
  host: { style: "display: contents", "[attr.class]": "null" },
  template: `
    @if (items().length === 0) {
      <p [class]="emptyClasses()">{{ emptyMessage() ?? locale.t("uploadCollection.noFilesYet") }}</p>
    } @else {
      <ul [class]="listClasses()">
        @for (item of items(); track item.id) {
          @let status = item.status ?? "complete";
          @let busy = status === "uploading" || status === "pending";
          <li [class]="rowClasses(status)">
            @if (item.thumbnail) {
              <!-- Decorative: the name is right beside it. -->
              <img [src]="item.thumbnail" alt="" class="zen-mt-0.5 zen-h-9 zen-w-9 zen-shrink-0 zen-rounded-zen-sm zen-object-cover" />
            } @else {
              <span aria-hidden="true" [class]="status === 'error' ? 'zen-mt-0.5 zen-shrink-0 zen-text-zen-error' : 'zen-mt-0.5 zen-shrink-0 zen-text-zen-muted-fg'">
                <svg zenIcon [name]="status === 'error' ? 'x-circle' : 'file'" [size]="18"></svg>
              </span>
            }

            <div class="zen-flex zen-min-w-0 zen-flex-1 zen-flex-col zen-gap-1">
              @if (editing() === item.id) {
                <!-- Escape cancels, Enter and blur commit. Read once on commit, not bound. -->
                <input
                  #renameField
                  [value]="item.name"
                  [attr.aria-label]="locale.t('uploadCollection.rename', { name: item.name })"
                  class="zen-w-full zen-rounded-zen-sm zen-border zen-border-zen-border zen-bg-zen-background zen-px-2 zen-py-1 zen-text-sm focus-visible:zen-outline-none focus-visible:zen-ring-2 focus-visible:zen-ring-zen-ring"
                  (keydown)="onRenameKey($event, item)"
                  (blur)="commit(item, $any($event.target))"
                />
              } @else if (item.url) {
                <a [href]="item.url" class="zen-truncate zen-text-sm zen-font-medium zen-text-zen-primary hover:zen-underline">{{ item.name }}</a>
              } @else {
                <span class="zen-truncate zen-text-sm zen-font-medium">{{ item.name }}</span>
              }

              @if (status === "error") {
                <span class="zen-text-xs zen-text-zen-error">{{ item.error ?? locale.t("uploadCollection.uploadFailed") }}</span>
              } @else if (metaOf(item)) {
                <span class="zen-text-xs zen-text-zen-muted-fg">{{ metaOf(item) }}</span>
              }

              @if (busy && item.progress !== undefined) {
                <zen-progress size="sm" [value]="item.progress" [attr.aria-label]="locale.t('uploadCollection.uploading', { name: item.name })" />
              }
            </div>

            <div class="zen-flex zen-shrink-0 zen-items-center zen-gap-1">
              @if (status === "error" && canRetry) {
                <button zenButton variant="outline" size="sm" [disabled]="disabled()" (click)="retry.emit(item)">
                  {{ locale.t("uploadCollection.retry") }}
                </button>
              }
              @if (canRename && !busy) {
                <button
                  zenButton
                  variant="ghost"
                  color="neutral"
                  size="sm"
                  [attr.aria-label]="locale.t('uploadCollection.rename', { name: item.name })"
                  [disabled]="disabled()"
                  (click)="startEdit(item.id)"
                >
                  <svg zenIcon name="edit" [size]="14"></svg>
                </button>
              }
              @if (canRemove) {
                <button
                  zenButton
                  variant="ghost"
                  color="neutral"
                  size="sm"
                  [attr.aria-label]="locale.t('uploadCollection.remove', { name: item.name })"
                  [disabled]="disabled()"
                  (click)="remove.emit(item)"
                >
                  <svg zenIcon name="trash" [size]="14"></svg>
                </button>
              }
            </div>
          </li>
        }
      </ul>
    }
  `,
})
export class UploadCollection implements OnInit {
  readonly items = input<UploadItem[]>([]);
  /** Message when there is nothing yet. */
  readonly emptyMessage = input<string>();
  /** Blocks every action without hiding the list. */
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly userClass = input<string>("", { alias: "class" });
  /** A listener adds the delete button. */
  readonly remove = output<UploadItem>();
  /** A listener adds a Retry button to failed items. */
  readonly retry = output<UploadItem>();
  /** A listener adds inline rename. The name is already trimmed. */
  readonly rename = output<{ item: UploadItem; name: string }>();

  protected readonly locale = injectLocale();
  /** The row whose name is being edited. */
  protected readonly editing = signal<string | null>(null);
  private readonly renameField = viewChild<ElementRef<HTMLInputElement>>("renameField");
  protected canRemove = true;
  protected canRetry = true;
  protected canRename = true;

  protected readonly emptyClasses = computed(() =>
    cn("zen-m-0 zen-py-6 zen-text-center zen-text-sm zen-text-zen-muted-fg", this.userClass()),
  );
  protected readonly listClasses = computed(() => cn("zen-m-0 zen-flex zen-list-none zen-flex-col zen-gap-2 zen-p-0", this.userClass()));

  constructor() {
    afterRenderEffect(() => {
      const el = this.renameField()?.nativeElement;
      if (!el) return;
      el.focus();
      el.select();
    });
  }

  ngOnInit(): void {
    this.canRemove = isListened(this.remove);
    this.canRetry = isListened(this.retry);
    this.canRename = isListened(this.rename);
  }

  protected rowClasses(status: UploadStatus): string {
    return cn(
      "zen-flex zen-items-start zen-gap-3 zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-background zen-px-3 zen-py-2",
      status === "error" && "zen-border-zen-error",
    );
  }

  /**
   * The meta line: state · size · when · who, skipping what is absent. An
   * upload with no percentage is "Uploading…" in words, never an empty bar.
   */
  protected metaOf(item: UploadItem): string {
    const status = item.status ?? "complete";
    const state =
      status === "pending"
        ? this.locale.t("uploadCollection.queued")
        : status === "uploading" && item.progress === undefined
          ? this.locale.t("uploadCollection.uploadingNoProgress")
          : undefined;
    return [state, item.size !== undefined ? formatBytes(item.size) : undefined, item.uploadedAt, item.uploadedBy]
      .filter(Boolean)
      .join(" · ");
  }

  protected startEdit(id: string): void {
    this.editing.set(id);
  }

  protected onRenameKey(e: KeyboardEvent, item: UploadItem): void {
    if (e.key === "Enter") {
      e.preventDefault();
      this.commit(item, e.target as HTMLInputElement);
    } else if (e.key === "Escape") {
      e.preventDefault();
      this.editing.set(null);
    }
  }

  protected commit(item: UploadItem, input: HTMLInputElement): void {
    // Escape, or the Enter that already committed, closes the editor, which
    // removes a FOCUSED input — and its blur calls this. React needs a
    // `cancelled` ref for that; here the editor's state is already closed when
    // the blur arrives, so the blur commits nothing.
    if (this.editing() !== item.id) return;
    const next = input.value.trim();
    this.editing.set(null);
    if (next && next !== item.name) this.rename.emit({ item, name: next });
  }
}
