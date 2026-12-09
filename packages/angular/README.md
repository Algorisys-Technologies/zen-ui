# @algorisys/zen-ui-angular

The Angular binding of [zen-ui](https://github.com/Algorisys-Technologies/zen-ui) — an accessible component library for
Angular 22 apps: standalone components and directives with signal inputs, on
Angular and its CDK only. One of five bindings (React, Solid, vanilla, Web
Components, Angular) that share one design core and one API.

**[Live demo →](https://algorisys-technologies.github.io/zen-ui/builder-angular/)** — every component, with code examples. [All bindings](https://algorisys-technologies.github.io/zen-ui/)

> **Beta — in active development and internal testing.** zen-ui is used in
> production in our own applications, but it is not yet a stable public release.
> Expect frequent releases. Breaking changes always get a major version and an
> upgrade note ([release notes](https://github.com/Algorisys-Technologies/zen-ui/tree/dev/release-notes)); pin an exact
> version rather than a range until this notice comes off.
>
> **One version for every binding.** All zen-ui packages ship together at the
> same version, so a version of this package is the same release as that
> version of every other binding.

## Install

```bash
npm i @algorisys/zen-ui-angular @angular/cdk
```

It needs `@angular/core`, `@angular/common`, `@angular/forms`,
`@angular/platform-browser` and `@angular/cdk` 22 as peers, and nothing else:
no third-party runtime code. Pin an exact version while zen-ui is in beta.

## Use

Add the stylesheet once, in `angular.json`, before your own:

```json
"styles": ["node_modules/@algorisys/zen-ui-angular/style.css", "src/styles.css"]
```

Then import components where you use them:

```ts
import { Component } from "@angular/core";
import { Button } from "@algorisys/zen-ui-angular";

@Component({
  selector: "app-save",
  imports: [Button],
  template: `<button zenButton variant="solid" color="primary">Save</button>`,
})
export class SaveButton {}
```

Where React renders one native element, Angular puts a directive on that
element (`button[zenButton]`); where React takes a render prop, Angular takes an
`<ng-template>`. The catalogue, props and theming are in the
[repository README](https://github.com/Algorisys-Technologies/zen-ui#readme).
`AGENTS.md` in this package is the guide for coding agents; the same guidance
ships as a skill under `skills/zen-ui`.

## Licence

Source-available under the [PolyForm Noncommercial License 1.0.0](LICENSE) — free
for personal, hobby, educational, research, charity and government use.
**Commercial use needs a separate licence**: ask through the
[contact form](https://algorisys.com/contact/) (or by email — see
[COMMERCIAL.md](COMMERCIAL.md)).
This is not an open source licence.
