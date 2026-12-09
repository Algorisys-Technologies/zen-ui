import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { PRODUCTION_DRAG_TYPE } from "@algorisys/zen-ui-core/reschedule";
import { ScheduleBacklog, type BacklogItem } from "./schedule-backlog";

const NOW = new Date(2026, 6, 21, 10, 30);
const ITEMS: BacklogItem[] = [
  { id: "b1", name: "Spacer", order: "WO-1", runMinutes: 180, due: new Date(2026, 6, 22, 17) },
  { id: "b2", name: "Shaft", order: "WO-2", runMinutes: 240, due: new Date(2026, 6, 21, 9) },
  { id: "b3", name: "Plate", order: "WO-3", runMinutes: 120 },
];
const LEAVES = [
  { id: "cnc3", name: "CNC-3" },
  { id: "grind", name: "Grinding" },
];

let ngErrors: string[] = [];
const realError = console.error;
beforeEach(() => {
  ngErrors = [];
  console.error = (...args: unknown[]) => {
    if (args.some((a) => String(a).includes("NG0"))) ngErrors.push(args.map(String).join(" "));
    realError(...args);
  };
});
afterEach(() => {
  console.error = realError;
  expect(ngErrors).toEqual([]);
});

const backlog = (props: Record<string, unknown> = {}, extra = "") =>
  render(`<zen-schedule-backlog [items]="items" [resources]="leaves" [now]="now" (place)="placed($event)" ${extra} />`, {
    imports: [ScheduleBacklog],
    componentProperties: { items: ITEMS, leaves: LEAVES, now: NOW, placed: vi.fn(), ...props },
  });
const names = () => [...document.querySelectorAll("li[data-backlog-item]")].map((li) => li.getAttribute("data-backlog-item"));

describe("ScheduleBacklog", () => {
  it("a labelled region; overdue work first, then by due date, undated last", async () => {
    await backlog();
    expect(screen.getByRole("region", { name: "Unscheduled work" })).toBeInTheDocument();
    expect(names()).toEqual(["b2", "b1", "b3"]);
    expect(screen.getByText("3 jobs to schedule")).toBeInTheDocument();
    const shaft = document.querySelector('[data-backlog-item="b2"]')!;
    expect(shaft).toHaveClass("zen-border-zen-error");
    expect(shaft.textContent).toContain("Overdue · Due");
    expect(shaft.textContent).toContain("WO-2 · 4h");
  });

  it("Place asks for a work centre and books it at the end", async () => {
    const placed = vi.fn();
    await backlog({ placed });
    const shaft = document.querySelector<HTMLElement>('[data-backlog-item="b2"]')!;
    await realUser.click(shaft.querySelector("button")!);
    const confirm = screen.getByRole("button", { name: "Place after its last job" });
    expect(confirm).toBeDisabled();
    await realUser.selectOptions(screen.getByRole("combobox", { name: "Work centre" }), "grind");
    expect(confirm).toBeEnabled();
    await realUser.click(confirm);
    expect(placed).toHaveBeenCalledWith({ operationId: "b2", resourceId: "grind" });
    expect(screen.queryByRole("button", { name: "Place after its last job" })).toBeNull();
  });

  it("Cancel closes the picker without placing", async () => {
    const placed = vi.fn();
    await backlog({ placed });
    await realUser.click(screen.getAllByRole("button", { name: "Place" })[0]);
    await realUser.click(screen.getByRole("button", { name: "Cancel" }));
    expect(placed).not.toHaveBeenCalled();
    expect(screen.getAllByRole("button", { name: "Place" })).toHaveLength(3);
  });

  it("each item drags its id under PRODUCTION_DRAG_TYPE", async () => {
    await backlog();
    const li = document.querySelector<HTMLElement>('[data-backlog-item="b3"]')!;
    expect(li).toHaveAttribute("draggable", "true");
    const data = new DataTransfer();
    li.dispatchEvent(new DragEvent("dragstart", { bubbles: true, dataTransfer: data }));
    expect(data.getData(PRODUCTION_DRAG_TYPE)).toBe("b3");
    expect(data.getData("text/plain")).toBe("Plate");
  });

  it("empty says everything is scheduled; class lands on the section", async () => {
    await backlog({ items: [] }, `class="zen-w-72"`);
    expect(screen.getByText("Everything is scheduled.")).toBeInTheDocument();
    expect(screen.getByRole("region")).toHaveClass("zen-w-72", "zen-flex-col");
  });
});
