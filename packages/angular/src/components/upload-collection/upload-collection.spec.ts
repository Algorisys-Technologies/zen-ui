import { render, screen, within } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { UploadCollection, type UploadItem } from "./upload-collection";

const DONE: UploadItem[] = [
  { id: "1", name: "signed-contract.pdf", size: 248_320, uploadedAt: "21 Jul, 09:14", uploadedBy: "R. Iyer", url: "#c" },
  { id: "2", name: "invoice.xlsx", size: 41_984 },
];
const LIFECYCLE: UploadItem[] = [
  { id: "a", name: "drone.mp4", size: 412_284_416, status: "uploading", progress: 63 },
  { id: "b", name: "scan.tiff", size: 9_437_184, status: "uploading" },
  { id: "c", name: "queued.docx", size: 88_064, status: "pending" },
  { id: "d", name: "manifest.csv", size: 12_288, status: "error", error: "column missing" },
];

describe("UploadCollection", () => {
  it("renders an unordered list; url makes a link; the meta line joins what is present", async () => {
    await render(`<zen-upload-collection [items]="items" />`, { imports: [UploadCollection], componentProperties: { items: DONE } });
    expect(screen.getByRole("list").tagName).toBe("UL");
    const rows = screen.getAllByRole("listitem");
    expect(rows).toHaveLength(2);
    expect(within(rows[0]).getByRole("link", { name: "signed-contract.pdf" })).toHaveAttribute("href", "#c");
    expect(rows[0]).toHaveTextContent("242.5 KB · 21 Jul, 09:14 · R. Iyer");
    expect(within(rows[1]).queryByRole("link")).toBeNull();
    expect(rows[1]).toHaveTextContent("41.0 KB");
  });

  it("status: a bar only with a number; words otherwise; errors in red with their message", async () => {
    await render(`<zen-upload-collection [items]="items" />`, { imports: [UploadCollection], componentProperties: { items: LIFECYCLE } });
    const bars = screen.getAllByRole("progressbar");
    expect(bars).toHaveLength(1);
    expect(bars[0]).toHaveAttribute("aria-valuenow", "63");
    expect(bars[0]).toHaveAccessibleName("Uploading drone.mp4");
    const rows = screen.getAllByRole("listitem");
    expect(rows[1]).toHaveTextContent("Uploading… · 9.0 MB");
    expect(rows[2]).toHaveTextContent("Queued · 86.0 KB");
    expect(rows[3]).toHaveClass("zen-border-zen-error");
    expect(within(rows[3]).getByText("column missing")).toHaveClass("zen-text-zen-error");
  });

  it("actions are presence-gated: no listener, no button", async () => {
    await render(`<zen-upload-collection [items]="items" />`, { imports: [UploadCollection], componentProperties: { items: LIFECYCLE } });
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });

  it("remove and retry hand the item back; retry only on failed rows; rename hidden while busy", async () => {
    const remove = vi.fn();
    const retry = vi.fn();
    await render(`<zen-upload-collection [items]="items" (remove)="remove($event)" (retry)="retry($event)" (rename)="noop()" />`, {
      imports: [UploadCollection],
      componentProperties: { items: LIFECYCLE, remove, retry, noop: () => {} },
    });
    expect(screen.getAllByRole("button", { name: "Retry" })).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: /^Rename/ })).toHaveLength(1); // only the error row is not busy
    await realUser.click(screen.getByRole("button", { name: "Retry" }));
    expect(retry).toHaveBeenCalledWith(LIFECYCLE[3]);
    await realUser.click(screen.getByRole("button", { name: "Remove scan.tiff" }));
    expect(remove).toHaveBeenCalledWith(LIFECYCLE[1]);
  });

  it("rename: Enter commits the trimmed name; Escape cancels without saving; blur commits", async () => {
    const rename = vi.fn();
    await render(`<zen-upload-collection [items]="items" (rename)="rename($event)" />`, {
      imports: [UploadCollection],
      componentProperties: { items: DONE, rename },
    });
    await realUser.click(screen.getByRole("button", { name: "Rename invoice.xlsx" }));
    const box = (await screen.findByRole("textbox", { name: "Rename invoice.xlsx" })) as HTMLInputElement;
    await vi.waitFor(() => expect(box).toHaveFocus());
    // Selected on open, so typing replaces the name.
    expect([box.selectionStart, box.selectionEnd]).toEqual([0, "invoice.xlsx".length]);
    await realUser.keyboard("  inv-2.xlsx  {Enter}");
    expect(rename).toHaveBeenCalledTimes(1);
    expect(rename.mock.calls[0][0]).toEqual({ item: DONE[1], name: "inv-2.xlsx" });
    expect(screen.queryByRole("textbox")).toBeNull();

    await realUser.click(screen.getByRole("button", { name: "Rename invoice.xlsx" }));
    await screen.findByRole("textbox");
    await realUser.keyboard("discard me{Escape}");
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(rename).toHaveBeenCalledTimes(1);

    // A cancel must not swallow the next real commit.
    await realUser.click(screen.getByRole("button", { name: "Rename signed-contract.pdf" }));
    await screen.findByRole("textbox");
    await realUser.keyboard("by-blur.pdf");
    await realUser.click(document.body);
    expect(rename).toHaveBeenCalledTimes(2);
    expect(rename.mock.calls[1][0].name).toBe("by-blur.pdf");
  });

  it("an unchanged or blank name emits nothing", async () => {
    const rename = vi.fn();
    await render(`<zen-upload-collection [items]="items" (rename)="rename($event)" />`, {
      imports: [UploadCollection],
      componentProperties: { items: DONE, rename },
    });
    await realUser.click(screen.getByRole("button", { name: "Rename invoice.xlsx" }));
    await screen.findByRole("textbox");
    await realUser.keyboard("{Enter}");
    await realUser.click(screen.getByRole("button", { name: "Rename invoice.xlsx" }));
    await screen.findByRole("textbox");
    await realUser.keyboard("{Backspace}   {Enter}");
    expect(rename).not.toHaveBeenCalled();
  });

  it("disabled blocks every action without hiding the list", async () => {
    await render(`<zen-upload-collection disabled [items]="items" (remove)="noop()" (retry)="noop()" />`, {
      imports: [UploadCollection],
      componentProperties: { items: LIFECYCLE, noop: () => {} },
    });
    const buttons = screen.getAllByRole("button");
    expect(buttons.length).toBe(5);
    for (const b of buttons) expect(b).toBeDisabled();
  });

  it("a thumbnail replaces the icon, with empty alt", async () => {
    const { container } = await render(`<zen-upload-collection [items]="items" />`, {
      imports: [UploadCollection],
      componentProperties: { items: [{ id: "t", name: "hero.jpg", thumbnail: "data:image/gif;base64,R0lGODlhAQABAAAAACw=" }] },
    });
    const img = container.querySelector("img")!;
    expect(img).toHaveAttribute("alt", "");
    expect(img).toHaveClass("zen-h-9", "zen-w-9");
    expect(container.querySelector("svg[zenIcon]")).toBeNull();
  });

  it("empty: the message (default or given) in a paragraph that takes class", async () => {
    const { container } = await render(`<zen-upload-collection [items]="[]" class="zen-max-w-xl" />`, {
      imports: [UploadCollection],
    });
    const p = container.querySelector("p")!;
    expect(p).toHaveTextContent("No files yet");
    expect(p).toHaveClass("zen-py-6", "zen-max-w-xl");
    expect(container.querySelector("zen-upload-collection")).not.toHaveAttribute("class");
  });

  it("empty: emptyMessage replaces the default", async () => {
    const { container: c2 } = await render(`<zen-upload-collection [items]="[]" emptyMessage="No attachments" />`, {
      imports: [UploadCollection],
    });
    expect(c2.querySelector("p")).toHaveTextContent("No attachments");
  });
});
