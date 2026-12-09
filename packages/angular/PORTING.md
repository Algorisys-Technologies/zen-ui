# Porting to Angular — the idiom map

React is the API reference (`scripts/bindings.mjs`). This file is how a React
component becomes an Angular one here, so every port makes the same choices
(LOOPS XXXVI: write the mapping down). Add to it when a port settles a new case.

## Shape

| React | Angular here | Why |
|---|---|---|
| `export const Button` | `export class Button` (standalone, OnPush) | Same export name, so `check:parity` compares names as-is. Angular's v20+ style guide dropped the `Component` suffix. |
| Component rendering ONE native element (`<button>`, `<input>`, `<a>`, `<label>`, `<textarea>`) | **attribute selector on that element**: `button[zenButton], a[zenButton]` | The host IS the native element, so `type`, `form`, `routerLink`, focus and validation are the platform's. No wrapper element to forward attributes through. |
| Everything else | element selector `zen-<kebab>` (`<zen-tabs>`, `<zen-dialog-content>`) | Do not load `@algorisys/zen-ui-web-components` in the same app; its tags use the same names. |
| `asChild` (Radix Slot) | not ported — put the attribute directive on the element you want | An attribute selector already is "render onto my child". |
| `className` | `class` input aliased to `userClass`, merged through `cn()` into a host `[class]` binding | A caller's `class="zen-w-full"` overrides the variant's width instead of racing it in stylesheet order. Tested in `button.spec.ts`. |
| props | `input()` (booleans with `booleanAttribute`), `model()` for two-way | Signal inputs; `<button zenButton loading>` works as a bare attribute. |
| `onX` callbacks | `output()` named like React minus `on`: `onCheckedChange` → `(checkedChange)` | Angular's event-binding convention; `[(checked)]` falls out of `model()`. |
| compound parts via context | separate standalone components; children `inject()` the parent's token | DI is Angular's context. |
| `ReactNode` slots (`iconLeft`) | content projection with an attribute: `<svg iconLeft>` → `<ng-content select="[iconLeft]">` | |
| render-prop / cell renderer | `ng-template` + `TemplateRef` input | |
| Radix data attributes | emit React's vocabulary: `data-state="open|closed|checked|active"` | Shared variant tables and `tokens.css` key off them. |

| overlay content (Dialog, Sheet, Popover, …) | `<ng-template zenDialogContent>` | Nothing inside a closed overlay is instantiated (an ERP form's `ngOnInit` does not run at page load). React's `XPortal` / `XOverlay` parts have no Angular counterpart: the content always portals over a backdrop. |
| `className` on a part that is an `<ng-template>` | `panelClass` | Angular silently drops a STATIC `class` on `<ng-template>` — neither an input nor `HostAttributeToken` sees it (measured). `panelClass` is CDK/Material's word. |
| `useLocale()` / `LocaleProvider` | `injectLocale()` / `<zen-locale-provider>` / `provideLocale()` | Members are functions, so templates stay reactive. |

## Forms

Every value-bearing control implements `ControlValueAccessor` (reactive and
template forms, what existing ERP code uses) AND is a signal-forms control
(`value`/`checked` as `model()`), via `provideValueAccessor()` in `src/lib`.

Measured on Checkbox: Angular 22's `[formControl]` and `[(ngModel)]` round-trip
the value of a signal-forms control even WITHOUT a value accessor — but lose
`touched`. Keep the CVA.

Signal forms RESERVE some member names with fixed types (`FormUiControl`):
`name: InputSignal<string>`, `required`, `disabled`, `readonly`, `hidden`,
`invalid`, `pending`, `touched`, `dirty`, `errors`, `min`/`max`,
`minLength`/`maxLength`, `pattern`. A control that has one must use that type
(e.g. `name = input("")`, not `input<string>()`), or it stops compiling as a
`FormValueControl`.

**React's "no value yet" `undefined` is `null` here** (NPS, Likert). Signal
forms reject a field whose type includes `undefined` (`MaybeFieldTree` cannot
bind to `[formField]`, measured), and `null` is what a `FormControl` resets to.
A numeric input signal forms may bind (Rating's `max`) is typed
`number | undefined` and falls back to React's default when unbound.

**A value control seeds `defaultValue` into a `linkedSignal` of `value`**, not
`value.set()`: setting the model emits `valueChange`, and React's
`defaultValue` does not fire `onValueChange` (Search, Rating, NPS, Likert).
**That leaves the model at its initial value**, so an edit BACK to it (clearing
a seeded field to `""` / `null`) does not change the model and emits nothing —
measured on NumberField: `[defaultValue]="4" (valueChange)` cleared reported no
`null`. `seedModel()` (`src/lib/seed-model.ts`) writes the model's signal node
directly, which seeds it without the emit; PasswordInput, NumberField and
AmountField/QuantityField use it. The older controls above still have the gap.
`min`/`max` are typed as the control's VALUE (`InputSignal<TValue | undefined>`),
so a control whose value is not a number keeps React's prop names as ALIASES on
other members: Slider's value is `number[]`, so its bounds are
`minValue = input(0, { alias: "min" })` / `maxValue`. With a CVA present, signal
forms bind through the CVA and write `min`/`max` only when the field has those
validators, so the alias is never overwritten with `undefined`.

A part that must forward `id` / `aria-label` to a native control it renders,
AND optionally wrap that control (RadioGroupItem's `label` puts it inside a
`<label>`), is an element host with `display: contents` whose template renders
the control once from an `<ng-template>` through `ngTemplateOutlet` in either
branch. The same trick projects `<ng-content>` into one of two places (RadioGroup
with or without its label/description frame): content can be projected once, so
it goes into a template.

A signal-forms checkbox must expose `checked: ModelSignal<boolean>`, so React's
`checked: boolean | "indeterminate"` becomes `[(checked)]` plus an
`indeterminate` input (as on a native checkbox).

## Build (Phase 0 findings)

- **TypeScript 6.0.** Angular 22 requires `>=6.0 <6.1`; the repo is on 5.9. The
  package pins its own and bun nests it in `packages/angular/node_modules`.
- **ng-packagr externalises every bare specifier**, core included, and core is
  private — never installed. `scripts/inline-core.mjs` re-bundles the FESM with
  esbuild, inlining core and tailwind-merge. It must run with `charset: "utf8"`:
  esbuild otherwise escapes `ɵɵngDeclareComponent` to `ɵɵ…`.
- **Types** go through the shared `scripts/vendor-core-types.mjs` like every
  other binding (into `dist/_core`).
- **CSS**: ng-packagr runs no Uno. The library stylesheet comes from the UnoCSS
  CLI (`cli.entry` in `uno.config.ts`, components only) with `tokens.css`
  prepended. The demo gets Uno through `@unocss/postcss` (`postcss.config.json`),
  which reads `content.filesystem` instead.
- **The publishable root is `dist/`**, not the package directory: ng-packagr
  writes `dist/package.json` with its own `exports`, merging the `./styles` and
  `./preflight` entries from the source `package.json`. It also STRIPS
  `scripts`, so the `prepublishOnly` guard does not survive into `dist/` — the
  release scripts must account for that.
- **Tests**: `ng test` (`@angular/build:unit-test`, Vitest 5) in **browser
  mode, headless Chromium**, plus `@testing-library/angular` and `jest-dom`
  matchers. Specs live beside each component. Not jsdom: CDK's focus trap asks
  the browser whether an element is visible, and jsdom has no layout, so
  nothing is tabbable and a trap test fails for the environment's reason.
  The real stylesheet loads too, so a disabled button really has
  `pointer-events: none` (user-event honours it).
- **Keys CDK listens for on the document** (Esc, Tab in a trap) need real
  input: `import { userEvent } from "vitest/browser"`. Testing Library's
  synthetic events do not reach CDK's keyboard dispatcher. Measured: the same
  Esc closes the dialog in the demo and in a real-input test, not in a
  synthetic one.
- **Never clear `.cdk-overlay-container` by hand between tests.** The overlay
  refs stay registered with CDK's keyboard dispatcher and the stale topmost one
  swallows the next test's Esc. TestBed's teardown destroys them properly.
- **The CDK overlay structural CSS ships inside `dist/style.css`**
  (`overlay-prebuilt.css`, ~2 kB): without it the backdrop, panes and scroll
  block have no layout.

## Idioms added in Phase 1

- **A variant of a compound component is a subclass registered as the base.**
  `AlertDialog extends Dialog` and provides
  `{ provide: Dialog, useExisting: forwardRef(() => AlertDialog) }`, so every
  part that does `inject(Dialog)` works under it. Its own parts are one-line
  subclasses with new selectors — Ivy inherits inputs and host bindings, not
  templates, so components (`AlertDialogHeader`) are written out.
- **CDK's `disableClose` blocks Esc as well as outside-click.** Radix's
  AlertDialog keeps Esc, so the dialog listens on `ref.keydownEvents` and
  closes itself.
- **CDK `autoFocus` takes a CSS selector** — how AlertDialog opens on Cancel
  (`[data-zen-alert-cancel]`, a host attribute of `zenAlertDialogCancel`).
- **A one-element component with nothing to add is a directive**
  (`input[zenInput]`): Angular's own value accessors and signal forms'
  native-input support then bind it, with nothing re-implemented.
- **Signal forms do not write `aria-invalid` on a native input.** The caller
  (or zen-ui's Form, as in React) says it; Input's error border follows it.
- **A checkbox's `value` member is reserved by signal forms** (it must be
  undefined). Checkbox's submitted value is `submitValue` aliased to `value`,
  so templates still write `value="design"`.
- **Native `<form>` participation from a `<button>` host:** a hidden input
  inside the button while checked — not interactive content, so it is allowed.
- **`defaultValue` / `defaultChecked` seed once in `ngOnInit`.** Inputs are
  not set yet in the constructor.
- **An adapter that reads options during construction cannot read
  `input.required`** (NG0950). DataTable's `data`/`columns` default to `[]`.
- **A template ref var shadows a class member of the same name** — `#target`
  hid a `target` field. Name template refs distinctly.
- **Tests: disabling a FOCUSED control blurs it mid-render**, and
  testing-library's event wrapper re-enters change detection (NG0101). Blur
  first. Vitest reports these as "unhandled errors" while every test passes —
  read the summary's `Errors` line, not just `Tests`.

## Idioms added with Stack, Page, Breadcrumb, SkipToContent

- **A component's host `[style.x]` binding outranks the element's static
  `style` attribute, and a binding that goes null REMOVES the property —
  static value included** (measured on Stack). React spreads a caller's `style`
  last, so Stack reads the static attribute once (`HostAttributeToken("style")`)
  and re-asserts the caller's value for the properties it binds.
- **An optional ReactNode slot whose wrapper React omits** (Page's
  header/footer, Bar's middle): projection cannot tell the template whether
  anything matched, so the wrapper stays and `empty:zen-hidden` takes it out of
  layout (a flex `gap` would otherwise count it).
- **Default content** (a separator's "/", SkipToContent's words) is
  `<ng-content>` fallback: `<ng-content>{{ locale.t(…) }}</ng-content>`.
- **Same-page fragment links under `<base href>`**: `href="#main"` resolves
  against the base, not the route, so following it leaves the page.
  SkipToContent handles the click itself and moves focus to the target.
- **Parts that are lists or landmarks are attributes on the native element**
  (`nav[zenBreadcrumb]`, `ol[zenBreadcrumbList]`, `li[zenBreadcrumbItem]`): an
  `<li>` must be a direct child of its `<ol>`, so a `zen-*` element in between
  breaks the list for a screen reader.
## Idioms added with Label / Textarea / Switch / NativeSelect

- **`defaultValue` on a native-element directive** (Textarea, NativeSelect)
  writes the element's DEFAULT (`textarea.defaultValue`, `option.defaultSelected`)
  in ngOnInit, so a form reset returns to it. A `<select>`'s `@for` options do
  not exist yet at ngOnInit, so NativeSelect seeds again in `afterNextRender`.
- **Detect "a form owns this element" by TOKEN, not directive class**:
  `inject(NG_VALUE_ACCESSOR, { self: true, optional: true })` for
  reactive/template forms, `inject(FORM_FIELD, …)` for signal forms. Importing
  the `FormField` class put signal forms' runtime into the package-import
  bundle (+5 kB gzip, measured by `check-bundle-size.mjs angular`).
- **Host `[style.x]` bindings outrank the caller's static `style` attribute**
  (measured: NativeSelect's `background-size` beat `style="background-size: 2rem"`).
  To let a caller win as React's `{ ...style }` spread does, read the element's
  own inline style once (static attributes exist before the directive does)
  and bind that value when present.
- **A switch is a native `<button role="switch">`**: Space and Enter both click
  it, as Radix's does — no key handler (Checkbox swallows Enter; Switch must not).

## Idioms added with Sheet

- **A CDK dialog that animates out closes through `presence()`.** Dialog's
  `data-state` flips at once and `ref.close()` waits for the panel's exit
  animation (none on Dialog, so it lands a render later). That needs
  `disableClose: true` ALWAYS: CDK otherwise closes on Esc and outside-click
  itself, at once, and the exit never renders a frame. The dialog handles both
  (`keydownEvents`, `backdropClick`). Caught by a spec that listens for
  `animationstart` on close — event-based, so not timing-sensitive.
- **Presence's element is the CONTAINER, not the pane's first child**: CDK's
  focus-trap anchors are siblings of the panel and come first (measured: a
  `<div>` with `animation-name: none`, so the close was instant).
- **An overlay with its own fade switches CDK's backdrop transition off**
  (`disableAnimations`, which adds `cdk-overlay-backdrop-noop-animation`): CDK's
  400ms opacity transition and the `zen-anim-fade-*` keyframes otherwise fight
  over the same property. The backdrop holds its last keyframe (`forwards`)
  while the panel finishes sliding.
- **A variant overlay with different parts is a subclass registered as Dialog**
  (as AlertDialog) whose content directive implements `DialogPanel` instead of
  extending DialogContent — so Sheet does not inherit Dialog's `variant` /
  `hideClose` inputs, which React's SheetContent lacks.
- **Tests: the vitest browser runner's `<body>` clips** (`overflow: hidden`), so
  CDK's block scroll strategy sees no scrollable page and does nothing. A
  scroll-lock spec sets `overflow: visible` and a tall page first.
## Idioms added with InputOTP / MaskInput / DateInput

- **A React component's own `.css` file** (otp.css) becomes the component's
  `styles` with `ViewEncapsulation.None`, copied verbatim: it ships inside the
  component's JS (only to apps that use it) and still reaches projected
  children. The marker class stays in `check-css-live`'s NOT_UTILITIES.
- **A ReactNode prop the default layout REPEATS** (InputOTP's `separator`,
  drawn between every group) is a `TemplateRef` input, not a content slot:
  projected content can be placed only once.
- **Compound children replace a default layout** via
  `contentChildren(Part, { descendants: true })`: empty means "no children",
  so the component draws its own.
- **A native-input directive with a value model** (MaskInput) composes Input
  as a host directive (`hostDirectives: [{ directive: Input, inputs: ["class"] }]`)
  and is its own CVA (a custom accessor outranks Angular's default one). When
  the field refuses what was typed, the signal does not change and nothing
  re-renders, so write `el.value` back by hand — React re-renders a controlled
  input on every change.
- **Reserved names bite twice.** A member called `pattern`, `maxLength`,
  `min`, … must have signal forms' type, AND under `[formField]` a template may
  not bind it at all (NG8022): InputOTP's length comes from the schema's
  `maxLength(…)` there.
- **An output named after a DOM event** (`change`, `input`) also fires for that
  native event bubbling out of the template. React's deprecated
  `InputOTP.onChange` is therefore not ported (KNOWN in check-props).
## Idioms added with Theme / DirectionProvider / Localization

- **Direction has two readers here, so `<zen-direction-provider>` feeds both.**
  zen-ui's own components read `getComputedStyle(host).direction` (core's
  `directionOf()`), so the provider writes `dir` on its `display: contents`
  host; CDK reads `Directionality` from DI, so it also provides itself as one
  (`useExisting`, as CDK's `[dir]` does). React's renders no element because
  Radix reads only its context. A new directional component reads the DOM; an
  overlay reads `Directionality`.
- **An overlay passes `direction` to `overlay.create()`.** CDK otherwise takes
  the ROOT Directionality (the document's), so inside an rtl provider on an ltr
  page `positionsFor(…, rtl)` swapped its keywords for a pane that was ltr and
  the sides came out mirrored (Popover and Tooltip did; menus already passed it).
- **Radix's `side` is physical, its `align` is logical.** floating-ui flips
  start/end (and the align offset) in RTL: `align="start"` under `dir="rtl"`
  lines up the RIGHT edges (measured on React's demo). `lib/placement.ts`
  swaps only the side keywords back to physical.
- **A static attribute that matches an input is written to the DOM too**, so
  `<zen-direction-provider dir="rtl">` would carry `dir` with no host binding;
  `[dir]="d()"` would not. Test the bound form, or the host binding goes
  untested (it did, until a negative control showed it).

## Tree-shaking: no top-level side effects, ever

The Angular package is ONE module (APF's FESM), so `sideEffects` in package.json
cannot drop anything. Any top-level statement a bundler cannot prove pure ships
in every consumer's app, whatever they import. Rules:

- `export const xVariants = cva([...], {...})`: pass ARRAYS, never
  `[...].join(" ")`. The build marks top-level `cva()`/`cn()` calls pure
  (`scripts/inline-core.mjs`), but a method call in the arguments is still kept.
- No top-level `Object.keys(...)` of anything big that isn't marked pure (the
  build marks `Object.keys/entries/fromEntries`), no top-level `new Map(...)`
  populated by loops, and no registration calls at module scope.
- `node scripts/check-bundle-size.mjs angular` asserts that a Button-only app
  contains only Button's sources. If it names a component of yours, look for
  module-scope code in it.

## Idioms added with Toast

- **An imperative API is a plain function over a lazily created store.**
  `toast()` needs no injection context (a service or a promise callback calls
  it), so the store is a module `let` created on first use — never at import —
  and also an `@Injectable({ providedIn: "root", useFactory })` returning that
  same instance for the Toaster to inject. A toast fired before any Toaster
  exists waits in the store, as React's module store does.
- **A callable with methods (`toast.success`) is `/* @__PURE__ */ Object.assign(fn, {…})`.**
  Without the annotation the call is a kept top-level side effect.
- **A part Radix's Presence unmounts, but which is an attribute host here**
  (`li[zenToast]`), stays in the DOM `hidden` + `display: none` once its exit
  ends; its owner (the Toaster's store) drops it later.
- **A template rendered inside another component's part** (a toast's `action`)
  is created with the OUTLET's injector (`createEmbeddedView(tpl, ctx, { injector })`),
  so `inject(Toast)` inside it finds the toast, not the template's declaration site.
- **Radix's portal into a sibling** (each Toast into the Viewport's `<ol>`) is
  the host moving itself with `appendChild` once the viewport exists.

## Idioms added with TagInput / PhoneInput / ColorPicker

- **A reserved name on a control whose value is not a number** (TagInput's
  `max`, a tag COUNT on a `string[]` control): signal forms type `max` as the
  control's value, so the member is `maxTags = input<number | undefined,
  unknown>(undefined, { alias: "max", transform })`. The `unknown` write type is
  what lets `[formField]` compile; the transform reads anything but a number as
  "no cap". (Slider's `numberAttribute` aliases work for the same reason.)
- **Select tracks its options by position**, not value: PhoneInput's list has
  13 countries on "+1", and a duplicated `track` key is NG0955 in dev mode.
- **A composite whose React root is a Popover** (ColorPicker) has a
  `display: contents` host with `[attr.class]="null"`, and `class` goes to the
  trigger, where React's `className` lands.
- **A text field that commits only parsed values** (ColorPicker's hex) keeps a
  draft signal and resyncs it from the value only when the value came from
  somewhere else; a field that re-renders from every commit rewrites the
  user's typing mid-word.
## Idioms added with Combobox / MultiCombobox / VirtualizedItems

- **An overlay whose focus stays in an input (aria-activedescendant) runs on
  Popover, not the menu engine.** The menu engine moves focus onto each item;
  Combobox's search input keeps it and names the highlighted row instead, which
  is Radix Popover + cmdk in React. Popover already gives the trigger ARIA,
  placement, dismissal and focus return; the list is a plain component.
- **React's `style` on PopoverContent is `panelStyle`** (an object, as
  `panelClass` is `className`): a static `style` on an `<ng-template>` is
  dropped too. Combobox sizes its panel to the trigger with it.
- **A ReactNode inside DATA** (`ComboboxOption.content`) is a `TemplateRef` in
  the data, given the item as `$implicit`: projection cannot be per-item.
- **State a key handler reads must not lag a render behind the keystroke.** An
  input handed down from the parent, or a signal an `effect` resets, is stale
  between the `input` event and the next render, and Enter typed straight
  after a letter (Playwright does this; so do fast typists) acted on the old
  list. Compute it where the keystroke lands (the list owns its query), and
  derive "reset on change" with `linkedSignal`, not an effect.
- **A render-prop child** (VirtualizedItems' `children`) is a projected
  `<ng-template let-item let-index="index">` read with `contentChild(TemplateRef)`.
  A sparse list's `getItem` that reads a signal re-renders the rows by itself
  when the signal changes — no version counter.
- **Radix's PopoverContent loops Tab inside the panel even when not modal**
  (measured on React's Combobox). The Angular Popover lets focus leave; the
  combobox list loops Tab itself. Popover in general still differs here.
## Idioms added with Calendar / DatePicker / DateRangePicker

- **A React component built on a third-party React widget** (Calendar on
  react-day-picker) is written out to that widget's DOM, classes, ARIA and
  keys, and its stylesheet ships as the component's `styles`
  (`ViewEncapsulation.None`), cut to what the DOM uses. React's demo and ours
  then compare number for number (`rdp-*` hooks, 44px cells).
- **A shipped stylesheet's variable DEFAULTS go in `:where(…)`.** A component
  sheet is injected after the library's, so at equal specificity
  `.rdp-root { --rdp-accent-color: blue }` beat the
  `zen-[--rdp-accent-color:…]` utility theming it (measured: blue days).
- **Radix's `onOpenAutoFocus` / `onCloseAutoFocus`** are PopoverContent's
  `(openAutoFocus)` / `(closeAutoFocus)`: a cancelable `Event` whose target is
  the panel; `preventDefault()` and place focus yourself (DatePicker's
  `initialFocus="selected"`, DateInput's "back to the field").
- **A `disabled` that is also a Matcher** (`boolean | Matcher`) cannot be
  signal forms' reserved `disabled: InputSignal<boolean>`, so the pickers do not
  declare `FormValueControl`; `[formField]` binds them through the CVA
  (measured: value and the field's disabled both arrive). Under `[formField]`
  the field's boolean is written into `disabled`, replacing a Matcher.
- **Focus that follows state** (the grid's focused day) moves in an
  `afterRenderEffect` when the page turns, but synchronously when the target is
  already in the DOM: Enter typed straight after an arrow otherwise lands on the
  old day before the render (a dispatched-keydown spec pins it). A `blur` from a
  button leaving the DOM must not clear the state the key just set.
## Idioms added with the Button family / FAB / Toolbar / DocumentTabs

- **A component that is "Button plus a state" is a SUBCLASS of Button on the
  same native `<button>`** (ToggleButton, SegmentedButtonItem): Ivy inherits
  Button's inputs and host bindings, the subclass overrides `classes` (its
  variant default, its pressed/selected classes). The template is not
  inherited, so it is written out — spinner, icon slots and all — as a literal:
  `${…}` in a template breaks the lint's inline-template parser, and a template
  held in a constant hides its `<ng-content select>` slots from check-props.
- **"A caller's `(click)` runs first and may `preventDefault()`"** (React's
  `onClick`, then `if (!e.defaultPrevented)`): the component's listener is
  added in ngOnInit (Renderer2.listen), after the template's `(click)` exists.
  A host `(click)` listener ran FIRST there, so the veto never landed (measured).
- **A wrapper whose `(click)` stands for an inner button's** (FAB, SplitButton):
  a disabled zen button has `pointer-events: none`, so clicking it lands on the
  wrapper and the caller's `(click)` fires anyway (measured). `swallowOwnClicks()`
  (`lib/own-click.ts`) stops clicks whose target is the wrapper itself, from a
  capture listener so the order of Angular's listeners does not matter.
  SplitButton's arrow stops its own click from bubbling, so opening the menu
  never runs the default action.
- **React's "was `onX` passed?"** (DocumentTabs draws close / pin buttons only
  with `onClose` / `onPinChange`) is `isListened(output)` (`lib/listened.ts`),
  read in ngOnInit — a template's `(close)` has subscribed by then.
- **A ReactNode of menu rows** (SplitButton's `menu`) is a `TemplateRef` input
  rendered inside the component's own DropdownMenu content, with
  `ngTemplateOutletInjector` providing `MENU_LAYER_HOST`: the rows' declaration
  site is the caller's template, which has no menu above it.
- **A `class` React puts on an INNER element** (FAB's button, not its fixed
  container): the host binds `[attr.class]`, which replaces the static class
  Angular would otherwise also write on the host.
- **A `title` input on an element host** (ObjectIdentifier) would become the
  browser's tooltip: the host binds `[attr.title]="null"`.
## Idioms added with ShellBar / StatusBar / PageHeader

- **A React prop and its callback that share a name** (ShellBar's `search` slot
  and `onSearch`): the slot is the `search` input (a `TemplateRef` given
  `{ compact }`), the callback an output under an alias,
  `searchSubmit = output<string>({ alias: "search" })` — `[search]` and
  `(search)` bind separately. `search` is also a native event (Chrome fires it
  from `<input type="search">` on Enter, and it bubbles), so the field stops it,
  or a caller's `(search)` received an `Event` as well as the query (a spec
  pins it).
- **A component whose React root is a landmark element** (ShellBar's
  `<header>`) renders that element inside a `display: contents` host, with
  `[attr.class]` and `[attr.aria-label]` null on the host so a caller's static
  attributes land only on the `<header>`.
- **A template of menu rows declared in the component's OWN template but
  outside the menu** cannot find `MENU_LAYER_HOST` (NG0201, logged). Write the
  rows inline inside each `zenDropdownMenuContent`; a CALLER's template
  (ShellBarProfile's `menu`) gets the injector, as SplitButton's does.
- **Measuring rendered slots** (StatusBar): `viewChildren` + one
  ResizeObserver; an `afterRenderEffect` observes slots as they come and
  unobserves the ones that left. Slots are tracked by `$index`, as React keys
  them, so an `announce` live region changes in place rather than re-mounting.
## Idioms added with the uploads and data-capture family

- **A callback whose RETURN VALUE matters is an input, not an output**
  (ScanInput's `onScan` returns the error message, or a promise of one). It
  keeps React's name: `[onScan]="check"`, and check-props counts it as the prop.
- **A React callback with more than one argument** (`onChange(value,
  judgement)`, `onError(error, meta)`, `onRename(item, name)`) is an output
  emitting ONE object with those names: `(change)="…$event.value…"`. The
  value half is also a `model()` where the component is a form control.
- **`onChange` beside a native control inside**: the output is `change` (React's
  name), and every native `change` event the template's own inputs/selects
  fire is stopped at source (`(change)="$event.stopPropagation()"`), as Select
  already did — MeasurementInput, ColumnMapper, ReasonCodePicker (its Search).
- **Whitespace between inline elements**: Angular drops a whitespace-only text
  node, so React's `<span>a</span>{" "}<span>b</span>` needs `&ngsp;`
  (measured: FileUpload's "Click to uploador drag and drop"). Conversely a text
  node with content keeps its surrounding whitespace collapsed to one space —
  `{{ x }}` on its own line inside a flex label gives " x " in textContent,
  which React does not have; write it tight against its neighbours.
- **A top-level constant computed from literals** (`5 * 1024 * 1024`, core's
  DEFAULT_CHUNK_SIZE) is kept by the consumer's optimiser in EVERY app —
  it cannot prove arithmetic side-effect free. `inline-core.mjs` folds
  literal-only `+`/`*` initialisers to the number (measured: 19 B of
  chunk-upload.ts in a Button-only app before).
- **An async loop that outlives its component** (ChunkUploader's upload)
  pauses on destroy: an output emitted after destroy is an error in Angular,
  where React's unmounted loop keeps running and calls dead callbacks.
- **Tests: a zoneless render lands after Playwright's click returns.** A
  locator read straight after a click can see the PREVIOUS render (a stale
  `tabindex="0"`), where React's synchronous render cannot. Wait for the state,
  not a fixed delay, before acting on what the click changed.
## Idioms added with the time and scheduling pickers

- **Core modules with import-time work** are made droppable by the build, not
  by editing core. `scripts/inline-core.mjs` marks module-scope
  `new Map/Set/Date(…)` tables pure AND the call chain in their argument:
  esbuild drops an unused pure `new` but still evaluates its arguments, so
  `new Map(DATE_RANGE_OPERATORS.map(…))` kept date-range's operator table in a
  Button-only app (measured: 2.6 kB "not its own"). It also marks
  recurrence-form's import-time `registerMessages(CALENDAR_MESSAGES)` pure (4 kB
  of words in every app). In this binding a component registers the message
  group it reads in its CONSTRUCTOR, and an exported function that reads those
  words (`describeRecurrence`, `describeReminder`) is a wrapper that registers
  first.
- **A composite whose output is named after a DOM event** (React's `onChange`
  on RecurrencePicker / ReminderPicker) and which renders native inputs
  (NumberField's `<input>`): their native `change` bubbles to the host and
  reaches a caller's `(change)` too. A wrapper INSIDE the template stops it
  (`(change)="$event.stopPropagation()"`); the host cannot, it is where the
  caller listens.
- **React's two-argument callback** (`onValueChange(value, resolved)`) is the
  model's `(valueChange)` plus a second output for the extra argument
  (`(resolvedChange)`), emitted together.
- **Derived editing state that must survive a value it maps to** (TimePicker's
  half-filled segments while the value is still null, RecurrencePicker's form
  mid-edit) is a `linkedSignal` whose computation keeps `prev` while `prev`
  still maps to the incoming value, and re-derives otherwise.
- **A child control the parent resets in the same tick it changed**
  (ReminderPicker's Add list, always back to its placeholder): the parent
  signal goes x → null inside one tick, which the input binding sees as
  unchanged. Reset through the child's model (`viewChild(Select).value.set(null)`).
- **Static input attributes on a host that IS React's element** (`disabled`,
  `readOnly`, `label`, `variant` on `zen-time-picker`, `zen-timer-badge`, …)
  are written to the DOM; bind them `[attr.x]="null"` so the element carries
  only what React's does.
- **Select no longer takes focus on render.** Its open/close effect ran `hide()`
  once at creation, and `hide()` hands focus back to the trigger when focus is
  on `<body>` — so the first Select of a page (PhoneInput, both pickers) was
  focused at load (found by driving React's demo beside ours).
## Idioms added with Barcode / Carousel / Command

- **"Every child becomes an X" (Carousel's slides) decorates each child IN
  PLACE** — role, ARIA, classes and width written onto the projected element
  from an `afterRenderEffect`, re-read by a `MutationObserver` on the strip.
  React wraps each child in a `<div>`; here moving projected nodes into wrappers
  breaks the first `@for` that changes (Angular inserts a new row before its
  neighbour's node, which is no longer a child of the parent it expects).
  Ivy's `[class]` bindings toggle only their own classes, so a child's own
  class binding does not strip the slide's (tested on Card).
- **A filtering compound list (Command) cannot unmount projected content**, so
  a filtered-out part stays in the DOM with `display: none` (out of layout, the
  accessibility tree and the keys). Ranking PERMUTES the parts among the slots
  they already hold, so Angular's anchor comments and the caller's other nodes
  stay put, and the written order comes back when the search clears.
- **A top-level call in a core module ships in every Angular app** (one FESM):
  core's `barcode.ts` tables are marked `/* @__PURE__ */`, which
  `check-bundle-size.mjs angular` caught as "1 not its own" for a Button-only app.
- **Tests: an event-binding expression that EVALUATES to `false` makes Angular
  call `preventDefault()`.** `(keydown)="e.key === 'X' && e.preventDefault()"`
  vetoes every other key; bind a void handler.
## Idioms added with FilterBuilder / ViewManager / FilterBar

- **A recursive editor (FilterBuilder's groups) is attribute-selector parts on
  React's own elements** (`div[zenFilterGroup]`, `div[zenFilterCondition]`) that
  `inject()` the root for shared state, tracked by node id. A standalone
  component uses ITSELF in its template without importing itself; the parts are
  declared ABOVE the root in the file, because a decorator's `imports: [Part]`
  is evaluated when the class is defined (a class declared later is in its TDZ).
- **A reference to an element that hosts a component resolves to the
  component**, not the element: `#done zenButton` gave a Button instance, and
  `.nativeElement.focus()` threw. `viewChild("done", { read: ElementRef })`.
- **A dialog opened from a menu item** has no trigger to restore focus to (the
  item is gone): set the Dialog's `trigger` to the menu's trigger before opening
  (React does it in `onCloseAutoFocus`).
- **Esc that must NOT close a CDK dialog** (ViewManager backs out of a pending
  two-press delete): CDK's keyboard dispatcher listens on `<body>` in the bubble
  phase, so the focused control stops the key (`stopPropagation`) and the
  dialog never hears it.
- **A content slot whose name is also an input of the element projected into
  it** (FilterBar's `variant`, Badge's `variant`): `<zen-badge variant>` would
  set Badge's variant to "". Project with `ngProjectAs="[variant]"`.
- **`check:strings` wants `locale.t(…)` written in the bound attribute itself**;
  a component helper that calls it (`[aria-label]="t('key')"`) reads as text.
- **Core sources compile under this package's `noPropertyAccessFromIndexSignature`.**
  A `Record<string, unknown>` read with dots in core (filter.ts's `loadFilter`)
  fails the Angular build; name the members in the cast instead (type-only).
## Idioms added with CapacityHeatmap / GenealogyGraph / RoutingGraph / StepRunner

- **Lines drawn over laid-out cards from their measured boxes** (the two
  graphs): one ResizeObserver plus `observeDocumentDirection` set up in
  `afterNextRender`, and an `afterRenderEffect` that reads the view model and
  measures a frame later (`requestAnimationFrame`), as React's effect does. The
  measure reads the layout `untracked`. Specs wait for the paths with
  `expect.poll`, never a fixed delay.
- **`observeDocumentDirection` comes from `components/direction/direction.ts`,
  not core's root entry.** Importing `@algorisys/zen-ui-core` itself put
  gantt.ts and planning.ts into a Button-only app (measured by
  `check-bundle-size.mjs angular`); direction.ts now exports its local copy.
- **React's "was `onCellClick` / `onLinksChange` passed?"** (cells become
  buttons; the routing becomes editable) is `isListened()` in ngOnInit, so
  `[(links)]` makes RoutingGraph editable and `[links]` alone leaves it
  read-only.
- **A ReactNode field in step DATA** (StepRunner's `instructions`) is
  `string | TemplateRef`, rendered with `ngTemplateOutlet` when it is a
  template.
- **React's `key={id}` to remount one child per item** (StepRunner's
  MeasurementInput, so half-typed text cannot follow the operator to the next
  step) is `@for (id of [s.id]; track id)`.
- **Interpolations sit tight against their neighbours** (`>{{ x }}</span>`):
  `{{ x }}` on its own line keeps one space each side, which React's DOM does
  not have. Measured against React's demo on textContent (rail rows, card
  lines, button labels).
## Idioms added with EventCalendar / PlanningCalendar

- **A component whose React views share a rebuilt-per-render context object**
  (EventCalendar's `cal`) provides ITSELF to its internal views through an
  abstract class (`CalendarContext`, `useExisting: forwardRef(() => EventCalendar)`):
  the views inject the class, so they need not import the root and make a
  cycle, and every member is a signal they read reactively. The internal event
  box is an attribute component on the `<div>` React renders
  (`div[zenCalendarEventItem]`), so the views place it with `class` and a
  `boxStyle` object exactly as React passes `className` / `style`.
- **"Without `onEventChange` the calendar is read-only"** is `isListened()` read
  in ngOnInit into a signal, for each output that switches an affordance on
  (`eventChange`, `slotSelect`, `taskToggle`, `appointmentChange`, and
  `appointmentClick`'s hover).
- **State React resets in an effect keyed on part of a prop** (the month's
  roving day, keyed on the anchor's month) is a `linkedSignal` over that prop
  whose computation keeps `prev` while it still fits. A `set()` straight after
  the source changed keeps the set value (measured: ArrowDown from 29 July lands
  on 5 August, not on the old day clamped into August).
- **A toolbar React omits when there is nothing in it, but which holds a
  projected slot** (PlanningCalendar's `toolbarActions`) stays rendered and
  takes `zen-hidden`: `projectedContent()` needs the wrapper in the DOM to know
  whether the slot is filled.
- **A top-level constant built from an earlier one** (`MS_HOUR = 60 * MS_MIN`,
  planning.ts) is folded by `inline-core.mjs` like a literal product: 29 B of
  planning.ts otherwise rode into a Button-only app (measured).
- **DOM checks on fixed ports collide across worktrees**: an `angular: 4354`
  preview server left by another checkout answers yours, and
  check-calendar-dom reports NOT PORTED against the wrong build. Look at who
  holds the port (`ss -ltnp`) before believing a zero.

## Idioms added with Gantt / ProductionSchedule

- **A keyboard move focuses its cell NOW when the cell is mounted.** React
  flushes a keydown's render synchronously and its layout effect focuses the
  next cell before the next key; a zoneless render lands a frame later, so
  `check-schedule-dom`'s back-to-back keys read focus on the OLD cell. The grid
  focuses a mounted target inside the handler and leaves only a row that has to
  be windowed in to the `afterEveryRender` hook (`schedule-grid.ts` `moveTo`).
- **A windowed scroller sets `overflow-anchor: none`.** Between the scrollTop
  write and the render that mounts the new rows there is a layout, and Chrome
  anchors to one of the OLD rows; when the spacers change it pulls scrollTop
  back toward it — measured, Ctrl+End to row 80 ended at row 70 with focus on
  `<body>`. React never shows a layout in between, so it never needed this.
- **Renderer callbacks become templates plus a non-exported track component.**
  React's `render`/`renderTrack`/`renderFooter` functions are `TemplateRef`
  inputs on the internal ScheduleGrid; each chart's per-row track is a
  `display: contents` component that `inject()`s its chart for the settings,
  so bars position against the timeline cell exactly as React's fragment does.
  Only `export class` is compared by `check:props`, so internal parts stay
  unexported; the shared grid IS exported (another file imports it) and its
  three React-only plumbing props are KNOWN in `check-props.ts`.
- **Pointer drags write their offset once per frame** (LOOPS XXXIX): the
  pointermove handler stores the latest x and schedules ONE `requestAnimationFrame`
  that sets the signal; `setPointerCapture` is in a try/catch, since it throws
  for a pointer the browser no longer tracks.
- **Arithmetic at core's module scope survives in every Angular app.**
  `MS_HOUR = 60 * MS_MIN` and `UNIT_MS = { week: 7 * 864e5 }` (gantt.ts,
  planning.ts) were "not its own" in a Button-only app; `inline-core.mjs` now
  folds literal and already-folded constant chains, and literal products in
  module-scope object properties, and marks `Array.from` pure.

## Idioms added with DiffView / DocumentViewer / DiagramCanvas / Map

- **A React component built on a third-party RENDERER we may not ship**
  (DocumentViewer on pdf.js, Map on leaflet) is rebuilt from what the platform
  already does, with its chrome copied from React. PDFs go to the browser's own
  viewer in an `<iframe>`, driven by the open parameters
  (`#page=…&zoom=…&toolbar=0`); the facts React read from pdf.js (page count,
  page size) are read from the file's bytes (`pdf-info.ts`, inflating object
  streams with `DecompressionStream`). The browser's PDF 100% is 96 px per inch
  where pdf.js's scale 1 is 72, so the frame is sent `zoom × 75`. The tile
  map's maths goes to core (`map-tiles.ts`, `check:map-tiles`), pinned against
  React's demo tile for tile.
- **A bound `sandbox` on an `<iframe>` is refused** (NG0910, an Angular
  security rule), and React's DiagramCanvas takes `sandbox` as a prop. The
  component creates the frame itself (sandbox set before src) and makes a new
  one when `src` or `sandbox` changes.
- **A frame `src` from a caller** goes through
  `bypassSecurityTrustResourceUrl` — React's `src` is the caller's decision
  too. Never bypass a URL the component did not receive from the caller or
  create itself (an object URL).
- **A variant whose React version wraps the base in a column**
  (ArchitectureDraw around DiagramCanvas) is a subclass with its own template
  and a `#slot` the base appends its imperatively created element into.
- **A demo's "load on click" wrapper takes an `<ng-template>`**, not projected
  content: projected components are instantiated even while the wrapper does
  not render them, so `<ng-content>` behind `@if` would build the editor (and
  its frame) at page load.
- **A ReactNode returned by a formatter** (DiffView's `format`) is a function
  returning text OR a `TemplateRef` given `$implicit: value` and `key`.

## Idioms added with Camera / QRScanner / MediaTimeline / Waveform / Proctor

- **A React component built on a third-party React wrapper** (Camera on
  react-webcam) talks to the browser API directly (`getUserMedia`), as Solid
  and vanilla already do. Where React's screenshot had a defined shape
  (react-webcam: the displayed width, the stream's aspect, mirrored), the port
  reproduces that shape rather than the stream's native size.
- **`<video muted>` must be a PROPERTY binding** (`[muted]="true"`). On an
  element Angular creates, the static attribute sets only `defaultMuted`; the
  element stays unmuted (measured: `video.muted === false`), and an unmuted
  video can be refused autoplay. React sets the property.
- **A controlled-only component** (React's "the app owns `ranges`") takes
  `input()` + an `xChange` `output()`, not `model()`: a model would change its
  own value when the caller bound only `[x]`. `[(x)]="signal"` still works —
  Angular's two-way sugar needs only the pair.
- **React's `onA ?? onB` fallback** (`onRangesInput ?? onRangesChange`) is
  `isListened(a)` read in ngOnInit, choosing which output a drag emits on.
- **A slider nested in a slider** (an independent range's edge handles inside
  its focusable bar): the inner key handler stops propagation. React's does
  not, so an arrow on an edge also reached the bar, which moved the range from
  the stale value and won — the edge never trimmed.
- **`setPointerCapture` throws for a pointer the browser does not know** — a
  synthetic `PointerEvent` in a spec. The drag components guard it; the drag
  itself runs on the track's own move/up listeners, so specs dispatch events.
- **Media specs use fake devices, not flags:** `vi.spyOn(navigator.mediaDevices,
  "getUserMedia")` resolving to a painted `<canvas>.captureStream()` (a
  half-red, half-blue frame proves mirroring by pixel), and
  `vi.stubGlobal("BarcodeDetector", …)` both removed and faked. Linux Chromium
  has no BarcodeDetector at all, so the native path is only testable faked.
- **`[class.zen-hidden]` on an element whose static class has a display
  utility does nothing**: `.zen-flex` comes after `.zen-hidden` in the
  generated sheet, at the same specificity (measured on QRScanner: "Scanner
  idle." stayed visible over the live camera). Take the element out with
  `@if`, as React's conditional render does.
- **A key handler on a controlled-only component** nudges from the value it
  last emitted until the next render (`afterEveryRender` clears it): two
  arrows before the caller's new input renders otherwise both start from the
  old value (measured beside React's demo: 9 where React gives 9.1). A caller
  that rejected the edit is honoured once its render lands.

## Idioms added with DataTable / TreeTable (own table engine)

- **No TanStack: the engine is `core/src/table-model.ts`** (`createTable(getOptions,
  store)`, contract `check:table-model`). It reproduces the row-model pipeline
  React gets from TanStack (core → filtered → grouped → sorted → expanded →
  paginated, each stage memoised on its inputs) and TanStack's method names on
  the table, column and row (`getRowModel()`, `column.toggleSorting()`,
  `row.getIsSelected()`…), so a React column definition ports by syntax. Its
  `getOptions` closure reads signals, so calling an `api` method inside a
  `computed` or template tracks exactly the inputs that stage uses.
- **The store is the controlled/uncontrolled switch.** `getState()` is a
  `computed` over the component's `model()`s; `setState(key, value)` writes the
  model (which emits `xChange`) — React's `onXChange ?? setInner` in one place.
  Slices that are not models (column order, sizing, pagination) are private
  signals with an output where React has a callback.
- **A column's `header` / `cell` / `footer` is a string, a function, or a
  `TemplateRef`** (`Renderable`), rendered through one `#out` template. The
  context objects are cached in WeakMaps keyed on the row/column (and the
  `{ $implicit }` wrapper on the context), so `ngTemplateOutletContext` sees the
  same object every check — a fresh literal per check re-creates the view.
- **Types React imports from TanStack are exported here** (`ColumnDef`, `Row`,
  `SortingState`…) and listed as Angular divergences in `bindings.mjs`.
- **An editor that focuses itself on open does so in `afterNextRender` +
  `queueMicrotask`**: focusing during the render tick fires focus listeners that
  run change detection (testing-library wraps them), which throws NG0101.
- **Typing into a freshly opened editor in a spec uses `realUser.fill`** (CDP).
  Simulated `userEvent.type` raced the focus-on-open and typed into nothing.
- **A tree's root paging is an engine option** (`paginateExpandedRows: false`)
  and its search keeps ancestors (`filterFromLeafRows: true`), so TreeTable is
  the same engine with three options, not a second implementation.
- **UrlDataTable's `params` is a `model()`** (`[(params)]`; `paramsChange` is
  React's `onParamsChange`). Its text drafts are `linkedSignal`s of the URL, so
  a back-button change resyncs them, and the debounce is an `effect` whose
  `onCleanup` clears the timer — React's effect-with-cleanup, one for one.

## Trap: a DOM event handler must never evaluate to `false`

Angular calls `preventDefault()` on a native event whose handler expression
returns `false`. `(keydown)="keyboard() && onRowKey($event)"` is therefore
`preventDefault()` on every key whenever `keyboard()` is false, and
`(pointerdown)="flag = false"` cancels every pointerdown. Both shipped: the
first left DataTable's cell editor unable to take typing (it committed the old
value), the second cancelled every pointerdown on Waveform's and
MediaTimeline's lanes. Use a ternary to `null` (`cond ? fn($event) : null`) or
a method. Component OUTPUTS are not affected — only native DOM events.
