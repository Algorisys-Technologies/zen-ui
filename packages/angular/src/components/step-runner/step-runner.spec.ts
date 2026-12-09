import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import type { StepRecord } from "@algorisys/zen-ui-core/step-runner";
import { StepRunner, type StepRunnerStep } from "./step-runner";

const imports = [StepRunner];
const steps: StepRunnerStep[] = [
  { id: "load", title: "Load the blank", instructions: "Seat the blank against both pins." },
  {
    id: "guards",
    title: "Check the guards",
    checklist: [
      { id: "curtain", label: "Light curtain" },
      { id: "door", label: "Rear door" },
    ],
  },
  {
    id: "first-off",
    title: "First-off measurement",
    measure: { label: "Bore diameter", unit: "mm", spec: { nominal: 10, lower: 9.9, upper: 10.1 } },
  },
  { id: "deburr", title: "Deburr edges", optional: true },
  { id: "unload", title: "Unload and stack" },
];
type Records = Record<string, StepRecord | undefined>;

const rail = () => [...document.querySelectorAll<HTMLButtonElement>("nav button")];
const railStatus = () => rail().map((b) => b.querySelector(".zen-text-xs")!.textContent!.trim());
const completeBtn = () => screen.getByRole("button", { name: "Complete step" });
const heading = () => screen.getByRole("heading", { level: 3 });
const live = () => document.querySelector("[aria-live]")!;

async function finishLoad() {
  await realUser.click(completeBtn());
  await expect.poll(() => heading().textContent).toBe("Check the guards");
}

describe("StepRunner", () => {
  it("starts on the first step; later steps are locked and disabled; nothing announced on mount", async () => {
    await render(`<zen-step-runner [steps]="steps" />`, { imports, componentProperties: { steps } });
    expect(screen.getByRole("navigation", { name: "Steps" })).toBeInTheDocument();
    expect(railStatus()).toEqual(["Current", "Locked", "Locked", "Locked", "Locked"]);
    expect(rail()[0]).toHaveAttribute("aria-current", "step");
    expect(rail()[0]).toHaveAttribute("aria-pressed", "true");
    expect(rail()[1]).toBeDisabled();
    expect(rail()[0].querySelector("span")).toHaveClass("zen-bg-zen-primary");
    expect(heading()).toHaveTextContent("Load the blank");
    expect(screen.getByText("Step 1 of 5 · Current")).toBeInTheDocument();
    expect(screen.getByText("Seat the blank against both pins.")).toBeInTheDocument();
    expect(live().textContent).toBe("");
    expect(completeBtn()).toHaveAttribute("aria-describedby", document.querySelector("p[id]")!.id);
  });

  it("complete: records it, moves on, announces the move, emits", async () => {
    const changes: Records[] = [];
    const done: unknown[] = [];
    await render(`<zen-step-runner [steps]="steps" (recordsChange)="changes.push($event)" (stepComplete)="done.push($event)" />`, {
      imports,
      componentProperties: { steps, changes, done },
    });
    await finishLoad();
    expect(changes).toHaveLength(1);
    expect(changes[0]["load"]).toMatchObject({ status: "done", checked: [], value: null });
    expect(done).toHaveLength(1);
    expect((done[0] as { step: StepRunnerStep }).step.id).toBe("load");
    expect(railStatus().slice(0, 2)).toEqual(["Done", "Current"]);
    expect(rail()[0].querySelector("svg")).not.toBeNull();
    expect(live().textContent).toBe("Step 2 of 5: Check the guards");
  });

  it("a checklist blocks completing until every item is ticked, and says why", async () => {
    await render(`<zen-step-runner [steps]="steps" />`, { imports, componentProperties: { steps } });
    await finishLoad();
    expect(completeBtn()).toBeDisabled();
    expect(screen.getByText("Tick every item to continue.")).toBeInTheDocument();
    const boxes = screen.getAllByRole("checkbox");
    expect(boxes.map((b) => b.getAttribute("aria-checked"))).toEqual(["false", "false"]);
    await realUser.click(boxes[0]);
    await expect.poll(() => boxes[0].getAttribute("aria-checked")).toBe("true");
    expect(boxes[0]).toHaveClass("zen-border-zen-success");
    expect(completeBtn()).toBeDisabled();
    await realUser.click(boxes[1]);
    await expect.poll(() => completeBtn().hasAttribute("disabled")).toBe(false);
    expect(document.querySelector(`#${completeBtn().getAttribute("aria-describedby")}`)!.textContent).toBe("");
  });

  it("a measurement must be entered and in tolerance", async () => {
    const records: Records = { load: { status: "done" }, guards: { status: "done" } };
    await render(`<zen-step-runner [steps]="steps" [records]="records" />`, { imports, componentProperties: { steps, records } });
    expect(heading()).toHaveTextContent("First-off measurement");
    expect(screen.getByText("Enter the reading to continue.")).toBeInTheDocument();
    const field = screen.getByRole("textbox", { name: /Bore diameter/ });
    await realUser.type(field, "10.3");
    await expect.poll(() => screen.queryByText("The reading is out of tolerance. Report an issue.")).not.toBeNull();
    expect(completeBtn()).toBeDisabled();
    await realUser.clear(field);
    await realUser.type(field, "10.02");
    await expect.poll(() => completeBtn().hasAttribute("disabled")).toBe(false);
  });

  it("allowFailedMeasurement lets an out-of-tolerance reading complete", async () => {
    const records: Records = { load: { status: "done" }, guards: { status: "done" } };
    await render(`<zen-step-runner [steps]="steps" [records]="records" allowFailedMeasurement />`, {
      imports,
      componentProperties: { steps, records },
    });
    await realUser.type(screen.getByRole("textbox", { name: /Bore diameter/ }), "10.3");
    await expect.poll(() => completeBtn().hasAttribute("disabled")).toBe(false);
  });

  it("only optional steps offer Skip; skipping settles them", async () => {
    const changes: Records[] = [];
    const records: Records = { load: { status: "done" }, guards: { status: "done" }, "first-off": { status: "done", value: 10 } };
    await render(`<zen-step-runner [steps]="steps" [(records)]="records" (recordsChange)="changes.push($event)" />`, {
      imports,
      componentProperties: { steps, records, changes },
    });
    expect(heading()).toHaveTextContent("Deburr edges");
    await realUser.click(screen.getByRole("button", { name: "Skip" }));
    await expect.poll(() => heading().textContent).toBe("Unload and stack");
    expect(changes.at(-1)!["deburr"]!.status).toBe("skipped");
    expect(railStatus()[3]).toBe("Skipped");
    expect(screen.queryByRole("button", { name: "Skip" })).toBeNull();
  });

  it("report issue: the step stays current, marked, and the caller is told", async () => {
    const issues: StepRunnerStep[] = [];
    await render(`<zen-step-runner [steps]="steps" (reportIssue)="issues.push($event)" />`, {
      imports,
      componentProperties: { steps, issues },
    });
    await realUser.click(screen.getByRole("button", { name: "Report issue" }));
    await expect.poll(() => railStatus()[0]).toBe("Issue reported");
    expect(issues.map((s) => s.id)).toEqual(["load"]);
    expect(screen.getByText(/An issue is reported on this step/)).toHaveClass("zen-bg-zen-error-soft");
    expect(rail()[0].querySelector("span")).toHaveClass("zen-border-zen-error");
    expect(rail()[1]).toBeDisabled();
    // Completing clears it.
    await finishLoad();
    expect(railStatus()[0]).toBe("Done");
  });

  it("a done step can be reviewed, read-only, with a way back", async () => {
    await render(`<zen-step-runner [steps]="steps" />`, { imports, componentProperties: { steps } });
    await finishLoad();
    await realUser.click(rail()[0]);
    await expect.poll(() => heading().textContent).toBe("Load the blank");
    expect(rail()[0]).toHaveAttribute("aria-pressed", "true");
    expect(rail()[1]).toHaveAttribute("aria-current", "step");
    expect(screen.queryByRole("button", { name: "Complete step" })).toBeNull();
    expect(live().textContent).toBe("Step 1 of 5: Load the blank");
    await realUser.click(screen.getByRole("button", { name: "Go to the current step" }));
    await expect.poll(() => heading().textContent).toBe("Check the guards");
  });

  it("sequential=false: every unsettled step is open and can be worked", async () => {
    await render(`<zen-step-runner [steps]="steps" [sequential]="false" />`, { imports, componentProperties: { steps } });
    expect(railStatus()).toEqual(["Current", "Not started", "Not started", "Not started", "Not started"]);
    await realUser.click(rail()[4]);
    await expect.poll(() => heading().textContent).toBe("Unload and stack");
    expect(completeBtn()).not.toBeDisabled();
  });

  it("the last step done: complete fires once and the panel says so", async () => {
    const finished: Records[] = [];
    const records: Records = {
      load: { status: "done" },
      guards: { status: "done" },
      "first-off": { status: "done", value: 10 },
      deburr: { status: "skipped" },
    };
    await render(`<zen-step-runner [steps]="steps" [defaultRecords]="records" (complete)="finished.push($event)" />`, {
      imports,
      componentProperties: { steps, records, finished },
    });
    await realUser.click(completeBtn());
    await expect.poll(() => screen.queryByText("All 5 steps done.", { selector: "p" })).not.toBeNull();
    expect(finished).toHaveLength(1);
    expect(Object.keys(finished[0])).toEqual(["load", "guards", "first-off", "deburr", "unload"]);
    expect(live().textContent).toBe("All 5 steps done.");
  });

  it("defaultRecords seeds without emitting", async () => {
    const changes: Records[] = [];
    await render(`<zen-step-runner [steps]="steps" [defaultRecords]="{ load: { status: 'done' } }" (recordsChange)="changes.push($event)" />`, {
      imports,
      componentProperties: { steps, changes },
    });
    expect(heading()).toHaveTextContent("Check the guards");
    expect(changes).toEqual([]);
  });

  it("instructions can be a template", async () => {
    await render(
      `<ng-template #rich><strong>Burr side down.</strong></ng-template>
       <zen-step-runner [steps]="[{ id: 'a', title: 'A', instructions: rich }]" />`,
      { imports },
    );
    expect(screen.getByText("Burr side down.").tagName).toBe("STRONG");
  });
});
