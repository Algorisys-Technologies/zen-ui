import { render, screen } from "@testing-library/angular";
import { ZEN_ICONS } from "@algorisys/zen-ui-core/icons";
import { Icon } from "./icon";

describe("Icon", () => {
  it("draws core's markup, decorative by default", async () => {
    const { container } = await render(`<svg zenIcon name="search"></svg>`, { imports: [Icon] });
    const svg = container.querySelector("svg")!;
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveAttribute("width", "16");
    // The same shapes as core's markup, parsed as SVG (not HTML).
    const expected = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${ZEN_ICONS.search}</svg>`, "image/svg+xml").documentElement;
    const shape = (el: Element) => [el.localName, ...Array.from(el.attributes).map((a) => `${a.name}=${a.value}`).sort()].join(" ");
    expect(Array.from(svg.children).map(shape)).toEqual(Array.from(expected.children).map(shape));
    expect(svg.children.length).toBeGreaterThan(0);
    expect(svg.firstElementChild!.namespaceURI).toBe("http://www.w3.org/2000/svg");
  });
  it("a title makes it role=img with that name, escaped", async () => {
    await render(`<svg zenIcon name="search" title="Find <things>" [size]="20"></svg>`, { imports: [Icon] });
    const img = screen.getByRole("img", { name: "Find <things>" });
    expect(img).toHaveAttribute("width", "20");
    expect(img.querySelector("title")!.textContent).toBe("Find <things>");
    expect(img.querySelector("things")).toBeNull();
  });
});
