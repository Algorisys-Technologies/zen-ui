import { ChangeDetectionStrategy, Component } from "@angular/core";
import { Card, CardContent } from "../components/card/card";
import { DirectionProvider } from "../components/direction/direction";
import { Rating } from "../components/survey/rating";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/tabs/tabs";
import { CodeExample } from "./demo-helpers";

/**
 * Four numbered slides. React's demo uses a Carousel here, which the Angular
 * binding has not ported yet; Tabs is the stand-in — the same four Arabic
 * numerals, and the same lesson: "next" is ArrowLeft when the page reads
 * right-to-left.
 */
@Component({
  selector: "zen-demo-direction-slides",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Tabs, TabsList, TabsTrigger, TabsContent],
  host: { style: "display: block" },
  template: `
    <zen-tabs defaultValue="١">
      <zen-tabs-list aria-label="Example slides">
        @for (n of slides; track n) {
          <button zenTabsTrigger [value]="n">{{ n }}</button>
        }
      </zen-tabs-list>
      @for (n of slides; track n) {
        <zen-tabs-content [value]="n">
          <div class="slide zen-bg-zen-muted zen-text-zen-foreground"><span class="zen-text-2xl">{{ n }}</span></div>
        </zen-tabs-content>
      }
    </zen-tabs>
  `,
  styles: `.slide { display: grid; place-items: center; min-height: 96px; border-radius: 8px; }`,
})
class Slides {
  protected readonly slides = ["١", "٢", "٣", "٤"];
}

const CODE = {
  root: `import { DirectionProvider } from "@algorisys/zen-ui-angular";

<zen-direction-provider>
  <router-outlet />
</zen-direction-provider>

<!-- or, for a subtree that disagrees with the page: -->
<zen-direction-provider dir="rtl">…</zen-direction-provider>`,
  both: `<!-- Nothing direction-specific in the markup: -->
<zen-tabs defaultValue="١">…</zen-tabs>
<zen-rating [defaultValue]="3" label="Example rating" />`,
  split: `// Every zen-ui Angular component reads the DOM:
getComputedStyle(host).direction   // "rtl" inside any dir="rtl"

// CDK overlays (Tooltip, Popover) read Directionality from DI —
// <zen-direction-provider> provides it, so both agree.`,
};

/** DirectionProvider demo — the same sections and examples as React's demos/direction.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DirectionProvider, Card, CardContent, Rating, Slides, CodeExample],
  template: `
    <div class="demo-page">
      <h1>DirectionProvider</h1>
      <p class="lede">
        CSS mirrors a right-to-left page on its own. What it cannot reach is the JavaScript that decides which side a
        submenu opens on, and what the Left and Right arrow keys <em>mean</em>. Angular CDK keeps that in its own
        <code>Directionality</code> and defaults to the document's direction — so without this, an RTL panel on an
        LTR page looks right and places its overlays left.
      </p>

      <section class="demo-section">
        <h2>1. Render it once, near the root</h2>
        <zen-code-example
          title="With no props it follows the document"
          description="It reads dir from <html> and keeps reading it, so a language switch at runtime works without a reload — apps flip direction when the user changes locale, and a value captured once on mount would go stale. Pass dir to state it outright, which is what a subtree in the other direction needs: it then puts dir on itself, as well as telling CDK. It is display: contents, so it can never affect your layout."
          [code]="code.root"
        >
          <p class="zen-m-0 zen-text-sm zen-text-zen-muted-fg">
            The demo you are reading renders one at its root, which is why the panels below behave correctly when you
            drive them from the keyboard.
          </p>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. The same components, both directions</h2>
        <zen-code-example
          title="Next is to the left in RTL"
          description="Focus the slide tabs and press the arrow keys. On the left they advance with ArrowRight; on the right they advance with ArrowLeft, because that is what 'next' means when the page reads right-to-left. Same for the rating. Neither component asks you for a direction — they resolve it from where they sit in the page. (React's demo shows a Carousel here; the Angular binding has not ported it yet, so Tabs stands in.)"
          [code]="code.both"
        >
          <div class="zen-grid zen-grid-cols-1 zen-gap-4 md:zen-grid-cols-2">
            <zen-card>
              <zen-card-content class="zen-p-4">
                <p class="zen-mb-2 zen-mt-0 zen-text-xs zen-font-medium zen-text-zen-muted-fg">ltr — ArrowRight advances</p>
                <zen-demo-direction-slides />
                <div class="zen-mt-3"><zen-rating [defaultValue]="3" label="Example rating" /></div>
              </zen-card-content>
            </zen-card>

            <zen-direction-provider dir="rtl">
              <zen-card>
                <zen-card-content class="zen-p-4">
                  <p class="zen-mb-2 zen-mt-0 zen-text-xs zen-font-medium zen-text-zen-muted-fg">rtl — ArrowLeft advances</p>
                  <zen-demo-direction-slides />
                  <div class="zen-mt-3"><zen-rating [defaultValue]="3" label="Example rating" /></div>
                </zen-card-content>
              </zen-card>
            </zen-direction-provider>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>3. What reads what</h2>
        <zen-code-example
          title="Two mechanisms, because there are two problems"
          description="zen-ui's own Angular components (Tabs, Slider, RadioGroup, Accordion, DropdownMenu's submenus, Rating, NPS, Likert) work direction out from the DOM, so they need no provider at all and cannot go stale. Angular CDK's overlays keep direction in Directionality, a DI value CSS cannot reach — Tooltip and Popover place their panels with it — and that is the only thing the provider's DI half exists for."
          [code]="code.split"
        >
          <p class="zen-m-0 zen-text-sm zen-text-zen-muted-fg">
            If you only ever set <code>dir</code> on <code>&lt;html&gt;</code> and render the provider at the root, you
            never have to think about this split — it is here so the behaviour is explainable, not so you have to manage
            it.
          </p>
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class DirectionDemo {
  protected readonly code = CODE;
}
