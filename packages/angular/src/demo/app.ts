import { ChangeDetectionStrategy, Component } from "@angular/core";
import { RouterLink, RouterLinkActive, RouterOutlet } from "@angular/router";

@Component({
  selector: "zen-demo-root",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="zen-flex zen-min-h-screen">
      <nav class="zen-w-56 zen-border-r zen-border-zen-border zen-p-4" aria-label="Components">
        <div class="app-title zen-font-semibold zen-mb-4">Zen UI Angular</div>
        <a routerLink="/button" routerLinkActive="zen-font-semibold" class="zen-block zen-py-1">Button</a>
        <a routerLink="/dialog" routerLinkActive="zen-font-semibold" class="zen-block zen-py-1">Dialog</a>
      </nav>
      <main class="zen-flex-1 zen-p-8"><router-outlet /></main>
    </div>
  `,
})
export class App {}
