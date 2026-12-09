import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from "@angular/core";
import { StatusBar, type StatusBarItem } from "../components/status-bar/status-bar";
import { Button } from "../components/button/button";
import { CodeExample } from "./demo-helpers";

/**
 * StatusBar demo — the same sections and examples as React's
 * demos/status-bar.tsx. React's section 5 puts a LiveIndicator in a label;
 * LiveIndicator is not in the Angular binding yet, so a plain-HTML stand-in
 * (a dot and "Live · updated …") shows a template label instead.
 */

// minmax(0, 1fr): an auto track would grow with the resizable box in section 4
// and let the card clip the bar instead of the bar collapsing.
const STACK = { display: "grid", "grid-template-columns": "minmax(0, 1fr)", gap: "12px" };

const CODE = {
  editor: `items: StatusBarItem[] = [
  { id: "branch", icon: "flag", label: "main", title: "Current branch" },
  { id: "problems", icon: "error", label: "2", color: "error", onSelect: () => this.openProblems() },
  { id: "cursor", label: "Ln 42, Col 7", align: "end", onSelect: () => this.goToLine() },
  { id: "indent", label: "Spaces: 2", align: "end", separatorBefore: true },
  { id: "bell", icon: "bell", title: "Notifications", align: "end", onSelect: () => this.openInbox() },
];

<zen-status-bar [items]="items" />`,
  variants: `<zen-status-bar [items]="items" />
<zen-status-bar [items]="items" variant="muted" />
<zen-status-bar [items]="items" variant="accent" size="sm" />`,
  colours: `<zen-status-bar [items]="[
  { id: 'env', label: 'Staging', color: 'warning' },
  { id: 'build', icon: 'check-circle', label: 'Build passed', color: 'success' },
  { id: 'sync', icon: 'info', label: '3 changes to sync', color: 'info', onSelect: sync },
  { id: 'errors', icon: 'error', label: '1 failed job', color: 'error', align: 'end' },
]" />`,
  narrow: `<zen-status-bar [items]="items" (collapse)="collapsed.set($event)" />
// branch 3 · pull 1 · problems 5 · notifications 4 · language 2 · the rest 0`,
  live: `<ng-template #live><app-live-indicator [lastUpdated]="fetchedAt" size="sm" /></ng-template>
<ng-template #clock><span>{{ time() }}</span></ng-template>

<zen-status-bar [items]="[
  { id: 'save', label: saved() ? 'All changes saved' : 'Saving…', announce: true },
  { id: 'live', label: live, align: 'end' },
  { id: 'clock', label: clock, align: 'end' },
]" />`,
};

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StatusBar, Button, CodeExample],
  template: `
    <div class="demo-page">
      <h1>StatusBar</h1>
      <p class="lede">
        The strip along the bottom of an app, an editor or a panel: the state of the thing you are working on, and
        shortcuts to the places it points at. Items are data, so the bar can decide what still fits when it is narrow.
      </p>

      <section class="demo-section">
        <h2>1. An editor's status bar</h2>
        <zen-code-example title="start and end, text and buttons" [code]="code.editor" [previewStyle]="stack">
          <p description>
            An item with <code>onSelect</code> is a button; one without is text. <code>align: "end"</code> puts it on the
            far side. An item with only an icon needs a <code>title</code> — it becomes the tooltip and the accessible
            name.
          </p>
          <zen-status-bar [items]="editor()" />
          <div class="zen-flex zen-flex-wrap zen-items-center zen-gap-2 zen-text-sm">
            <button zenButton variant="outline" size="sm" (click)="problems.set(problems() > 0 ? 0 : 2)">
              {{ problems() > 0 ? "Fix the problems" : "Break something" }}
            </button>
            <span data-testid="opened">Last opened: {{ opened() }}</span>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Variants and sizes</h2>
        <zen-code-example title='variant="default" | "muted" | "accent", size="sm" | "md"' [code]="code.variants" [previewStyle]="stack">
          <p description>
            <code>accent</code> fills the bar with the primary colour, for the one bar an app wants noticed. Coloured
            items are soft chips, so they read on every variant.
          </p>
          <zen-status-bar [items]="editor()" label="Default status bar" />
          <zen-status-bar [items]="editor()" variant="muted" label="Muted status bar" />
          <zen-status-bar [items]="editor()" variant="accent" label="Accent status bar" />
          <zen-status-bar [items]="editor()" variant="accent" size="sm" label="Small accent status bar" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Colours</h2>
        <zen-code-example title='color="info" | "success" | "warning" | "error"' [code]="code.colours">
          <zen-status-bar [items]="colours" />
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. When it is narrow</h2>
        <zen-code-example title="priority decides what gives way" [code]="code.narrow" [previewStyle]="stack">
          <p description>
            Drag the corner to narrow the bar. Items give way lowest <code>priority</code> first, and between equals the
            one later in the list; the rest keep their full width. A collapsed item is gone for a screen reader too, so
            give anything nobody may miss a high priority. <code>(collapse)</code> reports what went.
          </p>
          <div
            data-testid="narrow"
            style="resize: horizontal; overflow: hidden; width: 100%; min-width: 60px; max-width: 100%; border: 1px dashed var(--zen-color-border)"
          >
            <zen-status-bar [items]="editor()" (collapse)="collapsed.set($event)" />
          </div>
          <span class="zen-text-sm" data-testid="collapsed">
            Collapsed: {{ collapsed().length ? collapsed().join(", ") : "nothing" }}
          </span>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Live content</h2>
        <zen-code-example title="any element as a label; announce only what matters" [code]="code.live" [previewStyle]="stack">
          <p description>
            A <code>label</code> can be a template — here a live indicator and a clock. Item text is not read out when it
            changes, or the clock would speak every second; <code>announce</code> makes one item a polite live region,
            for the change a person needs to hear. (LiveIndicator is not in the Angular binding yet; the dot here is a
            plain-HTML stand-in.)
          </p>
          <ng-template #live>
            <span class="zen-inline-flex zen-items-center zen-gap-1">
              <span aria-hidden="true" class="zen-inline-block zen-h-2 zen-w-2 zen-rounded-zen-full zen-bg-zen-success"></span>
              Live · updated just now
            </span>
          </ng-template>
          <ng-template #clock><span class="zen-tabular-nums">{{ time() }}</span></ng-template>
          <zen-status-bar
            [items]="[
              { id: 'save', icon: saved() ? 'check' : 'clock', label: saved() ? 'All changes saved' : 'Saving…', announce: true },
              { id: 'live', label: live, align: 'end', priority: 1 },
              { id: 'clock', label: clock, align: 'end' },
            ]"
          />
          <div>
            <button zenButton variant="outline" size="sm" (click)="saved.set(!saved())">
              {{ saved() ? "Edit something" : "Finish saving" }}
            </button>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class StatusBarDemo {
  protected readonly code = CODE;
  protected readonly stack = STACK;
  protected readonly problems = signal(2);
  protected readonly opened = signal("nothing yet");
  protected readonly collapsed = signal<string[]>([]);
  protected readonly saved = signal(true);
  private readonly clock = signal(new Date());
  protected readonly time = computed(() =>
    this.clock().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
  );

  protected readonly editor = computed<StatusBarItem[]>(() => {
    const problems = this.problems();
    return [
      { id: "branch", icon: "flag", label: "main", title: "Current branch", priority: 3 },
      { id: "sync", icon: "download", label: "Pull", onSelect: () => this.opened.set("pull"), priority: 1 },
      {
        id: "problems",
        icon: problems > 0 ? "error" : "check-circle",
        label: String(problems),
        title: "Problems",
        color: problems > 0 ? "error" : undefined,
        onSelect: () => this.opened.set("problems"),
        priority: 5,
      },
      { id: "cursor", label: "Ln 42, Col 7", align: "end", onSelect: () => this.opened.set("go to line") },
      { id: "indent", label: "Spaces: 2", align: "end", separatorBefore: true },
      { id: "encoding", label: "UTF-8", align: "end" },
      { id: "lang", label: "TypeScript", align: "end", onSelect: () => this.opened.set("language"), priority: 2 },
      { id: "bell", icon: "bell", title: "Notifications", align: "end", onSelect: () => this.opened.set("notifications"), priority: 4 },
    ];
  });

  protected readonly colours: StatusBarItem[] = [
    { id: "env", label: "Staging", color: "warning" },
    { id: "build", icon: "check-circle", label: "Build passed", color: "success" },
    { id: "sync", icon: "info", label: "3 changes to sync", color: "info", onSelect: () => this.opened.set("sync") },
    { id: "errors", icon: "error", label: "1 failed job", color: "error", align: "end" },
  ];

  constructor() {
    const timer = setInterval(() => this.clock.set(new Date()), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }
}
