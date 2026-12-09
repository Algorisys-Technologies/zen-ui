import { render, screen } from "@testing-library/angular";
import { MACHINE_STATES } from "@algorisys/zen-ui-core/machine-state";
import { StatePill } from "./state-pill";

const imports = [StatePill];

describe("StatePill", () => {
  it("state gives the label and the tone; the dot is hidden", async () => {
    const { container } = await render(`<zen-state-pill state="running" />`, { imports });
    const pill = container.querySelector("zen-state-pill")!;
    expect(pill).toHaveTextContent("Running");
    expect(pill).toHaveAttribute("data-tone", "running");
    expect(pill).toHaveAttribute("data-state", "running");
    expect(pill).toHaveClass("zen-bg-zen-state-running-soft", "zen-text-zen-state-running-soft-fg", "zen-text-sm");
    const dot = pill.querySelector("span")!;
    expect(dot).toHaveAttribute("aria-hidden", "true");
    expect(dot).toHaveClass("zen-bg-zen-state-running", "zen-h-2", "zen-w-2");
  });

  it("stopped, fault and waiting share the down tone", async () => {
    const { container } = await render(
      `<zen-state-pill state="stopped" /><zen-state-pill state="fault" /><zen-state-pill state="waiting" />`,
      { imports },
    );
    const tones = [...container.querySelectorAll("zen-state-pill")].map((p) => p.getAttribute("data-tone"));
    expect(tones).toEqual(["down", "down", "down"]);
  });

  it("unknown is a dashed outline with an outlined dot, labelled No data", async () => {
    const { container } = await render(`<zen-state-pill state="unknown" />`, { imports });
    const pill = container.querySelector("zen-state-pill")!;
    expect(pill).toHaveTextContent("No data");
    expect(pill).toHaveClass("zen-border-dashed", "zen-border-zen-state-unknown");
    expect(getComputedStyle(pill).borderTopStyle).toBe("dashed");
    expect(pill.querySelector("span")).toHaveClass("zen-border-solid");
  });

  it("children replace the label; the colour still comes from state", async () => {
    const { container } = await render(`<zen-state-pill state="stopped">Jam at infeed</zen-state-pill>`, { imports });
    const pill = container.querySelector("zen-state-pill")!;
    expect(pill.textContent).toBe("Jam at infeed");
    expect(pill).toHaveAttribute("data-tone", "down");
  });

  it("tone wins over state and needs no state; no tone attribute leaks onto the host", async () => {
    const { container } = await render(
      `<zen-state-pill tone="planned">Held</zen-state-pill><zen-state-pill state="running" tone="down">x</zen-state-pill>`,
      { imports },
    );
    const [held, mixed] = container.querySelectorAll("zen-state-pill");
    expect(held).toHaveAttribute("data-tone", "planned");
    expect(held).not.toHaveAttribute("data-state");
    expect(held).not.toHaveAttribute("tone");
    expect(mixed).toHaveAttribute("data-tone", "down");
  });

  it("sm is the dense size; class merges through cn()", async () => {
    const { container } = await render(`<zen-state-pill state="setup" size="sm" class="zen-text-base x" />`, { imports });
    const pill = container.querySelector("zen-state-pill")!;
    expect(pill).toHaveClass("zen-gap-1", "zen-px-1.5", "zen-text-base", "x");
    expect(pill).not.toHaveClass("zen-text-xs");
    expect(pill.querySelector("span")).toHaveClass("zen-h-1.5");
    expect(getComputedStyle(pill).display).toBe("inline-flex");
  });

  it("every shared state renders a non-empty label", async () => {
    await render(`@for (s of states; track s) { <zen-state-pill [state]="s" /> }`, {
      imports,
      componentProperties: { states: MACHINE_STATES },
    });
    const labels = [...document.querySelectorAll("zen-state-pill")].map((p) => p.textContent?.trim());
    expect(labels).toHaveLength(MACHINE_STATES.length);
    expect(labels.every((l) => !!l && !l.startsWith("machineState."))).toBe(true);
    expect(screen.getByText("Maintenance")).toBeInTheDocument();
  });
});
