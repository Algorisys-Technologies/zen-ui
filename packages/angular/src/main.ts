import { bootstrapApplication } from "@angular/platform-browser";
import { provideRouter, withComponentInputBinding } from "@angular/router";
import { App } from "./demo/app";
import { routes } from "./demo/routes";

bootstrapApplication(App, {
  providers: [provideRouter(routes, withComponentInputBinding())],
}).catch((err: unknown) => console.error(err));
