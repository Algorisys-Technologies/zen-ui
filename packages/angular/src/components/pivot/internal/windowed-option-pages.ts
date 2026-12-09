import { signal } from "@angular/core";
import {
  PIVOT_FILTER_LEADING_OVERSCAN_SLACK,
  VIRTUAL_SCROLL_FETCH_DEBOUNCE_MS,
  alignWindowStart,
  pickNearestWindowStart,
  pivotFilterMissingWindowStarts,
  prunePivotFilterWindows,
  type PivotFilterOptionsWindow,
} from "@algorisys/zen-ui-core/virtual-window";

type LoadPage = (offset: number, limit: number, search: string) => Promise<{ values: string[]; hasMore: boolean; total: number }>;

/**
 * Fetches pages of filter options as the list scrolls, keeping only the pages
 * near the viewport — React's `useWindowedOptionPages`, as a plain class over
 * signals. The index arithmetic is core's (`virtual-window`, shared with every
 * binding); what is left is the state machine:
 *  - a fetch is debounced (scrolling reports a range per frame);
 *  - responses carry a sequence number, so an overtaken one is dropped rather
 *    than painted over fresher data;
 *  - the same page is never in flight twice.
 */
export class WindowedOptionPages {
  readonly loading = signal(false);
  readonly loadingWindow = signal(false);
  readonly optionsWindows = signal<PivotFilterOptionsWindow[]>([]);
  readonly totalCount = signal(0);
  readonly loadError = signal(false);

  private seq = 0;
  private readonly inFlight = new Set<number>();
  private range = { minIndex: 0, maxIndex: 0 };
  private debounce: ReturnType<typeof setTimeout> | null = null;
  private searchTimer: ReturnType<typeof setTimeout> | null = null;
  private active = false;
  private search = "";

  constructor(
    private readonly pageSize: number,
    /** Read at fetch time, so a debounced fetch never closes over a stale loader. */
    private readonly loadPage: () => LoadPage,
  ) {}

  /** The panel opened: start from page 0. */
  openPanelFetch(search = ""): void {
    this.active = true;
    this.search = search;
    this.clearTimers();
    this.reset();
    this.range = { minIndex: 0, maxIndex: this.pageSize - 1 };
    void this.fetchWindow(alignWindowStart(0, this.pageSize), true);
  }

  /** The panel closed: fetch nothing more, orphan anything in flight. */
  close(): void {
    this.active = false;
    this.clearTimers();
    this.seq += 1;
    this.inFlight.clear();
  }

  /** A new question needs new answers: everything loaded is about the previous search. */
  setSearch(search: string): void {
    if (search === this.search) return;
    this.search = search;
    if (!this.active) return;
    this.reset();
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => {
      this.range = { minIndex: 0, maxIndex: this.pageSize - 1 };
      void this.fetchWindow(0, true);
    }, VIRTUAL_SCROLL_FETCH_DEBOUNCE_MS);
  }

  /** The rows on screen changed. Slack, so a one-row scroll does not re-fetch the page you are on. */
  handleVisibleRange(minIndex: number, maxIndex: number): void {
    this.range = {
      minIndex: Math.max(0, minIndex - PIVOT_FILTER_LEADING_OVERSCAN_SLACK),
      maxIndex: maxIndex + PIVOT_FILTER_LEADING_OVERSCAN_SLACK,
    };
    if (this.debounce) clearTimeout(this.debounce);
    this.debounce = setTimeout(() => this.fetchMissing(), VIRTUAL_SCROLL_FETCH_DEBOUNCE_MS);
  }

  destroy(): void {
    this.close();
  }

  private clearTimers(): void {
    if (this.debounce) clearTimeout(this.debounce);
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.debounce = this.searchTimer = null;
  }

  private reset(): void {
    this.seq += 1;
    this.inFlight.clear();
    this.optionsWindows.set([]);
    this.totalCount.set(0);
    this.loadError.set(false);
  }

  private fetchMissing(): void {
    if (!this.active) return;
    const { minIndex, maxIndex } = this.range;
    const current = this.optionsWindows();
    const missing = pivotFilterMissingWindowStarts(current, minIndex, maxIndex, this.pageSize).filter(
      (s) => !this.inFlight.has(s),
    );
    if (!missing.length) return;
    // Nearest to what the user is looking at, not first in the array.
    const next = pickNearestWindowStart(missing, (minIndex + maxIndex) / 2, this.pageSize);
    if (next !== undefined) void this.fetchWindow(next, current.length === 0);
  }

  private async fetchWindow(start: number, isFirstPage: boolean): Promise<void> {
    if (this.inFlight.has(start)) return;
    this.inFlight.add(start);
    const mySeq = this.seq;
    if (isFirstPage) this.loading.set(true);
    else this.loadingWindow.set(true);
    try {
      const res = await this.loadPage()(start, this.pageSize, this.search);
      // Overtaken: the search changed, or the panel closed and reopened.
      if (mySeq !== this.seq) return;
      this.loadError.set(false);
      this.totalCount.set(res.total);
      const next = this.optionsWindows()
        .filter((w) => w.startIndex !== start)
        .concat({ startIndex: start, values: res.values })
        .sort((a, b) => a.startIndex - b.startIndex);
      // Windows are memory: a list scrolled end to end would otherwise hold every page.
      this.optionsWindows.set(prunePivotFilterWindows(next, this.range.minIndex, this.range.maxIndex, this.pageSize));
    } catch {
      if (mySeq !== this.seq) return;
      // Reported, not swallowed: a failed fetch is not "No matching values".
      this.loadError.set(true);
    } finally {
      this.inFlight.delete(start);
      if (mySeq === this.seq) {
        if (isFirstPage) this.loading.set(false);
        else this.loadingWindow.set(false);
      }
    }
  }
}
