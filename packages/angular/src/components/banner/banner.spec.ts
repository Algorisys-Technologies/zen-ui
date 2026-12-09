import { Component, signal } from "@angular/core";
import { render, screen } from "@testing-library/angular";
import userEvent from "@testing-library/user-event";
import { LocaleProvider } from "../locale/locale";
import {
  Banner,
  BannerActions,
  BannerClose,
  BannerContent,
  BannerDescription,
  BannerIcon,
  BannerTitle,
  bannerVariants,
} from "./banner";

const imports = [Banner, BannerIcon, BannerContent, BannerTitle, BannerDescription, BannerActions, BannerClose];

describe("Banner", () => {
  it("is a polite status region with an inner max-width row holding the parts", async () => {
    await render(
      `<zen-banner>
         <zen-banner-icon><svg data-testid="ico"></svg></zen-banner-icon>
         <zen-banner-content>
           <zen-banner-title>New feature.</zen-banner-title>
           <zen-banner-description>Schedule reports.</zen-banner-description>
         </zen-banner-content>
         <zen-banner-actions><button>Go</button></zen-banner-actions>
         <button zenBannerClose></button>
       </zen-banner>`,
      { imports },
    );
    const banner = screen.getByRole("status");
    expect(banner).toHaveAttribute("aria-live", "polite");
    expect(banner).toHaveTextContent("New feature.");
    expect(banner).toHaveTextContent("Schedule reports.");
    const row = banner.firstElementChild!;
    expect(row.tagName).toBe("DIV");
    expect(row).toHaveClass("zen-max-w-[100rem]", "zen-mx-auto", "zen-flex");
    expect(screen.getByTestId("ico").parentElement).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText("New feature.")).toHaveClass("zen-font-semibold");
    expect(screen.getByText("Schedule reports.")).toHaveClass("zen-opacity-90");
    expect(screen.getByText("New feature.").parentElement).toHaveClass("zen-flex-wrap", "zen-items-baseline");
    expect(screen.getByRole("button", { name: "Go" }).parentElement).toHaveClass("zen-flex-shrink-0", "zen-gap-2");
  });

  it("defaults to info, not sticky — the same classes as bannerVariants", async () => {
    await render(`<zen-banner>x</zen-banner>`, { imports });
    const banner = screen.getByRole("status");
    expect([...banner.classList].sort()).toEqual(bannerVariants({}).split(" ").sort());
    expect(banner).toHaveClass("zen-bg-zen-info-soft", "zen-border-y");
    expect(banner).not.toHaveClass("zen-sticky");
  });

  it("color and sticky change the classes; destructive renders as error", async () => {
    await render(`<zen-banner color="destructive" sticky>x</zen-banner>`, { imports });
    const banner = screen.getByRole("status");
    expect(banner).toHaveClass("zen-bg-zen-error-soft", "zen-sticky", "zen-top-0", "zen-z-30");
  });

  it("a caller's class merges through cn()", async () => {
    await render(`<zen-banner class="zen-px-8 mine">x</zen-banner>`, { imports });
    const banner = screen.getByRole("status");
    expect(banner).toHaveClass("zen-px-8", "mine");
    expect(banner).not.toHaveClass("zen-px-4");
  });

  it("BannerClose is a type=button named 'Dismiss banner'; click, Enter and Space reach (click)", async () => {
    const dismissed = vi.fn();
    await render(`<zen-banner><button zenBannerClose (click)="dismissed()"></button></zen-banner>`, {
      imports,
      componentProperties: { dismissed },
    });
    const close = screen.getByRole("button", { name: "Dismiss banner" });
    expect(close).toHaveAttribute("type", "button");
    expect(close.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    await userEvent.click(close);
    close.focus();
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard(" ");
    expect(dismissed).toHaveBeenCalledTimes(3);
  });

  it("hides from caller-managed state", async () => {
    @Component({
      imports: [Banner, BannerTitle, BannerClose],
      template: `
        @if (show()) {
          <zen-banner><zen-banner-title>R</zen-banner-title><button zenBannerClose (click)="show.set(false)"></button></zen-banner>
        }`,
    })
    class Host {
      show = signal(true);
    }
    await render(Host);
    await userEvent.click(screen.getByRole("button", { name: "Dismiss banner" }));
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("BannerClose: class merges, aria-label can be overridden", async () => {
    await render(`<button zenBannerClose class="zen-w-8 x" aria-label="Hide"></button>`, { imports });
    const close = screen.getByRole("button", { name: "Hide" });
    expect(close).toHaveClass("zen-w-8", "x", "zen-h-6");
    expect(close).not.toHaveClass("zen-w-6");
  });

  it("the dismiss label is localised (banner.dismissBanner)", async () => {
    await render(
      `<zen-locale-provider [messages]="{ 'banner.dismissBanner': 'Banner schließen' }"><button zenBannerClose></button></zen-locale-provider>`,
      { imports: [...imports, LocaleProvider] },
    );
    expect(screen.getByRole("button", { name: "Banner schließen" })).toBeInTheDocument();
  });
});
