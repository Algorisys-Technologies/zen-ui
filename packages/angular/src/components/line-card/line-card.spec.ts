import { render, screen } from "@testing-library/angular";
import { LineCard } from "./line-card";

const imports = [LineCard];
const NOW = Date.UTC(2026, 10, 13, 5, 0);

const footer = (host: Element) => host.querySelector(":scope > p")!;

describe("LineCard", () => {
  it("an article: the name as a heading, a small state pill, the order's progress", async () => {
    const { container } = await render(
      `<zen-line-card name="Line A" [now]="now" timeZone="Asia/Kolkata" state="running" [since]="now - 50 * 60000" [perHour]="278" [oee]="0.72"
         [order]="{ code: 'WO-10042', product: 'Bracket', target: 500, good: 361, scrap: 19 }" />`,
      { imports, componentProperties: { now: NOW } },
    );
    const card = screen.getByRole("article");
    expect(card).toHaveAttribute("data-state", "running");
    expect(card).not.toHaveAttribute("name");
    expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent("Line A");
    expect(container.querySelector("zen-state-pill")).toHaveClass("zen-text-xs");
    expect(screen.getByText("OEE 72%")).toBeInTheDocument();
    const bar = screen.getByRole("progressbar", { name: "WO-10042 · Bracket" });
    expect(bar).toHaveClass("zen-h-1.5");
    // 139 to go (scrap does not count) at 278/h is 30 minutes: 10:30 + 30 in Pune, same day, no weekday.
    expect(footer(card).textContent).toMatch(/^Done by 11:00/);
    expect(footer(card)).toHaveClass("zen-text-zen-muted-fg");
  });

  it("not running: what it is doing, for how long and why — never an ETA", async () => {
    await render(
      `<zen-line-card name="Line B" [now]="now" state="fault" [since]="now - 23 * 60000" cause="Hydraulic pressure low" [perHour]="240"
         [order]="{ code: 'WO-10051', target: 800, good: 412, scrap: 6 }" />`,
      { imports, componentProperties: { now: NOW } },
    );
    const p = footer(screen.getByRole("article"));
    expect(p).toHaveTextContent("Fault for 23m: Hydraulic pressure low");
    expect(p).toHaveClass("zen-font-medium", "zen-text-zen-foreground");
  });

  it("done, no rate, no order, and silence", async () => {
    await render(
      `<zen-line-card name="E" [now]="now" state="idle" [order]="{ code: 'X', target: 500, good: 500, scrap: 7 }" />
       <zen-line-card name="D" [now]="now" state="running" [order]="{ code: 'Y', target: 300, good: 4 }" />
       <zen-line-card name="R" [now]="now" state="running" />
       <zen-line-card name="F" [now]="now" state="unknown" [since]="now - 312000" />`,
      { imports, componentProperties: { now: NOW } },
    );
    const texts = screen.getAllByRole("article").map((a) => footer(a).textContent);
    expect(texts).toEqual(["Order complete", "Running — no rate yet", "No order on the line", "No data for 5m 12s"]);
  });

  it("href makes the name a link stretched over the card", async () => {
    await render(`<zen-line-card name="Line A" href="#line-a" [now]="now" state="running" />`, {
      imports,
      componentProperties: { now: NOW },
    });
    const link = screen.getByRole("link", { name: "Line A" });
    expect(link).toHaveAttribute("href", "#line-a");
    const card = screen.getByRole("article");
    const after = getComputedStyle(link, "::after");
    expect(after.position).toBe("absolute");
    expect(card).toHaveClass("zen-relative", "hover:zen-bg-zen-muted");
    const c = card.getBoundingClientRect();
    expect(parseFloat(after.width)).toBeCloseTo(c.width - 2, 0);
  });

  it("an ETA on another day names the weekday", async () => {
    await render(
      `<zen-line-card name="Slow" [now]="now" timeZone="Asia/Kolkata" state="running" [perHour]="10" [order]="{ code: 'Z', target: 500, good: 100 }" />`,
      { imports, componentProperties: { now: NOW } },
    );
    expect(footer(screen.getByRole("article")).textContent).toMatch(/^Done by [A-Z][a-z]{2}/);
  });
});
