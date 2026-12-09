import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { LocaleProvider } from "../locale/locale";
import { SKIP_TO_CONTENT_CLASS, SkipToContent } from "./skip-to-content";

const FRAME = `
  <a zenSkipToContent href="#main-x"></a>
  <button>Nav one</button>
  <button>Nav two</button>
  <main id="main-x" tabindex="-1">Main content</main>`;

describe("SkipToContent", () => {
  it("is a link named 'Skip to main content' pointing at #main-content by default", async () => {
    await render(`<a zenSkipToContent></a>`, { imports: [SkipToContent] });
    const link = screen.getByRole("link", { name: "Skip to main content" });
    expect(link).toHaveAttribute("href", "#main-content");
    expect(link).toHaveClass("zen-sr-only", "focus:zen-not-sr-only", "focus:zen-fixed");
  });

  it("is visually hidden until it takes focus, then shows", async () => {
    await render(FRAME, { imports: [SkipToContent] });
    const link = screen.getByRole("link", { name: "Skip to main content" });
    expect(link.getBoundingClientRect().width).toBeLessThanOrEqual(1);
    (document.activeElement as HTMLElement | null)?.blur();
    await realUser.tab();
    expect(link).toHaveFocus();
    expect(getComputedStyle(link).position).toBe("fixed");
    expect(link.getBoundingClientRect().width).toBeGreaterThan(20);
  });

  it("Enter moves focus to the target, past the chrome", async () => {
    await render(FRAME, { imports: [SkipToContent] });
    (document.activeElement as HTMLElement | null)?.blur();
    await realUser.tab();
    expect(screen.getByRole("link", { name: "Skip to main content" })).toHaveFocus();
    await realUser.keyboard("{Enter}");
    expect(screen.getByRole("main")).toHaveFocus();
    // and the next Tab continues from the content, not from the nav
    await realUser.tab();
    expect(screen.getByRole("button", { name: "Nav one" })).not.toHaveFocus();
  });

  it("the caller's own words replace the default; the default is localised", async () => {
    await render(
      `<a zenSkipToContent href="#a">Jump to orders</a>
       <zen-locale-provider [messages]="{ 'skipToContent.skipToMainContent': 'Zum Inhalt springen' }">
         <a zenSkipToContent href="#b"></a>
       </zen-locale-provider>`,
      { imports: [SkipToContent, LocaleProvider] },
    );
    expect(screen.getByRole("link", { name: "Jump to orders" })).toHaveAttribute("href", "#a");
    expect(screen.getByRole("link", { name: "Zum Inhalt springen" })).toHaveAttribute("href", "#b");
  });

  it("merges a caller's class onto the shared class list", async () => {
    await render(`<a zenSkipToContent class="focus:zen-top-8"></a>`, { imports: [SkipToContent] });
    const link = screen.getByRole("link");
    expect(link).toHaveClass("focus:zen-top-8", "zen-sr-only");
    expect(link).not.toHaveClass("focus:zen-top-4");
    expect(SKIP_TO_CONTENT_CLASS).toContain("zen-sr-only focus:zen-not-sr-only");
  });
});
