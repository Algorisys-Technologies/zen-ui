import { ChangeDetectionStrategy, Component } from "@angular/core";
import {
  Paper,
  PaperContent,
  PaperDescription,
  PaperFooter,
  PaperHeader,
  PaperTitle,
} from "../components/paper/paper";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../components/dialog/dialog";
import { Button } from "../components/button/button";
import { CodeExample } from "./demo-helpers";

const BODY = `Every project starts with the same three questions, and we keep
answering them in different places. This is an attempt to answer them once, in
one document, that everyone can read end to end without opening four tabs.`;

const CODE = {
  sheet: `<zen-paper>
  <zen-paper-header>
    <h2 zenPaperTitle>Kickoff notes</h2>
    <p zenPaperDescription>Rajesh · 14 August</p>
  </zen-paper-header>
  <zen-paper-content>
    <p>Long-form content, capped at a readable line length.</p>
  </zen-paper-content>
  <zen-paper-footer>
    <button zenButton size="sm">Reply</button>
  </zen-paper-footer>
</zen-paper>`,
  measure: `<zen-paper measure="prose">…</zen-paper>   <!-- 65ch — the default -->
<zen-paper measure="wide">…</zen-paper>    <!-- 80ch -->
<zen-paper measure="full">…</zen-paper>    <!-- fills its container -->`,
  elevation: `<zen-paper elevation="flat">…</zen-paper>
<zen-paper elevation="raised">…</zen-paper>   <!-- the default -->
<zen-paper elevation="lifted">…</zen-paper>`,
  padding: `<zen-paper padding="none">…</zen-paper>
<zen-paper padding="sm">…</zen-paper>
<zen-paper padding="md">…</zen-paper>   <!-- the default -->
<zen-paper padding="lg">…</zen-paper>`,
  stack: `<zen-paper [stack]="1">…</zen-paper>
<zen-paper [stack]="2">…</zen-paper>

<!-- composes with elevation -->
<zen-paper [stack]="2" elevation="lifted">…</zen-paper>`,
  dialog: `<ng-template zenDialogContent variant="paper">
  <zen-dialog-header>
    <h2 zenDialogTitle>Kickoff notes</h2>
    <p zenDialogDescription>Rajesh · 14 August</p>
  </zen-dialog-header>
  …
</ng-template>`,
  theme: `<div data-theme="paper">
  <zen-paper>…</zen-paper>
</div>`,
};

/** Paper demo — the same sections and examples as React's demos/paper.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Paper,
    PaperHeader,
    PaperTitle,
    PaperDescription,
    PaperContent,
    PaperFooter,
    Dialog,
    DialogTrigger,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
    DialogClose,
    Button,
    CodeExample,
  ],
  template: `
    <div class="demo-page">
      <h1>Paper</h1>
      <p class="lede">
        A document surface — a sheet you read, rather than a box you put things in. Card is the generic surface
        primitive; reach for Paper when the content is prose and the reading is the point. It brings the two things
        Card cannot express: a reading measure, and document typography.
      </p>

      <section class="demo-section">
        <h2>1. A sheet on a desk</h2>
        <zen-code-example
          title="Defaults: prose measure, raised, document padding"
          description="Paper caps itself at a readable line length and centres, because a page lies on a desk rather than filling it. Put it on a bg-zen-muted ground to get the contact the shadow implies — with the sheet and the ground both painted background, the elevation has nothing to sit on."
          [code]="code.sheet"
        >
          <div class="zen-w-full zen-bg-zen-muted zen-p-8">
            <zen-paper>
              <zen-paper-header>
                <h2 zenPaperTitle>Kickoff notes</h2>
                <p zenPaperDescription>Rajesh · 14 August</p>
              </zen-paper-header>
              <zen-paper-content>
                <p class="zen-m-0">{{ body }}</p>
              </zen-paper-content>
              <zen-paper-footer>
                <button zenButton size="sm">Reply</button>
                <button zenButton size="sm" variant="ghost">Archive</button>
              </zen-paper-footer>
            </zen-paper>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. Measure is the point</h2>
        <zen-code-example
          title="\`measure\` caps the sheet in ch, not px"
          description="The cap is a line length, not a box: 65ch stays about 65 characters whatever the type scale does, which px cannot promise. This is the one property the paper THEME cannot give you — --zen-* reaches colour, radius, shadow and type, but the utility layer has no width or spacing tokens, so a max-width is a literal no override can reach."
          [code]="code.measure"
        >
          <div class="zen-w-full zen-flex zen-flex-col zen-gap-4 zen-bg-zen-muted zen-p-8">
            <zen-paper measure="prose" padding="sm">
              <zen-paper-content><p class="zen-m-0">prose — 65ch. {{ body }}</p></zen-paper-content>
            </zen-paper>
            <zen-paper measure="wide" padding="sm">
              <zen-paper-content><p class="zen-m-0">wide — 80ch. {{ body }}</p></zen-paper-content>
            </zen-paper>
            <zen-paper measure="full" padding="sm">
              <zen-paper-content><p class="zen-m-0">full — fills the container. {{ body }}</p></zen-paper-content>
            </zen-paper>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. Elevation</h2>
        <zen-code-example
          title="\`raised\` and \`lifted\` have no border — the shadow is the edge"
          description="A hairline plus a shadow reads as a bordered card, which is the look this is trying not to be. \`flat\` is the opposite trade: a border and no shadow, for when sheets sit adjacent and a shadow between them would read as a gap."
          [code]="code.elevation"
        >
          <div class="zen-w-full zen-grid zen-gap-6 zen-bg-zen-muted zen-p-8 sm:zen-grid-cols-3">
            <zen-paper elevation="flat" measure="full" padding="sm"><zen-paper-content>flat</zen-paper-content></zen-paper>
            <zen-paper elevation="raised" measure="full" padding="sm"><zen-paper-content>raised</zen-paper-content></zen-paper>
            <zen-paper elevation="lifted" measure="full" padding="sm"><zen-paper-content>lifted</zen-paper-content></zen-paper>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>4. Padding is document margins</h2>
        <zen-code-example title="Larger than Card's throughout — that is the point" [code]="code.padding">
          <div class="zen-w-full zen-flex zen-flex-col zen-gap-4 zen-bg-zen-muted zen-p-8">
            <zen-paper padding="sm" measure="full"><zen-paper-content>sm</zen-paper-content></zen-paper>
            <zen-paper padding="md" measure="full"><zen-paper-content>md — the default</zen-paper-content></zen-paper>
            <zen-paper padding="lg" measure="full"><zen-paper-content>lg</zen-paper-content></zen-paper>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>5. A pile, not a sheet</h2>
        <zen-code-example
          title="\`stack\` draws 1 or 2 sheet edges behind this one"
          description="The affordance a column of separate Papers cannot express: this is a thread, and there are more. Decorative by construction — the edges are box-shadows, so nothing enters the DOM or the accessibility tree and a reader is never told the pile holds three documents when you rendered one. It composes with elevation: both live in one box-shadow list, because elevation already owns that property and a second utility would replace it rather than merge."
          [code]="code.stack"
        >
          <div class="zen-w-full zen-grid zen-gap-8 zen-bg-zen-muted zen-p-8 sm:zen-grid-cols-3">
            <zen-paper measure="full" padding="sm"><zen-paper-content>no stack</zen-paper-content></zen-paper>
            <zen-paper measure="full" padding="sm" [stack]="1"><zen-paper-content>[stack]="1"</zen-paper-content></zen-paper>
            <zen-paper measure="full" padding="sm" [stack]="2" elevation="lifted">
              <zen-paper-content>[stack]="2" + lifted</zen-paper-content>
            </zen-paper>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>6. A dialog that is a document</h2>
        <zen-code-example
          title='zenDialogContent variant="paper"'
          description="Not a restyle: a document is top-anchored. Centring a long sheet vertically and scrolling it inside 85vh puts the first line somewhere different on every screen. Paper mode drops the vertical centring, scrolls the viewport rather than the panel, and widens the cap. Pass nothing and Dialog is byte-identical to before."
          [code]="code.dialog"
        >
          <div class="zen-flex zen-flex-wrap zen-gap-2">
            <zen-dialog>
              <button zenButton zenDialogTrigger>Open a paper dialog</button>
              <ng-template zenDialogContent variant="paper">
                <zen-dialog-header>
                  <h2 zenDialogTitle>Kickoff notes</h2>
                  <p zenDialogDescription>Rajesh · 14 August</p>
                </zen-dialog-header>
                <!-- Deliberately taller than the viewport: a paper dialog that fits on
                     screen never exercises the scroll container. -->
                <div class="zen-text-base zen-leading-relaxed">
                  @for (i of paragraphs; track i) {
                    <p>{{ body }}</p>
                  }
                </div>
                <zen-dialog-footer>
                  <button zenButton variant="ghost" zenDialogClose>Close</button>
                  <button zenButton>Reply</button>
                </zen-dialog-footer>
              </ng-template>
            </zen-dialog>

            <zen-dialog>
              <button zenButton variant="outline" zenDialogTrigger>…and the default, unchanged</button>
              <ng-template zenDialogContent>
                <zen-dialog-header>
                  <h2 zenDialogTitle>Settings</h2>
                  <p zenDialogDescription>Update your profile information.</p>
                </zen-dialog-header>
                <p class="zen-text-sm">Centred, capped at max-w-lg, scrolls inside itself.</p>
                <zen-dialog-footer>
                  <button zenButton variant="ghost" zenDialogClose>Cancel</button>
                  <button zenButton>Save</button>
                </zen-dialog-footer>
              </ng-template>
            </zen-dialog>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>7. Pairs with the paper theme, but does not need it</h2>
        <zen-code-example
          title='data-theme="paper" on any ancestor'
          description="Paper sets its own leading and measure, so it reads the same under every theme. The paper THEME supplies what a component cannot reach globally: warm ground and sheet, cut corners, a contact shadow, and looser body leading. The two compound — that is the intended pairing, not a requirement."
          [code]="code.theme"
        >
          <div class="zen-w-full zen-grid zen-gap-6 sm:zen-grid-cols-2">
            <div class="zen-bg-zen-muted zen-p-6">
              <zen-paper measure="full" padding="sm">
                <zen-paper-header><h2 zenPaperTitle>Default theme</h2></zen-paper-header>
                <zen-paper-content><p class="zen-m-0">{{ body }}</p></zen-paper-content>
              </zen-paper>
            </div>
            <div data-theme="paper" class="zen-bg-zen-muted zen-p-6">
              <zen-paper measure="full" padding="sm">
                <zen-paper-header><h2 zenPaperTitle>Paper theme</h2></zen-paper-header>
                <zen-paper-content><p class="zen-m-0">{{ body }}</p></zen-paper-content>
              </zen-paper>
            </div>
          </div>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class PaperDemo {
  protected readonly code = CODE;
  protected readonly body = BODY;
  protected readonly paragraphs = [0, 1, 2, 3, 4, 5, 6, 7];
}
