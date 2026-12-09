import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/tabs/tabs";
import { Badge } from "../components/badge/badge";
import { CodeExample } from "./demo-helpers";

const CODE = {
  default: `<zen-tabs defaultValue="overview">
  <zen-tabs-list>
    <button zenTabsTrigger value="overview">Overview</button>
    <button zenTabsTrigger value="activity">Activity</button>
    <button zenTabsTrigger value="notes">Notes</button>
  </zen-tabs-list>
  <zen-tabs-content value="overview">…</zen-tabs-content>
  <zen-tabs-content value="activity">…</zen-tabs-content>
  <zen-tabs-content value="notes">…</zen-tabs-content>
</zen-tabs>`,
  pills: `<zen-tabs defaultValue="list">
  <zen-tabs-list variant="pills">
    <button zenTabsTrigger value="list">List</button>
    <button zenTabsTrigger value="board">Board</button>
    <button zenTabsTrigger value="calendar">Calendar</button>
  </zen-tabs-list>
  <zen-tabs-content value="list">…</zen-tabs-content>
</zen-tabs>`,
  vertical: `<zen-tabs defaultValue="general" orientation="vertical" class="flex gap-6">
  <zen-tabs-list>
    <button zenTabsTrigger value="general">General</button>
    <button zenTabsTrigger value="billing">Billing</button>
    <button zenTabsTrigger value="security">Security</button>
  </zen-tabs-list>
  <div class="flex-1">
    <zen-tabs-content value="general">…</zen-tabs-content>
    …
  </div>
</zen-tabs>`,
  badges: `<button zenTabsTrigger value="inbox">
  Inbox <zen-badge variant="soft" color="info" class="ml-2">12</zen-badge>
</button>`,
  controlled: `tab = signal("overview");
<zen-tabs [(value)]="tab">…</zen-tabs>`,
  disabled: `<button zenTabsTrigger value="advanced" disabled>Advanced (Pro)</button>`,
};

/** Tabs demo — the same sections and examples as React's demos/tabs.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Tabs, TabsList, TabsTrigger, TabsContent, Badge, CodeExample],
  template: `
    <div class="demo-page">
      <h1>Tabs</h1>
      <p class="lede">
        Compound API for switching between sibling sections. Two visual variants — minimal <code>underline</code>
        (default) and contained <code>pills</code>. Use Tabs when sections are equal peers; use Stepper when there's a
        forward-only flow with per-step validation.
      </p>

      <section class="demo-section">
        <h2>1. Default — underline variant</h2>
        <zen-code-example title="Three peers, no validation" [code]="code.default">
          <div style="width: 100%">
            <zen-tabs defaultValue="overview">
              <zen-tabs-list>
                <button zenTabsTrigger value="overview">Overview</button>
                <button zenTabsTrigger value="activity">Activity</button>
                <button zenTabsTrigger value="notes">Notes</button>
              </zen-tabs-list>
              <zen-tabs-content value="overview"><p class="zen-text-sm zen-py-2">Summary of the customer record — recent purchases, outstanding balance, lifetime value.</p></zen-tabs-content>
              <zen-tabs-content value="activity"><p class="zen-text-sm zen-py-2">Timeline of every interaction — emails, calls, support tickets.</p></zen-tabs-content>
              <zen-tabs-content value="notes"><p class="zen-text-sm zen-py-2">Free-form internal notes only visible to the team.</p></zen-tabs-content>
            </zen-tabs>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Pills variant</h2>
        <zen-code-example
          title='variant="pills" on the list'
          description="Reads more like a segmented control / view switcher. The triggers take the list's variant, so it is said once; a trigger's own variant input overrides it."
          [code]="code.pills"
        >
          <div style="width: 100%">
            <zen-tabs defaultValue="list">
              <zen-tabs-list variant="pills">
                <button zenTabsTrigger value="list">List</button>
                <button zenTabsTrigger value="board">Board</button>
                <button zenTabsTrigger value="calendar">Calendar</button>
              </zen-tabs-list>
              <zen-tabs-content value="list"><p class="zen-text-sm zen-py-2">Linear list view.</p></zen-tabs-content>
              <zen-tabs-content value="board"><p class="zen-text-sm zen-py-2">Kanban board view.</p></zen-tabs-content>
              <zen-tabs-content value="calendar"><p class="zen-text-sm zen-py-2">Calendar view.</p></zen-tabs-content>
            </zen-tabs>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Vertical orientation</h2>
        <zen-code-example
          title='orientation="vertical" on the tabs root'
          description="Sets aria-orientation and switches arrow navigation to Up/Down; the list inherits it. Pair with a flex-row wrapper so the content sits beside the list."
          [code]="code.vertical"
        >
          <div style="width: 100%">
            <zen-tabs defaultValue="general" orientation="vertical" class="zen-flex zen-gap-6">
              <zen-tabs-list class="zen-min-w-[10rem]">
                <button zenTabsTrigger value="general">General</button>
                <button zenTabsTrigger value="billing">Billing</button>
                <button zenTabsTrigger value="security">Security</button>
              </zen-tabs-list>
              <div style="flex: 1">
                <zen-tabs-content value="general"><p class="zen-text-sm">Organization name, default currency, time zone.</p></zen-tabs-content>
                <zen-tabs-content value="billing"><p class="zen-text-sm">Payment method, plan, invoice history.</p></zen-tabs-content>
                <zen-tabs-content value="security"><p class="zen-text-sm">2FA, sessions, API keys.</p></zen-tabs-content>
              </div>
            </zen-tabs>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. With count badges</h2>
        <zen-code-example title="Triggers project any content — drop a Badge in" [code]="code.badges">
          <div style="width: 100%">
            <zen-tabs defaultValue="inbox">
              <zen-tabs-list>
                <button zenTabsTrigger value="inbox">Inbox <zen-badge variant="soft" color="info" class="zen-ml-2">12</zen-badge></button>
                <button zenTabsTrigger value="archive">Archive <zen-badge variant="soft" color="neutral" class="zen-ml-2">87</zen-badge></button>
                <button zenTabsTrigger value="trash">Trash <zen-badge variant="soft" color="error" class="zen-ml-2">3</zen-badge></button>
              </zen-tabs-list>
              <zen-tabs-content value="inbox"><p class="zen-text-sm zen-py-2">12 unread messages.</p></zen-tabs-content>
              <zen-tabs-content value="archive"><p class="zen-text-sm zen-py-2">87 archived messages.</p></zen-tabs-content>
              <zen-tabs-content value="trash"><p class="zen-text-sm zen-py-2">3 messages in trash.</p></zen-tabs-content>
            </zen-tabs>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Controlled</h2>
        <zen-code-example
          title="[(value)] for external state"
          description="Useful when the active tab must sync with a URL search param, an external sidebar, or a parent's view-mode state."
          [code]="code.controlled"
        >
          <div style="width: 100%">
            <zen-tabs [(value)]="tab">
              <zen-tabs-list>
                <button zenTabsTrigger value="overview">Overview</button>
                <button zenTabsTrigger value="activity">Activity</button>
                <button zenTabsTrigger value="notes">Notes</button>
              </zen-tabs-list>
              <zen-tabs-content value="overview"><p class="zen-text-sm zen-py-2">Current tab: <code>{{ tab() }}</code> (driven by an external signal).</p></zen-tabs-content>
              <zen-tabs-content value="activity"><p class="zen-text-sm zen-py-2">Current tab: <code>{{ tab() }}</code>.</p></zen-tabs-content>
              <zen-tabs-content value="notes"><p class="zen-text-sm zen-py-2">Current tab: <code>{{ tab() }}</code>.</p></zen-tabs-content>
            </zen-tabs>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. Disabled trigger</h2>
        <zen-code-example title="Lock a tab out until preconditions are met" [code]="code.disabled">
          <div style="width: 100%">
            <zen-tabs defaultValue="basic">
              <zen-tabs-list>
                <button zenTabsTrigger value="basic">Basic</button>
                <button zenTabsTrigger value="advanced" disabled>Advanced (Pro)</button>
              </zen-tabs-list>
              <zen-tabs-content value="basic"><p class="zen-text-sm zen-py-2">Available on the free plan.</p></zen-tabs-content>
              <zen-tabs-content value="advanced"><p class="zen-text-sm zen-py-2">Pro-only.</p></zen-tabs-content>
            </zen-tabs>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class TabsDemo {
  protected readonly code = CODE;
  protected readonly tab = signal("overview");
}
