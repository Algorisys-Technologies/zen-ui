// Writes the preflight wrapped in `@layer zen-preflight`, for a host that still
// runs another CSS framework. Inside a layer the reset loses to every
// unlayered rule on the page (a host's `.btn`), and still beats the browser's
// defaults, which is all it is for. The unlayered file ties with those classes
// on specificity and wins on load order.
//
//   node scripts/layer-preflight.mjs <preflight.css> <out.css>
import fs from "node:fs";

const [src, out] = process.argv.slice(2);
if (!src || !out) {
  console.error("usage: layer-preflight.mjs <preflight.css> <out.css>");
  process.exit(1);
}
const css = fs.readFileSync(src, "utf8");
// @charset / @import / @layer statements cannot sit inside a layer block.
if (/^\s*@(charset|import|layer)\b/m.test(css)) {
  console.error(`layer-preflight: ${src} has a top-level @charset/@import/@layer; it cannot be wrapped`);
  process.exit(1);
}
fs.writeFileSync(out, `@layer zen-preflight {\n${css}\n}\n`);
