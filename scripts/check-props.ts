/**
 * Prop parity, as a check. `check:parity` compares what each binding EXPORTS;
 * it cannot see a missing PROP, which is how vanilla's DataTable went without
 * 27 of React's and Solid's props (column visibility, filters, grouping…)
 * through releases that called the bindings level.
 *
 * For every `export interface XxxProps` declared in more than one binding, it
 * compares the members. A member one binding has and another lacks is a gap,
 * unless it is in KNOWN below. KNOWN may only shrink:
 *
 *   - a gap not in KNOWN fails (a new prop that skipped a binding);
 *   - an entry in KNOWN that is no longer a gap fails too (it was closed:
 *     delete the line, so the list stays the truth).
 *
 * What is NOT a gap, and is normalised away:
 *   - React's `className` is Solid's and vanilla's `class` (and any
 *     `fooClassName` their `fooClass`);
 *   - `class`, `id`, `style`, `children` count as present everywhere: most
 *     interfaces inherit them (vanilla BaseProps, Solid JSX attributes, React
 *     ComponentProps), and an inherited member is invisible to this parser;
 *   - `ref`, `asChild`: React-only mechanics.
 *
 * Two things the parser cannot judge, so it does not:
 *   - an interface that extends a COMPONENT's props (React's
 *     `ComponentPropsWithoutRef<typeof RadixSlider.Root>`, Kobalte's) inherits
 *     members it cannot see, so that binding is never counted as lacking one.
 *     Bases that only add DOM attributes (BaseProps, HTMLAttributes) are fine;
 *   - a member only vanilla declares (Splitter's `panels`, a factory's `items`)
 *     is its data-driven idiom (CLAUDE.md), not a gap in the others.
 *
 * Web components are not compared: they re-export vanilla's types verbatim.
 * Angular declares no `XxxProps` interface: its API is class members
 * (`readonly size = input<…>()`, `model()`, `output()`). `angularClasses()`
 * reads those and files them under `<Class>Props`, in React's vocabulary:
 *   - an input counts under its ALIAS when it has one (`input("on", { alias:
 *     "value" })` is the prop `value`);
 *   - `model("x")` is both `x` and React's `onXChange`;
 *   - `output()` `clear` is React's `onClear`;
 *   - a named content slot in the component's own template, `<ng-content
 *     select="[iconLeft]">`, is the prop `iconLeft`: projection is how Angular
 *     takes what React takes as a ReactNode prop;
 *   - members inherited from another class in the binding (`AlertDialog
 *     extends Dialog`) are resolved, and a base outside it marks the class open.
 * Like vanilla, Angular is only ever the side that LACKS a member: a member only
 * Angular declares is its idiom, not React's gap. An Angular component that has
 * not been ported has no class, so it is not compared — the component itself is
 * QUEUED in check-parity.
 * The parser reads top-level members (two-space indent) of each interface
 * body, and of each object literal in a `type XxxProps = A & { … }` alias
 * (its other `&` parts are judged like an `extends` clause; a top-level union
 * makes the props open). Measure, then add to KNOWN with a reason.
 *
 *   bun run check:props
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { QUEUED_PROPS } from "./port-queue.mjs";

const BINDINGS = [
  { id: "react", dir: "packages/react/src/components" },
  { id: "solid", dir: "packages/solid/src/components" },
  { id: "vanilla", dir: "packages/vanilla/src/components" },
  { id: "angular", dir: "packages/angular/src/components" },
] as const;
type Binding = (typeof BINDINGS)[number]["id"];

/** React's `className` / `triggerClassName` are the others' `class` / `triggerClass`. */
const rename = (m: string): string => (m === "className" ? "class" : m.replace(/ClassName$/, "Class"));
const ALWAYS = new Set(["class", "id", "style", "children", "ref", "asChild"]);

/**
 * Known gaps: "Interface.member": binding(s) that LACK it, and why. Each line
 * is debt with a home: closing it means deleting the line.
 */
const KNOWN: Record<string, string> = {
  /* No open GAPS: every prop declared in two or more bindings exists in all of
     them, apart from the deliberate differences below. 13.3.0 closed the last
     ones: TreeTable's controlled state (vanilla), RichText math/onImageUpload
     (Solid, vanilla), CodeEditor loading/loaderConfig (Solid, React), and
     PivotFilterMenu sorting (React, vanilla). A new gap still fails this check;
     port it, or add it here with the reason. */

  /* INTENTIONAL — idiom, not omission. Each would be a prop that does nothing,
     or the wrong shape, in the bindings that lack it. */
  // Kobalte derives reading direction FROM a locale, so Solid needs one; Radix
  // (React), vanilla and Angular (CDK Directionality) take `dir` directly, where
  // a locale prop would be inert.
  "DirectionProviderProps.locale": "angular react vanilla",
  // React's way of spreading dnd-kit's drag listeners onto a handle; Solid's
  // chip wires its drag handle internally and has nothing to spread. Neither
  // has Angular's: CDK's cdkDrag is a directive on the workbench's wrapper.
  "PivotFieldChipProps.dragHandleProps": "angular solid",
  // Vanilla dialogs open through their handle (`.open()`), not a prop.
  "SelectDialogProps.open": "vanilla",
  "ViewSettingsDialogProps.open": "vanilla",
  // React's DEPRECATED alias of onValueChange. In Angular an output named
  // `change` would also fire for the native `change` event that bubbles out of
  // every digit <input>; `(valueChange)` / `[(value)]` is the one way in.
  "InputOTPProps.onChange": "angular",
  // React picks StatCard's element from these two (`href` an <a>, `onClick` a
  // <button>). Angular's StatCard is an attribute on the caller's own element,
  // as Button is: `<a zenStatCard href|routerLink>` takes the anchor's own
  // href, `<button zenStatCard (click)>` the button's own click.
  "StatCardProps.href": "angular",
  "StatCardProps.onClick": "angular",
  // EventCalendar's internal event box. React and Solid hand it the calendar
  // context as a `cal` prop; Angular's injects it (DI is Angular's context).
  "CalendarEventItemProps.cal": "angular",
  // The INTERNAL schedule renderer behind Gantt and ProductionSchedule (not in
  // any index). React and Solid hand it the caller's scroller ref and metrics
  // setter so the caller can measure the scroller it resolves its axis from;
  // Angular's grid owns its scroller (a viewChild) and writes the measurements
  // into the caller's `ScrollerMetrics` object (`[metrics]`), so there is no
  // ref or setter to pass.
  "ScheduleGridProps.scroller": "angular",
  "ScheduleGridProps.scrollerRef": "angular",
  "ScheduleGridProps.setMetrics": "angular",
  // The pdf.js worker URL. Angular has no third-party code (the owner's rule
  // for the commercial licence): its DocumentViewer frames PDFs in the
  // browser's own viewer, which has no worker to point at.
  "DocumentViewerProps.workerSrc": "angular",
  // AnalyticChart: React's are ECharts settings (a raw option merged last, the
  // svg/canvas renderer). Angular draws natively with no chart library (the
  // owner's zero-third-party rule): no option to merge, and always SVG.
  "AnalyticChartProps.option": "angular",
  "AnalyticChartProps.renderer": "angular",
  // Monaco's loader settings and the placeholder shown while Monaco downloads.
  // Angular's CodeEditor is not Monaco (no third-party code, the owner's call):
  // it has no loader to configure and is there on first render.
  "CodeEditorProps.loaderConfig": "angular",
  "CodeEditorProps.loading": "angular",

  /* Found 2026-12-10, when this parser learned `type XxxProps = …` aliases
     (Solid declares most of its props that way, so these were invisible).
     None is a regression; each predates the parser change. */

  // KOBALTE'S NAMES. Solid's props are Kobalte's; React's are Radix's and
  // vanilla and Angular follow React: onChange = onValueChange /
  // onCheckedChange, minValue/maxValue = min/max, multiple = type="multiple",
  // fallbackDelay = AvatarFallback's delayMs. Same prop, other name — React's
  // interfaces are Radix-typed (open to this parser), so only vanilla and
  // Angular show as lacking. Converging the names is an API decision (and a
  // breaking one for whichever side renames), not a port.
  "AccordionProps.multiple": "angular vanilla",
  "AccordionProps.onChange": "angular vanilla",
  "AvatarProps.fallbackDelay": "angular vanilla",
  "CheckboxProps.onChange": "angular vanilla",
  "DropdownMenuCheckboxItemProps.onChange": "angular",
  "ProgressProps.maxValue": "angular vanilla",
  "ProgressProps.minValue": "angular vanilla",
  "RadioGroupProps.onChange": "angular vanilla",
  "SelectableCardGroupProps.onChange": "angular vanilla",
  "SliderProps.maxValue": "angular vanilla",
  "SliderProps.minValue": "angular vanilla",
  "SliderProps.onChange": "angular vanilla",
  "SwitchProps.onChange": "angular vanilla",
  "TabsProps.onChange": "angular",
  // Radix's tri-state shape instead of Kobalte's flag: vanilla's Checkbox takes
  // `checked: "indeterminate"`, and vanilla's and Angular's Progress mean
  // indeterminate by `value: null`.
  "CheckboxProps.indeterminate": "vanilla",
  "ProgressProps.indeterminate": "angular vanilla",
  // Angular's Tile and AndonTile are attributes on the caller's own element,
  // as StatCard is (above): `<a zenTile href>` / `<button zenTile (click)>`.
  // `as` is JSX's way to pick that element; vanilla picks it from href/onClick.
  "AndonTileProps.onClick": "angular",
  "TileProps.href": "angular",
  "TileProps.onClick": "angular",
  "TileProps.as": "angular vanilla",
  // Solid's FormField binds a modular-forms store (`of`, `Field`); Angular's
  // binds Angular's own forms (`name` in a [formGroup], or a signal `[field]`).
  "FormFieldProps.Field": "angular",
  "FormFieldProps.of": "angular",
  // The pivot filter's INTERNAL windowed list (pivot/internal/, not exported):
  // React's and Solid's are separate implementations with different shapes,
  // and no consumer can pass either.
  "UseWindowedOptionPagesProps.getSearch": "react",
  "UseWindowedOptionPagesProps.search": "solid",
  "WindowedVirtualListProps.formatValue": "solid",
  "WindowedVirtualListProps.loadingWindow": "react",
  "WindowedVirtualListProps.onToggle": "solid",
  "WindowedVirtualListProps.renderRow": "react",
  "WindowedVirtualListProps.singleSelect": "solid",
};

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? files(join(dir, e.name))
      : /\.tsx?$/.test(e.name) && !/Demo\.tsx?$/.test(e.name) && !e.name.endsWith(".d.ts")
        ? [join(dir, e.name)]
        : [],
  );

/** A base that only adds DOM attributes, whose members never matter here. */
const DOM_BASE = /^(?:BaseProps|(?:React\.|JSX\.)?\w*HTMLAttributes<[^>]*>|Omit<|Pick<|Partial<|[,\s])/;
const extendsComponent = (clause: string): boolean =>
  clause
    .split(/,(?![^<]*>)/)
    .map((p) => p.trim())
    .filter(Boolean)
    .some((part) => /ComponentProps|typeof|PolymorphicProps/.test(part) || !DOM_BASE.test(part));

interface Iface {
  members: Set<string>;
  /** Extends something whose members the parser cannot see. */
  open: boolean;
}

/** interface name -> its top-level members, for one binding. */
function interfaces(dir: string): Map<string, Iface> {
  const out = new Map<string, Iface>();
  for (const file of files(dir)) {
    const src = readFileSync(file, "utf8");
    for (const m of src.matchAll(/export interface (\w+Props)\b([^{]*)\{/g)) {
      const ext = /\bextends\b([\s\S]*)$/.exec(m[2])?.[1] ?? "";
      let depth = 0;
      let k = m.index! + m[0].length - 1;
      const start = k;
      for (; k < src.length; k++) {
        if (src[k] === "{") depth++;
        else if (src[k] === "}" && --depth === 0) break;
      }
      const body = src.slice(start, k);
      const iface = out.get(m[1]) ?? { members: new Set<string>(), open: false };
      // Members on their own lines; a one-line body (`{ size?: AvatarSize }`)
      // has them after the brace or a semicolon instead.
      const member = body.includes("\n") ? /^ {2}(\w+)\??\s*[:(]/gm : /[{;]\s*(\w+)\??\s*[:(]/g;
      for (const mm of body.matchAll(member)) iface.members.add(rename(mm[1]!));
      if (ext && extendsComponent(ext)) iface.open = true;
      out.set(m[1], iface);
    }
    // `export type XxxProps = Base & { … }` — Solid declares most of its props
    // this way (180 aliases to 79 interfaces, measured 2026-12-10), and an
    // interface-only parser compared it on under a third of its components.
    // Comments blanked first (same length, newlines kept): JSDoc in these
    // bodies says things like `[0, duration]` and `a -> b`, and a bracket
    // inside a comment threw the scan below off by a whole alias.
    const code = blankComments(src);
    for (const m of code.matchAll(/export type (\w+Props)\b(?:<[^=]*>)?\s*=/g)) {
      // The right-hand side runs to the first `;` outside any bracket.
      let depth = 0;
      let k = m.index! + m[0].length;
      const start = k;
      for (; k < code.length; k++) {
        const c = code[k];
        if (c === "{" || c === "<" || c === "(" || c === "[") depth++;
        else if (c === "}" || c === ">" || c === ")" || c === "]") {
          // `=>` is not a closing bracket.
          if (!(c === ">" && code[k - 1] === "=")) depth--;
        } else if (c === ";" && depth === 0) break;
      }
      const rhs = code.slice(start, k);
      const iface = out.get(m[1]) ?? { members: new Set<string>(), open: false };
      // Top-level parts: split on `&` and `|` outside brackets.
      const parts: { op: string; text: string }[] = [];
      let d = 0;
      let from = 0;
      let op = "&";
      for (let i = 0; i < rhs.length; i++) {
        const c = rhs[i];
        if (c === "{" || c === "<" || c === "(" || c === "[") d++;
        else if (c === "}" || c === ">" || c === ")" || c === "]") {
          if (!(c === ">" && rhs[i - 1] === "=")) d--;
        } else if (d === 0 && (c === "&" || c === "|")) {
          parts.push({ op, text: rhs.slice(from, i).trim() });
          op = c;
          from = i + 1;
        }
      }
      parts.push({ op, text: rhs.slice(from).trim() });
      const real = parts.filter((x) => x.text);
      // A union: which members a caller may pass depends on the branch, so a
      // member missing from it cannot be judged absent.
      if (real.some((x) => x.op === "|")) iface.open = true;
      for (const { text } of real) {
        if (text.startsWith("{")) {
          const body = text.slice(0, text.lastIndexOf("}") + 1);
          const member = body.includes("\n") ? /^ {2}(\w+)\??\s*[:(]/gm : /[{;]\s*(\w+)\??\s*[:(]/g;
          for (const mm of body.matchAll(member)) iface.members.add(rename(mm[1]!));
        } else if (extendsComponent(text)) iface.open = true;
      }
      out.set(m[1], iface);
    }
  }
  return out;
}

/** Comments replaced by spaces, newlines kept, so offsets and indents survive. */
function blankComments(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, (c) => c.replace(/[^\n]/g, " "));
}

const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);

/**
 * Angular: exported component / directive classes -> `<Class>Props`, members in
 * React's names (see the header). Specs are skipped; a member is a top-level
 * `readonly x = input(…)` / `input.required` / `model` / `output` field.
 */
function angularClasses(dir: string): Map<string, Iface> {
  const raw = new Map<string, { members: Set<string>; base?: string }>();
  for (const file of files(dir).filter((f) => !f.endsWith(".spec.ts"))) {
    const src = readFileSync(file, "utf8");
    for (const m of src.matchAll(/export (?:abstract )?class (\w+)(?:<[^{]*?>)?(?:\s+extends\s+(\w+))?[^{]*\{/g)) {
      let depth = 0;
      let k = m.index! + m[0].length - 1;
      const start = k;
      for (; k < src.length; k++) {
        if (src[k] === "{") depth++;
        else if (src[k] === "}" && --depth === 0) break;
      }
      const body = src.slice(start, k);
      const members = new Set<string>();
      // The decorator this class sits under: from the last `@Component(` before it.
      const deco = src.lastIndexOf("@Component(", m.index);
      const prevClass = src.lastIndexOf("export class ", m.index - 1);
      if (deco > prevClass) {
        for (const slot of src.slice(deco, m.index).matchAll(/<ng-content\s+select="\[(\w+)\]"/g)) members.add(slot[1]!);
      }
      const field = /^ {2}(?:(?:public|protected|override|readonly)\s+)*(\w+)\s*=\s*(input|model|output)\b(?:\.required)?\s*(?:<[^\n]*?>)?\(([^\n]*)/gm;
      for (const f of body.matchAll(field)) {
        const [, name, kind, args] = f;
        const alias = /alias:\s*["']([^"']+)["']/.exec(args!)?.[1];
        const prop = alias ?? name!;
        if (kind === "output") members.add(`on${cap(prop)}`);
        else {
          members.add(prop);
          if (kind === "model") members.add(`on${cap(prop)}Change`);
        }
      }
      raw.set(m[1]!, { members, base: m[2] });
    }
  }
  const out = new Map<string, Iface>();
  for (const [cls, { members }] of raw) {
    const all = new Set(members);
    let open = false;
    for (let b = raw.get(cls)!.base, guard = 0; b && guard < 10; guard++) {
      const parent = raw.get(b);
      if (!parent) {
        // CdkDialogContainer and the like: members the parser cannot see.
        open = true;
        break;
      }
      for (const x of parent.members) all.add(x);
      b = parent.base;
    }
    out.set(`${cls}Props`, { members: all, open });
  }
  return out;
}

const byBinding = new Map(BINDINGS.map((b) => [b.id, b.id === "angular" ? angularClasses(b.dir) : interfaces(b.dir)]));
const names = new Set([...byBinding.values()].flatMap((m) => [...m.keys()]));

/** "Interface.member" -> the bindings that lack it (sorted, space-joined). */
const gaps = new Map<string, string>();
let compared = 0;
for (const name of [...names].sort()) {
  const present = BINDINGS.filter((b) => byBinding.get(b.id)!.has(name));
  if (present.length < 2) continue;
  compared++;
  const of = (b: (typeof BINDINGS)[number]) => byBinding.get(b.id)!.get(name)!;
  // Members React or Solid declare: a vanilla- or Angular-only member is its idiom.
  const all = new Set(present.filter((b) => b.id !== "vanilla" && b.id !== "angular").flatMap((b) => [...of(b).members]));
  for (const member of [...all].sort()) {
    if (ALWAYS.has(member)) continue;
    const lacking = present.filter((b) => !of(b).open && !of(b).members.has(member)).map((b) => b.id as Binding);
    if (lacking.length) gaps.set(`${name}.${member}`, lacking.sort().join(" "));
  }
}

let f = 0;
const fail = (msg: string) => {
  f++;
  console.log(`  FAIL ${msg}`);
};
// port-queue.mjs: gaps the lead binding opened that wait for a port. Same
// may-only-shrink rule as KNOWN, but printed as QUEUED — debt with a due date.
// Only the bindings this check parses count: web-components re-exports vanilla's
// types, so listing it in the queue (it does lack the prop) is right but unseen here.
const queuedLacking = (key: string) =>
  QUEUED_PROPS[key]?.lacking.filter((l) => BINDINGS.some((b) => b.id === l)).sort().join(" ");
const bulk = new Map<string, number>();
for (const [key, lacking] of gaps) {
  if (key in QUEUED_PROPS) {
    if (queuedLacking(key) !== lacking) fail(`${key.padEnd(48)} missing in ${lacking}, port-queue.mjs says ${queuedLacking(key)} (update the line)`);
    else if (QUEUED_PROPS[key].bulk) bulk.set(`${QUEUED_PROPS[key].from}: missing in ${lacking}`, (bulk.get(`${QUEUED_PROPS[key].from}: missing in ${lacking}`) ?? 0) + 1);
    else console.log(`  QUEUED ${key.padEnd(46)} missing in ${lacking}, since ${QUEUED_PROPS[key].from}`);
    continue;
  }
  if (!(key in KNOWN)) fail(`${key.padEnd(48)} missing in ${lacking} (new gap: port it, queue it in port-queue.mjs, or add it to KNOWN with a reason)`);
  else if (KNOWN[key] !== lacking) fail(`${key.padEnd(48)} missing in ${lacking}, KNOWN says ${KNOWN[key]} (update the line)`);
}
for (const [what, n] of bulk) console.log(`  QUEUED ${n} props (bulk) — ${what}`);
for (const key of Object.keys(QUEUED_PROPS)) {
  if (!gaps.has(key)) fail(`${key.padEnd(48)} is no longer a gap: delete it from port-queue.mjs`);
}
for (const key of Object.keys(KNOWN)) {
  if (!gaps.has(key)) fail(`${key.padEnd(48)} is no longer a gap: delete it from KNOWN`);
}

console.log(`compared ${compared} props interfaces declared in two or more bindings`);
// Angular's own denominator: a ported class with no other binding's interface of
// the same name (Radix-typed parts) is not compared, and that should be visible.
const ng = byBinding.get("angular")!;
const ngCompared = [...ng.keys()].filter((n) => BINDINGS.some((b) => b.id !== "angular" && byBinding.get(b.id)!.has(n))).length;
console.log(`angular: ${ngCompared} of ${ng.size} component classes have a props interface in another binding to compare against`);
if (ng.size === 0) fail("angular: the class extractor found nothing");
console.log(`queued ports: ${Object.keys(QUEUED_PROPS).length}`);
console.log(`known gaps: ${Object.keys(KNOWN).length} (${[...gaps.keys()].filter((k) => k.startsWith("DataTableProps.")).length} in DataTable)`);
if (compared === 0) fail("compared nothing: the parser found no interfaces (a zero-denominator pass is not a pass)");
console.log(f ? `\n${f} FAILED` : "\nall passed");
process.exit(f ? 1 : 0);
