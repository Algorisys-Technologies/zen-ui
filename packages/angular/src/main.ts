import { ErrorHandler } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { provideRouter, withComponentInputBinding } from "@angular/router";
import { App, DemoErrorHandler } from "./app";
import { routes } from "./app.routes";
import { applyTheme, getInitialTheme } from "./lib/theme";

// Apply the persisted theme before the first render, so a returning visitor
// who picked Dark is not flashed the default.
applyTheme(getInitialTheme());

bootstrapApplication(App, {
  providers: [provideRouter(routes, withComponentInputBinding()), { provide: ErrorHandler, useClass: DemoErrorHandler }],
}).catch((err: unknown) => console.error(err));
