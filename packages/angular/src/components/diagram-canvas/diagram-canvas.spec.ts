import { render, screen } from "@testing-library/angular";
import { ArchitectureDraw, DEFAULT_DIAGRAM_EMBED_URL, DEFAULT_YAPPYDRAW_EMBED_URL, DiagramCanvas } from "./diagram-canvas";

const imports = [DiagramCanvas, ArchitectureDraw];
/** A same-origin page, so the test can stand in for the editor inside the frame. */
const LOCAL = "/diagram-editor-stand-in.html";

const frames = () => [...document.querySelectorAll("iframe")];
const loaded = (f: HTMLIFrameElement) =>
  new Promise<void>((resolve) => {
    if (f.contentDocument?.readyState === "complete" && f.contentWindow?.location.href.includes(LOCAL)) resolve();
    else f.addEventListener("load", () => resolve(), { once: true });
  });
/** What the editor sends: a message whose source is the frame and whose origin is the editor's. */
const fromEditor = (f: HTMLIFrameElement, data: unknown, origin = location.origin) =>
  window.dispatchEvent(new MessageEvent("message", { data, origin, source: f.contentWindow }));
/** What the component posts INTO the frame. */
const inbox = (f: HTMLIFrameElement) => {
  const got: unknown[] = [];
  f.contentWindow!.addEventListener("message", (e) => got.push(e.data));
  return got;
};

describe("DiagramCanvas", () => {
  it("an iframe on diagrams.net's embed by default: sandboxed, titled, sized, classed like React's", async () => {
    await render(`<zen-diagram-canvas class="zen-mt-2" height="24rem" />`, { imports });
    const [f] = frames();
    expect(f.getAttribute("src")).toBe(DEFAULT_DIAGRAM_EMBED_URL);
    expect(f.getAttribute("sandbox")).toBe("allow-scripts allow-same-origin allow-popups allow-forms allow-downloads");
    expect(f).toHaveAttribute("title", "Diagram editor");
    expect(f.style.height).toBe("24rem");
    expect(f).toHaveClass("zen-w-full", "zen-rounded-zen-md", "zen-border", "zen-mt-2");
    expect(document.querySelector("zen-diagram-canvas")!.getAttribute("class")).toBeNull();
    expect(screen.getByTitle("Diagram editor").tagName).toBe("IFRAME");
  });

  it("yappydraw's own default; src replaces either; a new sandbox makes a new frame with it", async () => {
    const { fixture } = await render(
      `<zen-diagram-canvas provider="yappydraw" />
       <zen-diagram-canvas src="https://draw.internal/?embed=1" [sandbox]="sandbox" title="Answer 4" />`,
      { imports, componentProperties: { sandbox: "allow-scripts" } },
    );
    const [a, b] = frames();
    expect(a.getAttribute("src")).toBe(DEFAULT_YAPPYDRAW_EMBED_URL);
    expect(b.getAttribute("src")).toBe("https://draw.internal/?embed=1");
    expect(b.getAttribute("sandbox")).toBe("allow-scripts");
    expect(b).toHaveAttribute("title", "Answer 4");
    fixture.componentInstance.sandbox = "allow-scripts allow-same-origin";
    fixture.detectChanges();
    await expect.poll(() => frames()[1]?.getAttribute("sandbox")).toBe("allow-scripts allow-same-origin");
    expect(frames()).toHaveLength(2);
    expect(frames()[1]).not.toBe(b);
  });

  it("draw.io: init loads the value and says ready; autosave is (change); save is (save) and clears the spinner", async () => {
    const log: string[] = [];
    await render(`<zen-diagram-canvas [src]="src" value="<mxfile/>" (ready)="log.push('ready')" (change)="log.push('change:' + $event)" (save)="log.push('save:' + $event)" />`, {
      imports,
      componentProperties: { src: LOCAL, log },
    });
    const [f] = frames();
    await loaded(f);
    const got = inbox(f);
    fromEditor(f, JSON.stringify({ event: "init" }));
    await expect.poll(() => got.length).toBe(1);
    expect(JSON.parse(got[0] as string)).toEqual({ action: "load", xml: "<mxfile/>", autosave: 1 });
    fromEditor(f, JSON.stringify({ event: "autosave", xml: "<a/>" }));
    fromEditor(f, JSON.stringify({ event: "save", xml: "<b/>" }));
    await expect.poll(() => got.length).toBe(2);
    expect(JSON.parse(got[1] as string)).toEqual({ action: "status", modified: false });
    expect(log).toEqual(["ready", "change:<a/>", "save:<b/>"]);
  });

  it("ignores messages from another origin, another window, and non-JSON frames", async () => {
    const log: string[] = [];
    await render(`<zen-diagram-canvas [src]="src" (change)="log.push($event)" />`, { imports, componentProperties: { src: LOCAL, log } });
    const [f] = frames();
    await loaded(f);
    const autosave = JSON.stringify({ event: "autosave", xml: "<evil/>" });
    fromEditor(f, autosave, "https://evil.example");
    window.dispatchEvent(new MessageEvent("message", { data: autosave, origin: location.origin, source: window }));
    fromEditor(f, "not json at all");
    await new Promise((r) => setTimeout(r, 50));
    expect(log).toEqual([]);
    fromEditor(f, autosave);
    expect(log).toEqual(["<evil/>"]);
  });

  it("yappydraw: pings after load, loads the parsed JSON, says ready, then reports a changed document once", async () => {
    const log: string[] = [];
    await render(
      `<zen-diagram-canvas provider="yappydraw" [src]="src" value='{"shapes":[]}' (ready)="log.push('ready')" (change)="log.push('change:' + $event)" (error)="log.push('error:' + $event)" />`,
      { imports, componentProperties: { src: LOCAL, log } },
    );
    const [f] = frames();
    const calls: { method: string; args: unknown[] }[] = [];
    // The stand-in editor: answer every request over the __yappy bridge.
    const answer = () =>
      f.contentWindow!.addEventListener("message", (e) => {
        const d = e.data as { __yappy?: boolean; id: number; method: string; args: unknown[] };
        if (!d?.__yappy) return;
        calls.push({ method: d.method, args: d.args });
        const result = d.method === "getDocument" ? { shapes: [1] } : true;
        fromEditor(f, { __yappy: true, id: d.id, ok: true, result });
      });
    await loaded(f);
    answer();
    // The component's own load listener ran before ours could answer the first ping; it retries every 250ms.
    await expect.poll(() => log, { timeout: 5000 }).toContain("ready");
    expect(calls.find((c) => c.method === "loadDocument")?.args).toEqual([{ shapes: [] }]);
    await expect.poll(() => log, { timeout: 5000 }).toContain('change:{"shapes":[1]}');
    await new Promise((r) => setTimeout(r, 1700));
    expect(log.filter((l) => l.startsWith("change:"))).toHaveLength(1);
    expect(log.some((l) => l.startsWith("error:"))).toBe(false);
  });
});

describe("ArchitectureDraw", () => {
  it("a heading row (the catalogue's 'System design' by default) with the actions, then the frame; class on the column", async () => {
    await render(
      `<zen-architecture-draw class="zen-mt-4" height="20rem" [src]="src"><button actions type="button">Reset</button></zen-architecture-draw>
       <zen-architecture-draw label="System design — question 4" [src]="src" />`,
      { imports, componentProperties: { src: LOCAL } },
    );
    const [a, b] = [...document.querySelectorAll("zen-architecture-draw")].map((h) => h.firstElementChild as HTMLElement);
    expect(a).toHaveClass("zen-flex", "zen-flex-col", "zen-gap-2", "zen-mt-4");
    expect(a.children[0].textContent).toContain("System design");
    expect(a.children[0].querySelector("button")!.textContent).toBe("Reset");
    const frame = a.children[1] as HTMLIFrameElement;
    expect(frame.tagName).toBe("IFRAME");
    expect(frame).not.toHaveClass("zen-mt-4");
    expect(frame.style.height).toBe("20rem");
    expect(b.children[0].textContent!.trim()).toBe("System design — question 4");
    // No actions: the span React would omit takes no space.
    expect(getComputedStyle(b.children[0].children[1]).display).toBe("none");
    expect(frames()).toHaveLength(2);
  });
});
