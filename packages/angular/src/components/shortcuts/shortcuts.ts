import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  type OnInit,
  computed,
  inject,
  input,
  model,
  signal,
} from "@angular/core";
import {
  ariaKeyshortcut,
  chordLabel,
  chordParts,
  isReservedChord,
  isTypingTarget,
  matchesChord,
  parseChord,
  sameChord,
  type Chord,
  type Platform,
} from "@algorisys/zen-ui-core/keys";
import { cn } from "@algorisys/zen-ui-core/cn";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../dialog/dialog";
import { injectLocale } from "../locale/locale";

/**
 * Keyboard shortcuts as a system — the Angular port of React's: one list of
 * every key the app answers, so a help overlay (`?`) can show them, tooltips
 * and menus can name them, and two features cannot quietly take the same key.
 *
 *   <zen-shortcut-provider>
 *     <app-shell />
 *     <zen-shortcut-help />                 <!-- "?" opens it -->
 *   </zen-shortcut-provider>
 *
 *   // in a component's constructor or field initialiser (injection context):
 *   injectShortcut("Mod+S", () => this.save(), { description: "Save", group: "Forms" });
 *   injectShortcut("Delete", () => this.remove(), { within: () => this.panel().nativeElement });
 *
 *   <button zenButton [attr.aria-keyshortcuts]="keyshortcut('Mod+S')">Save <span zenKbd keys="Mod+S"></span></button>
 *
 * React's hooks are injection functions here (`useShortcut` → `injectShortcut`,
 * `useShortcuts` → `injectShortcuts`, as `useLocale` → `injectLocale`): a
 * shortcut registers when its component is created and is released when it is
 * destroyed. Chords are parsed, matched and spelled by
 * @algorisys/zen-ui-core/keys (check:keys), shared by every binding. One
 * keydown listener for the whole app; a shortcut `within` an element answers
 * only while focus is inside it and wins over a global one; plain keys typed
 * into a field stay the field's unless a shortcut says `allowInFields`. A
 * chord the browser keeps (Ctrl+T, Ctrl+W, F5…) is refused with a warning, as
 * is a second shortcut on the same keys in the same place.
 */

export interface ShortcutOptions {
  /** What it does, for the help overlay: "Save", "Close the tab". */
  description?: string;
  /** The help overlay's heading it goes under: "Forms", "Tabs". Default "General". */
  group?: string;
  /**
   * Only while focus is inside this element. Wins over a global shortcut on the same keys.
   * A function returning the element (read at key time), or an ElementRef.
   */
  within?: (() => Element | null | undefined) | ElementRef<Element>;
  /** Also while typing in a field (a chord with Mod or Alt usually wants this). */
  allowInFields?: boolean;
  /** Turned off while this returns false. */
  enabled?: () => boolean;
  /** Left out of the help overlay (a key that is an implementation detail). */
  hidden?: boolean;
}

interface Registration {
  id: number;
  text: string;
  chord: Chord;
  description?: string;
  group?: string;
  hidden?: boolean;
  /** The element the shortcut is scoped to, read now; undefined when it is global. */
  scope: () => Element | null | undefined;
  scoped: boolean;
  allowInFields: () => boolean;
  enabled: () => boolean;
  handler: (e: KeyboardEvent) => void;
}

/** The platform, for spelling and matching: a Mac, or everything else. */
export function detectPlatform(): Platform {
  if (typeof navigator === "undefined") return "other";
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  const p = nav.userAgentData?.platform ?? navigator.platform ?? navigator.userAgent ?? "";
  return /mac|iphone|ipad|ipod/i.test(p) ? "mac" : "other";
}

function resolveWithin(w: ShortcutOptions["within"]): Element | null | undefined {
  if (!w) return undefined;
  return typeof w === "function" ? w() : w.nativeElement;
}

/**
 * The registry, and the one keydown listener. `display: contents`: React's
 * renders no element.
 */
@Component({
  selector: "zen-shortcut-provider",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  template: `<ng-content />`,
})
export class ShortcutProvider {
  /** Override the detected platform (tests, a demo showing both). */
  readonly platform = input<Platform>();
  private readonly detected = detectPlatform();
  /** The platform keys are matched and spelled for. */
  readonly currentPlatform = computed<Platform>(() => this.platform() ?? this.detected);

  /* Written synchronously by register and release, so the listener and the
     clash check always see the current list; the signal drives the help. */
  private entries: Registration[] = [];
  private readonly listSignal = signal<Registration[]>([]);
  /** Every registered shortcut, in registration order. */
  readonly list = this.listSignal.asReadonly();
  private next = 1;

  constructor() {
    const onKey = (e: KeyboardEvent) => this.onKey(e);
    document.addEventListener("keydown", onKey);
    inject(DestroyRef).onDestroy(() => document.removeEventListener("keydown", onKey));
  }

  /** Register a shortcut; returns its release. */
  register(r: Omit<Registration, "id" | "chord">): () => void {
    const platform = this.currentPlatform();
    const chord = parseChord(r.text);
    if (isReservedChord(chord, platform)) {
      console.warn(`[zen-ui shortcuts] "${r.text}" is kept by the browser or the system; it was not registered.`);
      return () => {};
    }
    const clash = this.entries.find(
      (o) => sameChord(o.chord, chord, platform) && o.scoped === r.scoped && (!r.scoped || o.scope() === r.scope()),
    );
    if (clash) {
      console.warn(
        `[zen-ui shortcuts] "${r.text}" (${r.description ?? "no description"}) is already "${clash.description ?? clash.text}" in the same place; the first one keeps it.`,
      );
    }
    const entry: Registration = { ...r, id: this.next++, chord };
    this.entries = [...this.entries, entry];
    this.listSignal.set(this.entries);
    return () => {
      this.entries = this.entries.filter((x) => x.id !== entry.id);
      this.listSignal.set(this.entries);
    };
  }

  private onKey(e: KeyboardEvent): void {
    if (e.defaultPrevented || e.isComposing) return;
    const platform = this.currentPlatform();
    const target = e.target as Element | null;
    const typing = isTypingTarget(target);
    const candidates = this.entries.filter(
      (r) => r.enabled() && (!typing || r.allowInFields()) && matchesChord(e, r.chord, platform),
    );
    if (candidates.length === 0) return;
    // Innermost first: a shortcut scoped to where focus is wins over a global one.
    const scoped = candidates.filter((r) => {
      const el = r.scope();
      return !!el && !!target && el.contains(target);
    });
    const pick = scoped.length ? scoped[scoped.length - 1] : candidates.find((r) => !r.scoped);
    if (!pick) return;
    e.preventDefault();
    pick.handler(e);
  }
}

/** The registry and platform (React's `useShortcuts()`), for a component that lists or spells shortcuts. Injection context only. */
export function injectShortcuts(): ShortcutProvider | undefined {
  return inject(ShortcutProvider, { optional: true }) ?? undefined;
}

/**
 * Answer a key while the calling component exists (React's `useShortcut`).
 * Call it in an injection context — a constructor or a field initialiser; it
 * is released when that component is destroyed. Outside a ShortcutProvider it
 * does nothing, and says so.
 */
export function injectShortcut(
  text: string,
  handler: (e: KeyboardEvent) => void,
  options: ShortcutOptions = {},
): void {
  const registry = injectShortcuts();
  if (!registry) {
    console.warn(`[zen-ui shortcuts] injectShortcut("${text}") outside a ShortcutProvider does nothing.`);
    return;
  }
  const release = registry.register({
    text,
    description: options.description,
    group: options.group,
    hidden: options.hidden,
    scoped: !!options.within,
    scope: () => resolveWithin(options.within),
    allowInFields: () => !!options.allowInFields,
    enabled: () => options.enabled?.() ?? true,
    handler,
  });
  inject(DestroyRef).onDestroy(release);
}

/** A chord's aria-keyshortcuts value on this platform: put it on the control the shortcut acts as. */
export function keyshortcut(text: string, platform: Platform = detectPlatform()): string {
  return ariaKeyshortcut(parseChord(text), platform);
}

/** A chord spelled for a tooltip on this platform: "Ctrl+S", "⌘S". */
export function shortcutLabel(text: string, platform: Platform = detectPlatform()): string {
  return chordLabel(parseChord(text), platform);
}

/**
 * `<span zenKbd keys="Mod+K">` — key caps for a chord, spelled for the
 * platform. The caps are drawn for the eye; the group is named by the chord as
 * words ("Ctrl+K", "⌘K") so it reads as one thing.
 */
@Component({
  selector: "span[zenKbd]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: "group", "[attr.aria-label]": "label()", "[class]": "classes()" },
  template: `@for (part of parts(); track $index) {<kbd aria-hidden="true" class="zen-inline-flex zen-min-w-5 zen-items-center zen-justify-center zen-rounded-zen-sm zen-border zen-border-solid zen-border-zen-border zen-bg-zen-muted zen-px-1 zen-font-sans zen-text-xs zen-font-medium zen-leading-5 zen-text-zen-foreground">{{ part }}</kbd>}`,
})
export class Kbd {
  /** A chord: "Mod+K" is Ctrl K, or ⌘ K on a Mac. */
  readonly keys = input.required<string>();
  /** Override the platform (a demo showing both). */
  readonly platform = input<Platform>();
  readonly userClass = input<string>("", { alias: "class" });

  private readonly registry = injectShortcuts();
  private readonly resolved = computed<Platform>(() => this.platform() ?? this.registry?.currentPlatform() ?? detectPlatform());
  private readonly chord = computed(() => parseChord(this.keys()));
  protected readonly label = computed(() => chordLabel(this.chord(), this.resolved()));
  protected readonly parts = computed(() => chordParts(this.chord(), this.resolved()));
  protected readonly classes = computed(() => cn("zen-inline-flex zen-items-center zen-gap-0.5 zen-align-middle", this.userClass()));
}

/** A group of shortcuts the help overlay lists that are not registered here: a component's own keys. */
export interface ShortcutHelpGroup {
  title: string;
  /** Where these keys work, when the title does not say. */
  where?: string;
  shortcuts: { keys: string[]; description: string }[];
}

/**
 * Every registered shortcut, grouped, with its keys — generated from the
 * registry, so a key added with injectShortcut shows up here by itself.
 * `display: contents`: the overlay is a Dialog.
 */
@Component({
  selector: "zen-shortcut-help",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Dialog, DialogContent, DialogHeader, DialogTitle, Kbd],
  host: { style: "display: contents" },
  template: `
    <zen-dialog [(open)]="open">
      <ng-template zenDialogContent panelClass="zen-max-w-xl">
        <zen-dialog-header>
          <h2 zenDialogTitle>{{ title() ?? locale.t("shortcuts.keyboardShortcuts") }}</h2>
        </zen-dialog-header>
        <div class="zen-flex zen-max-h-[60vh] zen-flex-col zen-gap-5 zen-overflow-y-auto" data-shortcut-help="">
          @for (g of groups(); track $index) {
            <section>
              <h3 class="zen-m-0 zen-text-xs zen-font-semibold zen-uppercase zen-tracking-wide zen-text-zen-muted-fg">{{ g.title }}</h3>
              @if (g.where) {
                <p class="zen-m-0 zen-mt-0.5 zen-text-xs zen-text-zen-muted-fg">{{ g.where }}</p>
              }
              <dl class="zen-m-0 zen-mt-2 zen-grid zen-grid-cols-[minmax(0,1fr)_auto] zen-items-center zen-gap-x-4 zen-gap-y-1.5 zen-text-sm">
                @for (s of g.shortcuts; track $index) {
                  <dt class="zen-m-0">{{ s.description }}</dt>
                  <dd class="zen-m-0 zen-flex zen-flex-wrap zen-justify-end zen-gap-1.5">
                    @for (k of s.keys; track $index) {
                      <span zenKbd [keys]="k"></span>
                    }
                  </dd>
                }
              </dl>
            </section>
          }
        </div>
      </ng-template>
    </zen-dialog>
  `,
})
export class ShortcutHelp implements OnInit {
  /** The key that opens it. Default "?". Null: it opens only through `open`. Fixed for the overlay's life. */
  readonly openKey = input<string | null | undefined>(undefined);
  /** `[(open)]`; `(openChange)` is React's `onOpenChange`. Uncontrolled when unbound. */
  readonly open = model(false);
  /** Keys handled elsewhere (a table's arrows, a form's own keys), listed after the registered ones. */
  readonly extra = input<ShortcutHelpGroup[]>();
  readonly title = input<string>();

  protected readonly locale = injectLocale();
  private readonly registry = injectShortcuts();
  private readonly destroyRef = inject(DestroyRef);

  protected readonly groups = computed<ShortcutHelpGroup[]>(() => {
    const general = this.locale.t("shortcuts.general");
    const byGroup = new Map<string, { keys: string[]; description: string }[]>();
    for (const r of this.registry?.list() ?? []) {
      if (r.hidden || !r.description) continue;
      const g = r.group ?? general;
      if (!byGroup.has(g)) byGroup.set(g, []);
      const entries = byGroup.get(g)!;
      // The same action on two chords is one line with both.
      const same = entries.find((x) => x.description === r.description);
      if (same) same.keys.push(r.text);
      else entries.push({ keys: [r.text], description: r.description });
    }
    const registered: ShortcutHelpGroup[] = [...byGroup].map(([title, shortcuts]) => ({ title, shortcuts }));
    return [...registered, ...(this.extra() ?? [])];
  });

  ngOnInit(): void {
    // Read once, as React's useState initialiser does.
    const key = this.openKey() === undefined ? "?" : this.openKey();
    if (!key) return;
    if (!this.registry) {
      console.warn(`[zen-ui shortcuts] ShortcutHelp's "${key}" outside a ShortcutProvider does nothing.`);
      return;
    }
    const release = this.registry.register({
      text: key,
      description: this.locale.t("shortcuts.showTheseKeys"),
      group: this.locale.t("shortcuts.general"),
      scoped: false,
      scope: () => undefined,
      allowInFields: () => false,
      enabled: () => true,
      handler: () => this.open.set(true),
    });
    this.destroyRef.onDestroy(release);
  }
}
