import { render, screen } from "@testing-library/angular";
import { TestCountdownBar, TimerBadge } from "./countdown";

const inSeconds = (n: number) => Date.now() + n * 1000;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("TimerBadge", () => {
  it("is a role=timer span with the time, its level and a spoken label", async () => {
    await render(`<zen-timer-badge [deadline]="d" label="Time left" class="extra" />`, {
      imports: [TimerBadge],
      componentProperties: { d: inSeconds(3600) },
    });
    const t = screen.getByRole("timer");
    expect(t.tagName).toBe("ZEN-TIMER-BADGE");
    expect(t).toHaveAttribute("aria-live", "off");
    expect(t).toHaveAttribute("data-level", "normal");
    expect(t).toHaveAccessibleName("Time left: 1:00:00 remaining");
    expect(t).toHaveClass("zen-inline-flex", "zen-rounded-zen-full", "zen-px-3", "zen-bg-zen-muted", "zen-text-sm", "extra");
    expect(t.textContent).toContain("1:00:00");
    expect(t.querySelector("span.zen-font-normal")).toHaveTextContent("Time left");
  });

  it("levels: warning, critical (pulses, says so in words), expired", async () => {
    await render(
      `<zen-timer-badge [deadline]="w" /><zen-timer-badge [deadline]="c" /><zen-timer-badge [deadline]="g" />`,
      { imports: [TimerBadge], componentProperties: { w: inSeconds(295), c: inSeconds(45), g: inSeconds(-5) } },
    );
    const [w, c, g] = screen.getAllByRole("timer");
    expect(w).toHaveAttribute("data-level", "warning");
    expect(w).toHaveClass("zen-bg-zen-warning-soft");
    expect(c).toHaveAttribute("data-level", "critical");
    expect(c).toHaveClass("zen-bg-zen-error-soft", "zen-animate-pulse", "motion-reduce:zen-animate-none");
    expect(c.querySelector(".zen-sr-only")).toHaveTextContent("Less than a minute remaining");
    expect(g).toHaveAttribute("data-level", "expired");
    expect(g.textContent).toContain("00:00");
    expect(g.querySelector(".zen-sr-only")).toHaveTextContent("Time is up");
    // No label: the bare phrase.
    expect(g).toHaveAccessibleName("00:00 remaining");
  });

  it('variant="bare" is coloured text only; size="sm" is smaller', async () => {
    await render(`<zen-timer-badge variant="bare" size="sm" [deadline]="d" />`, {
      imports: [TimerBadge],
      componentProperties: { d: inSeconds(45) },
    });
    const t = screen.getByRole("timer");
    expect(t).toHaveClass("zen-text-zen-error", "zen-text-xs");
    expect(t).not.toHaveClass("zen-rounded-zen-full");
    expect(t.querySelector(".zen-font-semibold")).toHaveClass("zen-text-sm");
  });

  it("re-reads the clock every second, and fires expire once and each threshold crossed", async () => {
    const events: string[] = [];
    await render(
      `<zen-timer-badge [deadline]="d" [thresholds]="[2]" (threshold)="log('t' + $event)" (expire)="log('expired')" />`,
      { imports: [TimerBadge], componentProperties: { d: inSeconds(2.5), log: (e: string) => events.push(e) } },
    );
    const t = screen.getByRole("timer");
    expect(t.textContent).toContain("00:03");
    await wait(3300);
    expect(t.textContent).toContain("00:00");
    expect(t).toHaveAttribute("data-level", "expired");
    expect(events).toEqual(["t2", "expired"]);
    await wait(1100);
    expect(events).toEqual(["t2", "expired"]);
  });

  it("a new deadline is a new countdown, which may expire again", async () => {
    const events: string[] = [];
    const { fixture } = await render(`<zen-timer-badge [deadline]="d" (expire)="log('x')" />`, {
      imports: [TimerBadge],
      componentProperties: { d: inSeconds(-1), log: (e: string) => events.push(e) },
    });
    await wait(50);
    expect(events).toEqual(["x"]);
    fixture.componentInstance.d = inSeconds(3600);
    fixture.detectChanges();
    await wait(50);
    expect(screen.getByRole("timer")).toHaveAttribute("data-level", "normal");
    fixture.componentInstance.d = inSeconds(-1);
    fixture.detectChanges();
    await wait(50);
    expect(events).toEqual(["x", "x"]);
  });

  it("paused stops the clock", async () => {
    await render(`<zen-timer-badge [deadline]="d" paused />`, {
      imports: [TimerBadge],
      componentProperties: { d: inSeconds(10) },
    });
    const before = screen.getByRole("timer").textContent;
    await wait(2100);
    expect(screen.getByRole("timer").textContent).toBe(before);
  });
});

describe("TestCountdownBar", () => {
  it("is a sticky header with title, children, a labelled timer and actions", async () => {
    await render(
      `<header zenTestCountdownBar [deadline]="d" title="Kata 3" class="extra">
         <span data-testid="kid">Question 4 of 10</span>
         <button actions type="button">Submit</button>
       </header>`,
      { imports: [TestCountdownBar], componentProperties: { d: inSeconds(295) } },
    );
    const bar = screen.getByRole("banner");
    expect(bar).toHaveAttribute("data-level", "warning");
    expect(bar).not.toHaveAttribute("title");
    expect(bar).toHaveClass("zen-flex", "zen-border-b", "zen-border-zen-border", "zen-sticky", "zen-top-0", "zen-z-30", "extra");
    expect(bar.children[0]).toHaveTextContent("Kata 3");
    expect(bar.children[0]).toHaveClass("zen-truncate", "zen-font-medium");
    expect(screen.getByTestId("kid").parentElement).toHaveClass("zen-flex", "zen-min-w-0", "zen-gap-3");
    const timer = screen.getByRole("timer");
    expect(timer).toHaveAccessibleName(/^Time left: 04:5\d remaining$/);
    const right = timer.parentElement!;
    expect(right).toHaveClass("zen-ms-auto");
    expect(right.lastElementChild).toHaveTextContent("Submit");
  });

  it("sticky=false drops the pin; a critical clock turns the border red; empty slots take no room", async () => {
    await render(`<header zenTestCountdownBar [deadline]="d" [sticky]="false"></header>`, {
      imports: [TestCountdownBar],
      componentProperties: { d: inSeconds(30) },
    });
    const bar = screen.getByRole("banner");
    expect(bar).not.toHaveClass("zen-sticky");
    expect(bar).toHaveClass("zen-border-zen-error");
    const shown = [...bar.children].filter((c) => getComputedStyle(c).display !== "none");
    expect(shown).toHaveLength(1);
  });

  it("forwards expire once, from its own timer", async () => {
    let n = 0;
    await render(`<header zenTestCountdownBar [deadline]="d" (expire)="hit()"></header>`, {
      imports: [TestCountdownBar],
      componentProperties: { d: inSeconds(-1), hit: () => n++ },
    });
    await wait(1200);
    expect(n).toBe(1);
  });
});
