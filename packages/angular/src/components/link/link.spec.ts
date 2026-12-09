import { render, screen } from "@testing-library/angular";
import userEvent from "@testing-library/user-event";
import { LocaleProvider } from "../locale/locale";
import { Link } from "./link";

describe("Link", () => {
  it("a styled anchor with its href", async () => {
    await render(`<a zenLink href="/pricing">Pricing</a>`, { imports: [Link] });
    const a = screen.getByRole("link", { name: "Pricing" });
    expect(a).toHaveAttribute("href", "/pricing");
    expect(a).toHaveClass("zen-text-zen-primary", "zen-no-underline");
  });
  it("inline links are underlined and take the sentence's colour", async () => {
    await render(`<p>Read <a zenLink href="/d" inline>docs</a></p>`, { imports: [Link] });
    expect(screen.getByRole("link")).toHaveClass("zen-underline", "zen-text-inherit");
  });
  it("external opens a new tab safely and says so in words", async () => {
    await render(`<a zenLink href="https://x.test" external>Algorisys</a>`, { imports: [Link] });
    const a = screen.getByRole("link", { name: /Algorisys.*opens in a new tab/i });
    expect(a).toHaveAttribute("target", "_blank");
    expect(a).toHaveAttribute("rel", "noopener noreferrer");
    expect(a.querySelector("svg[aria-hidden='true']")).not.toBeNull();
  });
  it("the new-tab words are localised", async () => {
    await render(
      `<zen-locale-provider [messages]="{ 'link.opensInNewTab': '(neuer Tab)' }"><a zenLink href="https://x.test" external>X</a></zen-locale-provider>`,
      { imports: [Link, LocaleProvider] },
    );
    expect(screen.getByRole("link", { name: "X (neuer Tab)" })).toBeInTheDocument();
  });
  it("disabled is not a link: no href, not focusable", async () => {
    await render(`<button>before</button><a zenLink href="/x" disabled>Gone</a>`, { imports: [Link] });
    expect(screen.queryByRole("link")).toBeNull();
    const el = screen.getByText("Gone");
    expect(el).toHaveAttribute("aria-disabled", "true");
    screen.getByRole("button").focus();
    await userEvent.tab();
    expect(el).not.toHaveFocus();
  });
});
