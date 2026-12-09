import { ChangeDetectionStrategy, Component } from "@angular/core";
import { Avatar, AvatarFallback, AvatarGroup, AvatarImage } from "../components/avatar/avatar";
import { CodeExample } from "./demo-helpers";

const SIZES = ["xs", "sm", "md", "lg", "xl"] as const;
const STATUSES = ["online", "away", "busy", "offline"] as const;

const CODE = {
  basic: `<zen-avatar>
  <img zenAvatarImage src="/me.jpg" alt="Rajesh Pillai" />
  <zen-avatar-fallback>RP</zen-avatar-fallback>
</zen-avatar>`,
  fallback: `<zen-avatar>
  <zen-avatar-fallback>AB</zen-avatar-fallback>
</zen-avatar>

<zen-avatar>
  <img zenAvatarImage src="/deliberately-missing.jpg" />
  <zen-avatar-fallback>CD</zen-avatar-fallback>
</zen-avatar>`,
  sizes: `<zen-avatar size="xs"><zen-avatar-fallback>XS</zen-avatar-fallback></zen-avatar>
<zen-avatar size="sm"><zen-avatar-fallback>SM</zen-avatar-fallback></zen-avatar>
<zen-avatar size="md"><zen-avatar-fallback>MD</zen-avatar-fallback></zen-avatar>
<zen-avatar size="lg"><zen-avatar-fallback>LG</zen-avatar-fallback></zen-avatar>
<zen-avatar size="xl"><zen-avatar-fallback>XL</zen-avatar-fallback></zen-avatar>`,
  group: `<zen-avatar-group [max]="3" spacing="default">
  <zen-avatar><zen-avatar-fallback>RP</zen-avatar-fallback></zen-avatar>
  <zen-avatar><img zenAvatarImage src="…" /><zen-avatar-fallback>AB</zen-avatar-fallback></zen-avatar>
  <zen-avatar><zen-avatar-fallback>CD</zen-avatar-fallback></zen-avatar>
  <zen-avatar><zen-avatar-fallback>EF</zen-avatar-fallback></zen-avatar>
  <zen-avatar><zen-avatar-fallback>GH</zen-avatar-fallback></zen-avatar>
</zen-avatar-group>`,
  colours: `<zen-avatar-fallback class="bg-zen-primary text-zen-primary-fg">RP</zen-avatar-fallback>
<zen-avatar-fallback class="bg-zen-success text-zen-success-fg">OK</zen-avatar-fallback>
<zen-avatar-fallback class="bg-zen-error text-zen-error-fg">!!</zen-avatar-fallback>`,
  status: `<div style="position: relative; display: inline-block">
  <zen-avatar><zen-avatar-fallback>RP</zen-avatar-fallback></zen-avatar>
  <span style="
    position: absolute; right: 0; bottom: 0;
    width: 10px; height: 10px; border-radius: 999px;
    background: var(--zen-status-online);
    border: 2px solid var(--zen-color-background)"></span>
</div>`,
};

/** Avatar demo — the same sections and examples as React's demos/avatar.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Avatar, AvatarImage, AvatarFallback, AvatarGroup, CodeExample],
  template: `
    <div class="demo-page">
      <h1>Avatar</h1>
      <p class="lede">
        Image-with-fallback primitive with Radix Avatar's behaviour. The root tracks the image's loading status, so the
        fallback shows automatically until the image loads (or on error).
      </p>

      <section class="demo-section">
        <h2>1. Basic (image + initials fallback)</h2>
        <zen-code-example title="Compound API" [code]="code.basic">
          <zen-avatar>
            <img zenAvatarImage src="https://i.pravatar.cc/96?img=12" alt="Rajesh Pillai" />
            <zen-avatar-fallback>RP</zen-avatar-fallback>
          </zen-avatar>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Fallback only</h2>
        <zen-code-example title="When src is missing or fails to load" [code]="code.fallback">
          <zen-avatar>
            <zen-avatar-fallback>AB</zen-avatar-fallback>
          </zen-avatar>
          <zen-avatar>
            <img zenAvatarImage src="/deliberately-missing.jpg" alt="" />
            <zen-avatar-fallback>CD</zen-avatar-fallback>
          </zen-avatar>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Sizes</h2>
        <zen-code-example title="xs · sm · md · lg · xl" [code]="code.sizes">
          @for (s of sizes; track s) {
            <zen-avatar [size]="s">
              <zen-avatar-fallback>{{ s.toUpperCase() }}</zen-avatar-fallback>
            </zen-avatar>
          }
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. AvatarGroup (stacked)</h2>
        <zen-code-example title="max + spacing collapse the tail into +N" [code]="code.group">
          <zen-avatar-group [max]="3" spacing="default">
            <zen-avatar>
              <zen-avatar-fallback>RP</zen-avatar-fallback>
            </zen-avatar>
            <zen-avatar>
              <img zenAvatarImage src="https://i.pravatar.cc/96?img=33" alt="" />
              <zen-avatar-fallback>AB</zen-avatar-fallback>
            </zen-avatar>
            <zen-avatar>
              <zen-avatar-fallback>CD</zen-avatar-fallback>
            </zen-avatar>
            <zen-avatar>
              <zen-avatar-fallback>EF</zen-avatar-fallback>
            </zen-avatar>
            <zen-avatar>
              <zen-avatar-fallback>GH</zen-avatar-fallback>
            </zen-avatar>
          </zen-avatar-group>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. Custom fallback colours</h2>
        <zen-code-example title="class override on AvatarFallback" [code]="code.colours">
          <zen-avatar>
            <zen-avatar-fallback class="zen-bg-zen-primary zen-text-zen-primary-fg">RP</zen-avatar-fallback>
          </zen-avatar>
          <zen-avatar>
            <zen-avatar-fallback class="zen-bg-zen-success zen-text-zen-success-fg">OK</zen-avatar-fallback>
          </zen-avatar>
          <zen-avatar>
            <zen-avatar-fallback class="zen-bg-zen-error zen-text-zen-error-fg">!!</zen-avatar-fallback>
          </zen-avatar>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. With status dot</h2>
        <zen-code-example
          title="Position a small dot via absolute positioning"
          description="The compound API leaves status indicators to composition — drop a styled <span> on top of the Avatar."
          [code]="code.status"
        >
          @for (status of statuses; track status) {
            <div style="position: relative; display: inline-block">
              <zen-avatar size="lg">
                <zen-avatar-fallback>{{ status[0].toUpperCase() }}</zen-avatar-fallback>
              </zen-avatar>
              <span
                style="position: absolute; right: 0; bottom: 0; width: 12px; height: 12px; border-radius: 999px; border: 2px solid var(--zen-color-background)"
                [style.background]="'var(--zen-status-' + status + ')'"
                [attr.aria-label]="status"
              ></span>
            </div>
          }
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class AvatarDemo {
  protected readonly code = CODE;
  protected readonly sizes = SIZES;
  protected readonly statuses = STATUSES;
}
