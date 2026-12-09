import { NgTemplateOutlet } from "@angular/common";
import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { ScanInput, type ScanSource } from "../components/scan-input/scan-input";
import { Button } from "../components/button/button";
import { CodeExample } from "./demo-helpers";

/**
 * What a USB scanner does: a burst of keydowns a millisecond or two apart, then
 * Enter, into whatever has focus. For a field it also has to put the
 * characters in, since synthetic key events do not type.
 */
const simulateScan = async (code: string, field?: HTMLInputElement) => {
  const target: HTMLElement = field ?? document.body;
  if (field) field.focus();
  else (document.activeElement as HTMLElement | null)?.blur();
  for (const ch of code) {
    target.dispatchEvent(new KeyboardEvent("keydown", { key: ch, bubbles: true, cancelable: true }));
    if (field) field.value += ch;
    await new Promise((r) => setTimeout(r, 2));
  }
  target.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
};

const KNOWN = new Map([
  ["WO-10042", "Work order 10042 — 500 × bracket, Press 4"],
  ["LOT-77", "Material lot 77 — steel coil, 1.2 mm"],
]);
const lookup = (code: string) =>
  new Promise<string | void>((resolve) => setTimeout(() => resolve(KNOWN.has(code) ? undefined : `No work order or lot called ${code}`), 400));

type Entry = { code: string; source: ScanSource; found?: string };

const fieldOf = (id: string) => document.querySelector<HTMLInputElement>(`[data-demo="${id}"] input`) ?? undefined;

const CODE = {
  basic: `<zen-scan-input [onScan]="check" />

check = async (code: string, { source }: { source: ScanSource }) => {
  const found = await api.lookup(code);
  if (!found) return \`No work order or lot called \${code}\`;
  open(found);
};`,
  strict: `<zen-scan-input label="Scan the unit's serial label" [allowTyping]="false" [onScan]="record" />`,
  global: `<zen-scan-input captureGlobal label="Packing station" [onScan]="pack" />`,
};

/** ScanInput demo — the same sections and examples as React's demos/scan-input.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, ScanInput, Button, CodeExample],
  template: `
    <ng-template #entryList let-entries>
      <ul class="zen-m-0 zen-list-none zen-p-0 zen-text-sm">
        @for (e of last4(entries); track $index) {
          <li class="zen-tabular-nums"><code>{{ e.code }}</code> · {{ e.source }}{{ e.found ? " · " + e.found : "" }}</li>
        }
      </ul>
    </ng-template>

    <div class="demo-page">
      <h1>ScanInput</h1>
      <p class="lede">
        A field for a USB barcode scanner, which types like a keyboard. It tells a scan from a person typing by timing — a
        scanner's keys arrive a few milliseconds apart — and checks each code through one callback.
      </p>

      <section class="demo-section">
        <h2>1. Scan, or type and press Enter</h2>
        <zen-code-example title="onScan returns an error message, a promise of one, or nothing" [code]="code.basic">
          <p description>
            Try <code>WO-10042</code> or <code>LOT-77</code>, typed or with the button. Anything else comes back as an error
            from the lookup. The field clears and keeps focus for the next scan.
          </p>
          <div class="zen-flex zen-w-full zen-max-w-xl zen-flex-col zen-gap-3" data-demo="one">
            <zen-scan-input [onScan]="checkCode" />
            <div class="zen-flex zen-flex-wrap zen-gap-2">
              <button zenButton variant="outline" (click)="scan('WO-10042', 'one')">Simulate a scan: WO-10042</button>
              <button zenButton variant="outline" (click)="scan('WO-99999', 'one')">Simulate a scan: WO-99999</button>
            </div>
            <ng-container *ngTemplateOutlet="entryList; context: { $implicit: log() }" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Scanning required</h2>
        <zen-code-example title='[allowTyping]="false" refuses a typed code' [code]="code.strict">
          <p description>
            For a step where traceability means the label itself must be scanned. Type a code and press Enter: it is
            refused, and <code>onScan</code> is never called.
          </p>
          <div class="zen-flex zen-w-full zen-max-w-xl zen-flex-col zen-gap-3" data-demo="two">
            <zen-scan-input label="Scan the unit's serial label" [allowTyping]="false" [onScan]="recordStrict" />
            <button zenButton class="zen-self-start" variant="outline" (click)="scan('PSN-2026-000481', 'two')">
              Simulate a scan: PSN-2026-000481
            </button>
            <ng-container *ngTemplateOutlet="entryList; context: { $implicit: strict() }" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. A station that scans anywhere</h2>
        <zen-code-example
          title="captureGlobal catches scans made while no field has focus"
          description="Nobody should have to tap the field before scanning at a packing station. Click anywhere outside a field, then use the button: the scan lands here. Keys typed into other fields are left alone, and a slow stray key never leaks into a scan."
          [code]="code.global"
        >
          <div class="zen-flex zen-w-full zen-max-w-xl zen-flex-col zen-gap-3">
            <zen-scan-input captureGlobal label="Packing station" [onScan]="recordStation" />
            <button zenButton class="zen-self-start" variant="outline" (click)="scan('CARTON-0193')">Simulate a scan with nothing focused</button>
            <ng-container *ngTemplateOutlet="entryList; context: { $implicit: station() }" />
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class ScanInputDemo {
  protected readonly code = CODE;
  protected readonly log = signal<Entry[]>([]);
  protected readonly strict = signal<Entry[]>([]);
  protected readonly station = signal<Entry[]>([]);

  protected last4(entries: Entry[]): Entry[] {
    return entries.slice(-4).reverse();
  }

  protected scan(code: string, demo?: string): void {
    void simulateScan(code, demo ? fieldOf(demo) : undefined);
  }

  protected readonly checkCode = async (code: string, info: { source: ScanSource }) => {
    const error = await lookup(code);
    this.log.update((l) => [...l, { code, source: info.source, found: error ? undefined : KNOWN.get(code) }]);
    return error;
  };
  protected readonly recordStrict = (code: string, { source }: { source: ScanSource }) => {
    this.strict.update((l) => [...l, { code, source }]);
  };
  protected readonly recordStation = (code: string, { source }: { source: ScanSource }) => {
    this.station.update((l) => [...l, { code, source }]);
  };
}
