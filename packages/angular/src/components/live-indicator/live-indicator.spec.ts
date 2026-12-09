import { render, screen } from "@testing-library/angular";
import { LiveIndicator } from "./live-indicator";

const imports = [LiveIndicator];
const NOW = Date.UTC(2026, 10, 13, 5, 0);

describe("LiveIndicator", () => {
  it("the four states, in words, with the state's dot", async () => {
    const { container } = await render(
      `<zen-live-indicator [now]="now" [lastUpdated]="now - 2000" />
       <zen-live-indicator [now]="now" [lastUpdated]="now - 48000" />
       <zen-live-indicator [now]="now" [lastUpdated]="now - 190000" />
       <zen-live-indicator [now]="now" />
       <zen-live-indicator [now]="now" [lastUpdated]="now - 20000" [connected]="false" />`,
      { imports, componentProperties: { now: NOW } },
    );
    const hosts = [...container.querySelectorAll("zen-live-indicator")];
    expect(hosts.map((h) => h.getAttribute("data-state"))).toEqual(["live", "live", "stale", "waiting", "offline"]);
    const visible = hosts.map((h) => h.querySelectorAll("span")[1].textContent);
    expect(visible).toEqual([
      "Updated just now",
      "Updated 48s ago",
      "Not updated for 3m 10s",
      "Waiting for data",
      "Offline, last update 20s ago",
    ]);
    expect(hosts[0].querySelector("span")).toHaveClass("zen-bg-zen-success");
    expect(hosts[2].querySelector("span")).toHaveClass("zen-bg-zen-warning-soft-fg");
    expect(hosts[2]).toHaveClass("zen-font-medium", "zen-text-zen-warning-soft-fg");
    expect(hosts[3].querySelector("span")).toHaveClass("zen-border-zen-muted-fg");
    expect(hosts[4].querySelector("span")).toHaveClass("zen-bg-zen-error");
    expect(hosts.every((h) => h.querySelector("span")!.getAttribute("aria-hidden") === "true")).toBe(true);
  });

  it("the visible age is not a live region; a hidden status announces the state", async () => {
    await render(`<zen-live-indicator [now]="now" [lastUpdated]="now - 190000" />`, {
      imports,
      componentProperties: { now: NOW },
    });
    const status = screen.getByRole("status");
    expect(status).toHaveClass("zen-sr-only");
    expect(status).toHaveTextContent("Not updated for 3m 10s");
    expect(screen.getByText("Not updated for 3m 10s", { selector: "span:not([role])" })).not.toHaveAttribute("aria-live");
  });

  it("announces a change of state once, not every tick", async () => {
    const { rerender } = await render(`<zen-live-indicator [now]="now" [lastUpdated]="last" [staleAfterMs]="15000" />`, {
      imports,
      componentProperties: { now: NOW, last: NOW - 10_000 },
    });
    expect(screen.getByRole("status")).toHaveTextContent("Live");
    await rerender({ componentProperties: { now: NOW + 6_000, last: NOW - 10_000 } });
    expect(screen.getByRole("status")).toHaveTextContent("Not updated for 16s");
    // Still stale a second later: the visible age moves on, the announcement does not.
    await rerender({ componentProperties: { now: NOW + 7_000, last: NOW - 10_000 } });
    expect(screen.getByRole("status")).toHaveTextContent("Not updated for 16s");
    expect(screen.getByText("Not updated for 17s")).toBeInTheDocument();
  });

  it("ticks its own clock every second without `now`", async () => {
    await render(`<zen-live-indicator [lastUpdated]="last" />`, {
      imports,
      componentProperties: { last: Date.now() - 10_000 },
    });
    const first = screen.getByText(/^Updated \d+s ago$/).textContent;
    await new Promise((r) => setTimeout(r, 1_300));
    expect(screen.getByText(/^Updated \d+s ago$/).textContent).not.toBe(first);
  });

  it("size sm and class merge onto the host", async () => {
    const { container } = await render(`<zen-live-indicator [now]="0" size="sm" class="x" />`, { imports });
    const host = container.querySelector("zen-live-indicator")!;
    expect(host).toHaveClass("zen-text-xs", "zen-inline-flex", "x");
    expect(getComputedStyle(host).display).toBe("inline-flex");
  });
});
