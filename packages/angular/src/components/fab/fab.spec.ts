import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { FAB } from "./fab";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../dropdown-menu/dropdown-menu";

const imports = [FAB, DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem];
const plus = `<svg iconLeft data-testid="icon" width="22" height="22" viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19" /></svg>`;

describe("FAB", () => {
  it("is a round, elevated button in a fixed container 24px from the bottom-right corner", async () => {
    await render(`<zen-fab aria-label="Add">${plus}</zen-fab>`, { imports });
    const btn = screen.getByRole("button", { name: "Add" });
    const box = btn.parentElement!;
    expect(box.tagName).toBe("ZEN-FAB");
    expect(box).not.toHaveAttribute("aria-label");
    expect(getComputedStyle(box).position).toBe("fixed");
    expect(getComputedStyle(box).zIndex).toBe("40");
    const r = btn.getBoundingClientRect();
    expect(r.width).toBe(56);
    expect(r.height).toBe(56);
    expect(window.innerWidth - r.right).toBe(24);
    expect(window.innerHeight - r.bottom).toBe(24);
    expect(getComputedStyle(btn).borderTopLeftRadius).not.toBe("0px");
    expect(getComputedStyle(btn).boxShadow).toContain("4px 6px -1px");
    expect(btn).toHaveClass("zen-bg-zen-primary");
    expect(btn.contains(screen.getByTestId("icon"))).toBe(true);
  });

  it("position, size and color", async () => {
    await render(
      `<zen-fab position="top-left" size="xl" color="error" aria-label="Delete">${plus}</zen-fab>
       <zen-fab size="md" aria-label="Small">${plus}</zen-fab>`,
      { imports },
    );
    const del = screen.getByRole("button", { name: "Delete" }).getBoundingClientRect();
    expect([del.left, del.top, del.width]).toEqual([24, 24, 64]);
    expect(screen.getByRole("button", { name: "Delete" })).toHaveClass("zen-bg-zen-error");
    expect(screen.getByRole("button", { name: "Small" }).getBoundingClientRect().width).toBe(48);
  });

  it("class goes to the button (React's className), not the container", async () => {
    await render(`<zen-fab class="!zen-static my-own" aria-label="Add">${plus}</zen-fab>`, { imports });
    const btn = screen.getByRole("button", { name: "Add" });
    expect(btn).toHaveClass("my-own");
    expect(btn.parentElement).not.toHaveClass("my-own");
    expect(getComputedStyle(btn.parentElement!).position).toBe("fixed");
  });

  it("(click) fires from the button; not when disabled", async () => {
    const onClick = vi.fn();
    const { rerender } = await render(`<zen-fab aria-label="Add" [disabled]="d" (click)="onClick()">${plus}</zen-fab>`, {
      imports,
      componentProperties: { onClick, d: false },
    });
    await realUser.click(screen.getByRole("button", { name: "Add" }));
    expect(onClick).toHaveBeenCalledTimes(1);
    await rerender({ componentProperties: { onClick, d: true } });
    expect(screen.getByRole("button", { name: "Add" })).toBeDisabled();
    await realUser.click(screen.getByRole("button", { name: "Add" }), { force: true });
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("composes with DropdownMenu for a speed dial (menu above, end-aligned)", async () => {
    await render(
      `<zen-dropdown-menu>
        <div zenDropdownMenuTrigger><zen-fab aria-label="Quick actions" class="!zen-static">${plus}</zen-fab></div>
        <ng-template zenDropdownMenuContent side="top" align="end">
          <zen-dropdown-menu-item>New document</zen-dropdown-menu-item>
          <zen-dropdown-menu-item>New folder</zen-dropdown-menu-item>
        </ng-template>
      </zen-dropdown-menu>`,
      { imports },
    );
    const btn = screen.getByRole("button", { name: "Quick actions" });
    await realUser.click(btn);
    const menu = await screen.findByRole("menu");
    const m = menu.getBoundingClientRect();
    const b = btn.getBoundingClientRect();
    expect(m.bottom).toBeLessThanOrEqual(b.top);
    expect(screen.getAllByRole("menuitem")).toHaveLength(2);
  });
});
