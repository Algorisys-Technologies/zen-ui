import { render, screen } from "@testing-library/angular";
import { Loading } from "./loading";
import { LocaleProvider } from "../locale/locale";

describe("Loading", () => {
  it("is a status named by the locale's 'Loading', with a visually hidden label", async () => {
    const { container } = await render(`<zen-loading />`, { imports: [Loading] });
    const svg = screen.getByRole("status", { name: "Loading" });
    expect(svg.tagName.toLowerCase()).toBe("svg");
    const hidden = container.querySelector("zen-loading > span") as HTMLElement;
    expect(hidden.textContent).toBe("Loading");
    expect(hidden.getBoundingClientRect().width).toBeLessThanOrEqual(1);
  });

  it("takes the label from a LocaleProvider", async () => {
    await render(`<zen-locale-provider [messages]="m"><zen-loading /></zen-locale-provider>`, {
      imports: [Loading, LocaleProvider],
      componentProperties: { m: { "loading.label": "Laden" } },
    });
    expect(screen.getByRole("status", { name: "Laden" })).toBeInTheDocument();
  });

  it("an explicit label wins", async () => {
    await render(`<zen-loading label="Submitting…" />`, { imports: [Loading] });
    expect(screen.getByRole("status", { name: "Submitting…" })).toBeInTheDocument();
  });

  it('label="" is decorative: presentation, aria-hidden, no hidden text', async () => {
    const { container } = await render(`<zen-loading label="" />`, { imports: [Loading] });
    expect(screen.queryByRole("status")).toBeNull();
    const svg = container.querySelector("svg") as SVGElement;
    expect(svg).toHaveAttribute("role", "presentation");
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).not.toHaveAttribute("aria-label");
    expect(container.querySelector("zen-loading > span")).toBeNull();
  });

  it("defaults to md / primary and spins", async () => {
    await render(`<zen-loading />`, { imports: [Loading] });
    expect(screen.getByRole("status")).toHaveClass("zen-animate-spin", "zen-h-4", "zen-w-4", "zen-text-zen-primary");
  });

  it("maps size and color", async () => {
    await render(`<zen-loading size="xl" color="current" />`, { imports: [Loading] });
    const svg = screen.getByRole("status");
    expect(svg).toHaveClass("zen-h-10", "zen-w-10", "zen-text-current");
    expect(svg).not.toHaveClass("zen-text-zen-primary");
  });

  it("merges class onto the svg (React's className), not the wrapper", async () => {
    const { container } = await render(`<zen-loading class="zen-h-8 zen-w-8 mine" />`, { imports: [Loading] });
    const svg = screen.getByRole("status");
    expect(svg).toHaveClass("zen-h-8", "zen-w-8", "mine");
    expect(svg).not.toHaveClass("zen-h-4");
    const host = container.querySelector("zen-loading") as HTMLElement;
    expect(host.getAttribute("class") ?? "").toBe("");
    expect(getComputedStyle(host).display).toBe("inline-flex");
  });
});
