import { Component, type TemplateRef, viewChild } from "@angular/core";
import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { Timeline, type TimelineItem } from "./timeline";

const imports = [Timeline];
const ITEMS: TimelineItem[] = [
  { id: "1", group: "Today", state: "success", icon: "check-circle", title: "Delivered", timestamp: "09:14", dateTime: "2026-07-21T09:14", description: "Signed for." },
  { id: "2", group: "Today", state: "info", title: "Out for delivery", timestamp: "06:02" },
  { id: "3", group: "Yesterday", state: "warning", title: "Held at customs" },
];

describe("Timeline", () => {
  it("an ordered list with one item per event; group headings are NOT list items", async () => {
    await render(`<zen-timeline [items]="items" />`, { imports, componentProperties: { items: ITEMS } });
    const list = screen.getByRole("list");
    expect(list.tagName).toBe("OL");
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    const headings = [...list.querySelectorAll(":scope > p")].map((p) => p.textContent);
    expect(headings).toEqual(["Today", "Yesterday"]);
  });

  it("time is a <time datetime>, the description a line under the title", async () => {
    await render(`<zen-timeline [items]="items" />`, { imports, componentProperties: { items: ITEMS } });
    const t = screen.getByText("09:14");
    expect(t.tagName).toBe("TIME");
    expect(t).toHaveAttribute("datetime", "2026-07-21T09:14");
    expect(screen.getByText("06:02")).not.toHaveAttribute("datetime");
    expect(screen.getByText("Signed for.")).toHaveClass("zen-text-sm", "zen-text-zen-muted-fg");
  });

  it("markers: a dot in the state's colour, or the icon in its place; both aria-hidden", async () => {
    await render(`<zen-timeline [items]="items" />`, { imports, componentProperties: { items: ITEMS } });
    const [first, second, third] = screen.getAllByRole("listitem");
    const firstMarker = first.querySelector(":scope > span.zen-absolute.zen-start-0")!;
    expect(firstMarker).toHaveClass("zen-text-zen-success");
    expect(firstMarker.querySelector("svg")).not.toBeNull();
    expect(second.querySelector(".zen-bg-zen-info")).toHaveAttribute("aria-hidden", "true");
    expect(third.querySelector(".zen-bg-zen-warning")).not.toBeNull();
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("the rail runs between events and stops at the last", async () => {
    await render(`<zen-timeline [items]="items" />`, { imports, componentProperties: { items: ITEMS } });
    const rails = screen.getAllByRole("listitem").map((li) => li.querySelectorAll(".zen-bg-zen-border").length);
    expect(rails).toEqual([1, 1, 0]);
  });

  it("compact drops the description and tightens the spacing", async () => {
    await render(`<zen-timeline [items]="items" density="compact" />`, { imports, componentProperties: { items: ITEMS } });
    expect(screen.queryByText("Signed for.")).toBeNull();
    expect(screen.getAllByRole("listitem")[0]).toHaveClass("zen-pb-3");
  });

  it("empty: the message, not a bare rail; the default is localised", async () => {
    await render(`<zen-timeline [items]="[]" /><zen-timeline [items]="[]" emptyMessage="No activity yet" />`, { imports });
    expect(screen.queryByRole("list")).toBeNull();
    expect(screen.getByText("Nothing yet")).toBeInTheDocument();
    expect(screen.getByText("No activity yet")).toBeInTheDocument();
  });

  it("class goes on the <ol>", async () => {
    await render(`<zen-timeline class="zen-max-w-xs" [items]="items" />`, { imports, componentProperties: { items: ITEMS } });
    expect(screen.getByRole("list")).toHaveClass("zen-max-w-xs", "zen-list-none");
  });

  describe("children", () => {
    @Component({
      selector: "zen-test-timeline-host",
      imports: [Timeline],
      template: `<zen-timeline [items]="items" /><ng-template #body><span>BODY</span></ng-template>`,
    })
    class Host {
      readonly body = viewChild<TemplateRef<unknown>>("body");
      collapsible = false;
      onOpenChange = vi.fn();
      get items(): TimelineItem[] {
        return [
          { id: "x", title: "Deployed", children: this.body(), collapsible: this.collapsible, onOpenChange: this.onOpenChange },
        ];
      }
    }

    it("renders an item's template under it", async () => {
      await render(Host);
      expect(screen.getByText("BODY")).toBeVisible();
      expect(document.querySelector("details")).toBeNull();
    });

    it("collapsible: behind a native <details> named Details, closed; the chevron turns; onOpenChange reports", async () => {
      const { fixture } = await render(Host, { componentProperties: { collapsible: true } });
      const summary = screen.getByText("Details");
      expect(summary.tagName).toBe("SUMMARY");
      expect(screen.getByText("BODY")).not.toBeVisible();
      const chevron = summary.querySelector("svg")!;
      expect(chevron).toHaveClass("-zen-rotate-90");
      await realUser.click(summary);
      await vi.waitFor(() => expect(screen.getByText("BODY")).toBeVisible());
      expect(fixture.componentInstance.onOpenChange).toHaveBeenCalledWith(true);
      await vi.waitFor(() => expect(chevron).not.toHaveClass("-zen-rotate-90"));
    });
  });
});
