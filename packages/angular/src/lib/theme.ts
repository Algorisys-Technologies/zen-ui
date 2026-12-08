import { DestroyRef, inject, signal, type Signal } from "@angular/core";
import {
  THEMES,
  THEME_EVENT_NAME,
  applyTheme,
  getInitialTheme,
  isThemeName,
  type ThemeDescriptor,
  type ThemeName,
} from "@algorisys/zen-ui-core/theme";

export { THEMES, applyTheme, getInitialTheme };
export type { ThemeName, ThemeDescriptor };

/**
 * The document theme as a signal — the Angular counterpart of React's and
 * Solid's `useTheme()`. Call it in an injection context (a constructor or field
 * initialiser). Every caller stays in sync through core's `zen:theme-change`
 * event, so two switchers on one page agree.
 */
export function injectTheme(): {
  theme: Signal<ThemeName>;
  setTheme: (next: ThemeName) => void;
  themes: readonly ThemeDescriptor[];
} {
  const theme = signal<ThemeName>(getInitialTheme());
  if (typeof document !== "undefined") {
    document.documentElement.setAttribute("data-theme", theme());
    const handler = (e: Event) => {
      const next = (e as CustomEvent<ThemeName>).detail;
      if (isThemeName(next) && next !== theme()) {
        theme.set(next);
        document.documentElement.setAttribute("data-theme", next);
      }
    };
    window.addEventListener(THEME_EVENT_NAME, handler);
    inject(DestroyRef).onDestroy(() => window.removeEventListener(THEME_EVENT_NAME, handler));
  }
  return {
    theme: theme.asReadonly(),
    setTheme: (next) => {
      theme.set(next);
      applyTheme(next);
    },
    themes: THEMES,
  };
}
