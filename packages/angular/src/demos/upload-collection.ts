import { ChangeDetectionStrategy, Component, DestroyRef, type WritableSignal, inject, signal } from "@angular/core";
import { UploadCollection, type UploadItem } from "../components/upload-collection/upload-collection";
import { FileUpload } from "../components/file-upload/file-upload";
import { CodeExample } from "./demo-helpers";

const DONE: UploadItem[] = [
  { id: "1", name: "signed-contract.pdf", size: 248_320, uploadedAt: "21 Jul, 09:14", uploadedBy: "R. Iyer", url: "#signed-contract" },
  { id: "2", name: "site-survey-photos.zip", size: 18_874_368, uploadedAt: "20 Jul, 16:02", uploadedBy: "A. Fernandes", url: "#site-survey" },
  { id: "3", name: "invoice-4417.xlsx", size: 41_984, uploadedAt: "18 Jul, 11:30", uploadedBy: "R. Iyer" },
];

const LIFECYCLE: UploadItem[] = [
  { id: "a", name: "drone-footage.mp4", size: 412_284_416, status: "uploading", progress: 63 },
  { id: "b", name: "scan-0042.tiff", size: 9_437_184, status: "uploading" },
  { id: "c", name: "queued-report.docx", size: 88_064, status: "pending" },
  { id: "d", name: "manifest.csv", size: 12_288, status: "error", error: "Rejected by the server: column 'hs_code' is missing" },
  { id: "e", name: "cover-letter.pdf", size: 51_200, status: "complete", uploadedAt: "just now" },
];

const THUMBS: UploadItem[] = [
  {
    id: "t1",
    name: "hero-shot.jpg",
    size: 2_411_724,
    uploadedAt: "21 Jul, 08:10",
    thumbnail:
      "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='72' height='72'><rect width='72' height='72' fill='%232b5c8a'/><circle cx='24' cy='24' r='10' fill='%23f5d76e'/><path d='M0 72 L28 34 L52 60 L64 48 L72 58 L72 72 Z' fill='%231d3f5e'/></svg>",
  },
  {
    id: "t2",
    name: "floor-plan.png",
    size: 884_736,
    uploadedAt: "21 Jul, 08:11",
    thumbnail:
      "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='72' height='72'><rect width='72' height='72' fill='%23f2f2f2'/><g stroke='%23555' stroke-width='3' fill='none'><rect x='8' y='8' width='56' height='56'/><path d='M8 36 H40 M40 8 V64'/></g></svg>",
  },
];

const CODE = {
  list: `items: UploadItem[] = [
  { id: "1", name: "signed-contract.pdf", size: 248320,
    uploadedAt: "21 Jul, 09:14", uploadedBy: "R. Iyer", url: "/files/1" },
  { id: "2", name: "invoice-4417.xlsx", size: 41984 },
];

<zen-upload-collection [items]="items" />`,
  status: `{ id: "a", name: "drone-footage.mp4", status: "uploading", progress: 63 }
{ id: "b", name: "scan-0042.tiff",   status: "uploading" }   // "Uploading…"
{ id: "c", name: "queued.docx",      status: "pending" }     // "Queued"
{ id: "d", name: "manifest.csv",     status: "error",
  error: "Rejected by the server: column 'hs_code' is missing" }`,
  gated: `<zen-upload-collection
  [items]="items"
  (remove)="remove($event.id)"
  (retry)="upload($event)"
  (rename)="rename($event.item.id, $event.name)"   // name is already trimmed
/>`,
  paired: `<zen-file-upload multiple [showFileList]="false" (valueChange)="setFiles($event)" />
<zen-upload-collection
  [items]="items()"
  (remove)="items.update((p) => p.filter((i) => i.id !== $event.id))"
  (rename)="items.update((p) => p.map((i) => i.id === $event.item.id ? { ...i, name: $event.name } : i))"
/>`,
  thumbs: `{ id: "1", name: "hero-shot.jpg", size: 2411724, thumbnail: "/thumbs/1.jpg" }`,
  empty: `<zen-upload-collection [items]="[]" emptyMessage="No attachments on this order" />`,
};

/** UploadCollection demo — the same sections and examples as React's demos/upload-collection.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UploadCollection, FileUpload, CodeExample],
  template: `
    <div class="demo-page">
      <h1>UploadCollection</h1>
      <p class="lede">
        The list of files that have been uploaded, or are on their way. <code>FileUpload</code> is the input; this is the result.
      </p>

      <section class="demo-section">
        <h2>1. A list of attachments</h2>
        <zen-code-example
          title="Data in, list out"
          description="Items default to status 'complete', because a list of files uploaded in some earlier session is the common case — you should not have to stamp every row with a status to render a document library. Give an item a url and its name becomes a link; size, uploadedAt and uploadedBy join one meta line, and whichever you omit is simply absent rather than blank."
          [code]="code.list"
        >
          <zen-upload-collection [items]="done" class="zen-w-full zen-max-w-xl" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Status and progress</h2>
        <zen-code-example
          title="The component renders the upload; it does not run it"
          description="There is no url prop, no method and no retry policy. You own the transport — fetch, XHR, a resumable chunked client — and write status and progress back onto the item. A component that owned the upload would have to guess at your endpoint, headers, auth refresh and chunk size, and every real app would end up fighting it. An uploading item with no percentage says so in words — Uploading… — rather than drawing a bar: Radix renders an indeterminate bar as an empty track and Kobalte renders it as a full one, so the same bar would read 'nothing has happened' in React and 'finished' in Solid. A bar is drawn only when there is a real number behind it."
          [code]="code.status"
        >
          <zen-upload-collection [items]="lifecycle" class="zen-w-full zen-max-w-xl" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Actions are presence-gated</h2>
        <zen-code-example
          title="No handler, no button"
          description="(remove) adds the delete button, (rename) adds inline rename, (retry) adds a Retry button to failed rows only. A control that is always drawn and sometimes does nothing is worse than an absent one, because the user spends a click finding out. Retry is a word rather than an icon: there is no retry glyph anyone reads reliably, and it is the one action a failed row exists to offer. Rename commits on Enter or blur and cancels on Escape — blur commits deliberately, so clicking away does not silently discard what was typed."
          [code]="code.gated"
        >
          <zen-upload-collection
            [items]="gated()"
            class="zen-w-full zen-max-w-xl"
            emptyMessage="Both rows removed — reload to bring them back"
            (remove)="gated.update((p) => without(p, $event.id))"
            (rename)="patch(gated, $event.item.id, { name: $event.name })"
            (retry)="retry($event)"
          />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Paired with FileUpload</h2>
        <zen-code-example
          title="Two components, because they answer to different owners"
          description="The drop zone is a control the user operates; the list is state your transport writes. Files can appear in the list from a previous session, and a file the user just picked can sit here failing for minutes. Pass [showFileList]=&quot;false&quot; so FileUpload does not draw its own summary beside this one. Pick some files below — remove and rename are live."
          [code]="code.paired"
        >
          <div class="zen-flex zen-w-full zen-max-w-xl zen-flex-col zen-gap-3">
            <zen-file-upload multiple [showFileList]="false" (valueChange)="setFiles($event)" />
            <zen-upload-collection
              [items]="wired()"
              class="zen-w-full"
              emptyMessage="Nothing attached yet"
              (remove)="wired.update((p) => without(p, $event.id))"
              (rename)="patch(wired, $event.item.id, { name: $event.name })"
            />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Thumbnails</h2>
        <zen-code-example
          title="For a gallery, where the name is not what identifies the file"
          description="An item with a thumbnail shows it in place of the file icon. The image is decorative — alt is empty — because the file's name sits right beside it and alt text would be the same words read twice."
          [code]="code.thumbs"
        >
          <zen-upload-collection class="zen-w-full zen-max-w-xl" [items]="thumbs" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Empty</h2>
        <zen-code-example
          title="emptyMessage"
          description="An empty collection renders the message rather than an empty bordered box, which reads as a component that failed to load rather than a folder with nothing in it."
          [code]="code.empty"
        >
          <zen-upload-collection [items]="[]" emptyMessage="No attachments on this order" class="zen-w-full zen-max-w-xl" />
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class UploadCollectionDemo {
  protected readonly code = CODE;
  protected readonly done = DONE;
  protected readonly lifecycle = LIFECYCLE;
  protected readonly thumbs = THUMBS;
  /* Section 3's list, wired for real: no-op handlers would demonstrate the
     opposite of the point. Retry fakes the upload it would trigger. */
  protected readonly gated = signal<UploadItem[]>([DONE[0]!, LIFECYCLE[3]!]);
  /** A live list wired to FileUpload, so section 4 is the real pairing. */
  protected readonly wired = signal<UploadItem[]>([]);
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected without(items: UploadItem[], id: string): UploadItem[] {
    return items.filter((i) => i.id !== id);
  }

  protected patch(list: WritableSignal<UploadItem[]>, id: string, next: Partial<UploadItem>): void {
    list.update((prev) => prev.map((i) => (i.id === id ? { ...i, ...next } : i)));
  }

  protected retry(item: UploadItem): void {
    this.patch(this.gated, item.id, { status: "uploading", progress: undefined, error: undefined });
    this.timer = setTimeout(() => this.patch(this.gated, item.id, { status: "complete", uploadedAt: "just now" }), 1200);
  }

  protected setFiles(files: File[]): void {
    this.wired.set(
      files.map((f, i) => ({ id: `${i}-${f.name}`, name: f.name, size: f.size, type: f.type, status: "complete" as const, uploadedAt: "just now" })),
    );
  }
}
