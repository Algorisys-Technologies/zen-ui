import { render, screen } from "@testing-library/angular";
import userEvent from "@testing-library/user-event";
import { userEvent as realUser } from "vitest/browser";
import { MessagePopover, type Message } from "./message-popover";

const imports = [MessagePopover];

const MESSAGES: Message[] = [
  { id: "1", type: "error", title: "VAT number is not valid", subtitle: "VAT number", description: "Expected 9 digits.", targetId: "f-vat" },
  { id: "2", type: "warning", title: "Contact email is missing", subtitle: "Contact email", targetId: "f-contact" },
  { id: "3", type: "info", title: "Payment terms default to NET 30" },
];

const settle = () => new Promise((r) => setTimeout(r, 60));
const panel = () => document.querySelector<HTMLElement>("zen-popover-panel");
const trigger = () => document.querySelector<HTMLButtonElement>("zen-message-popover button")!;
const rows = () => [...(panel()?.querySelectorAll<HTMLButtonElement>("ul > li > button") ?? [])];

async function open() {
  await userEvent.click(trigger());
  await settle();
}

describe("MessagePopover", () => {
  it("the trigger counts the messages and reports the worst severity", async () => {
    await render(`<zen-message-popover [messages]="m" />`, { imports, componentProperties: { m: MESSAGES } });
    const t = trigger();
    expect(t).toHaveAttribute("aria-label", "3 messages, most severe: error");
    expect(t.textContent?.trim()).toBe("3");
    expect(t.querySelector("svg")!.getAttribute("class")).toContain("zen-text-zen-error");
    expect(t).toHaveAttribute("aria-haspopup", "dialog");
  });

  it("warning is the worst when there are no errors; one message is singular", async () => {
    await render(`<zen-message-popover [messages]="m" />`, {
      imports,
      componentProperties: { m: [MESSAGES[1]!] },
    });
    expect(trigger()).toHaveAttribute("aria-label", "1 message, most severe: warning");
    expect(trigger().querySelector("svg")!.getAttribute("class")).toContain("zen-text-zen-warning");
  });

  it("opens a 320px unpadded panel aligned to the trigger's start, listing every message", async () => {
    await render(`<zen-message-popover [messages]="m" />`, { imports, componentProperties: { m: MESSAGES } });
    await open();
    const p = panel()!;
    expect(p.className).toContain("zen-w-80");
    expect(p.className).toContain("zen-p-0");
    expect(p).toHaveAttribute("data-align", "start");
    expect(Math.round(p.getBoundingClientRect().width)).toBe(320);
    expect(Math.round(p.getBoundingClientRect().left)).toBe(Math.round(trigger().getBoundingClientRect().left));
    expect(rows().map((r) => r.textContent)).toEqual([
      expect.stringContaining("VAT number is not valid"),
      expect.stringContaining("Contact email is missing"),
      expect.stringContaining("Payment terms default to NET 30"),
    ]);
    expect(rows()[0]!.textContent).toContain("Expected 9 digits.");
    // Rows with a target get the chevron and a pointer; the info row does not.
    expect(rows()[0]!.querySelectorAll("svg").length).toBe(2);
    expect(rows()[2]!.querySelectorAll("svg").length).toBe(1);
    expect(rows()[2]!.className).toContain("zen-cursor-default");
  });

  it("the body scrolls at maxBodyHeight", async () => {
    await render(`<zen-message-popover [messages]="m" [maxBodyHeight]="100" />`, {
      imports,
      componentProperties: { m: MESSAGES },
    });
    await open();
    const body = panel()!.querySelector<HTMLElement>(".zen-overflow-y-auto")!;
    expect(body.style.maxHeight).toBe("100px");
    expect(body.getBoundingClientRect().height).toBeLessThanOrEqual(100);
  });

  it("filter chips appear with more than one severity and filter the list", async () => {
    await render(`<zen-message-popover [messages]="m" />`, { imports, componentProperties: { m: MESSAGES } });
    await open();
    const group = screen.getByRole("group", { name: "Filter by severity" });
    const chips = [...group.querySelectorAll("button")];
    expect(chips.map((c) => c.textContent?.trim())).toEqual(["All 3", "1", "1", "1"]);
    expect(chips[0]).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(chips[2]!);
    expect(chips[2]).toHaveAttribute("aria-pressed", "true");
    expect(chips[0]).toHaveAttribute("aria-pressed", "false");
    expect(rows().length).toBe(1);
    expect(rows()[0]!.textContent).toContain("Contact email is missing");
  });

  it("no filter row when only one severity is present", async () => {
    await render(`<zen-message-popover [messages]="m" />`, {
      imports,
      componentProperties: { m: [MESSAGES[0]!, { ...MESSAGES[0]!, id: "x" }] },
    });
    await open();
    expect(screen.queryByRole("group")).toBeNull();
    expect(rows().length).toBe(2);
  });

  it("a filter for a severity that disappears resets to All", async () => {
    const { rerender } = await render(`<zen-message-popover [messages]="m" />`, {
      imports,
      componentProperties: { m: MESSAGES },
    });
    await open();
    const group = screen.getByRole("group");
    await userEvent.click(group.querySelectorAll("button")[1]!); // error
    expect(rows().length).toBe(1);
    await rerender({ componentProperties: { m: MESSAGES.filter((x) => x.type !== "error") } });
    await settle();
    expect(rows().length).toBe(2);
    expect(screen.getByRole("group").querySelector("button")).toHaveAttribute("aria-pressed", "true");
  });

  it("clicking a message closes the panel, focuses its field, and emits messageSelect", async () => {
    const selected: Message[] = [];
    await render(
      `<zen-message-popover [messages]="m" (messageSelect)="sel($event)" />
       <input id="f-vat" /><div id="f-contact">not focusable</div>`,
      { imports, componentProperties: { m: MESSAGES, sel: (x: Message) => selected.push(x) } },
    );
    await open();
    await realUser.click(rows()[0]!);
    await settle();
    expect(panel()).toBeNull();
    expect(selected.map((x) => x.id)).toEqual(["1"]);
    expect(document.activeElement).toBe(document.getElementById("f-vat"));
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
  });

  it("a non-focusable target gets a temporary tabindex, removed on blur", async () => {
    await render(
      `<zen-message-popover [messages]="m" /><div id="f-contact">not focusable</div><button>other</button>`,
      { imports, componentProperties: { m: MESSAGES } },
    );
    await open();
    await realUser.click(rows()[1]!);
    await settle();
    const target = document.getElementById("f-contact")!;
    expect(document.activeElement).toBe(target);
    expect(target).toHaveAttribute("tabindex", "-1");
    screen.getByRole("button", { name: "other" }).focus();
    expect(target).not.toHaveAttribute("tabindex");
  });

  it("disableNavigation: the row still emits, the panel stays open and focus does not move", async () => {
    const selected: string[] = [];
    await render(
      `<zen-message-popover [messages]="m" disableNavigation (messageSelect)="sel($event)" /><input id="f-vat" />`,
      { imports, componentProperties: { m: MESSAGES, sel: (x: Message) => selected.push(x.id) } },
    );
    await open();
    await userEvent.click(rows()[0]!);
    await settle();
    expect(selected).toEqual(["1"]);
    expect(panel()).not.toBeNull();
    expect(document.activeElement).not.toBe(document.getElementById("f-vat"));
    // No chevron when navigation is off.
    expect(rows()[0]!.querySelectorAll("svg").length).toBe(1);
  });

  it("a row without a target does not close the panel", async () => {
    await render(`<zen-message-popover [messages]="m" />`, { imports, componentProperties: { m: MESSAGES } });
    await open();
    await userEvent.click(rows()[2]!);
    await settle();
    expect(panel()).not.toBeNull();
  });

  it("empty: trigger says No messages, the panel shows emptyMessage, the info icon is muted", async () => {
    await render(`<zen-message-popover [messages]="[]" emptyMessage="Nothing to fix" />`, { imports });
    expect(trigger()).toHaveAttribute("aria-label", "No messages");
    expect(trigger().textContent?.trim()).toBe("0");
    expect(trigger().querySelector("svg")!.getAttribute("class")).toContain("zen-text-zen-muted-fg");
    await open();
    expect(panel()!.textContent).toContain("Nothing to fix");
  });

  it("triggerLabel overrides the label; class lands on the trigger, not the host", async () => {
    await render(`<zen-message-popover [messages]="m" triggerLabel="Problems" class="extra-cls" />`, {
      imports,
      componentProperties: { m: MESSAGES },
    });
    expect(trigger()).toHaveAttribute("aria-label", "Problems");
    expect(trigger().className).toContain("extra-cls");
    expect(trigger().className).toContain("zen-rounded-zen-md");
    expect(document.querySelector("zen-message-popover")!.getAttribute("class")).toBeNull();
  });

  it("title/subtitle/description accept a template given the message", async () => {
    await render(
      `<ng-template #t let-m><b class="tpl">Rich {{ m.id }}</b></ng-template>
       <zen-message-popover [messages]="[{ id: 'z', type: 'success', title: t }]" />`,
      { imports },
    );
    await open();
    expect(panel()!.querySelector("b.tpl")?.textContent).toBe("Rich z");
  });
});
