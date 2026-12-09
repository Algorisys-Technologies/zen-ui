import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { Icon } from "../icon/icon";
import { StatCard } from "./stat-card";

const imports = [StatCard, Icon];

describe("StatCard", () => {
  it("label and value on Card's outlined surface; a plain card is not a control", async () => {
    const { container } = await render(`<zen-stat-card label="Total responses" value="1,284" />`, { imports });
    const card = container.querySelector("zen-stat-card")!;
    expect(screen.getByText("Total responses")).toHaveClass("zen-text-sm", "zen-text-zen-muted-fg");
    expect(screen.getByText("1,284")).toHaveClass("zen-text-2xl", "zen-font-semibold", "zen-leading-none");
    expect(card).toHaveClass("zen-rounded-zen-md", "zen-border", "zen-p-zen-card", "zen-block", "zen-w-full");
    expect(card).not.toHaveClass("zen-cursor-pointer");
    expect(card).not.toHaveAttribute("aria-busy");
    expect(screen.queryByRole("button")).toBeNull();
    // No chart row and no icon box when nothing is projected.
    expect(card.querySelector("[data-stat-chart]")).toHaveAttribute("hidden");
    expect(getComputedStyle(card.querySelector("span[aria-hidden]")!).display).toBe("none");
  });

  it("trend: the arrow is NAMED (it is the only thing carrying direction); up reads success, down error", async () => {
    await render(
      `<zen-stat-card label="Responses" value="1,284" [trend]="{ value: '+12%', direction: 'up' }" />
       <zen-stat-card label="Stock" value="9" [trend]="{ value: '-1.4%', direction: 'down' }" />
       <zen-stat-card label="Time" value="4m" [trend]="{ value: 'no change', direction: 'flat' }" />`,
      { imports },
    );
    const up = screen.getByRole("img", { name: "Trending up" });
    expect(up.parentElement).toHaveClass("zen-text-zen-success");
    expect(up.parentElement).toHaveTextContent("+12%");
    expect(screen.getByRole("img", { name: "Trending down" }).parentElement).toHaveClass("zen-text-zen-error");
    expect(screen.getByRole("img", { name: "Flat" }).parentElement).toHaveClass("zen-text-zen-muted-fg");
  });

  it("trend.color overrides the convention (churn going up is bad news)", async () => {
    await render(`<zen-stat-card label="Churn" value="3.1%" [trend]="{ value: '+0.4%', direction: 'up', color: 'error' }" />`, {
      imports,
    });
    expect(screen.getByRole("img", { name: "Trending up" }).parentElement).toHaveClass("zen-text-zen-error");
  });

  it("the icon is bare, decorative and tinted by color", async () => {
    await render(
      `<zen-stat-card label="Completion" value="87%" color="success"><svg zenIcon icon name="check-circle" [size]="22"></svg></zen-stat-card>`,
      { imports },
    );
    const box = document.querySelector("svg[icon]")!.parentElement!;
    expect(box).toHaveAttribute("aria-hidden", "true");
    expect(box).toHaveClass("zen-text-zen-success");
    expect(getComputedStyle(box).display).not.toBe("none");
  });

  it("on an <a>: a link with the card's look, no underline", async () => {
    await render(`<a zenStatCard href="#x" label="Responses" value="1,284"></a>`, { imports });
    const link = screen.getByRole("link");
    // Named by its own label and value (it is never an empty link).
    expect(link).toHaveAccessibleName(/Responses\s*1,284/);
    expect(link).toHaveAttribute("href", "#x");
    expect(link).toHaveClass("zen-cursor-pointer", "zen-no-underline");
    expect(getComputedStyle(link).textDecorationLine).toBe("none");
    // `value` and `label` are inputs; neither is left as an attribute on the element.
    expect(link).not.toHaveAttribute("value");
    expect(link).not.toHaveAttribute("label");
  });

  it("on a <button>: type=button, keyboard reachable, the caller's (click) fires", async () => {
    const clicked = vi.fn();
    await render(`<button zenStatCard label="Drafts" value="3" (click)="clicked()"></button>`, {
      imports,
      componentProperties: { clicked },
    });
    const b = screen.getByRole("button");
    expect(b).toHaveAttribute("type", "button");
    expect(b).not.toHaveAttribute("value");
    b.focus();
    await realUser.keyboard("{Enter}");
    expect(clicked).toHaveBeenCalledTimes(1);
  });

  it("loading: aria-busy, the figure and the chart become skeletons, the label stays", async () => {
    const { container } = await render(
      `<zen-stat-card label="Rate" value="87%" loading [trend]="{ value: '+1', direction: 'up' }" description="of 12"><div chart>CHART</div></zen-stat-card>`,
      { imports },
    );
    const card = container.querySelector("zen-stat-card")!;
    expect(card).toHaveAttribute("aria-busy", "true");
    expect(screen.getByText("Rate")).toBeVisible();
    expect(screen.queryByText("87%")).toBeNull();
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.queryByText("of 12")).toBeNull();
    expect(card.querySelectorAll("zen-skeleton")).toHaveLength(2);
    expect(screen.getByText("CHART")).not.toBeVisible();
  });

  it("description is a line under the value; size=lg a larger figure; a chart sits under it", async () => {
    await render(
      `<zen-stat-card size="lg" label="Revenue" value="₹4,82,10,000" description="62 invoices"><div chart>CHART</div></zen-stat-card>`,
      { imports },
    );
    expect(screen.getByText("₹4,82,10,000")).toHaveClass("zen-text-4xl", "zen-leading-none");
    expect(screen.getByText("62 invoices")).toHaveClass("zen-text-xs");
    const chart = screen.getByText("CHART");
    await vi.waitFor(() => expect(chart).toBeVisible());
    expect(chart.closest("[data-stat-chart]")).toHaveClass("zen-mt-3");
  });

  it("a caller's class merges through cn()", async () => {
    const { container } = await render(`<zen-stat-card class="zen-p-2" label="A" value="1" />`, { imports });
    const card = container.querySelector("zen-stat-card")!;
    expect(card).toHaveClass("zen-p-2");
    expect(card).not.toHaveClass("zen-p-zen-card");
  });
});
