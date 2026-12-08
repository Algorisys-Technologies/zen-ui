import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { Button } from "../components/button/button";

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Button],
  template: `
    <h1 class="zen-text-2xl zen-font-semibold zen-mb-4">Button</h1>
    <div class="zen-flex zen-flex-wrap zen-gap-2 zen-mb-6">
      <button zenButton>Solid</button>
      <button zenButton variant="outline" color="neutral">Outline</button>
      <button zenButton variant="soft">Soft</button>
      <button zenButton variant="ghost">Ghost</button>
      <button zenButton variant="link">Link</button>
      <button zenButton color="error">Delete</button>
    </div>
    <div class="zen-flex zen-flex-wrap zen-gap-2 zen-items-center">
      <button zenButton size="xs">xs</button>
      <button zenButton size="sm">sm</button>
      <button zenButton size="lg">lg</button>
      <button zenButton [loading]="busy()" (click)="busy.set(!busy())">Toggle loading</button>
      <a zenButton href="#" variant="outline">Anchor</a>
    </div>
  `,
})
export default class ButtonDemo {
  protected readonly busy = signal(false);
}
