import { render, screen, within } from "@testing-library/angular";
import { LocaleProvider } from "../locale/locale";
import {
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "./breadcrumb";

const imports = [
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
  BreadcrumbEllipsis,
];

const TRAIL = `
  <nav zenBreadcrumb>
    <ol zenBreadcrumbList>
      <li zenBreadcrumbItem><a zenBreadcrumbLink href="/">Home</a></li>
      <li zenBreadcrumbSeparator></li>
      <li zenBreadcrumbItem><span zenBreadcrumbEllipsis></span></li>
      <li zenBreadcrumbSeparator>&rsaquo;</li>
      <li zenBreadcrumbItem><span zenBreadcrumbPage>Profile</span></li>
    </ol>
  </nav>`;

describe("Breadcrumb", () => {
  it("is a navigation landmark named 'breadcrumb' holding an ordered list", async () => {
    await render(TRAIL, { imports });
    const nav = screen.getByRole("navigation", { name: "breadcrumb" });
    const list = within(nav).getByRole("list");
    expect(list.tagName).toBe("OL");
    expect(list).toHaveClass("zen-m-0", "zen-list-none", "zen-p-0", "zen-flex", "zen-flex-wrap", "zen-text-sm");
    // separators and the ellipsis are presentation: only the three crumbs are list items to AT
    expect(within(list).getAllByRole("listitem")).toHaveLength(3);
  });

  it("links are real anchors; the current page says aria-current=page", async () => {
    await render(TRAIL, { imports });
    const home = screen.getByRole("link", { name: "Home" });
    expect(home.tagName).toBe("A");
    expect(home).toHaveAttribute("href", "/");
    expect(home).toHaveClass("zen-rounded-zen-sm", "hover:zen-text-zen-foreground");
    const page = screen.getByText("Profile");
    expect(page).toHaveAttribute("aria-current", "page");
    expect(page).toHaveAttribute("role", "link");
    expect(page).toHaveAttribute("aria-disabled", "true");
    expect(page).toHaveClass("zen-font-medium", "zen-text-zen-foreground");
  });

  it("separators are hidden from AT; default '/', or the caller's content", async () => {
    const { container } = await render(TRAIL, { imports });
    const seps = container.querySelectorAll("li[zenBreadcrumbSeparator]");
    expect(seps).toHaveLength(2);
    for (const s of seps) {
      expect(s).toHaveAttribute("aria-hidden", "true");
      expect(s).toHaveAttribute("role", "presentation");
    }
    expect(seps[0]!.textContent!.trim()).toBe("/");
    expect(seps[1]!.textContent!.trim()).toBe("›");
  });

  it("the ellipsis is decorative and carries the 'More' words", async () => {
    const { container } = await render(TRAIL, { imports });
    const e = container.querySelector("[zenBreadcrumbEllipsis]")!;
    expect(e).toHaveAttribute("aria-hidden", "true");
    expect(e).toHaveClass("zen-flex", "zen-h-9", "zen-w-9");
    expect(e.textContent).toContain("…");
    expect(e.querySelector(".zen-sr-only")!.textContent).toBe("More");
  });

  it("the nav label and 'More' are localised; a caller's aria-label wins", async () => {
    await render(
      `<zen-locale-provider [messages]="{ 'breadcrumb.label': 'Brotkrumen', 'breadcrumb.more': 'Mehr' }">
        <nav zenBreadcrumb><ol zenBreadcrumbList><li zenBreadcrumbItem><span zenBreadcrumbEllipsis></span></li></ol></nav>
        <nav zenBreadcrumb aria-label="Pfad"></nav>
      </zen-locale-provider>`,
      { imports: [...imports, LocaleProvider] },
    );
    expect(screen.getByRole("navigation", { name: "Brotkrumen" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Pfad" })).toBeInTheDocument();
    expect(screen.getByText("Mehr")).toHaveClass("zen-sr-only");
  });

  it("merges a caller's class on every part", async () => {
    await render(
      `<nav zenBreadcrumb class="zen-mb-2" data-testid="nav">
        <ol zenBreadcrumbList class="zen-gap-4" data-testid="ol">
          <li zenBreadcrumbItem class="zen-gap-0" data-testid="li"><a zenBreadcrumbLink href="/" class="zen-underline">A</a></li>
          <li zenBreadcrumbSeparator class="zen-text-zen-primary" data-testid="sep"></li>
          <li zenBreadcrumbItem><span zenBreadcrumbPage class="zen-font-bold">B</span></li>
        </ol>
      </nav>`,
      { imports },
    );
    expect(screen.getByTestId("nav")).toHaveClass("zen-mb-2");
    expect(screen.getByTestId("ol")).toHaveClass("zen-gap-4");
    expect(screen.getByTestId("ol")).not.toHaveClass("zen-gap-1.5");
    expect(screen.getByTestId("li")).toHaveClass("zen-inline-flex", "zen-gap-0");
    expect(screen.getByTestId("li")).not.toHaveClass("zen-gap-1.5");
    expect(screen.getByRole("link", { name: "A" })).toHaveClass("zen-underline");
    expect(screen.getByTestId("sep")).toHaveClass("zen-text-zen-primary");
    expect(screen.getByTestId("sep")).not.toHaveClass("zen-text-zen-muted-fg");
    expect(screen.getByText("B")).toHaveClass("zen-font-bold");
    expect(screen.getByText("B")).not.toHaveClass("zen-font-medium");
  });

  it("the trail reads right to left in RTL", async () => {
    await render(`<div dir="rtl">${TRAIL}</div>`, { imports });
    expect(screen.getByRole("link", { name: "Home" }).getBoundingClientRect().left).toBeGreaterThan(
      screen.getByText("Profile").getBoundingClientRect().left,
    );
  });
});
