/**
 * The fuzzy score React's Combobox filters and ranks with — cmdk's
 * `command-score` rule, reproduced so the same typing finds the same rows in
 * the same order (measured on React's demo: "nj" finds Next.js, "st" ranks
 * Astro, SolidStart, SvelteKit, Next.js, Qwik).
 *
 * Every character of the query must appear in order. A match scores 1 when it
 * continues the previous one, 0.9 at the start of a word (after a space or
 * "-"), 0.8 after punctuation, 0.17 anywhere else; skipped words and
 * characters cost 0.1% each, a case mismatch 0.01%, and leaving the end of the
 * string unmatched 1%. A swapped pair ("teh") still scores, at a tenth. 0 means
 * no match. Internal: not exported from the package.
 */

const CONTINUE = 1;
const WORD_JUMP = 0.9;
const PUNCTUATION_JUMP = 0.8;
const CHARACTER_JUMP = 0.17;
const TRANSPOSITION = 0.1;
const SKIPPED = 0.999;
const CASE_MISMATCH = 0.9999;
const NOT_COMPLETE = 0.99;

const PUNCTUATION = /[\\/_+.#"@[({&]/;
const PUNCTUATION_ALL = /[\\/_+.#"@[({&]/g;
const GAP = /[\s-]/;
const GAP_ALL = /[\s-]/g;

const normalise = (s: string): string => s.toLowerCase().replace(GAP_ALL, " ");

/** Score `query` against `value` plus its `keywords` (0 = no match). */
export function commandScore(value: string, query: string, keywords?: readonly string[]): number {
  const text = keywords && keywords.length > 0 ? `${value} ${keywords.join(" ")}` : value;
  const lowerText = normalise(text);
  const lowerQuery = normalise(query);
  const memo = new Map<string, number>();

  const score = (at: number, q: number): number => {
    if (q === query.length) return at === text.length ? CONTINUE : NOT_COMPLETE;
    const key = `${at},${q}`;
    const known = memo.get(key);
    if (known !== undefined) return known;

    const ch = lowerQuery.charAt(q);
    let best = 0;
    for (let i = lowerText.indexOf(ch, at); i >= 0; i = lowerText.indexOf(ch, i + 1)) {
      let s = score(i + 1, q + 1);
      if (s > best) {
        if (i === at) {
          s *= CONTINUE;
        } else if (PUNCTUATION.test(text.charAt(i - 1))) {
          s *= PUNCTUATION_JUMP;
          const skipped = text.slice(at, i - 1).match(PUNCTUATION_ALL);
          if (skipped && at > 0) s *= Math.pow(SKIPPED, skipped.length);
        } else if (GAP.test(text.charAt(i - 1))) {
          s *= WORD_JUMP;
          const skipped = text.slice(at, i - 1).match(GAP_ALL);
          if (skipped && at > 0) s *= Math.pow(SKIPPED, skipped.length);
        } else {
          s *= CHARACTER_JUMP;
          if (at > 0) s *= Math.pow(SKIPPED, i - at);
        }
        if (text.charAt(i) !== query.charAt(q)) s *= CASE_MISMATCH;
      }
      // A transposed pair: match the next query character here instead.
      if (
        (s < TRANSPOSITION && lowerText.charAt(i - 1) === lowerQuery.charAt(q + 1)) ||
        (lowerQuery.charAt(q + 1) === lowerQuery.charAt(q) && lowerText.charAt(i - 1) !== lowerQuery.charAt(q))
      ) {
        const swapped = score(i + 1, q + 2);
        if (swapped * TRANSPOSITION > s) s = swapped * TRANSPOSITION;
      }
      if (s > best) best = s;
    }
    memo.set(key, best);
    return best;
  };

  return score(0, 0);
}
