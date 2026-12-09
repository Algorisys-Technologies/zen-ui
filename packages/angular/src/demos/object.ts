import { ChangeDetectionStrategy, Component } from "@angular/core";
import {
  ObjectIdentifier,
  ObjectMarker,
  ObjectNumber,
  ObjectStatus,
  type ObjectMarkerType,
  type ObjectState,
} from "../components/object/object";
import { CodeExample } from "./demo-helpers";

const STATES: ObjectState[] = ["none", "success", "warning", "error", "info"];
const MARKERS: ObjectMarkerType[] = ["flagged", "favorite", "draft", "locked", "unsaved"];
const ROWS: { title: string; id: string; marker: ObjectMarkerType; num: string; state: ObjectState; label: string }[] = [
  { title: "Acme Corporation", id: "1000473", marker: "favorite", num: "1,234.56", state: "success", label: "Approved" },
  { title: "Globex Ltd", id: "1000891", marker: "draft", num: "88.00", state: "warning", label: "Pending" },
  { title: "Initech", id: "1000112", marker: "locked", num: "-92.10", state: "error", label: "Rejected" },
];

const CODE = {
  states: `<zen-object-status state="success">Approved</zen-object-status>
<zen-object-status state="warning">Pending</zen-object-status>
<zen-object-status state="error">Rejected</zen-object-status>
<zen-object-status state="info">In review</zen-object-status>`,
  inverted: `<zen-object-status inverted state="success">Approved</zen-object-status>
<zen-object-status inverted state="error">Rejected</zen-object-status>`,
  icon: `<zen-object-status state="success" icon="star">Featured</zen-object-status>
<zen-object-status state="info" icon="clock">Scheduled</zen-object-status>
<zen-object-status state="error" [icon]="null">Text only</zen-object-status>`,
  announce: `<zen-object-status state="error" stateAnnouncement="Error:">
  Payment failed
</zen-object-status>`,
  number: `<zen-object-number value="1,234.56" unit="EUR" />
<zen-object-number value="847" unit="pcs" state="success" />
<zen-object-number value="-92.10" unit="EUR" state="error" />`,
  emphasized: `<zen-object-number emphasized value="1,234.56" unit="EUR" state="success" />`,
  identifier: `<zen-object-identifier title="Acme Corporation" text="Customer · 1000473" />
<zen-object-identifier title="Title only" />`,
  markers: `<zen-object-marker type="flagged" />
<zen-object-marker type="favorite" />
<zen-object-marker type="draft" />`,
  markerLabel: `<zen-object-marker type="draft" showLabel />
<zen-object-marker type="locked" showLabel label="Locked by A. Sharma" />`,
  row: `<zen-object-identifier title="Acme Corporation" text="1000473" />
<zen-object-marker type="favorite" />
<zen-object-number emphasized value="1,234.56" unit="EUR" state="success" />
<zen-object-status state="success">Approved</zen-object-status>`,
  stamp: `<zen-object-status stamp state="none">Draft</zen-object-status>
<zen-object-status stamp state="info">Submitted</zen-object-status>
<zen-object-status stamp state="success">Paid</zen-object-status>
<zen-object-status stamp state="error">Overdue</zen-object-status>
<zen-object-status stamp state="none">Cancelled</zen-object-status>`,
};

/** Object atoms demo — the same sections and examples as React's demos/object.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ObjectStatus, ObjectNumber, ObjectIdentifier, ObjectMarker, CodeExample],
  styles: `
    .row { display: flex; gap: 16px; flex-wrap: wrap; align-items: center; }
  `,
  template: `
    <div class="demo-page">
      <h1>Object atoms</h1>
      <p class="lede">
        The small semantic display elements object pages, list reports and tables are built out of:
        <code>ObjectStatus</code>, <code>ObjectNumber</code>, <code>ObjectIdentifier</code> and <code>ObjectMarker</code>.
        <code>state</code> maps onto the existing <code>--zen-color-&#123;success,warning,error,info&#125;</code> roles, so
        these retheme with everything else.
      </p>

      <section class="demo-section">
        <h2>1. ObjectStatus — states</h2>
        <zen-code-example title="state drives colour and the default icon" description="none · success · warning · error · info" [code]="code.states">
          <div class="row">
            @for (s of states; track s) {
              <zen-object-status [state]="s">{{ s }}</zen-object-status>
            }
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. ObjectStatus — inverted</h2>
        <zen-code-example title="A filled pill rather than coloured text" [code]="code.inverted">
          <div class="row">
            @for (s of states; track s) {
              <zen-object-status inverted [state]="s">{{ s }}</zen-object-status>
            }
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. ObjectStatus — custom icon, and no icon</h2>
        <zen-code-example title="icon overrides the state default; [icon]=&quot;null&quot; drops it" [code]="code.icon">
          <div class="row">
            <zen-object-status state="success" icon="star">Featured</zen-object-status>
            <zen-object-status state="info" icon="clock">Scheduled</zen-object-status>
            <zen-object-status state="error" [icon]="null">Text only</zen-object-status>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. ObjectStatus — stateAnnouncement (a11y)</h2>
        <zen-code-example
          title="Colour alone must not carry meaning"
          description="stateAnnouncement adds screen-reader-only text naming the state. Inspect the DOM — it renders inside a .zen-sr-only span."
          [code]="code.announce"
        >
          <div class="row">
            <zen-object-status state="error" stateAnnouncement="Error:">Payment failed</zen-object-status>
            <zen-object-status state="success" stateAnnouncement="Success:">Payment cleared</zen-object-status>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. ObjectNumber — value, unit, state</h2>
        <zen-code-example title="value is pre-formatted — this component does not format" [code]="code.number">
          <div class="row">
            <zen-object-number value="1,234.56" unit="EUR" />
            <zen-object-number value="847" unit="pcs" state="success" />
            <zen-object-number value="12" unit="days" state="warning" />
            <zen-object-number value="-92.10" unit="EUR" state="error" />
            <zen-object-number value="3" unit="open" state="info" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. ObjectNumber — emphasized</h2>
        <zen-code-example title="Larger and bolder — for the headline figure on an object page" [code]="code.emphasized">
          <div class="row">
            <zen-object-number value="1,234.56" unit="EUR" state="success" />
            <zen-object-number emphasized value="1,234.56" unit="EUR" state="success" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>7. ObjectIdentifier</h2>
        <zen-code-example title="The title/subtitle pair that names an object" [code]="code.identifier">
          <div class="row" style="gap: 32px; align-items: flex-start">
            <zen-object-identifier title="Acme Corporation" text="Customer · 1000473" />
            <zen-object-identifier title="PO-2024-0917" text="Purchase order" />
            <zen-object-identifier title="Title only" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>8. ObjectMarker — types</h2>
        <zen-code-example
          title="Icon-only by default; still named for assistive tech"
          description="flagged · favorite · draft · locked · unsaved"
          [code]="code.markers"
        >
          <div class="row">
            @for (t of markers; track t) {
              <zen-object-marker [type]="t" />
            }
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>9. ObjectMarker — showLabel and custom label</h2>
        <zen-code-example title="showLabel prints the name; label overrides it" [code]="code.markerLabel">
          <div class="row">
            @for (t of markers; track t) {
              <zen-object-marker [type]="t" showLabel />
            }
            <zen-object-marker type="locked" showLabel label="Locked by A. Sharma" />
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>10. In context — a list row</h2>
        <zen-code-example title="What the atoms are for" [code]="code.row">
          <div
            style="display: flex; flex-direction: column; gap: 0; width: 100%; border: 1px solid var(--zen-color-border); border-radius: var(--zen-radius-md)"
          >
            @for (r of rows; track r.id; let first = $first) {
              <div
                style="display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 0.75rem 1rem"
                [style.border-top]="first ? 'none' : '1px solid var(--zen-color-border)'"
              >
                <div style="display: flex; align-items: center; gap: 8px">
                  <zen-object-identifier [title]="r.title" [text]="r.id" />
                  <zen-object-marker [type]="r.marker" />
                </div>
                <div style="display: flex; align-items: center; gap: 16px">
                  <zen-object-number emphasized [value]="r.num" unit="EUR" [state]="r.state" />
                  <zen-object-status [state]="r.state">{{ r.label }}</zen-object-status>
                </div>
              </div>
            }
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>11. ObjectStatus — stamp</h2>
        <zen-code-example
          title="stamp: a document's status, ruled and uppercase"
          description="How a document wears its status at the top of its page: a ruled box in the state's colour, never rotated. Mapping the status words to states stays the app's."
          [code]="code.stamp"
        >
          <div class="zen-flex zen-flex-wrap zen-items-center zen-gap-3" data-testid="stamps">
            <zen-object-status stamp state="none">Draft</zen-object-status>
            <zen-object-status stamp state="info">Submitted</zen-object-status>
            <zen-object-status stamp state="success">Paid</zen-object-status>
            <zen-object-status stamp state="warning">Partly paid</zen-object-status>
            <zen-object-status stamp state="error">Overdue</zen-object-status>
            <zen-object-status stamp state="none">Cancelled</zen-object-status>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class ObjectDemo {
  protected readonly code = CODE;
  protected readonly states = STATES;
  protected readonly markers = MARKERS;
  protected readonly rows = ROWS;
}
