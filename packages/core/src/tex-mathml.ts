/**
 * A small TeX → MathML converter, for RichText's `math` preview and
 * `renderMath()` — the subset of TeX a question paper uses, rendered by the
 * browser's own MathML (Chrome 109+, Firefox, Safari), so no maths library
 * is downloaded at all.
 *
 *   texToMathML("x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}", true)
 *   renderMathInHtml("<p>$a^2$</p>")   // "<p><math …>…</math></p>"
 *
 * Covers: superscripts and subscripts, `\frac` / `\dfrac` / `\tfrac`,
 * `\sqrt` and `\sqrt[n]`, `\left…\right`, `\text` / `\mathrm` / `\mathbf` /
 * `\mathit`, Greek letters, the common relations, operators and arrows, big
 * operators (`\sum`, `\int`, `\prod`, `\lim`, with limits under and over in
 * display mode), function names (`\sin`, `\log`, …), spacing commands and
 * `\overline` / `\hat` / `\vec`. An unknown command renders as its own source
 * in an `<merror>`, so a typo shows where it is rather than taking the
 * equation with it — KaTeX's `throwOnError: false`, which React passes.
 *
 * Not covered (shown as source): matrices and `\begin{…}` environments,
 * `\color`, macros. Written for zen-ui; no third-party code.
 */

const GREEK: Record<string, string> = {
  alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ϵ", varepsilon: "ε", zeta: "ζ", eta: "η", theta: "θ",
  vartheta: "ϑ", iota: "ι", kappa: "κ", lambda: "λ", mu: "μ", nu: "ν", xi: "ξ", pi: "π", varpi: "ϖ", rho: "ρ",
  sigma: "σ", varsigma: "ς", tau: "τ", upsilon: "υ", phi: "ϕ", varphi: "φ", chi: "χ", psi: "ψ", omega: "ω",
  Gamma: "Γ", Delta: "Δ", Theta: "Θ", Lambda: "Λ", Xi: "Ξ", Pi: "Π", Sigma: "Σ", Upsilon: "Υ", Phi: "Φ", Psi: "Ψ", Omega: "Ω",
};

/** Commands that are an operator (`<mo>`). */
const OPERATORS: Record<string, string> = {
  pm: "±", mp: "∓", times: "×", div: "÷", cdot: "⋅", ast: "∗", star: "⋆", circ: "∘", bullet: "∙",
  leq: "≤", le: "≤", geq: "≥", ge: "≥", neq: "≠", ne: "≠", approx: "≈", equiv: "≡", sim: "∼", simeq: "≃",
  cong: "≅", propto: "∝", ll: "≪", gg: "≫", in: "∈", notin: "∉", ni: "∋", subset: "⊂", supset: "⊃",
  subseteq: "⊆", supseteq: "⊇", cup: "∪", cap: "∩", setminus: "∖", wedge: "∧", land: "∧", vee: "∨", lor: "∨",
  neg: "¬", lnot: "¬", forall: "∀", exists: "∃", to: "→", rightarrow: "→", leftarrow: "←", gets: "←",
  Rightarrow: "⇒", Leftarrow: "⇐", leftrightarrow: "↔", Leftrightarrow: "⇔", implies: "⟹", iff: "⟺",
  mapsto: "↦", uparrow: "↑", downarrow: "↓", parallel: "∥", perp: "⊥", mid: "∣", ldots: "…", cdots: "⋯",
  vdots: "⋮", ddots: "⋱", dots: "…", angle: "∠", triangle: "△", nabla: "∇", partial: "∂", prime: "′",
  langle: "⟨", rangle: "⟩", lfloor: "⌊", rfloor: "⌋", lceil: "⌈", rceil: "⌉", vert: "|", Vert: "‖",
  oplus: "⊕", otimes: "⊗", degree: "°",
};

/** Commands that are an identifier (`<mi>`), drawn upright. */
const IDENTIFIERS: Record<string, string> = { infty: "∞", emptyset: "∅", varnothing: "∅", hbar: "ℏ", ell: "ℓ", Re: "ℜ", Im: "ℑ", aleph: "ℵ" };

/** Big operators: limits go under / over in display mode. */
const BIG: Record<string, string> = { sum: "∑", prod: "∏", coprod: "∐", int: "∫", iint: "∬", iiint: "∭", oint: "∮", bigcup: "⋃", bigcap: "⋂" };

const FUNCTIONS = "sin cos tan cot sec csc arcsin arccos arctan sinh cosh tanh log ln lg exp lim max min sup inf det gcd deg arg dim ker Pr mod";
const LIMIT_FUNCTIONS = "lim max min sup inf det gcd Pr";

const SPACES: Record<string, string> = { ",": "0.1667em", ":": "0.2222em", ";": "0.2778em", " ": "0.25em", quad: "1em", qquad: "2em", "!": "-0.1667em" };

const ACCENTS: Record<string, string> = { hat: "^", bar: "¯", overline: "¯", vec: "→", dot: "˙", ddot: "¨", tilde: "~", widehat: "^", widetilde: "~" };

const escapeXml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

type Tok = { k: "cmd"; v: string } | { k: "char"; v: string } | { k: "num"; v: string } | { k: "open" } | { k: "close" } | { k: "sup" } | { k: "sub" } | { k: "amp" } | { k: "raw"; v: string };

/** Commands whose braced argument is text, read with its spaces. */
const TEXT_COMMANDS = "text textrm mbox mathrm operatorname";

function lex(tex: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  while (i < tex.length) {
    const c = tex[i]!;
    if (c === "\\") {
      const word = /^[A-Za-z]+/.exec(tex.slice(i + 1));
      if (word) {
        out.push({ k: "cmd", v: word[0] });
        i += 1 + word[0].length;
        if (TEXT_COMMANDS.split(" ").includes(word[0])) {
          let j = i;
          while (/\s/.test(tex[j] ?? "")) j++;
          if (tex[j] === "{") {
            let depth = 0;
            let k = j + 1;
            for (; k < tex.length; k++) {
              if (tex[k] === "{") depth++;
              else if (tex[k] === "}") {
                if (depth === 0) break;
                depth--;
              }
            }
            out.push({ k: "raw", v: tex.slice(j + 1, k) });
            i = k + 1;
          }
        }
      } else {
        out.push({ k: "cmd", v: tex[i + 1] ?? "\\" });
        i += 2;
      }
      continue;
    }
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    if (/[0-9]/.test(c) || (c === "." && /[0-9]/.test(tex[i + 1] ?? ""))) {
      const m = /^[0-9]*\.?[0-9]+|^[0-9]+/.exec(tex.slice(i))!;
      out.push({ k: "num", v: m[0] });
      i += m[0].length;
      continue;
    }
    if (c === "{") out.push({ k: "open" });
    else if (c === "}") out.push({ k: "close" });
    else if (c === "^") out.push({ k: "sup" });
    else if (c === "_") out.push({ k: "sub" });
    else if (c === "&") out.push({ k: "amp" });
    else out.push({ k: "char", v: c });
    i++;
  }
  return out;
}

class Parser {
  private i = 0;
  private readonly toks: Tok[];
  private readonly display: boolean;
  constructor(toks: Tok[], display: boolean) {
    this.toks = toks;
    this.display = display;
  }

  private peek(): Tok | undefined {
    return this.toks[this.i];
  }

  /** A sequence up to a closing brace, `\right`, or the end. */
  parseRow(stopAtRight = false): string {
    let out = "";
    while (this.i < this.toks.length) {
      const t = this.peek()!;
      if (t.k === "close") break;
      if (stopAtRight && t.k === "cmd" && t.v === "right") break;
      out += this.parseScripted();
    }
    return out;
  }

  /** An atom with any ^ and _ after it. */
  private parseScripted(): string {
    const startTok = this.peek();
    const isBig = startTok?.k === "cmd" && (BIG[startTok.v] !== undefined || LIMIT_FUNCTIONS.split(" ").includes(startTok.v));
    let base = this.parseAtom();
    let sup: string | null = null;
    let sub: string | null = null;
    for (;;) {
      const t = this.peek();
      if (t?.k === "sup" && sup === null) {
        this.i++;
        sup = this.parseArg();
      } else if (t?.k === "sub" && sub === null) {
        this.i++;
        sub = this.parseArg();
      } else if (t?.k === "char" && t.v === "'") {
        this.i++;
        base = `<msup>${base}<mo>′</mo></msup>`;
      } else break;
    }
    if (sup === null && sub === null) return base;
    const under = isBig && this.display;
    if (sup !== null && sub !== null) return under ? `<munderover>${base}${sub}${sup}</munderover>` : `<msubsup>${base}${sub}${sup}</msubsup>`;
    if (sub !== null) return under ? `<munder>${base}${sub}</munder>` : `<msub>${base}${sub}</msub>`;
    return under ? `<mover>${base}${sup}</mover>` : `<msup>${base}${sup}</msup>`;
  }

  /** One argument: a braced group as an <mrow>, or a single atom. */
  private parseArg(): string {
    const t = this.peek();
    if (!t) return "<mrow></mrow>";
    if (t.k === "open") {
      this.i++;
      const inner = this.parseRow();
      if (this.peek()?.k === "close") this.i++;
      return `<mrow>${inner}</mrow>`;
    }
    return this.parseAtom();
  }

  /** The text argument of \text and friends (lexed raw, spaces kept). */
  private rawArg(): string {
    const t = this.peek();
    if (t?.k !== "raw") return "";
    this.i++;
    return t.v;
  }

  private delimiter(): string {
    const t = this.toks[this.i++];
    if (!t) return "";
    if (t.k === "char") return t.v === "." ? "" : t.v;
    if (t.k === "cmd") return t.v === "{" || t.v === "}" ? t.v : OPERATORS[t.v] ?? (t.v === "|" ? "‖" : "");
    return "";
  }

  private parseAtom(): string {
    const t = this.toks[this.i++];
    if (!t) return "";
    switch (t.k) {
      case "num":
        return `<mn>${t.v}</mn>`;
      case "open": {
        const inner = this.parseRow();
        if (this.peek()?.k === "close") this.i++;
        return `<mrow>${inner}</mrow>`;
      }
      case "close":
        return "";
      case "sup":
      case "sub":
        // A script with no base.
        return `<msup><mrow></mrow>${this.parseArg()}</msup>`;
      case "amp":
        return "<mo>&amp;</mo>";
      case "raw":
        return `<mtext>${escapeXml(t.v)}</mtext>`;
      case "char": {
        const c = t.v;
        if (/[A-Za-z]/.test(c)) return `<mi>${c}</mi>`;
        if (c === "-") return "<mo>−</mo>";
        if ("+=<>*/|!,;:?()[]".includes(c)) {
          const stretchy = "()[]|".includes(c) ? ' stretchy="false"' : "";
          return `<mo${stretchy}>${escapeXml(c)}</mo>`;
        }
        if (c === "~") return '<mspace width="0.25em"></mspace>';
        return `<mi>${escapeXml(c)}</mi>`;
      }
      case "cmd":
        return this.command(t.v);
    }
  }

  private command(name: string): string {
    if (GREEK[name]) return /^[A-Z]/.test(name) ? `<mi mathvariant="normal">${GREEK[name]}</mi>` : `<mi>${GREEK[name]}</mi>`;
    if (OPERATORS[name]) return `<mo>${OPERATORS[name]}</mo>`;
    if (IDENTIFIERS[name]) return `<mi>${IDENTIFIERS[name]}</mi>`;
    if (BIG[name]) return `<mo largeop="true"${this.display && !name.includes("int") ? ' movablelimits="false"' : ""}>${BIG[name]}</mo>`;
    if (FUNCTIONS.split(" ").includes(name)) return `<mi>${name}</mi>`;
    if (SPACES[name]) return `<mspace width="${SPACES[name]}"></mspace>`;
    if ("{}$%#_&".includes(name) && name.length === 1) return `<mo>${escapeXml(name)}</mo>`;
    if (name === "\\") return '<mspace linebreak="newline"></mspace>';
    switch (name) {
      case "frac":
      case "dfrac":
      case "tfrac": {
        const num = this.parseArg();
        const den = this.parseArg();
        return `<mfrac>${num}${den}</mfrac>`;
      }
      case "binom": {
        const n = this.parseArg();
        const k = this.parseArg();
        return `<mrow><mo>(</mo><mfrac linethickness="0">${n}${k}</mfrac><mo>)</mo></mrow>`;
      }
      case "sqrt": {
        if (this.peek()?.k === "char" && (this.peek() as { v: string }).v === "[") {
          this.i++;
          let idx = "";
          while (this.i < this.toks.length && !(this.peek()?.k === "char" && (this.peek() as { v: string }).v === "]")) idx += this.parseScripted();
          this.i++;
          return `<mroot>${this.parseArg()}<mrow>${idx}</mrow></mroot>`;
        }
        return `<msqrt>${this.parseArg()}</msqrt>`;
      }
      case "left": {
        const open = this.delimiter();
        const inner = this.parseRow(true);
        let close = "";
        if (this.peek()?.k === "cmd") {
          this.i++;
          close = this.delimiter();
        }
        return `<mrow>${open ? `<mo fence="true">${escapeXml(open)}</mo>` : ""}${inner}${close ? `<mo fence="true">${escapeXml(close)}</mo>` : ""}</mrow>`;
      }
      case "right":
        return "";
      case "text":
      case "textrm":
      case "mbox":
        return `<mtext>${escapeXml(this.rawArg())}</mtext>`;
      case "mathrm":
      case "operatorname":
        return `<mi mathvariant="normal">${escapeXml(this.rawArg())}</mi>`;
      case "mathbf":
      case "textbf":
        return `<mstyle mathvariant="bold">${this.parseArg()}</mstyle>`;
      case "mathit":
      case "textit":
        return `<mstyle mathvariant="italic">${this.parseArg()}</mstyle>`;
      case "mathbb":
        return `<mstyle mathvariant="double-struck">${this.parseArg()}</mstyle>`;
      case "displaystyle":
        return "";
      default:
        if (ACCENTS[name]) return `<mover accent="true">${this.parseArg()}<mo>${ACCENTS[name]}</mo></mover>`;
        if (name === "underline") return `<munder>${this.parseArg()}<mo>_</mo></munder>`;
        return `<merror><mtext>\\${escapeXml(name)}</mtext></merror>`;
    }
  }

  get done(): boolean {
    return this.i >= this.toks.length;
  }
  skip(): void {
    this.i++;
  }
}

/** TeX source → a `<math>` element. `display`: block layout, limits under big operators. */
export function texToMathML(tex: string, display = false): string {
  const p = new Parser(lex(tex), display);
  let body = "";
  while (!p.done) {
    body += p.parseRow();
    // A stray closing brace: shown, not lost.
    if (!p.done) {
      p.skip();
      body += "<merror><mtext>}</mtext></merror>";
    }
  }
  const annotation = `<annotation encoding="application/x-tex">${escapeXml(tex)}</annotation>`;
  return `<math xmlns="http://www.w3.org/1998/Math/MathML"${display ? ' display="block"' : ""}><semantics><mrow>${body}</mrow>${annotation}</semantics></math>`;
}

const decode = (s: string) =>
  s.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_m, e: string) => ({ amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", nbsp: " " })[e]!);

/**
 * Render `$…$` (inline) and `$$…$$` (display) in an HTML string as MathML —
 * the same two patterns React's renderMath replaces. The TeX inside is read
 * after HTML entities are decoded, since an editor stores `<` as `&lt;`.
 */
export function renderMathInHtml(html: string): string {
  return html
    .replace(/\$\$([^$]+)\$\$/g, (_m, tex: string) => texToMathML(decode(tex), true))
    .replace(/\$([^$\n]+)\$/g, (_m, tex: string) => texToMathML(decode(tex), false));
}
