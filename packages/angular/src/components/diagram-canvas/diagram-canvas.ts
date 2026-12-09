import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import { cn } from "@algorisys/zen-ui-core/cn";
import { injectLocale } from "../locale/locale";

/**
 * Which editor is embedded.
 *
 * - `"drawio"` — diagrams.net. Third-party, hosted, draw.io XML.
 * - `"yappydraw"` — YappyDraw, Algorisys's own editor. Client-side, free and
 *   self-hostable. Its document format is JSON.
 *
 * They speak different protocols, so this is not merely a URL swap.
 */
export type DiagramProvider = "drawio" | "yappydraw";

/** The public diagrams.net embed. Point `src` at your own build to self-host. */
export const DEFAULT_DIAGRAM_EMBED_URL = "https://embed.diagrams.net/?embed=1&proto=json&spin=1&ui=min&libraries=1";

/** The hosted YappyDraw. Point `src` at your own build to self-host. */
export const DEFAULT_YAPPYDRAW_EMBED_URL = "https://www.yappydraw.com/";

/** YappyDraw's marker: both directions carry it, so the bridge never reads unrelated postMessage traffic. */
const YAPPY_MARKER = "__yappy";

const FRAME = "zen-w-full zen-rounded-zen-md zen-border zen-border-zen-border zen-bg-zen-background";

/** Yappy documents are JSON; a caller holding a string should not have to parse it. */
const safeParse = (raw: string): unknown => {
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
};

type Reply = { ok: boolean; result?: unknown; error?: string };

/**
 * DiagramCanvas — the Angular port of React's `<DiagramCanvas>`: an embedded
 * diagram editor, for a system-design answer.
 *
 *   <zen-diagram-canvas [value]="xml" (change)="xml = $event" (save)="persist($event)" />
 *
 * It embeds diagrams.net (draw.io), or YappyDraw, in an `<iframe>` and speaks
 * its `postMessage` protocol — the same two protocol branches as React's,
 * message for message. There is no diagram library in zen-ui: the editor is a
 * whole application on its own origin, which `src` can point at a self-hosted
 * build. Messages from any other origin or frame are ignored.
 *
 * The frame is created by the component rather than written in the template:
 * Angular refuses a BOUND `sandbox` on an `<iframe>` (NG0910, a security
 * rule), and React's `sandbox` is a prop. A new `src` or `sandbox` makes a new
 * frame, so the sandbox always applies to what loads in it.
 *
 * React's `onChange` / `onSave` / `onReady` / `onError` are the outputs
 * `(change)`, `(save)`, `(ready)`, `(error)`. The host is `display: contents`;
 * the frame takes `class`, as React's `<iframe>` takes `className`.
 */
@Component({
  selector: "zen-diagram-canvas",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents", "[attr.class]": "null", "[attr.title]": "null", "[attr.height]": "null" },
  template: ``,
})
export class DiagramCanvas {
  /** Which editor to embed. Default `"drawio"`. */
  readonly provider = input<DiagramProvider>("drawio");
  /** draw.io XML, or a YappyDraw JSON document. Empty starts a blank diagram. Read when the editor starts. */
  readonly value = input<string>("");
  /** Every edit. */
  // eslint-disable-next-line @angular-eslint/no-output-native -- React's API is onChange(value); a frame's own change events never reach this host
  readonly change = output<string>();
  /** The user pressed save inside the editor — persist this. */
  readonly save = output<string>();
  /** The editor is ready and has been given the initial value. */
  readonly ready = output<void>();
  /** The bridge failed — most often an origin the Yappy deployment has not allowlisted. */
  // eslint-disable-next-line @angular-eslint/no-output-native -- React's API is onError(message); an <iframe>'s error event does not bubble to this host
  readonly error = output<string>();
  /** Editor origin. Replace to self-host; the origin is also what messages are checked against. */
  readonly src = input<string>();
  /**
   * The frame's `sandbox`. `allow-same-origin` is required for most editors to
   * load their own assets, and is safe only because `src` is a DIFFERENT
   * origin from your app: never point a same-origin `src` at this.
   */
  readonly sandbox = input("allow-scripts allow-same-origin allow-popups allow-forms allow-downloads");
  /** CSS height. Default `"32rem"`. */
  readonly height = input("32rem");
  /** Accessible name for the frame. Default "Diagram editor". */
  readonly title = input<string>();
  readonly userClass = input<string>("", { alias: "class" });

  protected readonly locale = injectLocale();
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  /** Where the frame goes: React's column in ArchitectureDraw, the host itself here. */
  protected readonly slot = viewChild<ElementRef<HTMLElement>>("slot");
  /** Whether the template has a `#slot` to wait for (ArchitectureDraw) rather than using the host. */
  protected readonly hasSlot: boolean = false;

  protected readonly url = computed(
    () => this.src() ?? (this.provider() === "yappydraw" ? DEFAULT_YAPPYDRAW_EMBED_URL : DEFAULT_DIAGRAM_EMBED_URL),
  );
  /** The editor's origin, so a message from any other frame is ignored. */
  private readonly origin = computed(() => {
    try {
      return new URL(this.url(), window.location.href).origin;
    } catch {
      return "";
    }
  });
  protected readonly frameClass = computed(() => cn(FRAME, this.userClass()));

  private readonly frame = signal<HTMLIFrameElement | null>(null);

  constructor() {
    const destroy = inject(DestroyRef);

    // A frame per (src, sandbox): the sandbox applies to what loads, so it is set before src.
    effect((onCleanup) => {
      const url = this.url();
      const sandbox = this.sandbox();
      const slot = this.slot()?.nativeElement;
      if (this.hasSlot && !slot) return;
      const parent = slot ?? this.host.nativeElement;
      const el = document.createElement("iframe");
      el.setAttribute("sandbox", sandbox);
      untracked(() => this.dress(el));
      el.src = url;
      parent.appendChild(el);
      this.frame.set(el);
      onCleanup(() => {
        el.remove();
        if (untracked(this.frame) === el) this.frame.set(null);
      });
    });

    // Title, class and height follow their inputs on the live frame.
    effect(() => {
      const el = this.frame();
      if (el) this.dress(el);
    });

    effect((onCleanup) => {
      const frame = this.frame();
      if (!frame) return;
      const origin = this.origin();
      const provider = this.provider();
      untracked(() => onCleanup(this.bridge(frame, origin, provider)));
    });

    destroy.onDestroy(() => this.frame()?.remove());
  }

  private dress(el: HTMLIFrameElement): void {
    el.title = this.title() ?? this.locale.t("diagramCanvas.diagramEditor");
    el.className = this.frameClass();
    el.style.height = this.height();
  }

  /** Listen to the editor; returns the teardown. */
  private bridge(frame: HTMLIFrameElement, origin: string, provider: DiagramProvider): () => void {
    const target = () => frame.contentWindow;

    /* ---- draw.io: JSON strings, event-driven --------------------------- */
    const drawio = (event: MessageEvent) => {
      if (typeof event.data !== "string") return;
      let msg: { event?: string; xml?: string };
      try {
        msg = JSON.parse(event.data);
      } catch {
        return; // draw.io also emits non-JSON frames; they are not ours to read
      }
      const post = (m: unknown) => target()?.postMessage(JSON.stringify(m), origin || "*");
      if (msg.event === "init") {
        post({ action: "load", xml: this.value(), autosave: 1 });
        this.ready.emit();
      } else if (msg.event === "autosave" && typeof msg.xml === "string") {
        this.change.emit(msg.xml);
      } else if (msg.event === "save" && typeof msg.xml === "string") {
        this.save.emit(msg.xml);
        // Without this the editor sits on a spinner after save, waiting to be told the host finished.
        post({ action: "status", modified: false });
      }
    };

    /* ---- YappyDraw: structured RPC over its __yappy bridge ------------- */
    let seq = 0;
    let alive = true;
    const pending = new Map<number, (r: Reply) => void>();
    const timers = new Set<ReturnType<typeof setTimeout>>();
    let pollId: ReturnType<typeof setInterval> | undefined;
    let lastSent = "";
    const later = (fn: () => void, ms: number) => {
      const id = setTimeout(() => {
        timers.delete(id);
        fn();
      }, ms);
      timers.add(id);
    };

    const call = (method: string, args: unknown[] = []) =>
      new Promise<Reply>((resolve) => {
        const id = ++seq;
        pending.set(id, resolve);
        target()?.postMessage({ [YAPPY_MARKER]: true, id, method, args }, origin || "*");
        // A bridge that never answers is the normal failure when the origin is not allowlisted.
        later(() => {
          if (pending.delete(id)) resolve({ ok: false, error: `Yappy.${method} timed out` }); // i18n-ignore (an RPC error for the caller's code, named by method)
        }, 4000);
      });

    const yappy = (event: MessageEvent) => {
      const data = event.data as Record<string, unknown> | null;
      if (!data || typeof data !== "object" || data[YAPPY_MARKER] !== true) return;
      if (!("ok" in data)) return; // a request echoed back, not a response
      const resolve = pending.get(data["id"] as number);
      if (!resolve) return;
      pending.delete(data["id"] as number);
      resolve(data as Reply);
    };

    const startYappy = async () => {
      // Probe until it answers: the frame's load fires before its app has installed the bridge.
      for (let i = 0; i < 20; i++) {
        const pong = await call("__ping");
        if (!alive) return;
        if (pong.ok) break;
        if (i === 19) {
          // i18n-ignore-next-line (a developer setup notice: the fix is the Yappy deployment's config)
          this.error.emit("YappyDraw did not answer. Its deployment must allowlist this origin — see VITE_EMBED_ALLOWED_ORIGINS.");
          return;
        }
        await new Promise<void>((r) => later(r, 250));
        if (!alive) return;
      }
      const value = this.value();
      if (value) {
        const loaded = await call("loadDocument", [safeParse(value)]);
        if (!alive) return;
        if (!loaded.ok && loaded.error) this.error.emit(loaded.error);
      }
      this.ready.emit();
      lastSent = value;
      // Yappy has no change EVENT over the bridge, so the document is polled; only a real difference is reported.
      pollId = setInterval(async () => {
        const doc = await call("getDocument");
        if (!alive || !doc.ok) return;
        const next = typeof doc.result === "string" ? doc.result : JSON.stringify(doc.result);
        if (next && next !== lastSent) {
          lastSent = next;
          this.change.emit(next);
        }
      }, 1500);
    };

    const onMessage = (event: MessageEvent) => {
      if (origin && event.origin !== origin) return;
      if (event.source !== target()) return;
      if (provider === "drawio") drawio(event);
      else yappy(event);
    };

    window.addEventListener("message", onMessage);
    /*
     * Wait for the frame to NAVIGATE before probing: a fresh iframe holds an
     * initial about:blank with the parent's origin, so posting with the
     * editor's origin as targetOrigin is rejected (and logged) until it loads.
     */
    const onLoad = () => {
      if (provider === "yappydraw") void startYappy();
    };
    frame.addEventListener("load", onLoad);

    return () => {
      alive = false;
      frame.removeEventListener("load", onLoad);
      window.removeEventListener("message", onMessage);
      if (pollId !== undefined) clearInterval(pollId);
      for (const t of timers) clearTimeout(t);
      pending.clear();
    };
  }
}

/**
 * ArchitectureDraw — DiagramCanvas with a heading row: the composition an
 * assessment renders, a labelled canvas with its own actions.
 *
 *   <zen-architecture-draw label="System design — question 4" [value]="xml" (change)="xml = $event">
 *     <button zenButton actions size="sm">Save</button>
 *   </zen-architecture-draw>
 *
 * A subclass, so every DiagramCanvas input and output is its own. React's
 * `label` ReactNode is a string; `actions` is a projected slot. `class` goes on
 * the outer column, as React's `className` does; the frame keeps its own.
 */
@Component({
  selector: "zen-architecture-draw",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents", "[attr.class]": "null", "[attr.title]": "null", "[attr.height]": "null", "[attr.label]": "null" },
  template: `
    <div #slot [class]="columnClass()">
      <div class="zen-flex zen-items-center zen-gap-2">
        <span class="zen-text-sm zen-font-medium zen-text-zen-foreground">{{ label() ?? locale.t("diagramCanvas.systemDesign") }}</span>
        <span class="zen-ms-auto zen-flex zen-gap-2 empty:zen-hidden" (change)="$event.stopPropagation()"><ng-content select="[actions]" /></span>
      </div>
    </div>
  `,
})
export class ArchitectureDraw extends DiagramCanvas {
  /** Shown above the canvas. Default "System design". */
  readonly label = input<string>();

  protected readonly columnClass = computed(() => cn("zen-flex zen-w-full zen-flex-col zen-gap-2", this.userClass()));
  protected override readonly frameClass = computed(() => FRAME);
  protected override readonly hasSlot = true;
}
