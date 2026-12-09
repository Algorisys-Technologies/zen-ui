import { Component, signal } from "@angular/core";
import { render, screen } from "@testing-library/angular";
import userEvent from "@testing-library/user-event";
import { userEvent as realUser } from "vitest/browser";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible";

const imports = [Collapsible, CollapsibleTrigger, CollapsibleContent];
const markup = (attrs = "", content = "") => `
  <zen-collapsible ${attrs}>
    <button zenCollapsibleTrigger>Advanced settings</button>
    <zen-collapsible-content ${content}><p>Retries, timeouts and backoff.</p></zen-collapsible-content>
  </zen-collapsible>`;

const root = (c: HTMLElement) => c.querySelector("zen-collapsible") as HTMLElement;
const content = (c: HTMLElement) => c.querySelector("zen-collapsible-content") as HTMLElement;
const nextAnimationEnd = (el: HTMLElement) =>
  new Promise<void>((resolve) => el.addEventListener("animationend", () => resolve(), { once: true }));

describe("Collapsible", () => {
  it("wires the trigger to the content (aria-expanded, aria-controls) and starts closed", async () => {
    const { container } = await render(markup(), { imports });
    const trigger = screen.getByRole("button", { name: "Advanced settings" });
    const panel = content(container);
    expect(trigger).toHaveAttribute("type", "button");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    // As Radix: aria-controls only while the content it names is in the page.
    expect(trigger).not.toHaveAttribute("aria-controls");
    expect(panel.id).toBeTruthy();
    for (const el of [root(container), trigger, panel]) expect(el).toHaveAttribute("data-state", "closed");
    // Closed content is out of the page, children and all — Radix unmounts it.
    expect(panel).toHaveAttribute("hidden");
    expect(screen.queryByText("Retries, timeouts and backoff.")).toBeNull();
    await userEvent.click(trigger);
    expect(trigger.getAttribute("aria-controls")).toBe(panel.id);
  });

  it("click opens and closes", async () => {
    const { container } = await render(markup(), { imports });
    const trigger = screen.getByRole("button", { name: "Advanced settings" });
    await userEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(root(container)).toHaveAttribute("data-state", "open");
    expect(screen.getByText("Retries, timeouts and backoff.")).toBeVisible();
    await userEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("Enter and Space toggle it from the keyboard", async () => {
    await render(markup(), { imports });
    const trigger = screen.getByRole("button", { name: "Advanced settings" });
    trigger.focus();
    await realUser.keyboard("{Enter}");
    await vi.waitFor(() => expect(trigger).toHaveAttribute("aria-expanded", "true"));
    await realUser.keyboard(" ");
    await vi.waitFor(() => expect(trigger).toHaveAttribute("aria-expanded", "false"));
  });

  it("defaultOpen starts it open, without animating the content in", async () => {
    const { container } = await render(markup("defaultOpen"), { imports });
    expect(screen.getByRole("button", { name: "Advanced settings" })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Retries, timeouts and backoff.")).toBeVisible();
    expect(getComputedStyle(content(container)).animationName).toBe("none");
  });

  it("[(open)] is controlled and two-way", async () => {
    @Component({
      imports,
      template: `
        <button type="button" (click)="open.set(!open())">external</button>
        <zen-collapsible [(open)]="open">
          <button zenCollapsibleTrigger>Payload</button>
          <zen-collapsible-content>{{ '{' }} "id": 41 {{ '}' }}</zen-collapsible-content>
        </zen-collapsible>
        <output>{{ open() }}</output>`,
    })
    class Host {
      open = signal(false);
    }
    await render(Host);
    const trigger = screen.getByRole("button", { name: "Payload" });
    await userEvent.click(screen.getByRole("button", { name: "external" }));
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(trigger);
    expect(screen.getByRole("status")).toHaveTextContent("false");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("(openChange) reports each toggle", async () => {
    const changes: boolean[] = [];
    await render(markup('(openChange)="onChange($event)"'), {
      imports,
      componentProperties: { onChange: (v: boolean) => changes.push(v) },
    });
    const trigger = screen.getByRole("button", { name: "Advanced settings" });
    await userEvent.click(trigger);
    await userEvent.click(trigger);
    expect(changes).toEqual([true, false]);
  });

  it("disabled on the root disables the trigger and marks every part", async () => {
    const { container } = await render(markup("disabled"), { imports });
    const trigger = screen.getByRole("button", { name: "Advanced settings" });
    expect(trigger).toBeDisabled();
    for (const el of [root(container), trigger, content(container)]) expect(el).toHaveAttribute("data-disabled", "");
    trigger.click();
    await new Promise((r) => setTimeout(r));
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("keeps the content until the exit animation ENDS, measuring its height first", async () => {
    const { container, fixture } = await render(markup(), { imports });
    const trigger = screen.getByRole("button", { name: "Advanced settings" });
    const panel = content(container);
    await userEvent.click(trigger);
    expect(panel.style.getPropertyValue("--zen-collapsible-content-height")).toMatch(/^[1-9]\d*px$/);
    expect(getComputedStyle(panel).animationName).toMatch(/^zen-accordion-down$/);
    await nextAnimationEnd(panel);
    await userEvent.click(trigger);
    expect(panel).toHaveAttribute("data-state", "closed");
    expect(getComputedStyle(panel).animationName).toMatch(/^zen-accordion-up$/);
    expect(screen.getByText("Retries, timeouts and backoff.")).toBeVisible();
    await nextAnimationEnd(panel);
    await fixture.whenStable();
    expect(panel).toHaveAttribute("hidden");
    expect(screen.queryByText("Retries, timeouts and backoff.")).toBeNull();
  });

  it("removes the content at once when nothing animates", async () => {
    const { container, fixture } = await render(markup("defaultOpen", 'style="animation: none"'), { imports });
    await userEvent.click(screen.getByRole("button", { name: "Advanced settings" }));
    await fixture.whenStable();
    expect(content(container)).toHaveAttribute("hidden");
    expect(screen.queryByText("Retries, timeouts and backoff.")).toBeNull();
  });

  it("forceMount keeps the children rendered (hidden) while closed", async () => {
    const { container } = await render(markup("", "forceMount"), { imports });
    expect(content(container)).not.toBeVisible();
    expect(container.querySelector("p")).not.toBeNull();
  });

  it("merges a caller's class into the trigger's and content's own", async () => {
    const { container } = await render(
      `<zen-collapsible defaultOpen class="zen-w-80">
         <button zenCollapsibleTrigger class="zen-text-sm zen-font-medium">T</button>
         <zen-collapsible-content class="zen-pt-2 zen-overflow-visible">C</zen-collapsible-content>
       </zen-collapsible>`,
      { imports },
    );
    const trigger = screen.getByRole("button", { name: "T" });
    expect(trigger).toHaveClass("zen-text-sm", "zen-font-medium", "zen-cursor-pointer", "zen-text-inherit");
    const panel = content(container);
    expect(panel).toHaveClass("zen-pt-2", "zen-overflow-visible", "zen-text-sm");
    expect(panel).not.toHaveClass("zen-overflow-hidden");
    expect(root(container)).toHaveClass("zen-w-80");
  });
});
