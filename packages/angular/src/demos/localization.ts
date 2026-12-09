import { ChangeDetectionStrategy, Component, computed, input, signal } from "@angular/core";
import type { ZenMessages } from "@algorisys/zen-ui-core/messages";
import { injectLocale, LocaleProvider } from "../components/locale/locale";
import { Loading } from "../components/loading/loading";
import { RadioGroup, RadioGroupItem } from "../components/radio-group/radio-group";
import { Search } from "../components/search/search";
import { NPS } from "../components/survey/nps";
import { CodeExample } from "./demo-helpers";

/**
 * A sample, partial Hindi translation: an app supplies these (from its own
 * translation files); anything it leaves out stays English. React's sample,
 * verbatim, plus the keys of the Angular components on this page (React shows
 * AmountField, which Angular has not ported yet).
 */
const HINDI: Partial<ZenMessages> = {
  "common.close": "बंद करें",
  "common.open": "खोलें",
  "combobox.placeholder": "चुनें…",
  "combobox.searchPlaceholder": "खोजें…",
  "combobox.noResults": "कोई परिणाम नहीं।",
  "dateInput.chooseDate": "तारीख चुनें",
  "dateInput.hint": "तारीख {pattern} की तरह लिखें, आज के लिए t, एक हफ़्ते बाद के लिए +7।",
  "passwordInput.show": "पासवर्ड दिखाएँ",
  "passwordInput.hide": "पासवर्ड छिपाएँ",
  "numberField.decrement": "घटाएँ",
  "numberField.increment": "बढ़ाएँ",
  "amountField.inCurrency": "राशि {currency} में।",
  "amountField.shorthand": "आप 2.5L (2,50,000) या 1.2Cr लिख सकते हैं।",
  "filterBuilder.match": "मिलान",
  "filterBuilder.theseConditions": "ये शर्तें",
  "filterBuilder.all": "सभी",
  "filterBuilder.any": "कोई भी",
  "filterBuilder.none": "कोई नहीं",
  "filterBuilder.notAll": "सभी नहीं",
  "filterBuilder.addCondition": "शर्त",
  "filterBuilder.addGroup": "समूह",
  "filterBuilder.emptyRoot": "कोई शर्त नहीं: हर पंक्ति दिखेगी।",
  "filterBuilder.shows": "दिखाता है: ",
  "filterBuilder.showsEverything": "हर पंक्ति (कोई शर्त अभी पूरी नहीं)",
  "filterBuilder.field": "शर्त {n}, फ़ील्ड",
  "filterBuilder.operator": "शर्त {n}, संक्रिया",
  "lookupField.results": "{count, plural, one {# परिणाम} other {# परिणाम}}",
  // The Angular controls below.
  "nps.notAtAllLikely": "बिल्कुल संभावना नहीं",
  "nps.extremelyLikely": "बहुत अधिक संभावना",
  "nps.howLikelyAreYouTo": "आप हमें सुझाने की कितनी संभावना रखते हैं?",
  "search.clear": "खोज साफ़ करें",
  "loading.label": "लोड हो रहा है",
};

/** A results count through the catalogue: the plural form the locale's rules pick. */
@Component({
  selector: "zen-demo-locale-count",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `{{ text() }}`,
})
class Count {
  readonly count = input.required<number>();
  private readonly locale = injectLocale();
  protected readonly text = computed(() => this.locale.t("lookupField.results", { count: this.count() }));
}

/**
 * The same controls, in whichever language is picked. Only the components
 * whose words come from the catalogue in this binding are here; React shows
 * an AmountField, which the Angular binding has not ported yet.
 */
@Component({
  selector: "zen-demo-locale-controls",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NPS, Search, Loading, Count],
  host: { class: "zen-flex zen-flex-col zen-gap-4", "[attr.data-testid]": "'controls-' + suffix()" },
  template: `
    <div class="zen-grid zen-max-w-3xl zen-grid-cols-1 zen-gap-4">
      <zen-nps />
      <div class="zen-flex zen-items-center zen-gap-3">
        <zen-search defaultValue="invoice 42" aria-label="Search" class="zen-max-w-xs" />
        <zen-loading size="sm" />
      </div>
      <p class="zen-m-0 zen-text-sm zen-text-zen-muted-fg">
        <zen-demo-locale-count [count]="1" /> · <zen-demo-locale-count [count]="5" />
      </p>
    </div>
  `,
})
class Controls {
  readonly suffix = input.required<string>();
}

const CODE = {
  provider: `import type { ZenMessages } from "@algorisys/zen-ui-core/messages";

const hindi: Partial<ZenMessages> = {
  "combobox.placeholder": "चुनें…",
  "passwordInput.show": "पासवर्ड दिखाएँ",
  "lookupField.results": "{count, plural, one {# परिणाम} other {# परिणाम}}",
  // …any subset; the rest stays English
};

<zen-locale-provider locale="hi-IN" currency="INR" [messages]="hindi">
  <router-outlet />
</zen-locale-provider>

// or app-wide: bootstrapApplication(App, { providers: [provideLocale({ locale: "hi-IN", messages: hindi })] })`,
  none: `<zen-search />   <!-- "Clear search", as it always was -->`,
};

/** Localization demo — the same sections and examples as React's demos/localization.tsx. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LocaleProvider, RadioGroup, RadioGroupItem, Controls, CodeExample],
  template: `
    <div class="demo-page">
      <h1>Localization</h1>
      <p class="lede">
        Every string zen-ui shows or announces comes from one catalogue (&#64;algorisys/zen-ui-core/messages).
        LocaleProvider takes translations for any part of it; what is left out stays English, and without a provider
        nothing changes. A component's own label props still win over both.
      </p>

      <section class="demo-section">
        <h2>1. Translating the built-in strings</h2>
        <zen-code-example
          title="A partial Hindi translation, through LocaleProvider"
          description="Switch the language. The score's end labels, the search box's clear button, the spinner's announced label and the results count — with the plural form the locale's rules choose — all come from the catalogue. (React shows an AmountField here, which the Angular binding has not ported yet; and a SegmentedButton for the switch, for which a RadioGroup stands in.) Strings a translation leaves out fall back to English, so a translation can be done a screen at a time."
          [code]="code.provider"
        >
          <div class="zen-flex zen-w-full zen-flex-col zen-gap-4">
            <zen-radio-group aria-label="Language" orientation="horizontal" [(value)]="lang" style="display: flex; flex-direction: row; gap: 1rem">
              <zen-radio-group-item value="hi" label="हिन्दी" />
              <zen-radio-group-item value="en" label="English" />
            </zen-radio-group>
            <zen-locale-provider [locale]="lang() === 'hi' ? 'hi-IN' : 'en-IN'" [messages]="lang() === 'hi' ? hindi : undefined">
              <zen-demo-locale-controls suffix="a" />
            </zen-locale-provider>
          </div>
        </zen-code-example>
      </section>

      <section class="demo-section">
        <h2>2. No provider: exactly as before</h2>
        <zen-code-example
          title="The same controls with no LocaleProvider at all"
          description="English, the browser's locale: what every existing app sees, unchanged."
          [code]="code.none"
        >
          <zen-demo-locale-controls suffix="b" />
        </zen-code-example>
      </section>
    </div>
  `,
})
export default class LocalizationDemo {
  protected readonly code = CODE;
  protected readonly hindi = HINDI;
  protected readonly lang = signal<string>("hi");
}
