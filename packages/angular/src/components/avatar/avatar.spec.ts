import { render, screen, waitFor } from "@testing-library/angular";
import { Avatar, AvatarFallback, AvatarGroup, AvatarImage } from "./avatar";

// A 1×1 PNG: loads without the network.
const PIXEL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";
const BROKEN = "data:image/png;base64,bm90IGFuIGltYWdl";
const imports = [Avatar, AvatarImage, AvatarFallback, AvatarGroup];

const visible = (el: Element | null) => !!el && getComputedStyle(el).display !== "none";

describe("Avatar", () => {
  it("renders the root with size classes (default md)", async () => {
    const { container } = await render(`<zen-avatar><zen-avatar-fallback>AB</zen-avatar-fallback></zen-avatar>`, { imports });
    const root = container.querySelector("zen-avatar") as HTMLElement;
    expect(root).toHaveClass("zen-inline-flex", "zen-rounded-zen-full", "zen-h-10", "zen-w-10", "zen-text-sm");
  });

  it("size maps to classes; class merges", async () => {
    const { container } = await render(
      `<zen-avatar size="xl" class="zen-h-20 mine"><zen-avatar-fallback>X</zen-avatar-fallback></zen-avatar>`,
      { imports },
    );
    const xl = container.querySelector("zen-avatar") as HTMLElement;
    expect(xl).toHaveClass("zen-w-16", "zen-text-lg", "zen-h-20", "mine");
    expect(xl).not.toHaveClass("zen-h-16");
  });

  it("shows the fallback when there is no image", async () => {
    await render(`<zen-avatar><zen-avatar-fallback>AB</zen-avatar-fallback></zen-avatar>`, { imports });
    const fb = screen.getByText("AB");
    expect(visible(fb)).toBe(true);
    expect(fb).toHaveClass("zen-flex", "zen-bg-zen-muted", "zen-text-zen-muted-fg");
  });

  it("shows the image once it loads, and hides the fallback", async () => {
    const onStatus = vi.fn();
    await render(
      `<zen-avatar><img zenAvatarImage [src]="src" alt="Rajesh Pillai" (loadingStatusChange)="onStatus($event)" /><zen-avatar-fallback>RP</zen-avatar-fallback></zen-avatar>`,
      { imports, componentProperties: { src: PIXEL, onStatus } },
    );
    await waitFor(() => expect(onStatus).toHaveBeenLastCalledWith("loaded"));
    const img = screen.getByRole("img", { name: "Rajesh Pillai" });
    expect(visible(img)).toBe(true);
    expect(img).toHaveClass("zen-aspect-square", "zen-h-full", "zen-w-full", "zen-object-cover");
    expect(visible(screen.queryByText("RP"))).toBe(false);
    expect(onStatus).toHaveBeenCalledWith("loading");
  });

  it("keeps the fallback and hides the image when it fails to load", async () => {
    const onStatus = vi.fn();
    const { container } = await render(
      `<zen-avatar><img zenAvatarImage [src]="src" alt="x" (loadingStatusChange)="onStatus($event)" /><zen-avatar-fallback>CD</zen-avatar-fallback></zen-avatar>`,
      { imports, componentProperties: { src: BROKEN, onStatus } },
    );
    await waitFor(() => expect(onStatus).toHaveBeenLastCalledWith("error"));
    expect(visible(container.querySelector("img"))).toBe(false);
    expect(screen.queryByRole("img")).toBeNull();
    expect(visible(screen.getByText("CD"))).toBe(true);
  });

  it("hides the image while it is loading", async () => {
    const { container } = await render(
      `<zen-avatar><img zenAvatarImage src="/never-resolves-in-time.jpg" /><zen-avatar-fallback>EF</zen-avatar-fallback></zen-avatar>`,
      { imports },
    );
    expect(visible(container.querySelector("img"))).toBe(false);
    expect(visible(screen.getByText("EF"))).toBe(true);
  });

  it("delayMs holds the fallback back", async () => {
    await render(`<zen-avatar><zen-avatar-fallback [delayMs]="80">GH</zen-avatar-fallback></zen-avatar>`, { imports });
    expect(visible(screen.getByText("GH"))).toBe(false);
    await waitFor(() => expect(visible(screen.getByText("GH"))).toBe(true));
  });

  it("fallback class merges", async () => {
    await render(
      `<zen-avatar><zen-avatar-fallback class="zen-bg-zen-primary zen-text-zen-primary-fg">RP</zen-avatar-fallback></zen-avatar>`,
      { imports },
    );
    const fb = screen.getByText("RP");
    expect(fb).toHaveClass("zen-bg-zen-primary", "zen-text-zen-primary-fg");
    expect(fb).not.toHaveClass("zen-bg-zen-muted");
  });
});

describe("AvatarGroup", () => {
  const five = `
    <zen-avatar><zen-avatar-fallback>A</zen-avatar-fallback></zen-avatar>
    <zen-avatar><zen-avatar-fallback>B</zen-avatar-fallback></zen-avatar>
    <zen-avatar><zen-avatar-fallback>C</zen-avatar-fallback></zen-avatar>
    <zen-avatar><zen-avatar-fallback>D</zen-avatar-fallback></zen-avatar>
    <zen-avatar><zen-avatar-fallback>E</zen-avatar-fallback></zen-avatar>`;

  it("stacks every avatar with a ring and overlaps all but the first", async () => {
    const { container } = await render(`<zen-avatar-group class="mine">${five}</zen-avatar-group>`, { imports });
    const group = container.querySelector("zen-avatar-group") as HTMLElement;
    expect(group).toHaveClass("zen-flex", "zen-items-center", "mine");
    const avatars = [...group.querySelectorAll("zen-avatar")];
    expect(avatars).toHaveLength(5);
    expect(avatars[0]).toHaveClass("zen-ring-2", "zen-ring-zen-background");
    expect(avatars[0]).not.toHaveClass("-zen-ml-2");
    expect(avatars[1]).toHaveClass("-zen-ml-2");
    expect(screen.queryByText(/^\+/)).toBeNull();
  });

  it("max collapses the tail into +N at the group's size; spacing picks the overlap", async () => {
    const { container } = await render(`<zen-avatar-group [max]="3" spacing="tight" size="lg">${five}</zen-avatar-group>`, { imports });
    const avatars = [...container.querySelectorAll("zen-avatar-group > zen-avatar")];
    expect(avatars.map(visible)).toEqual([true, true, true, false, false]);
    expect(avatars[1]).toHaveClass("-zen-ml-3");
    const more = screen.getByText("+2");
    const moreAvatar = more.parentElement as HTMLElement; // fallback → its avatar
    expect(moreAvatar.tagName).toBe("ZEN-AVATAR");
    expect(moreAvatar).toHaveClass("zen-h-12");
    expect(moreAvatar.parentElement).toHaveClass("zen-ring-2", "-zen-ml-3");
  });
});
