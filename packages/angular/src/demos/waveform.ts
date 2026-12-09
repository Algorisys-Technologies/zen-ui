import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { formatMediaTime, type MediaRange, type WaveformClip } from "@algorisys/zen-ui-core/media";
import { Waveform } from "../components/waveform/waveform";
import { MediaTimeline } from "../components/media-timeline/media-timeline";
import { Slider } from "../components/slider/slider";
import { CodeExample } from "./demo-helpers";

const fmtClip = (c: WaveformClip) => `offset ${c.offset.toFixed(1)}s · audio ${c.start.toFixed(1)}–${c.end.toFixed(1)}s`;

const CODE = {
  lane: `peaks = decodedPeaks; // number[] 0..1, from the app

<zen-waveform
  [peaks]="peaks"
  [duration]="90"
  [currentTime]="time()"
  (seek)="time.set($event)"
/>`,
  clip: `clip = signal<WaveformClip>({ offset: 20, start: 2, end: 18 });

<zen-waveform
  [peaks]="peaks"
  [duration]="90"            <!-- the lane's axis -->
  [audioDuration]="30"       <!-- the audio behind the peaks -->
  [clip]="clip()"
  (clipInput)="clip.set($event)"
  (clipChange)="clip.set($event)"
  (clipCommit)="clip.set($event); pushHistory($event)"
/>`,
  lanes: `<zen-slider [(value)]="zoom" [min]="1" [max]="10" [step]="0.5" />

<zen-media-timeline [duration]="60" [zoom]="zoom()[0]" [ranges]="ranges()" … />
<zen-waveform [duration]="60" [zoom]="zoom()[0]" [audioDuration]="27"
  [clip]="clip()" (clipInput)="clip.set($event)" … />`,
};

/** Waveform demo — the same sections and examples as React's demos/waveform.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Waveform, MediaTimeline, Slider, CodeExample],
  template: `
    <div class="demo-page">
      <h1>Waveform</h1>
      <p class="lede">
        An audio lane: peaks rendered as a filled envelope, with an optional draggable clip window — move it to place
        the audio, drag its edges to trim. Peaks are plain numbers the app decodes; controlled-only, same drag grammar
        as MediaTimeline.
      </p>

      <section class="demo-section">
        <h2>Lane</h2>
        <zen-code-example
          title="peaks in, envelope out — click to seek"
          description="peaks is a number[] 0..1 (decode your audio once, keep the numbers). The whole lane is the audio; hover shows a timestamp bubble and a click seeks."
          [code]="code.lane"
        >
          <div class="zen-flex zen-w-full zen-flex-col zen-gap-2">
            <zen-waveform [peaks]="peaks" [duration]="90" [currentTime]="time()" (seek)="time.set($event)" />
            <div class="zen-text-xs zen-font-mono zen-text-zen-muted-fg">playhead: {{ formatMediaTime(time()) }}</div>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>Clip window</h2>
        <zen-code-example
          title="Place and trim a clip on the lane"
          description="offset is where on the LANE the clip sits; start/end trim within the AUDIO (audioDuration). Drag the body to move it — the left edge trims in place, keeping the tail put. (clipInput) per move, (clipCommit) once on release. Keyboard: the body and both edges are focusable; arrows nudge."
          [code]="code.clip"
        >
          <div class="zen-flex zen-w-full zen-flex-col zen-gap-2">
            <zen-waveform
              [peaks]="peaks"
              [duration]="90"
              [audioDuration]="30"
              [clip]="clip()"
              (clipInput)="clip.set($event)"
              (clipChange)="clip.set($event)"
              (clipCommit)="clip.set($event); commits.set(commits() + 1)"
            />
            <div class="zen-text-xs zen-font-mono zen-text-zen-muted-fg">{{ fmtClip(clip()) }} · commits: {{ commits() }}</div>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>Under a MediaTimeline</h2>
        <zen-code-example
          title="One duration, one zoom — the lanes align"
          description="Give both lanes the same duration and zoom and every second lands on the same pixel column, which is what makes a stacked video + audio editor read as one surface. The zoom control stays in the app."
          [code]="code.lanes"
        >
          <div class="zen-flex zen-w-full zen-flex-col zen-gap-2">
            <div class="zen-flex zen-items-center zen-gap-3">
              <zen-slider [(value)]="zoom" [min]="1" [max]="10" [step]="0.5" class="zen-w-40" aria-label="Zoom" />
              <span class="zen-text-xs zen-font-mono zen-text-zen-muted-fg">{{ zoom()[0] }}x</span>
            </div>
            <zen-media-timeline
              [duration]="60"
              [ranges]="ranges()"
              [activeIndex]="0"
              (rangesInput)="ranges.set($event)"
              (rangesChange)="ranges.set($event)"
              [zoom]="zoom()[0]"
              [currentTime]="laneTime()"
              (seek)="laneTime.set($event)"
            />
            <zen-waveform
              [peaks]="peaks"
              [duration]="60"
              [audioDuration]="27"
              [clip]="laneClip()"
              (clipInput)="laneClip.set($event)"
              (clipChange)="laneClip.set($event)"
              [zoom]="zoom()[0]"
              [currentTime]="laneTime()"
              (seek)="laneTime.set($event)"
            />
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class WaveformDemo {
  protected readonly code = CODE;
  protected readonly fmtClip = fmtClip;
  protected readonly formatMediaTime = formatMediaTime;
  // Peaks come from the app (decode once, store numbers 0..1) — the component
  // never touches audio. A deterministic fake stands in for a decoded file.
  protected readonly peaks = Array.from({ length: 240 }, (_, i) =>
    Math.min(1, 0.12 + 0.85 * Math.abs(Math.sin(i / 6.3) * Math.sin(i / 23))),
  );

  protected readonly time = signal(12);
  protected readonly clip = signal<WaveformClip>({ offset: 20, start: 2, end: 18 });
  protected readonly commits = signal(0);

  protected readonly zoom = signal([2]);
  protected readonly ranges = signal<MediaRange[]>([{ start: 15, end: 42 }]);
  protected readonly laneClip = signal<WaveformClip>({ offset: 15, start: 0, end: 27 });
  protected readonly laneTime = signal(20);
}
