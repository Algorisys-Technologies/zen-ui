import { Component, signal } from "@angular/core";
import { render, screen } from "@testing-library/angular";
import userEvent from "@testing-library/user-event";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs";

const imports = [Tabs, TabsList, TabsTrigger, TabsContent];
const markup = (attrs = 'defaultValue="a"', list = "") => `
  <zen-tabs ${attrs}>
    <zen-tabs-list ${list}>
      <button zenTabsTrigger value="a">Alpha</button>
      <button zenTabsTrigger value="b">Beta</button>
      <button zenTabsTrigger value="c" disabled>Gamma</button>
      <button zenTabsTrigger value="d">Delta</button>
    </zen-tabs-list>
    <zen-tabs-content value="a">Panel A</zen-tabs-content>
    <zen-tabs-content value="b">Panel B</zen-tabs-content>
    <zen-tabs-content value="c">Panel C</zen-tabs-content>
    <zen-tabs-content value="d">Panel D</zen-tabs-content>
  </zen-tabs>`;

describe("Tabs", () => {
  it("wires tablist / tab / tabpanel with aria-controls and aria-labelledby", async () => {
    await render(markup(), { imports });
    expect(screen.getByRole("tablist")).toHaveAttribute("aria-orientation", "horizontal");
    const tab = screen.getByRole("tab", { name: "Alpha" });
    expect(tab).toHaveAttribute("aria-selected", "true");
    expect(tab).toHaveAttribute("data-state", "active");
    const panel = screen.getByRole("tabpanel", { name: "Alpha" });
    expect(panel).toHaveTextContent("Panel A");
    expect(tab.getAttribute("aria-controls")).toBe(panel.id);
  });

  it("shows only the active panel, and hides the rest even against a display utility", async () => {
    await render(markup(), { imports });
    expect(screen.getAllByRole("tabpanel")).toHaveLength(1);
    const hidden = screen.getByText("Panel B");
    expect(hidden).toHaveAttribute("hidden");
    expect(hidden).toHaveClass("zen-hidden");
    expect(hidden).not.toHaveClass("zen-block");
  });

  it("clicking selects", async () => {
    await render(markup(), { imports });
    await userEvent.click(screen.getByRole("tab", { name: "Beta" }));
    expect(screen.getByRole("tab", { name: "Beta" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Panel B");
  });

  it("is ONE tab stop, on the selected tab", async () => {
    await render(`<button>before</button>${markup('defaultValue="b"')}`, { imports });
    await vi.waitFor(() => expect(screen.getByRole("tab", { name: "Beta" })).toHaveAttribute("tabindex", "0"));
    expect(screen.getByRole("tab", { name: "Alpha" })).toHaveAttribute("tabindex", "-1");
    screen.getByRole("button", { name: "before" }).focus();
    await userEvent.tab();
    expect(screen.getByRole("tab", { name: "Beta" })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole("tabpanel")).toHaveFocus();
  });

  it("arrows move and select (automatic), skip disabled, wrap, Home/End", async () => {
    await render(markup('defaultValue="b"'), { imports });
    screen.getByRole("tab", { name: "Beta" }).focus();
    await userEvent.keyboard("{ArrowRight}");
    const delta = screen.getByRole("tab", { name: "Delta" });
    expect(delta).toHaveFocus();
    expect(delta).toHaveAttribute("aria-selected", "true");
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Alpha" })).toHaveFocus();
    await userEvent.keyboard("{End}");
    expect(delta).toHaveFocus();
    await userEvent.keyboard("{Home}");
    expect(screen.getByRole("tab", { name: "Alpha" })).toHaveFocus();
  });

  it("manual activation moves focus without selecting", async () => {
    await render(markup('defaultValue="a" activationMode="manual"'), { imports });
    screen.getByRole("tab", { name: "Alpha" }).focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Beta" })).toHaveFocus();
    expect(screen.getByRole("tab", { name: "Alpha" })).toHaveAttribute("aria-selected", "true");
    await userEvent.keyboard("{Enter}");
    expect(screen.getByRole("tab", { name: "Beta" })).toHaveAttribute("aria-selected", "true");
  });

  it("RTL flips the horizontal arrows", async () => {
    await render(markup('defaultValue="a" dir="rtl"'), { imports });
    screen.getByRole("tab", { name: "Alpha" }).focus();
    await userEvent.keyboard("{ArrowLeft}");
    expect(screen.getByRole("tab", { name: "Beta" })).toHaveFocus();
  });

  it("vertical orientation uses Up/Down and reports it", async () => {
    await render(markup('defaultValue="a" orientation="vertical"'), { imports });
    expect(screen.getByRole("tablist")).toHaveAttribute("aria-orientation", "vertical");
    screen.getByRole("tab", { name: "Alpha" }).focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Alpha" })).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    expect(screen.getByRole("tab", { name: "Beta" })).toHaveFocus();
  });

  it("[(value)] is controlled and two-way", async () => {
    @Component({
      imports,
      template: `
        <zen-tabs [(value)]="v">
          <zen-tabs-list>
            <button zenTabsTrigger value="a">Alpha</button>
            <button zenTabsTrigger value="d">Delta</button>
          </zen-tabs-list>
          <zen-tabs-content value="a">Panel A</zen-tabs-content>
          <zen-tabs-content value="d">Panel D</zen-tabs-content>
        </zen-tabs>
        <output>{{ v() }}</output>`,
    })
    class Host {
      v = signal("d");
    }
    await render(Host);
    expect(screen.getByRole("tab", { name: "Delta" })).toHaveAttribute("aria-selected", "true");
    await userEvent.click(screen.getByRole("tab", { name: "Alpha" }));
    expect(screen.getByRole("status")).toHaveTextContent("a");
  });

  it("variant on the list reaches the triggers; a trigger's own wins", async () => {
    await render(
      `<zen-tabs defaultValue="a"><zen-tabs-list variant="pills">
         <button zenTabsTrigger value="a">A</button>
         <button zenTabsTrigger value="b" variant="underline">B</button>
       </zen-tabs-list></zen-tabs>`,
      { imports },
    );
    expect(screen.getByRole("tablist")).toHaveClass("zen-bg-zen-muted");
    expect(screen.getByRole("tab", { name: "A" })).toHaveClass("zen-rounded-zen-sm");
    expect(screen.getByRole("tab", { name: "B" })).toHaveClass("zen-border-b-2");
  });
});
