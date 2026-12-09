import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { Pagination, usePaginationRange } from "./pagination";

const imports = [Pagination];
/** What the strip shows, in order: page numbers, "…" for an ellipsis, ‹ › for prev/next. */
const strip = (nav: HTMLElement) => [...nav.children].map((c) => c.textContent!.trim());

describe("usePaginationRange", () => {
  it("shows every page when there are few enough", () => {
    expect(usePaginationRange({ page: 1, pageCount: 7 })).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });
  it("ellipsis at the end near the start, at the start near the end, both in the middle", () => {
    expect(usePaginationRange({ page: 1, pageCount: 10 })).toEqual([1, 2, 3, 4, 5, "dots", 10]);
    expect(usePaginationRange({ page: 10, pageCount: 10 })).toEqual([1, "dots", 6, 7, 8, 9, 10]);
    expect(usePaginationRange({ page: 6, pageCount: 50 })).toEqual([1, "dots", 5, 6, 7, "dots", 50]);
  });
  it("siblingCount and boundaryCount widen the window", () => {
    expect(usePaginationRange({ page: 6, pageCount: 50, siblingCount: 2, boundaryCount: 2 })).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, "dots", 49, 50,
    ]);
  });
});

describe("Pagination", () => {
  it("is a nav landmark named 'pagination', the current page aria-current=page", async () => {
    await render(`<nav zenPagination [page]="3" [pageCount]="10"></nav>`, { imports });
    const nav = screen.getByRole("navigation", { name: "pagination" });
    expect(strip(nav)).toEqual(["‹", "1", "2", "3", "4", "5", "…", "10", "›"]);
    expect(screen.getByRole("button", { name: "3" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("button", { name: "2" })).not.toHaveAttribute("aria-current");
    // The ellipsis is decoration.
    expect(nav.querySelector("span")).toHaveAttribute("aria-hidden", "true");
    for (const b of screen.getAllByRole("button")) expect(b).toHaveAttribute("type", "button");
  });

  it("prev is disabled on page 1, next on the last page; both are named", async () => {
    const { rerender } = await render(`<nav zenPagination [page]="page" [pageCount]="5"></nav>`, {
      imports,
      componentProperties: { page: 1 },
    });
    expect(screen.getByRole("button", { name: "Go to previous page" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Go to next page" })).toBeEnabled();
    await rerender({ componentProperties: { page: 5 } });
    expect(screen.getByRole("button", { name: "Go to previous page" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Go to next page" })).toBeDisabled();
  });

  it("[(page)]: a number, next and prev move the page and emit it once each", async () => {
    const changed = vi.fn();
    await render(`<nav zenPagination [(page)]="page" [pageCount]="50" (pageChange)="changed($event)"></nav>`, {
      imports,
      componentProperties: { page: 6, changed },
    });
    await realUser.click(screen.getByRole("button", { name: "7" }));
    expect(changed).toHaveBeenLastCalledWith(7);
    expect(screen.getByRole("button", { name: "7" })).toHaveAttribute("aria-current", "page");
    await realUser.click(screen.getByRole("button", { name: "Go to next page" }));
    expect(changed).toHaveBeenLastCalledWith(8);
    await realUser.click(screen.getByRole("button", { name: "Go to previous page" }));
    expect(changed).toHaveBeenLastCalledWith(7);
    expect(changed).toHaveBeenCalledTimes(3);
  });

  it("clicking the current page emits nothing", async () => {
    const changed = vi.fn();
    await render(`<nav zenPagination [page]="4" [pageCount]="8" (pageChange)="changed($event)"></nav>`, {
      imports,
      componentProperties: { changed },
    });
    await realUser.click(screen.getByRole("button", { name: "4" }));
    expect(changed).not.toHaveBeenCalled();
  });

  it("hidePrevNext drops the arrows", async () => {
    await render(`<nav zenPagination [page]="1" [pageCount]="8" hidePrevNext></nav>`, { imports });
    expect(screen.queryByRole("button", { name: "Go to previous page" })).toBeNull();
    // 8 pages is one more than the 7 a window of 1 + 1 shows in full, so it truncates (as React).
    expect(screen.getAllByRole("button").map((b) => b.textContent!.trim())).toEqual(["1", "2", "3", "4", "5", "8"]);
  });

  it("one page or fewer: nothing rendered and no landmark (React renders null)", async () => {
    const { container } = await render(`<nav zenPagination [page]="1" [pageCount]="1"></nav>`, { imports });
    const nav = container.querySelector("nav")!;
    expect(nav).toHaveAttribute("hidden");
    expect(nav.children).toHaveLength(0);
    expect(screen.queryByRole("navigation")).toBeNull();
  });

  it("a caller's aria-label and class win, merged through cn()", async () => {
    await render(`<nav zenPagination aria-label="Results pages" class="zen-gap-3" [page]="1" [pageCount]="3"></nav>`, {
      imports,
    });
    const nav = screen.getByRole("navigation", { name: "Results pages" });
    expect(nav).toHaveClass("zen-flex", "zen-gap-3");
    expect(nav).not.toHaveClass("zen-gap-1");
  });
});
