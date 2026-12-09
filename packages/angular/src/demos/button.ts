import { ChangeDetectionStrategy, Component, ElementRef, signal, viewChild } from "@angular/core";
import { RouterLink } from "@angular/router";
import { Button } from "../components/button/button";
import { CodeExample } from "./demo-helpers";

const COLORS = ["primary", "neutral", "info", "success", "warning", "error"] as const;
const SIZES = ["xs", "sm", "md", "lg", "xl"] as const;
const each = (fmt: (c: string) => string, list: readonly string[] = COLORS) => list.map(fmt).join("\n");

const CODE = {
  default: `<button zenButton (click)="onClick()">Click me</button>`,
  sizes: each((s) => `<button zenButton size="${s}">${s}</button>`, SIZES),
  colors: each((c) => `<button zenButton color="${c}">${c}</button>`),
  soft: each((c) => `<button zenButton variant="soft" color="${c}">${c}</button>`),
  outline: each((c) => `<button zenButton variant="outline" color="${c}">${c}</button>`),
  ghost: each((c) => `<button zenButton variant="ghost" color="${c}">${c}</button>`, ["primary", "neutral", "success", "error"]),
  link: each((c) => `<button zenButton variant="link" color="${c}">${c} link</button>`, ["primary", "info", "error"]),
  shapes: `<button zenButton shape="square" aria-label="Settings">⚙</button>
<button zenButton shape="circle" aria-label="Add">+</button>
<button zenButton shape="block">Block / full width</button>`,
  icons: `<button zenButton>
  <svg iconLeft …><!-- download --></svg>
  Download
</button>
<button zenButton variant="soft" color="success">
  Continue
  <svg iconRight …><!-- arrow --></svg>
</button>
<button zenButton shape="circle" aria-label="Search">
  <svg iconLeft …><!-- search --></svg>
</button>`,
  loading: `loading = signal(false);

<button zenButton [loading]="loading()" (click)="run()">
  {{ loading() ? "Working…" : "Trigger loading" }}
</button>

run() {
  this.loading.set(true);
  setTimeout(() => this.loading.set(false), 1500);
}`,
  disabled: `<button zenButton disabled>solid</button>
<button zenButton variant="outline" disabled>outline</button>
<button zenButton variant="soft" disabled>soft</button>
<button zenButton variant="ghost" disabled>ghost</button>
<button zenButton variant="link" disabled>link</button>`,
  asChild: `<!-- Plain anchor — the directive styles the <a> itself -->
<a zenButton variant="outline" href="https://algorisys.com" target="_blank" rel="noreferrer">
  Open algorisys.com
</a>

<!-- RouterLink — same element, full client-side routing -->
<a zenButton color="success" routerLink="/tooltip">Go to Tooltip demo</a>`,
  composition: `<a zenButton variant="soft" color="primary" href="/dashboard">
  <svg iconLeft …><!-- arrow --></svg>
  Go to dashboard
</a>`,
  ref: `target = viewChild.required("focusMe", { read: ElementRef });

<button zenButton variant="ghost" (click)="target().nativeElement.focus()">
  Focus the next button
</button>
<button zenButton #focusMe color="success">I receive focus</button>`,
  native: `<button zenButton (click)="count.set(count() + 1)" aria-label="Increment counter">
  Count: {{ count() }}
</button>
<button zenButton type="reset" variant="ghost" color="neutral">Reset</button>`,
  custom: `<button zenButton class="bg-purple-600 hover:bg-purple-700 text-white">
  Custom purple
</button>
<button zenButton class="bg-pink-500 hover:bg-pink-600 text-white border-2 border-pink-700">
  Pink with thick border
</button>`,
  brand: `<button zenButton color="neutral"><svg iconLeft …/>Sign in with GitHub</button>
<button zenButton variant="outline"><svg iconLeft …/>Sign in with Google</button>
<button zenButton color="info"><svg iconLeft …/>Sign in with Microsoft</button>`,
};

/**
 * Button demo — the same sections and examples as React's demos/button.tsx,
 * written the Angular way: the directive sits on the native <button>/<a>, so
 * React's asChild and forwardRef sections become "put it on the element".
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Button, CodeExample, RouterLink],
  template: `
    <div class="demo-page">
      <h1>Button</h1>
      <p class="lede">
        An attribute directive on the native <code>&lt;button&gt;</code> or <code>&lt;a&gt;</code>, variants defined with
        CVA, themed through <code>--zen-*</code> CSS variables.
      </p>

      <section class="demo-section">
        <h2>1. Default Button</h2>
        <zen-code-example title="Default" description='Defaults to variant="solid" color="primary" size="md".' [code]="code.default">
          <button zenButton (click)="alert('Clicked')">Click me</button>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Sizes</h2>
        <zen-code-example title="xs · sm · md · lg · xl" [code]="code.sizes">
          @for (s of sizes; track s) {
            <button zenButton [size]="s">{{ s }}</button>
          }
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Colors (solid variant)</h2>
        <zen-code-example
          title="All six color tokens"
          description="Solid is the default variant. Colors map to --zen-color-* tokens — override those CSS variables to retheme."
          [code]="code.colors"
        >
          @for (c of colors; track c) {
            <button zenButton [color]="c">{{ c }}</button>
          }
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Soft variant</h2>
        <zen-code-example title="Muted background with matching foreground" [code]="code.soft">
          @for (c of colors; track c) {
            <button zenButton variant="soft" [color]="c">{{ c }}</button>
          }
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Outline variant</h2>
        <zen-code-example title="Transparent background with colored border" [code]="code.outline">
          @for (c of colors; track c) {
            <button zenButton variant="outline" [color]="c">{{ c }}</button>
          }
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Ghost variant</h2>
        <zen-code-example
          title="No background until hovered"
          description="A dashed-border variant is not provided — outline + a dashed-border class override works."
          [code]="code.ghost"
        >
          @for (c of colors; track c) {
            <button zenButton variant="ghost" [color]="c">{{ c }}</button>
          }
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>7. Link variant</h2>
        <zen-code-example title="Inline-text affordance" [code]="code.link">
          @for (c of colors; track c) {
            <button zenButton variant="link" [color]="c">{{ c }} link</button>
          }
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>8. Shapes</h2>
        <zen-code-example title="default · square · circle · block" description='Use shape="block" for full-width buttons.' [code]="code.shapes">
          <button zenButton shape="square" aria-label="Settings">⚙</button>
          <button zenButton shape="circle" aria-label="Add">+</button>
          <button zenButton shape="block">Block / full width</button>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>9. With icons</h2>
        <zen-code-example
          title="iconLeft and iconRight slots"
          description="Mark a projected element iconLeft or iconRight and the button places it, and swaps the left one for the spinner while loading."
          [code]="code.icons"
        >
          <button zenButton>
            <svg iconLeft width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></svg>
            Download
          </button>
          <button zenButton variant="soft" color="success">
            Continue
            <svg iconRight width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></svg>
          </button>
          <button zenButton shape="circle" aria-label="Search">
            <svg iconLeft width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
          </button>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>10. Loading state</h2>
        <zen-code-example title="Spinner replaces iconLeft; button is disabled while loading" [code]="code.loading">
          <button zenButton [loading]="loading()" (click)="run()">{{ loading() ? "Working…" : "Trigger loading" }}</button>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>11. Disabled</h2>
        <zen-code-example title="Across every variant" [code]="code.disabled">
          <button zenButton disabled>solid</button>
          <button zenButton variant="outline" disabled>outline</button>
          <button zenButton variant="soft" disabled>soft</button>
          <button zenButton variant="ghost" disabled>ghost</button>
          <button zenButton variant="link" disabled>link</button>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>12. On an anchor — render as a link</h2>
        <zen-code-example
          title="Put zenButton on <a>, or on an <a routerLink>"
          description="React's asChild exists to move the styles onto another element. Here the directive already lives on the element you write, so a link that looks like a button is just an <a zenButton>."
          [code]="code.asChild"
        >
          <a zenButton variant="outline" href="https://algorisys.com" target="_blank" rel="noreferrer">Open algorisys.com</a>
          <a zenButton color="success" routerLink="/tooltip">Go to Tooltip demo</a>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>13. Composition: anchor + iconLeft</h2>
        <zen-code-example
          title="Icons coexist with a link button"
          description="The icon slots work the same on an anchor as on a button."
          [code]="code.composition"
        >
          <a zenButton variant="soft" color="primary" href="#dashboard">
            <svg iconLeft width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></svg>
            Go to dashboard
          </a>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>14. Element ref</h2>
        <zen-code-example
          title="Programmatic focus from a parent component"
          description="The host IS the native <button>, so viewChild(…, { read: ElementRef }) gives you the element any library expects."
          [code]="code.ref"
        >
          <button zenButton variant="ghost" (click)="target().nativeElement.focus()">Focus the next button</button>
          <button zenButton #focusMe color="success">I receive focus</button>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>15. Native button attributes</h2>
        <zen-code-example
          title="form, name, type=submit/reset, aria-*, data-*, (click), ..."
          description="The host is the native <button>, so anything valid on <button> works as written."
          [code]="code.native"
        >
          <button zenButton (click)="count.set(count() + 1)" aria-label="Increment counter">Count: {{ count() }}</button>
          <button zenButton type="reset" variant="ghost" color="neutral">Reset</button>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>16. Custom colors via class override</h2>
        <zen-code-example
          title="Use cn / Tailwind / UnoCSS classes to override token-driven defaults"
          description="class is merged after the CVA output (tailwind-merge resolves conflicts), so consumer values win on collision."
          [code]="code.custom"
        >
          <button zenButton class="zen-bg-purple-600 hover:zen-bg-purple-700 zen-text-white">Custom purple</button>
          <button zenButton class="zen-bg-pink-500 hover:zen-bg-pink-600 zen-text-white zen-border-2 zen-border-pink-700">Pink with thick border</button>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>17. Login / brand examples</h2>
        <zen-code-example title="Composing icons + colors + variants for branded buttons" [code]="code.brand">
          <button zenButton color="neutral">
            <svg iconLeft width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1.1-.8.1-.8.1-.8 1.2.1 1.9 1.3 1.9 1.3 1.1 1.9 2.9 1.4 3.6 1 .1-.8.4-1.4.8-1.7-2.7-.3-5.5-1.3-5.5-6 0-1.3.4-2.4 1.2-3.2-.1-.3-.6-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.7 1.7.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.7-2.9 5.7-5.6 6 .4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .3" /></svg>
            Sign in with GitHub
          </button>
          <button zenButton variant="outline">
            <svg iconLeft width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M21.35 11.1H12v3.2h5.35c-.25 1.4-1.7 4.1-5.35 4.1-3.2 0-5.8-2.65-5.8-5.9s2.6-5.9 5.8-5.9c1.85 0 3.05.8 3.75 1.45l2.55-2.45C16.85 4.15 14.65 3 12 3 6.95 3 2.85 7.05 2.85 12s4.1 9 9.15 9c5.3 0 8.8-3.7 8.8-8.9 0-.6-.05-1.05-.15-1.55" /></svg>
            Sign in with Google
          </button>
          <button zenButton color="info">
            <svg iconLeft width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M2 3h9v9H2zM13 3h9v9h-9zM2 13h9v9H2zM13 13h9v9h-9z" /></svg>
            Sign in with Microsoft
          </button>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class ButtonDemo {
  protected readonly code = CODE;
  protected readonly colors = COLORS;
  protected readonly sizes = SIZES;
  protected readonly loading = signal(false);
  protected readonly count = signal(0);
  protected readonly target = viewChild.required("focusMe", { read: ElementRef });
  protected alert(msg: string): void {
    alert(msg);
  }
  protected run(): void {
    this.loading.set(true);
    setTimeout(() => this.loading.set(false), 1500);
  }
}
