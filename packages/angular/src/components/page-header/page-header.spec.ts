import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { PageHeader } from "./page-header";
import { LocaleProvider } from "../locale/locale";

describe("PageHeader", () => {
  it("the plain case is an h2 and nothing else: no back control, no tooltip, empty slots out of layout", async () => {
    await render(`<zen-page-header title="Settings" />`, { imports: [PageHeader] });
    const host = document.querySelector("zen-page-header") as HTMLElement;
    expect(getComputedStyle(host).display).toBe("flex");
    expect(getComputedStyle(host).flexDirection).toBe("column");
    const h = screen.getByRole("heading", { level: 2, name: "Settings" });
    expect(h).toHaveClass("zen-truncate", "zen-text-xl", "zen-leading-8");
    // A `title` on an element host would become the browser's tooltip.
    expect(host).not.toHaveAttribute("title");
    expect(screen.queryByRole("button")).toBeNull();
    expect(host.querySelector("p")).toBeNull();
    // The info and actions wrappers React omits are out of layout here.
    const hidden = Array.from(host.querySelectorAll("[data-slot]")) as HTMLElement[];
    expect(hidden.length).toBe(2);
    for (const el of hidden) expect(getComputedStyle(el).display).toBe("none");
  });

  it("(back) draws an icon-only back button named from the locale; clicking it emits", async () => {
    let backs = 0;
    await render(`<zen-page-header title="Results" subtitle="32 responses" (back)="onBack()" />`, {
      imports: [PageHeader],
      componentProperties: { onBack: () => backs++ },
    });
    const back = screen.getByRole("button", { name: "Back" });
    expect(back).toHaveAttribute("type", "button");
    expect(back).toHaveClass("zen-h-8", "zen-w-8");
    expect(back.querySelector("svg")).not.toBeNull();
    // It sits before the title, on the title's line.
    const h = screen.getByRole("heading", { name: "Results" });
    expect(back.compareDocumentPosition(h) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(Math.abs(back.getBoundingClientRect().top - h.getBoundingClientRect().top)).toBeLessThan(1);
    expect(screen.getByText("32 responses").tagName).toBe("P");
    await realUser.click(back);
    expect(backs).toBe(1);
  });

  it("backLabel overrides the name; the locale's word is used otherwise", async () => {
    await render(
      `<zen-page-header title="A" backLabel="Return to list" (back)="0" />
       <zen-locale-provider locale="de" [messages]="{ 'pageHeader.back': 'Zurück' }"><zen-page-header title="B" (back)="0" /></zen-locale-provider>`,
      { imports: [PageHeader, LocaleProvider] },
    );
    expect(screen.getByRole("button", { name: "Return to list" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Zurück" })).toBeInTheDocument();
  });

  it("breadcrumb above, info beside the title, actions at the end; class merges onto the host", async () => {
    await render(
      `<div style="width: 600px"><zen-page-header title="Onboarding survey" class="zen-gap-4" (back)="0">
        <nav breadcrumb aria-label="crumbs">Surveys</nav>
        <span info>Draft</span>
        <button actions>Publish</button>
      </zen-page-header></div>`,
      { imports: [PageHeader] },
    );
    const host = document.querySelector("zen-page-header") as HTMLElement;
    expect(host).toHaveClass("zen-flex", "zen-flex-col", "zen-gap-4");
    expect(host).not.toHaveClass("zen-gap-2");
    expect(host.firstElementChild).toBe(screen.getByRole("navigation"));
    const h = screen.getByRole("heading", { name: "Onboarding survey" });
    const info = screen.getByText("Draft");
    expect(info.parentElement!.previousElementSibling).toBe(h);
    const publish = screen.getByRole("button", { name: "Publish" });
    expect(publish.getBoundingClientRect().right).toBeCloseTo(600, 0);
    expect(info.getBoundingClientRect().left).toBeGreaterThan(h.getBoundingClientRect().right);
  });

  it("a long title truncates instead of pushing the actions out", async () => {
    await render(
      `<div style="width: 320px"><zen-page-header title="A page title long enough that it has nowhere left to go" (back)="0">
        <button actions style="width: 80px">Save</button>
      </zen-page-header></div>`,
      { imports: [PageHeader] },
    );
    const h = screen.getByRole("heading");
    expect(h.scrollWidth).toBeGreaterThan(h.clientWidth);
    expect(screen.getByRole("button", { name: "Save" }).getBoundingClientRect().right).toBeLessThanOrEqual(320.5);
    expect(screen.getByRole("button", { name: "Save" }).getBoundingClientRect().width).toBe(80);
  });
});
