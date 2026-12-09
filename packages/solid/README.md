# @algorisys/zen-ui-solid

The Solid binding of [zen-ui](https://github.com/Algorisys-Technologies/zen-ui) — an accessible component library for
SolidJS apps, on Kobalte primitives. Ships a server (SSR) build alongside the browser one. One of the zen-ui bindings (React, Solid, vanilla, Web Components, Angular) that share
one design core and one API.

**[Live demo →](https://algorisys-technologies.github.io/zen-ui/builder-solid/)** — every component, with code examples. [All bindings](https://algorisys-technologies.github.io/zen-ui/)

> **Beta — in active development and internal testing.** zen-ui is used in
> production in our own applications, but it is not yet a stable public release.
> Expect frequent releases. Breaking changes always get a major version and an
> upgrade note ([release notes](https://github.com/Algorisys-Technologies/zen-ui/tree/dev/release-notes)); pin an exact
> version rather than a range until this notice comes off.
>
> **One version for every binding.** Since 14.2.0 all zen-ui packages ship
> together at the same version, so `14.3.0` of this package is the same release
> as `14.3.0` of every other binding. New work is built in Solid first.

## Install

```bash
npm i @algorisys/zen-ui-solid solid-js
```

Pin an exact version while zen-ui is in beta. The same build is also available
as a tarball, if you cannot reach the npm registry:
`npm i https://raw.githubusercontent.com/Algorisys-Technologies/zen-ui/refs/heads/dev/dist-pkg/zen-ui-solid.tgz`

## Use

```tsx
import { Button } from "@algorisys/zen-ui-solid";
import "@algorisys/zen-ui-solid/styles";

<Button variant="solid" color="primary">Save</Button>;
```

The catalogue, props and theming are in the [repository README](https://github.com/Algorisys-Technologies/zen-ui#readme).
`AGENTS.md` in this package is the guide for coding agents; the same guidance
ships as a skill under `skills/zen-ui`.

## Licence

Source-available under the [PolyForm Noncommercial License 1.0.0](LICENSE) — free
for personal, hobby, educational, research, charity and government use.
**Commercial use needs a separate licence**: ask through the
[contact form](https://algorisys.com/contact/) (or by email — see
[COMMERCIAL.md](COMMERCIAL.md)).
This is not an open source licence.
