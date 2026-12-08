import {
  ChangeDetectionStrategy,
  Component,
  InjectionToken,
  computed,
  inject,
  input,
  type Provider,
} from "@angular/core";
import { formatMessage, type MessageKey, type ZenMessages } from "@algorisys/zen-ui-core/messages";
import { defaultMessage } from "@algorisys/zen-ui-core/message-registry";

export type { MessageKey, ZenMessages };

/**
 * The locale, currency and words zen-ui uses — the Angular port of React's
 * LocaleProvider / useLocale.
 *
 *   <zen-locale-provider locale="hi-IN" currency="INR" [messages]="hindi">…</zen-locale-provider>
 *   bootstrapApplication(App, { providers: [provideLocale({ locale: "de-DE" })] })
 *
 * Optional; without it a component uses the browser's locale and the English
 * words. `messages` may be any subset of the catalogue in core's messages; an
 * inner provider inherits whatever it does not set.
 *
 * Every member is a function so it can be read inside a template or
 * `computed()` and stay reactive when the provider's inputs change.
 */
export interface LocaleContextValue {
  /** BCP 47 ("en-IN"). Undefined: the browser's. */
  locale(): string | undefined;
  /** ISO 4217 for amounts that do not name their own. */
  currency(): string | undefined;
  /** A built-in string, translated if the app supplied one, filled with `values`. */
  t(key: MessageKey, values?: Record<string, string | number>): string;
}

export interface LocaleSettings {
  locale?: string;
  currency?: string;
  messages?: Partial<ZenMessages>;
}

const NONE: LocaleContextValue = {
  locale: () => undefined,
  currency: () => undefined,
  t: (key, values) => formatMessage(defaultMessage(key), values),
};

export const ZEN_LOCALE = new InjectionToken<LocaleContextValue>("ZEN_LOCALE", { factory: () => NONE });

function layer(own: () => LocaleSettings, outer: LocaleContextValue | null): LocaleContextValue {
  const locale = computed(() => own().locale ?? outer?.locale());
  return {
    locale,
    currency: () => own().currency ?? outer?.currency(),
    t: (key, values) => {
      const mine = own().messages?.[key];
      if (mine === undefined && outer) return outer.t(key, values);
      return formatMessage(mine ?? defaultMessage(key), values, locale());
    },
  };
}

/** App- or route-level settings, for `bootstrapApplication` / route `providers`. */
export function provideLocale(settings: LocaleSettings): Provider {
  return {
    provide: ZEN_LOCALE,
    useFactory: () => layer(() => settings, inject(ZEN_LOCALE, { skipSelf: true, optional: true })),
  };
}

/** The nearest provider's locale, currency and words (the defaults without one). */
export function injectLocale(): LocaleContextValue {
  return inject(ZEN_LOCALE);
}

@Component({
  selector: "zen-locale-provider",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: "display: contents" },
  providers: [{ provide: ZEN_LOCALE, useFactory: () => inject(LocaleProvider).value }],
  template: `<ng-content />`,
})
export class LocaleProvider {
  readonly locale = input<string>();
  readonly currency = input<string>();
  readonly messages = input<Partial<ZenMessages>>();

  /** @internal */
  readonly value = layer(
    () => ({ locale: this.locale(), currency: this.currency(), messages: this.messages() }),
    inject(ZEN_LOCALE, { skipSelf: true }),
  );
}
