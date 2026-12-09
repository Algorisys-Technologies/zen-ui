import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { Camera } from "../components/camera/camera";
import { CodeExample } from "./demo-helpers";

const CODE = {
  capture: `shot = signal<string | null>(null);

<zen-camera (capture)="shot.set($event)" facingMode="user" />`,
};

/** Camera demo — the same section and example as React's demos/camera.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Camera, CodeExample],
  template: `
    <div class="demo-page">
      <h1>Camera</h1>
      <p class="lede">
        Webcam capture on <code>navigator.mediaDevices.getUserMedia</code> directly: nothing to install (React's
        binding wraps <code>react-webcam</code>, an optional peer dependency). Emits <code>(capture)</code> with a
        data-URL screenshot. Your browser will ask for camera permission.
      </p>

      <section class="demo-section">
        <h2>1. Capture a frame</h2>
        <zen-code-example title="(capture) → data URL" [code]="code.capture">
          <div style="display: flex; gap: 16px; flex-wrap: wrap; align-items: flex-start">
            <zen-camera (capture)="shot.set($event)" [width]="360" [height]="270" />
            @if (shot(); as src) {
              <div style="display: flex; flex-direction: column; gap: 6px">
                <span style="font-size: 0.75rem; color: var(--zen-color-muted-fg)">Captured</span>
                <img [src]="src" alt="captured frame" style="width: 180px; border-radius: 8px; border: 1px solid var(--zen-color-border)" />
              </div>
            }
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class CameraDemo {
  protected readonly code = CODE;
  protected readonly shot = signal<string | null>(null);
}
