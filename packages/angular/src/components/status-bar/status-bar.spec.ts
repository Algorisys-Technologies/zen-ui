import { Component, signal } from "@angular/core";
import { render, screen, within } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { StatusBar, type StatusBarItem } from "./status-bar";

const settle = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

const editor = (log: string[] = []): StatusBarItem[] => [
  { id: "branch", icon: "flag", label: "main", title: "Current branch", priority: 3 },
  { id: "sync", icon: "download", label: "Pull", onSelect: () => log.push("pull"), priority: 1 },
  { id: "problems", icon: "error", label: "2", title: "Problems", color: "error", onSelect: () => log.push("problems"), priority: 5 },
  { id: "cursor", label: "Ln 42, Col 7", align: "end", onSelect: () => log.push("cursor") },
  { id: "indent", label: "Spaces: 2", align: "end", separatorBefore: true },
  { id: "encoding", label: "UTF-8", align: "end" },
  { id: "lang", label: "TypeScript", align: "end", onSelect: () => log.push("lang"), priority: 2 },
  { id: "bell", icon: "bell", title: "Notifications", align: "end", onSelect: () => log.push("bell"), priority: 4 },
];

const shownIds = (bar: Element) =>
  Array.from(bar.querySelectorAll<HTMLElement>(":scope > [data-status-item]"))
    .filter((el) => getComputedStyle(el).display !== "none")
    .map((el) => el.dataset["statusItem"]);

describe("StatusBar", () => {
  it("is a named group; start items, then end items pushed over; buttons only for onSelect", async () => {
    await render(`<div style="width: 1100px"><zen-status-bar [items]="items" /></div>`, {
      imports: [StatusBar],
      componentProperties: { items: editor() },
    });
    await settle();
    const bar = screen.getByRole("group", { name: "Status bar" });
    expect(bar).toHaveClass("zen-flex", "zen-h-8", "zen-border-t");
    expect(shownIds(bar)).toEqual(["branch", "sync", "problems", "cursor", "indent", "encoding", "lang", "bell"]);
    // The first end item carries the auto margin; the rest sit to its right.
    const cursor = bar.querySelector('[data-status-item="cursor"]')!;
    expect(cursor).toHaveClass("zen-ms-auto");
    expect(bar.querySelectorAll(".zen-ms-auto")).toHaveLength(1);
    const bell = bar.querySelector('[data-status-item="bell"]')!;
    expect(bell.getBoundingClientRect().right).toBeCloseTo(1100 - 8, 0);
    // Text items are not buttons; onSelect items are, named by title + label.
    expect(within(bar).getAllByRole("button").map((b) => b.textContent!.trim().replace(/\s+/g, " "))).toEqual([
      "Pull",
      "Problems 2",
      "Ln 42, Col 7",
      "TypeScript",
      "",
    ]);
    expect(screen.getByRole("button", { name: "Problems 2" })).toHaveAttribute("title", "Problems");
    // An icon-only button is named by its title alone (no duplicate sr-only text).
    const bellBtn = screen.getByRole("button", { name: "Notifications" });
    expect(bellBtn).toHaveAttribute("aria-label", "Notifications");
    expect(bellBtn.querySelector(".zen-sr-only")).toBeNull();
    // Branch is text with a title: the title is in the text for a screen reader too.
    expect(screen.getByText("Current branch")).toHaveClass("zen-sr-only");
    // Colour chip and separator.
    expect(screen.getByRole("button", { name: "Problems 2" })).toHaveClass("zen-bg-zen-error-soft");
    const indent = bar.querySelector('[data-status-item="indent"]')!;
    expect(indent.firstElementChild).toHaveAttribute("aria-hidden", "true");
    expect(indent.firstElementChild).toHaveClass("zen-w-px");
  });

  it("onSelect runs on click; disabled items do not", async () => {
    const log: string[] = [];
    const items = editor(log);
    items[1] = { ...items[1]!, disabled: true };
    await render(`<zen-status-bar [items]="items" />`, { imports: [StatusBar], componentProperties: { items } });
    await settle();
    await realUser.click(screen.getByRole("button", { name: "Problems 2" }));
    expect(screen.getByRole("button", { name: "Pull" })).toBeDisabled();
    expect(log).toEqual(["problems"]);
  });

  it("gives way lowest priority first, later-in-list first among equals, and reports through (collapse)", async () => {
    const reports: string[][] = [];
    await render(`<div style="width: 1100px"><zen-status-bar [items]="items" (collapse)="report($event)" /></div>`, {
      imports: [StatusBar],
      componentProperties: { items: editor(), report: (ids: string[]) => reports.push(ids) },
    });
    await settle();
    const bar = screen.getByRole("group");
    expect(reports).toEqual([]);
    const box = bar.parentElement as HTMLElement;
    box.style.width = "330px";
    await settle();
    await settle();
    // Priority 0 first, latest in the list first: encoding, indent, cursor.
    const gone = reports.at(-1)!;
    expect(gone.slice(0, 3)).toEqual(["encoding", "indent", "cursor"]);
    expect(shownIds(bar)).toEqual(
      ["branch", "sync", "problems", "cursor", "indent", "encoding", "lang", "bell"].filter((id) => !gone.includes(id)),
    );
    // What is left fits, without squashing: every shown item keeps its width.
    const shown = Array.from(bar.querySelectorAll<HTMLElement>(":scope > [data-status-item]")).filter(
      (el) => getComputedStyle(el).display !== "none",
    );
    expect(shown.at(-1)!.getBoundingClientRect().right).toBeLessThanOrEqual(bar.getBoundingClientRect().right - 8 + 0.5);
    // A collapsed item is out of the accessibility tree.
    expect(bar.querySelector('[data-status-item="encoding"]')).toHaveAttribute("data-collapsed");
    expect(screen.queryByText("UTF-8")).not.toBeVisible();
    // Narrower still: the highest priority (problems, 5) is the last one standing.
    box.style.width = "56px";
    await settle();
    await settle();
    expect(shownIds(bar)).toEqual(["problems"]);
    // And back: everything returns.
    box.style.width = "1100px";
    await settle();
    await settle();
    expect(shownIds(bar)).toHaveLength(8);
    expect(reports.at(-1)).toEqual([]);
  });

  it("variants, sizes, label and class", async () => {
    await render(
      `<zen-status-bar [items]="items" variant="accent" size="sm" label="Editor status" class="zen-rounded-zen-md" />`,
      { imports: [StatusBar], componentProperties: { items: editor() } },
    );
    const bar = screen.getByRole("group", { name: "Editor status" });
    expect(bar).toHaveClass("zen-bg-zen-primary", "zen-h-6", "zen-text-xs", "zen-rounded-zen-md");
    expect(bar.querySelector("svg")).toHaveAttribute("width", "12");
  });

  it("hidden items are not rendered; a template label renders in place; announce makes a live region that updates in place", async () => {
    @Component({
      imports: [StatusBar],
      template: `
        <ng-template #clock><b data-testid="clock">{{ time() }}</b></ng-template>
        <zen-status-bar [items]="[
          { id: 'save', label: saved() ? 'All changes saved' : 'Saving…', announce: true },
          { id: 'secret', label: 'x', hidden: true },
          { id: 'clock', label: clock, align: 'end' },
        ]" />
      `,
    })
    class Host {
      readonly saved = signal(true);
      readonly time = signal("10:00");
    }
    const { fixture } = await render(Host);
    await settle();
    expect(document.querySelector('[data-status-item="secret"]')).toBeNull();
    expect(screen.getByTestId("clock")).toHaveTextContent("10:00");
    const live = screen.getByRole("status");
    expect(live).toHaveTextContent("All changes saved");
    fixture.componentInstance.saved.set(false);
    fixture.componentInstance.time.set("10:01");
    fixture.detectChanges();
    await settle();
    // The same element changed: a screen reader hears it.
    expect(screen.getByRole("status")).toBe(live);
    expect(live).toHaveTextContent("Saving…");
    expect(screen.getByTestId("clock")).toHaveTextContent("10:01");
    // Text items without announce are not live.
    expect(screen.getAllByRole("status")).toHaveLength(1);
  });
});
