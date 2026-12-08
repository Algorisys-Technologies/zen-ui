import { ChangeDetectionStrategy, Component } from "@angular/core";
import { Link } from "../components/link/link";
import { CodeExample } from "./demo-helpers";

const CODE = {
  inline: `<a zenLink href="/pricing">Pricing</a>

<p>Read the <a zenLink href="/docs" inline>documentation</a> first.</p>`,
  external: `<a zenLink href="https://www.algorisys.com" external>Algorisys</a>

<!-- renders: target="_blank" rel="noopener noreferrer"
     + an icon, + a visually-hidden "(opens in a new tab)" -->`,
  disabled: `<a zenLink href="/admin" disabled>Admin (needs permission)</a>
<!-- -> no href, aria-disabled="true", not focusable -->`,
  router: `import { RouterLink } from "@angular/router";

<a zenLink routerLink="/pricing">Pricing</a>`,
};

/** Link demo — the same sections and examples as React's demos/link.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Link, CodeExample],
  styles: `.row { display: flex; flex-wrap: wrap; gap: 16px; align-items: center; }`,
  template: `
    <div class="demo-page">
      <h1>Link</h1>
      <p class="lede">
        A styled anchor. The most surprising thing this library was missing: every app that used it hand-rolled
        <code>&lt;a class="text-blue-600 underline"&gt;</code>, which is how a design system ends up with nine shades of link.
      </p>

      <section class="demo-section">
        <h2>1. Standalone and inline</h2>
        <zen-code-example
          title="Two jobs, and they do not look the same"
          description="A standalone link is coloured and underlines on hover. A link inside a sentence is underlined always and takes the sentence's colour and size — colour alone is not an accessible way to say 'link' when the link sits inside text, because it fails for anyone who cannot see the colour."
          [code]="code.inline"
        >
          <div style="display: flex; flex-direction: column; gap: 12px">
            <div class="row">
              <a zenLink href="#link-demo">Pricing</a>
              <a zenLink href="#link-demo" size="sm">size="sm"</a>
              <a zenLink href="#link-demo" size="lg">size="lg"</a>
            </div>
            <p class="zen-m-0 zen-text-sm zen-text-zen-foreground">
              Read the <a zenLink href="#link-demo" inline>documentation</a> first — an inline link inherits this
              sentence's size and colour, so it cannot drift away from the prose around it.
            </p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Leaving the page</h2>
        <zen-code-example
          title="external says so, in the markup and out loud"
          description="external sets target=_blank and rel='noopener noreferrer' — noopener closes the window.opener hole, noreferrer stops the referrer leaking — and renders the mark that means it. The icon is decorative, so the fact it opens a new tab is also said in words for anyone who cannot see it. Pass your own target or rel and yours wins."
          [code]="code.external"
        >
          <div class="row">
            <a zenLink href="https://www.algorisys.com" external>Algorisys</a>
            <a zenLink href="https://www.youtube.com/@tekacademylabs" external size="sm">Tek Academy Labs</a>
            <p class="zen-m-0 zen-text-sm">
              Or <a zenLink href="https://www.algorisys.com" external inline>inline and external</a> together.
            </p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Disabled</h2>
        <zen-code-example
          title="A disabled link is not a link"
          description="An anchor cannot be disabled — the attribute does not exist, and dropping pointer-events still leaves it in the tab order for keyboard users. So a disabled link loses its href: an <a> without one is nothing to click and nothing to focus, and aria-disabled says why."
          [code]="code.disabled"
        >
          <div class="row">
            <a zenLink href="#link-demo" disabled>Admin (needs permission)</a>
            <a zenLink href="#link-demo">…next to a live one</a>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Your router's link</h2>
        <zen-code-example
          title="routerLink — keep the navigation, take the styling"
          description="The router's RouterLink does client-side navigation; zenLink does colour, focus and underline. Both are directives on the same <a>, so they compose with nothing in between — React needs asChild for this and Solid needs as={A}."
          [code]="code.router"
        >
          <div class="row">
            <a zenLink href="#link-demo" data-demo="as-child">Rendered on your own anchor</a>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class LinkDemo {
  protected readonly code = CODE;
}
