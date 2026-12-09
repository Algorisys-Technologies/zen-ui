import { Component, signal } from "@angular/core";
import { render } from "@testing-library/angular";
import { VirtualizedItems } from "./virtualized-items";

const ITEMS = Array.from({ length: 5000 }, (_, i) => ({ value: `opt-${i}`, label: `Option ${i + 1}` }));
const settle = (ms = 50) => new Promise((r) => setTimeout(r, ms));
const viewport = () => document.querySelector<HTMLElement>("zen-virtualized-items")!;
const mounted = () => [...viewport().firstElementChild!.children] as HTMLElement[];

async function scrollTo(top: number) {
  viewport().scrollTop = top;
  viewport().dispatchEvent(new Event("scroll"));
  await settle();
}

describe("VirtualizedItems", () => {
  it("mounts only the visible window plus overscan, in a spacer as tall as the list (React's numbers)", async () => {
    await render(
      `<zen-virtualized-items [items]="items" [estimateSize]="36" [maxHeight]="300" class="extra-cls">
        <ng-template let-item let-index="index"><div class="row">{{ index }}:{{ item.label }}</div></ng-template>
      </zen-virtualized-items>`,
      { componentProperties: { items: ITEMS }, imports: [VirtualizedItems] },
    );
    await settle();
    const vp = viewport();
    expect(vp.className).toContain("zen-overflow-y-auto");
    expect(vp.className).toContain("extra-cls");
    expect(vp.style.maxHeight).toBe("300px");
    expect(vp.getBoundingClientRect().height).toBe(300);
    expect((vp.firstElementChild as HTMLElement).style.height).toBe("180000px");
    // 300px / 36px = rows 0–8 visible, + 6 overscan below.
    expect(mounted()).toHaveLength(15);
    expect(mounted()[0].textContent!.trim()).toBe("0:Option 1");
    expect(mounted()[0].style.transform).toBe("translateY(0px)");
    expect(mounted()[0].style.height).toBe("36px");
    await scrollTo(36 * 1000);
    expect(mounted()).toHaveLength(21);
    expect(mounted()[0].textContent!.trim()).toBe("994:Option 995");
    expect(mounted()[0].style.transform).toBe("translateY(35784px)");
    expect(mounted().at(-1)!.textContent!.trim()).toBe("1014:Option 1015");
  });

  it("defaults: 280px max height, 36px rows, 6 overscan; a short list is only as tall as its rows", async () => {
    await render(
      `<zen-virtualized-items [items]="items"><ng-template let-item>{{ item.label }}</ng-template></zen-virtualized-items>`,
      { componentProperties: { items: ITEMS.slice(0, 3) }, imports: [VirtualizedItems] },
    );
    await settle();
    expect(viewport().style.maxHeight).toBe("280px");
    expect(viewport().getBoundingClientRect().height).toBe(108);
    expect(mounted()).toHaveLength(3);
  });

  it("a function estimateSize places variable rows", async () => {
    await render(
      `<zen-virtualized-items [items]="items" [estimateSize]="size" [overscan]="0" [maxHeight]="100"><ng-template let-item>{{ item.label }}</ng-template></zen-virtualized-items>`,
      { componentProperties: { items: ITEMS.slice(0, 100), size: (i: number) => (i % 2 ? 20 : 40) }, imports: [VirtualizedItems] },
    );
    await settle();
    expect((viewport().firstElementChild as HTMLElement).style.height).toBe(`${50 * 60}px`);
    expect(mounted().map((r) => r.style.transform)).toEqual(["translateY(0px)", "translateY(40px)", "translateY(60px)"]);
    await scrollTo(130); // inside row 4 (starts at 120)
    expect(mounted()[0].textContent!.trim()).toBe("Option 5");
  });

  it("getKey keys the rows; filtering the items re-windows", async () => {
    @Component({
      imports: [VirtualizedItems],
      template: `<zen-virtualized-items [items]="items()" [getKey]="key"><ng-template let-item>{{ item.label }}</ng-template></zen-virtualized-items>`,
    })
    class Host {
      items = signal(ITEMS);
      key = (o: { value: string }) => o.value;
    }
    const { fixture } = await render(Host);
    await settle();
    fixture.componentInstance.items.set(ITEMS.filter((o) => o.label.includes("99")));
    fixture.detectChanges();
    await settle();
    expect(mounted()[0].textContent!.trim()).toBe("Option 99");
  });

  it("sparse mode: skeletons for unloaded rows, visibleRange on change, rows fill when a signal getItem changes", async () => {
    @Component({
      imports: [VirtualizedItems],
      template: `
        <zen-virtualized-items [totalCount]="40000" [maxHeight]="300" [getItem]="getItem" (visibleRange)="ranges.push($event)">
          <ng-template let-item>@if (item) { {{ item }} } @else { <span class="skeleton"></span> }</ng-template>
        </zen-virtualized-items>`,
    })
    class Host {
      loaded = signal(new Map<number, string>());
      ranges: Array<{ minIndex: number; maxIndex: number }> = [];
      getItem = (i: number) => this.loaded().get(i);
    }
    const { fixture } = await render(Host);
    await settle();
    const host = fixture.componentInstance;
    expect(host.ranges).toEqual([{ minIndex: 0, maxIndex: 14 }]);
    expect(mounted().every((r) => r.querySelector(".skeleton"))).toBe(true);
    await scrollTo(36 * 20000);
    expect(host.ranges.at(-1)).toEqual({ minIndex: 19994, maxIndex: 20014 });
    const count = host.ranges.length;
    await scrollTo(36 * 20000 + 5); // same window: nothing reported
    expect(host.ranges.length).toBe(count);
    const next = new Map<number, string>();
    for (let i = 19994; i <= 20014; i++) next.set(i, `Record #${i + 1}`);
    host.loaded.set(next);
    await settle();
    expect(mounted()[0].textContent!.trim()).toBe("Record #19995");
  });
});
