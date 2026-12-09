import { render, screen } from "@testing-library/angular";
import { userEvent as realUser } from "vitest/browser";
import { ProctorFlagOverlay, ProctorStreamGrid, type ProctorParticipant } from "./proctor";

const imports = [ProctorStreamGrid, ProctorFlagOverlay];
const PEOPLE: ProctorParticipant[] = [
  { id: "1", name: "R. Iyer", detail: "r.iyer@example.com", poster: "data:image/gif;base64,R0lGODlhAQABAAAAACw=", status: "live", flags: [] },
  {
    id: "3",
    name: "A. Fernandes",
    status: "live",
    flags: [
      { id: "b", label: "Multiple faces", level: "error" },
      { id: "c", label: "Tab switch", level: "error" },
      { id: "d", label: "Background noise", level: "warning" },
    ],
  },
  { id: "4", name: "K. Rao", status: "connecting" },
  { id: "5", name: "P. Das", status: "left", flags: [{ id: "e", label: "Looking away" }] },
];

/** A fake live stream: a painted canvas through captureStream(). */
const fakeStream = () => {
  const c = document.createElement("canvas");
  c.getContext("2d")!.fillRect(0, 0, 10, 10);
  return c.captureStream(5);
};

// The tiles are @for children; an NG0 (read-before-set and the like) is logged, not thrown.
const realError = console.error;
let ngErrors: string[] = [];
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

describe("ProctorStreamGrid", () => {
  it("a list of tiles: status badge, poster or 'No video', name and detail, flag chips with '+n more', flag count", async () => {
    const { container } = await render(`<div style="width: 900px"><zen-proctor-stream-grid [participants]="people" /></div>`, {
      imports,
      componentProperties: { people: PEOPLE },
    });
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(4);
    expect(items[0].textContent).toContain("live");
    expect(items[0].querySelector("img")).toHaveAttribute("alt", "");
    expect(items[0].textContent).toContain("r.iyer@example.com");
    expect(items[2].textContent).toContain("No video");
    expect(items[2].textContent).toContain("connecting");
    expect(items[3].textContent).toContain("left");
    // Two chips then "+1 more"; the level defaults to warning.
    const chips = [...items[1].querySelectorAll("zen-proctor-flag-overlay zen-badge")].map((b) => b.textContent!.trim());
    expect(chips).toEqual(["Multiple faces", "Tab switch", "+1 more"]);
    expect(items[1].querySelector("zen-badge.zen-bg-zen-error")).not.toBeNull();
    expect(items[3].querySelector("zen-proctor-flag-overlay zen-badge")).toHaveClass("zen-bg-zen-warning");
    // The count, with words for a screen reader.
    expect(items[1].querySelector(".zen-tabular-nums")!.textContent).toBe("3 flags raised");
    // An error flag puts a border on the tile, not only a chip.
    expect(items[1].firstElementChild).toHaveClass("zen-border-zen-error");
    expect(items[3].firstElementChild).not.toHaveClass("zen-border-zen-error");
    // No (select): tiles are not buttons.
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    // A responsive grid: three 14rem tiles fit in 900px.
    const ul = container.querySelector("ul")!;
    expect(ul.style.gridTemplateColumns).toBe("repeat(auto-fill, minmax(14rem, 1fr))");
    expect(getComputedStyle(ul).gridTemplateColumns.split(" ")).toHaveLength(3);
  });

  it("(select) makes each tile a button that emits its participant", async () => {
    const select = vi.fn();
    await render(`<zen-proctor-stream-grid [participants]="people" (select)="select($event)" />`, {
      imports,
      componentProperties: { people: PEOPLE, select },
    });
    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(4);
    expect(buttons[0]).toHaveAttribute("type", "button");
    expect(buttons[0]).toHaveClass("zen-cursor-pointer");
    await realUser.click(buttons[2]);
    expect(select).toHaveBeenCalledWith(PEOPLE[2]);
  });

  it("max: renders that many and says what it hid", async () => {
    await render(`<zen-proctor-stream-grid [participants]="people" [max]="2" />`, { imports, componentProperties: { people: PEOPLE } });
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByText("Showing 2 of 4. 2 not rendered.")).toBeInTheDocument();
  });

  it("empty: the default line, an emptyMessage string, or an [emptyMessage] slot", async () => {
    const { container } = await render(
      `<zen-proctor-stream-grid [participants]="[]" />
       <zen-proctor-stream-grid [participants]="[]" emptyMessage="No candidates are sitting this test yet" />
       <zen-proctor-stream-grid [participants]="[]"><b emptyMessage>Waiting room is empty</b></zen-proctor-stream-grid>`,
      { imports },
    );
    const ps = [...container.querySelectorAll("p")];
    expect(ps.map((p) => p.textContent)).toEqual(["Nobody is connected.", "No candidates are sitting this test yet", "Waiting room is empty"]);
    expect(ps[0]).toHaveClass("zen-py-6", "zen-text-center");
    expect(container.querySelector("ul")).toBeNull();
  });

  it("a stream plays in a muted video by srcObject, named after the participant; muted:false is honoured", async () => {
    const stream = fakeStream();
    const { container } = await render(`<zen-proctor-stream-grid [participants]="people" />`, {
      imports,
      componentProperties: { people: [{ id: "a", name: "S. Menon", stream }, { id: "b", name: "Loud", stream, muted: false }] },
    });
    const [v1, v2] = [...container.querySelectorAll("video")];
    expect(v1.srcObject).toBe(stream);
    expect(v1.muted).toBe(true);
    expect(v1).toHaveAttribute("aria-label", "S. Menon video");
    expect(v2.muted).toBe(false);
    stream.getTracks().forEach((t) => t.stop());
  });

  it("renderActions: a template per tile, given the participant; class lands on the wrapper", async () => {
    const { container } = await render(
      `<zen-proctor-stream-grid class="zen-mt-4" [participants]="people" [renderActions]="actions" minTileWidth="12rem" />
       <ng-template #actions let-p><button type="button">Logs for {{ p.id }}</button></ng-template>`,
      { imports, componentProperties: { people: PEOPLE.slice(0, 2) } },
    );
    expect(screen.getByRole("button", { name: "Logs for 1" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Logs for 3" })).toBeInTheDocument();
    const host = container.querySelector("zen-proctor-stream-grid")!;
    expect(host).not.toHaveAttribute("class");
    expect(host.firstElementChild).toHaveClass("zen-flex", "zen-flex-col", "zen-gap-2", "zen-mt-4");
    expect(container.querySelector("ul")!.style.gridTemplateColumns).toContain("12rem");
  });
});

describe("ProctorFlagOverlay", () => {
  it("chips up to max, then '+n more'; nothing at all without flags", async () => {
    const { container } = await render(
      `<div style="position: relative; width: 260px; height: 146px">
         <zen-proctor-flag-overlay [flags]="flags" [max]="1" />
         <zen-proctor-flag-overlay [flags]="[]" />
       </div>`,
      { imports, componentProperties: { flags: [{ id: "x", label: "No face", level: "error" }, { id: "y", label: "Noise", level: "warning" }] } },
    );
    const [one, none] = [...container.querySelectorAll<HTMLElement>("zen-proctor-flag-overlay")];
    expect([...one.querySelectorAll("zen-badge")].map((b) => b.textContent!.trim())).toEqual(["No face", "+1 more"]);
    expect(one).toHaveClass("zen-absolute", "zen-bottom-0", "zen-pointer-events-none");
    expect(Math.round(one.getBoundingClientRect().width)).toBe(260);
    expect(getComputedStyle(none).display).toBe("none");
  });
});

