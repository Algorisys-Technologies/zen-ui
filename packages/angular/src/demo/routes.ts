import type { Routes } from "@angular/router";

export const routes: Routes = [
  { path: "", pathMatch: "full", redirectTo: "button" },
  { path: "button", loadComponent: () => import("../demos/button") },
];
