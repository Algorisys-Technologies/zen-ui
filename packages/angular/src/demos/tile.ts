import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { Tile, TileGrid } from "../components/tile/tile";
import { Icon } from "../components/icon/icon";
import { CodeExample } from "./demo-helpers";

const HEADING = "zen-mb-2 zen-mt-0 zen-text-xs zen-font-semibold zen-uppercase zen-tracking-wide zen-text-zen-muted-fg";

const CODE = {
  launchpad: `<h3 id="accounts">Accounts</h3>
<zen-tile-grid aria-labelledby="accounts">
  <a zenTile avatar="SI" title="Sales Invoice" subtitle="131 records" routerLink="/sales-invoice"></a>
  <a zenTile avatar="PE" title="Payment Entry" subtitle="48 records" routerLink="/payment-entry"></a>
  <a zenTile avatar="JE" title="Journal Entry" subtitle="Open" routerLink="/journal-entry"></a>
  <button zenTile avatar="AS" title="Asset" locked lockedLabel="Not in your plan" (click)="explainPlan()"></button>
</zen-tile-grid>`,
  icons: `<zen-tile-grid minTileWidth="11rem">
  <button zenTile title="Home" subtitle="Your day" (click)="go()">
    <svg zenIcon icon name="home"></svg>
  </button>
  …
</zen-tile-grid>`,
};

/** Tile demo — the same sections and examples as React's demos/tile.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Tile, TileGrid, Icon, CodeExample],
  template: `
    <div class="demo-page">
      <h1>Tile</h1>
      <p class="lede">
        A launchpad: the modules, apps or records a person starts their work from, each a tile with a mark, a name and
        a live line under it. TileGrid lays them out in responsive columns as one tab stop: the arrows move between
        tiles, Home and End to the ends.
      </p>

      <section class="demo-section">
        <h2>1. A launchpad, by module</h2>
        <zen-code-example
          title="TileGrid of Tiles, a grid per module"
          description="Tab into a grid, then use the arrows: up and down follow the columns as they are laid out, so the keys still work when the window narrows and a column drops. A tile on an <a> is a link (href or routerLink); on a <button>, a button. Asset is outside this plan: locked, but it still explains itself when chosen. Pricing Rule is still counting."
          [code]="code.launchpad"
        >
          <div class="zen-flex zen-w-full zen-flex-col zen-gap-5" data-testid="launchpad">
            <section>
              <h3 id="mod-accounts" [class]="heading">Accounts</h3>
              <zen-tile-grid aria-labelledby="mod-accounts" data-testid="grid-accounts">
                <a zenTile avatar="SI" title="Sales Invoice" subtitle="131 records" href="#sales-invoice"></a>
                <a zenTile avatar="PE" title="Payment Entry" subtitle="48 records" href="#payment-entry"></a>
                <a zenTile avatar="JE" title="Journal Entry" subtitle="Open" href="#journal-entry"></a>
                <a zenTile avatar="PR" title="Pricing Rule" loading href="#pricing-rule"></a>
                <button
                  zenTile
                  avatar="AS"
                  title="Asset"
                  locked
                  lockedLabel="Not in your plan"
                  (click)="last.set('Asset is not in this plan: the app explains, or offers an upgrade')"
                ></button>
                <zen-tile avatar="BU" title="Budget" subtitle="Archived" disabled />
              </zen-tile-grid>
            </section>
            <section>
              <h3 id="mod-stock" [class]="heading">Stock</h3>
              <zen-tile-grid aria-labelledby="mod-stock" data-testid="grid-stock">
                <a zenTile avatar="SE" title="Stock Entry" subtitle="212 records" href="#stock-entry"></a>
                <a zenTile avatar="DN" title="Delivery Note" subtitle="96 records" href="#delivery-note"></a>
                <a zenTile avatar="IT" title="Item" subtitle="1,284 records" href="#item"></a>
              </zen-tile-grid>
            </section>
            <p class="zen-m-0 zen-text-sm zen-text-zen-muted-fg" aria-live="polite">
              <span data-testid="tile-action">{{ last() || "Choose a tile." }}</span>
            </p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. With icons</h2>
        <zen-code-example
          title="icon in place of avatar"
          description="Any icon in the mark. A narrower minimum width packs more tiles in a row."
          [code]="code.icons"
        >
          <zen-tile-grid aria-label="Shortcuts" minTileWidth="11rem">
            <button zenTile title="Home" subtitle="Your day" (click)="last.set('Home')"><svg zenIcon icon name="home"></svg></button>
            <button zenTile title="Search" subtitle="Everything" (click)="last.set('Search')"><svg zenIcon icon name="search"></svg></button>
            <button zenTile title="Settings" subtitle="Company, users" (click)="last.set('Settings')"><svg zenIcon icon name="cog"></svg></button>
          </zen-tile-grid>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class TileDemo {
  protected readonly code = CODE;
  protected readonly heading = HEADING;
  protected readonly last = signal("");
}
