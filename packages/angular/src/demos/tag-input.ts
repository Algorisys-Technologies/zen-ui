import { ChangeDetectionStrategy, Component, computed, signal } from "@angular/core";
import { JsonPipe } from "@angular/common";
import { TagInput } from "../components/tag-input/tag-input";
import { Badge } from "../components/badge/badge";
import { CodeExample } from "./demo-helpers";

const SUGGESTED_SKILLS = ["react", "typescript", "node", "design", "sql"];

const CODE = {
  default: `<zen-tag-input
  [defaultValue]="['react', 'typescript']"
  placeholder="Add a skill…"
  (valueChange)="log($event)"
/>`,
  paste: `<zen-tag-input
  [(value)]="emails"
  [delimiters]="[',', ';']"
  [validate]="isEmail"
  placeholder="Invite by email"
/>

isEmail = (e: string) => /^[^@]+@[^@]+$/.test(e);`,
  max: `<zen-tag-input [max]="3" [(value)]="tags" />`,
  suggest: `<zen-tag-input [(value)]="skills" />
<div class="flex flex-wrap gap-1.5 mt-2">
  @for (s of suggestions(); track s) {
    <button zenBadge variant="outline" (click)="skills.set([...skills(), s])">+ {{ s }}</button>
  }
</div>`,
  disabled: `<zen-tag-input [defaultValue]="['read-only', 'tags']" disabled />`,
};

/**
 * TagInput demo — the same sections and examples as React's
 * demos/tag-input.tsx. React's `value` + `onValueChange` pair is `[(value)]`;
 * its `<Badge asChild><button>` is `<button zenBadge>`.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TagInput, Badge, CodeExample, JsonPipe],
  template: `
    <div class="demo-page">
      <h1>TagInput</h1>
      <p class="lede">
        Type + Enter commits the current input as a chip. Backspace on empty removes the trailing chip. Paste splits on
        commas (or any <code>delimiters</code> you pass). Common ask in onboarding / journey apps for skills, interests,
        comma-separated email lists, structured-but-open tag fields.
      </p>

      <section class="demo-section">
        <h2>1. Default</h2>
        <zen-code-example title="Uncontrolled — internal state, just listen via (valueChange)" [code]="code.default">
          <div style="max-width: 480px">
            <zen-tag-input [(value)]="skills" placeholder="Add a skill…" inputAriaLabel="Skills" />
            <p class="zen-text-xs zen-text-zen-muted-fg zen-mt-2 zen-m-0">
              <strong>{{ skills().length }}</strong> skill(s):
              <code>{{ skills() | json }}</code>
              <br />
              <em>Type something and press Enter; press Backspace on an empty input to remove the trailing chip.</em>
            </p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Paste-friendly — comma-separated email list</h2>
        <zen-code-example
          title='Paste "a@x.com, b@x.com, c@x.com" — splits into 3 chips'
          description="The paste handler splits on the configured delimiters (default \`,\`) + newlines + tabs. Single-token pastes drop into the input as normal."
          [code]="code.paste"
        >
          <div style="max-width: 480px">
            <zen-tag-input
              [(value)]="emails"
              [delimiters]="[',', ';']"
              [validate]="isEmail"
              placeholder="Invite by email — paste a comma list"
              inputAriaLabel="Email addresses"
            />
            <p class="zen-text-xs zen-text-zen-muted-fg zen-mt-2 zen-m-0">
              Validator rejects anything that doesn't look like an email — the candidate stays in the input so you can fix
              it instead of losing the typing. Try pasting: <code>ada&#64;x.com, alan&#64;x.com, grace&#64;x.com</code>
            </p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Capped at N tags</h2>
        <zen-code-example title="max stops further commits" [code]="code.max">
          <div style="max-width: 480px">
            <zen-tag-input [(value)]="tags" [max]="3" [placeholder]="tags().length >= 3 ? 'Limit reached' : 'Up to 3 tags'" />
            <p class="zen-text-xs zen-text-zen-muted-fg zen-mt-2 zen-m-0">{{ tags().length }} / 3</p>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Suggested tags below</h2>
        <zen-code-example
          title="Pair the input with a row of one-click suggestions"
          description="The TagInput primitive doesn't render suggestions — they're caller-managed, since the data source varies (autocomplete API, recent searches, popular tags). Render a Badge row underneath and call skills.set([...skills(), tag]) on click."
          [code]="code.suggest"
        >
          <div style="max-width: 480px">
            <zen-tag-input [(value)]="skills" placeholder="Add a skill…" />
            <div style="margin-top: 8px; display: flex; flex-wrap: wrap; gap: 6px">
              @for (s of suggestions(); track s) {
                <button
                  zenBadge
                  type="button"
                  variant="outline"
                  color="neutral"
                  style="background: transparent; border: none; cursor: pointer"
                  (click)="skills.set([...skills(), s])"
                >
                  + {{ s }}
                </button>
              }
            </div>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Disabled</h2>
        <zen-code-example title="disabled locks the whole control out" [code]="code.disabled">
          <div style="max-width: 480px">
            <zen-tag-input [defaultValue]="['read-only', 'locked']" disabled />
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class TagInputDemo {
  protected readonly code = CODE;
  protected readonly skills = signal<string[]>(["react", "typescript"]);
  protected readonly emails = signal<string[]>([]);
  protected readonly tags = signal<string[]>([]);
  protected readonly suggestions = computed(() => SUGGESTED_SKILLS.filter((s) => !this.skills().includes(s)));
  protected readonly isEmail = (e: string): boolean => /^[^@]+@[^@]+\.[^@]+$/.test(e);
}
