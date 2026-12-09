import { Component, signal } from "@angular/core";
import { render, screen } from "@testing-library/angular";
import userEvent from "@testing-library/user-event";
import { userEvent as realUser } from "vitest/browser";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "./accordion";

const imports = [Accordion, AccordionItem, AccordionTrigger, AccordionContent];
const markup = (attrs = 'type="single"', disabledItem = "") => `
  <zen-accordion ${attrs}>
    <zen-accordion-item value="a">
      <zen-accordion-trigger>Alpha</zen-accordion-trigger>
      <zen-accordion-content>Panel A</zen-accordion-content>
    </zen-accordion-item>
    <zen-accordion-item value="b">
      <zen-accordion-trigger>Beta</zen-accordion-trigger>
      <zen-accordion-content>Panel B</zen-accordion-content>
    </zen-accordion-item>
    <zen-accordion-item value="c" ${disabledItem}>
      <zen-accordion-trigger>Gamma</zen-accordion-trigger>
      <zen-accordion-content>Panel C</zen-accordion-content>
    </zen-accordion-item>
    <zen-accordion-item value="d">
      <zen-accordion-trigger>Delta</zen-accordion-trigger>
      <zen-accordion-content>Panel D</zen-accordion-content>
    </zen-accordion-item>
  </zen-accordion>`;

const trigger = (name: string) => screen.getByRole("button", { name });
const nextAnimationEnd = (el: HTMLElement) =>
  new Promise<void>((resolve) => el.addEventListener("animationend", () => resolve(), { once: true }));

describe("Accordion", () => {
  it("wires heading > button and a labelled region, as Radix does", async () => {
    await render(markup('type="single" defaultValue="a"'), { imports });
    const alpha = trigger("Alpha");
    expect(alpha.parentElement!.tagName).toBe("H3");
    expect(screen.getByRole("heading", { level: 3, name: "Alpha" })).toBeInTheDocument();
    expect(alpha).toHaveAttribute("type", "button");
    expect(alpha).toHaveAttribute("aria-expanded", "true");
    const region = screen.getByRole("region", { name: "Alpha" });
    expect(alpha.getAttribute("aria-controls")).toBe(region.id);
    expect(region.getAttribute("aria-labelledby")).toBe(alpha.id);
    expect(region).toHaveTextContent("Panel A");
    for (const el of [alpha, alpha.parentElement!, region]) {
      expect(el).toHaveAttribute("data-state", "open");
      expect(el).toHaveAttribute("data-orientation", "vertical");
    }
    expect(trigger("Beta")).toHaveAttribute("aria-expanded", "false");
    // As Radix: aria-controls only while the content it names is open.
    expect(trigger("Beta")).not.toHaveAttribute("aria-controls");
    // Only the open item's content is in the page.
    expect(screen.queryByText("Panel B")).toBeNull();
  });

  it("single: opening one closes the other; not collapsible by default (aria-disabled on the open trigger)", async () => {
    await render(markup(), { imports });
    await userEvent.click(trigger("Alpha"));
    expect(trigger("Alpha")).toHaveAttribute("aria-expanded", "true");
    expect(trigger("Alpha")).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(trigger("Beta"));
    expect(trigger("Beta")).toHaveAttribute("aria-expanded", "true");
    expect(trigger("Alpha")).toHaveAttribute("aria-expanded", "false");
    expect(trigger("Alpha")).not.toHaveAttribute("aria-disabled");
    await userEvent.click(trigger("Beta"));
    expect(trigger("Beta")).toHaveAttribute("aria-expanded", "true");
  });

  it("single + collapsible: the open item closes on its own trigger", async () => {
    await render(markup('type="single" collapsible defaultValue="b"'), { imports });
    expect(trigger("Beta")).not.toHaveAttribute("aria-disabled");
    await userEvent.click(trigger("Beta"));
    expect(trigger("Beta")).toHaveAttribute("aria-expanded", "false");
  });

  it("multiple: several open at once, each toggles on its own", async () => {
    await render(markup('type="multiple" [defaultValue]="[\'a\', \'b\']"'), { imports });
    expect(trigger("Alpha")).toHaveAttribute("aria-expanded", "true");
    expect(trigger("Beta")).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(trigger("Delta"));
    expect(trigger("Delta")).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(trigger("Alpha"));
    expect(trigger("Alpha")).toHaveAttribute("aria-expanded", "false");
    expect(trigger("Beta")).toHaveAttribute("aria-expanded", "true");
  });

  it("a disabled item is locked closed and marked", async () => {
    await render(markup('type="single" collapsible', "disabled"), { imports });
    const gamma = trigger("Gamma");
    expect(gamma).toBeDisabled();
    expect(gamma).toHaveAttribute("data-disabled", "");
    expect(document.querySelectorAll("zen-accordion-item")[2]).toHaveAttribute("data-disabled", "");
    gamma.click();
    await new Promise((r) => setTimeout(r));
    expect(gamma).toHaveAttribute("aria-expanded", "false");
  });

  it("disabled on the root disables every item", async () => {
    await render(markup('type="single" disabled'), { imports });
    for (const name of ["Alpha", "Beta", "Gamma", "Delta"]) expect(trigger(name)).toBeDisabled();
  });

  it("ArrowDown/ArrowUp move between triggers, skip disabled, wrap; Home/End; every trigger stays a tab stop", async () => {
    await render(markup('type="single" collapsible', "disabled"), { imports });
    for (const name of ["Alpha", "Beta", "Delta"]) expect(trigger(name)).not.toHaveAttribute("tabindex", "-1");
    trigger("Beta").focus();
    await realUser.keyboard("{ArrowDown}");
    expect(trigger("Delta")).toHaveFocus();
    await realUser.keyboard("{ArrowDown}");
    expect(trigger("Alpha")).toHaveFocus();
    await realUser.keyboard("{ArrowUp}");
    expect(trigger("Delta")).toHaveFocus();
    await realUser.keyboard("{Home}");
    expect(trigger("Alpha")).toHaveFocus();
    await realUser.keyboard("{End}");
    expect(trigger("Delta")).toHaveFocus();
    // Vertical: the horizontal arrows do nothing.
    await realUser.keyboard("{ArrowRight}");
    expect(trigger("Delta")).toHaveFocus();
    // Moving focus does not open anything.
    expect(trigger("Delta")).toHaveAttribute("aria-expanded", "false");
  });

  it("Enter and Space toggle the focused item", async () => {
    await render(markup('type="single" collapsible'), { imports });
    trigger("Beta").focus();
    await realUser.keyboard("{Enter}");
    await vi.waitFor(() => expect(trigger("Beta")).toHaveAttribute("aria-expanded", "true"));
    await realUser.keyboard(" ");
    await vi.waitFor(() => expect(trigger("Beta")).toHaveAttribute("aria-expanded", "false"));
  });

  it("horizontal orientation uses Left/Right, flipped in RTL", async () => {
    await render(markup('type="single" orientation="horizontal" dir="rtl"'), { imports });
    expect(trigger("Alpha")).toHaveAttribute("data-orientation", "horizontal");
    trigger("Alpha").focus();
    await realUser.keyboard("{ArrowLeft}");
    expect(trigger("Beta")).toHaveFocus();
    await realUser.keyboard("{ArrowDown}");
    expect(trigger("Beta")).toHaveFocus();
  });

  it("[(value)] is controlled and two-way (single)", async () => {
    @Component({
      imports,
      template: `
        <button type="button" (click)="v.set('d')">open delta</button>
        <zen-accordion type="single" collapsible [(value)]="v">
          <zen-accordion-item value="a"><zen-accordion-trigger>Alpha</zen-accordion-trigger><zen-accordion-content>A</zen-accordion-content></zen-accordion-item>
          <zen-accordion-item value="d"><zen-accordion-trigger>Delta</zen-accordion-trigger><zen-accordion-content>D</zen-accordion-content></zen-accordion-item>
        </zen-accordion>
        <output>[{{ v() }}]</output>`,
    })
    class Host {
      v = signal<string | string[] | undefined>("a");
    }
    await render(Host);
    expect(trigger("Alpha")).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(screen.getByRole("button", { name: "open delta" }));
    expect(trigger("Delta")).toHaveAttribute("aria-expanded", "true");
    expect(trigger("Alpha")).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(trigger("Delta"));
    // Radix's single value when nothing is open is "".
    expect(screen.getByRole("status")).toHaveTextContent("[]");
    await userEvent.click(trigger("Alpha"));
    expect(screen.getByRole("status")).toHaveTextContent("[a]");
  });

  it("(valueChange) reports an array for multiple", async () => {
    const changes: unknown[] = [];
    await render(markup('type="multiple" (valueChange)="onChange($event)"'), {
      imports,
      componentProperties: { onChange: (v: unknown) => changes.push(v) },
    });
    await userEvent.click(trigger("Alpha"));
    await userEvent.click(trigger("Beta"));
    await userEvent.click(trigger("Alpha"));
    expect(changes).toEqual([["a"], ["a", "b"], ["b"]]);
  });

  it("keeps the content until the exit animation ENDS, with its height published", async () => {
    const { fixture } = await render(markup('type="single" collapsible'), { imports });
    await userEvent.click(trigger("Alpha"));
    const region = screen.getByRole("region", { name: "Alpha" });
    expect(region.style.getPropertyValue("--zen-collapsible-content-height")).toMatch(/^[1-9]\d*px$/);
    expect(getComputedStyle(region).animationName).toMatch(/^zen-accordion-down$/);
    await nextAnimationEnd(region);
    await userEvent.click(trigger("Alpha"));
    expect(region).toHaveAttribute("data-state", "closed");
    expect(getComputedStyle(region).animationName).toMatch(/^zen-accordion-up$/);
    expect(screen.getByText("Panel A")).toBeVisible();
    await nextAnimationEnd(region);
    await fixture.whenStable();
    expect(region).toHaveAttribute("hidden");
    expect(screen.queryByText("Panel A")).toBeNull();
  });

  it("an item open at mount does not animate in", async () => {
    await render(markup('type="single" defaultValue="a"'), { imports });
    expect(getComputedStyle(screen.getByRole("region", { name: "Alpha" })).animationName).toBe("none");
  });

  it("removes the content at once when nothing animates", async () => {
    const { fixture } = await render(
      `<zen-accordion type="single" collapsible defaultValue="a">
         <zen-accordion-item value="a">
           <zen-accordion-trigger>Alpha</zen-accordion-trigger>
           <zen-accordion-content style="animation: none">Panel A</zen-accordion-content>
         </zen-accordion-item>
       </zen-accordion>`,
      { imports },
    );
    await userEvent.click(trigger("Alpha"));
    await fixture.whenStable();
    expect(screen.queryByText("Panel A")).toBeNull();
  });

  it("puts a caller's class where React does: item on the item, trigger on the button, content on the inner div", async () => {
    const { container } = await render(
      `<zen-accordion type="single" defaultValue="a" class="zen-w-full">
         <zen-accordion-item value="a" class="zen-border-b-2">
           <zen-accordion-trigger class="zen-py-4">Alpha</zen-accordion-trigger>
           <zen-accordion-content class="zen-pb-6">Panel A</zen-accordion-content>
         </zen-accordion-item>
       </zen-accordion>`,
      { imports },
    );
    expect(container.querySelector("zen-accordion")).toHaveClass("zen-w-full");
    const item = container.querySelector("zen-accordion-item")!;
    expect(item).toHaveClass("zen-border-b-2", "zen-border-zen-border");
    expect(item).not.toHaveClass("zen-border-b");
    const button = trigger("Alpha");
    expect(button).toHaveClass("zen-py-4", "zen-flex-1");
    expect(button).not.toHaveClass("zen-py-3");
    const region = screen.getByRole("region", { name: "Alpha" });
    expect(region).not.toHaveClass("zen-pb-6");
    const inner = screen.getByText("Panel A");
    expect(inner).toHaveClass("zen-pb-6", "zen-px-1");
    expect(inner).not.toHaveClass("zen-pb-3");
    // The chevron is appended and rotates on open.
    expect(button.querySelector("svg.zen-acc-chevron")).toHaveAttribute("aria-hidden", "true");
  });
});
