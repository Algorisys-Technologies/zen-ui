/**
 * RichText's editing commands, as Selection / Range operations on the
 * editable root — no `document.execCommand`, which is deprecated, differs
 * between engines (Chrome writes <b> and <span style>, Firefox <b> or
 * <strong> by a pref), and whose edits cannot be told apart from the user's in
 * the undo stack this editor keeps itself.
 *
 * Every function takes the root and works only inside it. They leave the DOM
 * in the shape the sanitiser keeps (core/html-sanitize.ts): blocks are
 * p / h1–h4 / blockquote / pre / ul|ol>li, marks are strong / em / u / s /
 * sub / sup, links are <a href>.
 */

export type MarkTag = "strong" | "em" | "u" | "s" | "sub" | "sup";
export type BlockTag = "p" | "h1" | "h2" | "h3" | "h4" | "blockquote" | "pre";
export type ListTag = "ul" | "ol";
export type Align = "left" | "center" | "right" | "justify";

/** Tags that mean the same mark (what a paste or an old value may hold). */
const MARK_ALIASES: Record<MarkTag, readonly string[]> = {
  strong: ["STRONG", "B"],
  em: ["EM", "I"],
  u: ["U", "INS"],
  s: ["S", "STRIKE", "DEL"],
  sub: ["SUB"],
  sup: ["SUP"],
};

const BLOCKS: Record<string, true> = { P: true, DIV: true, H1: true, H2: true, H3: true, H4: true, H5: true, H6: true, BLOCKQUOTE: true, PRE: true, LI: true, UL: true, OL: true, TABLE: true, FIGURE: true, HR: true };
/** Blocks text lives in directly (not containers of other blocks). */
const LEAF_BLOCKS = "p,div,h1,h2,h3,h4,h5,h6,pre,li,blockquote";
const INLINE_FORMATTING: Record<string, true> = { STRONG: true, B: true, EM: true, I: true, U: true, INS: true, S: true, STRIKE: true, DEL: true, SUB: true, SUP: true, CODE: true, MARK: true, SPAN: true, FONT: true, SMALL: true, KBD: true };

export const isBlock = (n: Node | null): n is HTMLElement => !!n && n.nodeType === 1 && !!BLOCKS[(n as Element).tagName];

/** The selection's range, if it lies inside `root`. */
export function rangeIn(root: HTMLElement): Range | null {
  const sel = root.ownerDocument.getSelection();
  if (!sel || sel.rangeCount === 0) return null;
  const r = sel.getRangeAt(0);
  return root.contains(r.commonAncestorContainer) ? r : null;
}

export function select(root: HTMLElement, range: Range): void {
  const sel = root.ownerDocument.getSelection();
  if (!sel) return;
  sel.removeAllRanges();
  sel.addRange(range);
}

/** The nearest ancestor-or-self of `node` (inside root) matching `test`. */
export function closest(root: HTMLElement, node: Node | null, test: (el: HTMLElement) => boolean): HTMLElement | null {
  let n: Node | null = node;
  while (n && n !== root) {
    if (n.nodeType === 1 && test(n as HTMLElement)) return n as HTMLElement;
    n = n.parentNode;
  }
  return null;
}

/** The block a node sits in; inline content directly under root is wrapped in a <p> first. */
export function blockOf(root: HTMLElement, node: Node): HTMLElement {
  const b = closest(root, node, (el) => el.matches(LEAF_BLOCKS));
  if (b) return b;
  ensureBlocks(root);
  return closest(root, node, (el) => el.matches(LEAF_BLOCKS)) ?? root;
}

/**
 * Wrap runs of inline content sitting directly in root into <p>s (what typing
 * into an empty contenteditable produces), keeping the caret where it was.
 * An empty root gets `<p><br></p>`, which is where a caret can sit.
 */
export function ensureBlocks(root: HTMLElement): void {
  const sel = root.ownerDocument.getSelection();
  const saved = sel && sel.rangeCount ? sel.getRangeAt(0) : null;
  const anchor = saved ? { node: saved.startContainer, offset: saved.startOffset } : null;
  let run: Node[] = [];
  const flush = (before: Node | null) => {
    if (run.length === 0) return;
    const meaningful = run.some((n) => n.nodeType !== 3 || (n.textContent ?? "").trim() !== "" || (n.textContent ?? "").includes("\u00A0"));
    if (meaningful) {
      const p = root.ownerDocument.createElement("p");
      root.insertBefore(p, before);
      for (const n of run) p.appendChild(n);
    } else for (const n of run) n.parentNode?.removeChild(n);
    run = [];
  };
  for (const child of Array.from(root.childNodes)) {
    if (isBlock(child)) flush(child);
    else run.push(child);
  }
  flush(null);
  if (!root.firstChild) root.innerHTML = "<p><br></p>";
  if (anchor && sel && root.contains(anchor.node)) {
    const r = root.ownerDocument.createRange();
    try {
      r.setStart(anchor.node, anchor.offset);
      r.collapse(true);
      select(root, r);
    } catch {
      /* the node moved somewhere the offset no longer fits */
    }
  } else if (anchor && anchor.node === root && sel) {
    placeCaret(root, root.querySelector(LEAF_BLOCKS) ?? root, "end");
  }
}

export function placeCaret(root: HTMLElement, el: Node, where: "start" | "end"): void {
  const r = root.ownerDocument.createRange();
  r.selectNodeContents(el);
  r.collapse(where === "start");
  select(root, r);
}

/** Split text nodes so the range's ends fall between nodes; returns the text nodes fully inside it. */
export function textSegments(root: HTMLElement, range: Range): Text[] {
  let { startContainer: sc, startOffset: so, endContainer: ec, endOffset: eo } = range;
  if (sc.nodeType === 3 && so > 0 && so < (sc as Text).length) {
    const after = (sc as Text).splitText(so);
    if (ec === sc) {
      ec = after;
      eo -= so;
    }
    sc = after;
    so = 0;
  }
  if (ec.nodeType === 3 && eo > 0 && eo < (ec as Text).length) (ec as Text).splitText(eo);
  const r = root.ownerDocument.createRange();
  r.setStart(sc, so);
  r.setEnd(ec, eo);
  const out: Text[] = [];
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const t = n as Text;
    if (t.length === 0) continue;
    // Fully inside: the range covers [0, length].
    const inside = r.comparePoint(t, 0) >= 0 && r.comparePoint(t, t.length) <= 0;
    const touchesEnds = !(t === ec && eo === 0) && !(t === sc && so === t.length);
    if (inside && touchesEnds && r.intersectsNode(t)) out.push(t);
  }
  return out;
}

const hasMark = (root: HTMLElement, node: Node, tag: MarkTag) =>
  !!closest(root, node, (el) => MARK_ALIASES[tag].includes(el.tagName));

/** Whether the mark is on at the selection (all of a range, or the caret). */
export function markActive(root: HTMLElement, range: Range, tag: MarkTag): boolean {
  if (range.collapsed) return hasMark(root, range.startContainer, tag);
  const segs = textSegmentsReadOnly(root, range);
  return segs.length > 0 && segs.every((t) => hasMark(root, t, tag));
}

/** textSegments without splitting anything — for reading state on every selection change. */
function textSegmentsReadOnly(root: HTMLElement, range: Range): Text[] {
  const out: Text[] = [];
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const t = n as Text;
    if (!t.data.trim() || !range.intersectsNode(t)) continue;
    if (t === range.endContainer && range.endOffset === 0) continue;
    if (t === range.startContainer && range.startOffset === t.length) continue;
    out.push(t);
  }
  return out;
}

/** Take `node` out of its ancestor `el`: el is split around it and the middle unwrapped. */
function liftOut(el: HTMLElement, first: Node, last: Node): void {
  const doc = el.ownerDocument;
  const before = doc.createRange();
  before.setStart(el, 0);
  before.setEndBefore(topChildOf(el, first));
  if (!before.collapsed) {
    const clone = el.cloneNode(false) as HTMLElement;
    clone.appendChild(before.extractContents());
    el.parentNode!.insertBefore(clone, el);
  }
  const after = doc.createRange();
  after.setStartAfter(topChildOf(el, last));
  after.setEnd(el, el.childNodes.length);
  if (!after.collapsed) {
    const clone = el.cloneNode(false) as HTMLElement;
    clone.appendChild(after.extractContents());
    el.parentNode!.insertBefore(clone, el.nextSibling);
  }
  unwrap(el);
}

/** The child of `el` that contains `node`. */
function topChildOf(el: Node, node: Node): Node {
  let n = node;
  while (n.parentNode && n.parentNode !== el) n = n.parentNode;
  return n;
}

export function unwrap(el: Element): void {
  const parent = el.parentNode;
  if (!parent) return;
  while (el.firstChild) parent.insertBefore(el.firstChild, el);
  parent.removeChild(el);
}

/** Merge adjacent same-tag marks and drop a mark nested in the same mark. */
function tidyMarks(root: HTMLElement, normalize = true): void {
  for (const tag of ["STRONG", "EM", "U", "S", "SUB", "SUP", "A"]) {
    for (const el of Array.from(root.getElementsByTagName(tag))) {
      if (!el.isConnected) continue;
      if (el.childNodes.length === 0) {
        el.remove();
        continue;
      }
      const inner = el.parentElement?.closest(tag.toLowerCase());
      if (inner && root.contains(inner) && tag !== "A") {
        unwrap(el);
        continue;
      }
      const next = el.nextSibling;
      if (next && next.nodeType === 1 && (next as Element).tagName === tag && (tag !== "A" || (next as Element).getAttribute("href") === el.getAttribute("href"))) {
        while (next.firstChild) el.appendChild(next.firstChild);
        next.remove();
      }
    }
  }
  if (normalize) root.normalize();
}

/**
 * Toggle a mark over a non-collapsed range: off where every character already
 * has it, on otherwise. The mark goes round the largest inline element the
 * range wholly covers (`<u><em>x</em></u>`), as Jodit wraps.
 */
export function toggleMark(root: HTMLElement, range: Range, tag: MarkTag): void {
  const segs = textSegments(root, range);
  if (segs.length === 0) return;
  const on = !segs.every((t) => hasMark(root, t, tag));
  const first = segs[0]!;
  const last = segs[segs.length - 1]!;
  if (on) {
    const covered = (el: Node): boolean => segs.includes(el as Text) || (el.nodeType === 1 && Array.from((el as Element).childNodes).every((c) => covered(c) || (c.nodeType === 3 && !(c as Text).data.length)));
    for (const t of segs) {
      if (hasMark(root, t, tag) || !t.isConnected) continue;
      // Climb through inline parents the selection covers entirely.
      let target: Node = t;
      while (
        target.parentNode &&
        target.parentNode !== root &&
        !isBlock(target.parentNode) &&
        target.parentNode.nodeType === 1 &&
        covered(target.parentNode)
      )
        target = target.parentNode;
      const mark = root.ownerDocument.createElement(tag);
      target.parentNode!.insertBefore(mark, target);
      mark.appendChild(target);
    }
  } else {
    for (const t of segs) {
      let m = closest(root, t, (el) => MARK_ALIASES[tag].includes(el.tagName));
      while (m) {
        const inM = segs.filter((s) => m!.contains(s));
        liftOut(m, inM[0]!, inM[inM.length - 1]!);
        m = closest(root, t, (el) => MARK_ALIASES[tag].includes(el.tagName));
      }
    }
  }
  tidyMarks(root);
  if (first.isConnected && last.isConnected) {
    const r = root.ownerDocument.createRange();
    r.setStart(first, 0);
    r.setEnd(last, last.length);
    select(root, r);
  }
}

/**
 * Insert typed text at a collapsed caret with marks switched on or off (what
 * Ctrl+B with nothing selected arms), leaving the caret inside the new text
 * so the next keystrokes continue in it.
 */
export function insertWithMarks(root: HTMLElement, range: Range, text: string, add: MarkTag[], remove: MarkTag[]): void {
  const doc = root.ownerDocument;
  // An edge space as U+00A0, as the browser's own insert writes it: a plain one
  // at the end of a block collapses, so the typed space would not show.
  // serialize() turns it back into a space once a character follows it.
  let node: Node = doc.createTextNode(text.replace(/^ | $/g, "\u00A0"));
  const textNode = node as Text;
  for (const tag of add) {
    const m = doc.createElement(tag);
    m.appendChild(node);
    node = m;
  }
  // Marks being switched off: split them at the caret and insert between.
  let at = range;
  for (const tag of remove) {
    const m = closest(root, at.startContainer, (el) => MARK_ALIASES[tag].includes(el.tagName));
    if (!m) continue;
    const tail = doc.createRange();
    tail.setStart(at.startContainer, at.startOffset);
    tail.setEnd(m, m.childNodes.length);
    const rest = tail.extractContents();
    const after = m.cloneNode(false) as HTMLElement;
    after.appendChild(rest);
    m.parentNode!.insertBefore(after, m.nextSibling);
    at = doc.createRange();
    at.setStartAfter(m);
    at.collapse(true);
    if (!after.textContent) after.remove();
  }
  at.insertNode(node);
  // A <br> placeholder after the caret in a block that was empty is no longer needed.
  const block = blockOf(root, textNode);
  const br = block.lastChild;
  if (br && br.nodeName === "BR" && br.previousSibling && block.childNodes.length > 1 && block.textContent) br.remove();
  const r = doc.createRange();
  r.setStart(textNode, textNode.length);
  r.collapse(true);
  select(root, r);
}

/** Every leaf block the range touches, in document order. */
export function selectedBlocks(root: HTMLElement, range: Range): HTMLElement[] {
  ensureBlocks(root);
  const all = Array.from(root.querySelectorAll<HTMLElement>(LEAF_BLOCKS)).filter(
    // A <li> or <blockquote> holding blocks of its own is a container, not a leaf.
    (el) => !el.querySelector(LEAF_BLOCKS.replace(",li", "")) || el.tagName === "LI",
  );
  const hit = all.filter((el) => range.intersectsNode(el) && !(range.collapsed === false && range.endContainer === el && range.endOffset === 0 && el !== blockOf(root, range.startContainer)));
  // A caret's own block, when intersectsNode misses it (a caret on the root edge).
  if (hit.length === 0) hit.push(blockOf(root, range.startContainer));
  // A container whose inner block is also hit: keep the innermost. A <li> counts
  // as hit itself only when the range touches its own text, not just its nested list.
  return hit.filter((el) => {
    if (!hit.some((o) => o !== el && el.contains(o))) return true;
    if (el.tagName !== "LI") return false;
    return Array.from(el.childNodes).some((c) => c.nodeName !== "UL" && c.nodeName !== "OL" && range.intersectsNode(c));
  });
}

function rename(el: HTMLElement, tag: string): HTMLElement {
  const next = el.ownerDocument.createElement(tag);
  const align = el.style.textAlign;
  if (align) next.style.textAlign = align;
  const dir = el.getAttribute("dir");
  if (dir) next.setAttribute("dir", dir);
  while (el.firstChild) next.appendChild(el.firstChild);
  el.replaceWith(next);
  return next;
}

/** Set the block type (paragraph, heading, quote, code) of every selected block. */
export function setBlock(root: HTMLElement, range: Range, tag: BlockTag): void {
  const blocks = selectedBlocks(root, range).filter((b) => b.tagName !== "LI");
  const { startContainer, startOffset, endContainer, endOffset } = stablePoints(range);
  for (const b of blocks) if (b.tagName.toLowerCase() !== tag) rename(b, tag);
  restore(root, startContainer, startOffset, endContainer, endOffset);
}

/** The block type at the caret, for the toolbar's format button. */
export function blockAt(root: HTMLElement, range: Range): string {
  return blockOf(root, range.startContainer).tagName.toLowerCase();
}

/**
 * A range's ends as points inside TEXT nodes where possible. Block commands
 * replace elements (a <p> becomes a <li>) but move the text nodes, so a point
 * in a text node survives where "offset 1 in that <p>" does not.
 */
function stablePoints(range: Range): { startContainer: Node; startOffset: number; endContainer: Node; endOffset: number } {
  const point = (node: Node, offset: number): [Node, number] => {
    if (node.nodeType === 3) return [node, offset];
    const kids = node.childNodes;
    if (offset < kids.length) {
      let n: Node = kids[offset]!;
      while (n.firstChild) n = n.firstChild;
      if (n.nodeType === 3) return [n, 0];
    }
    if (offset > 0) {
      let n: Node = kids[offset - 1]!;
      while (n.lastChild) n = n.lastChild;
      if (n.nodeType === 3) return [n, (n as Text).length];
    }
    return [node, offset];
  };
  const [startContainer, startOffset] = point(range.startContainer, range.startOffset);
  const [endContainer, endOffset] = range.collapsed ? [startContainer, startOffset] : point(range.endContainer, range.endOffset);
  return { startContainer, startOffset, endContainer, endOffset };
}

function restore(root: HTMLElement, sc: Node, so: number, ec: Node, eo: number): void {
  if (!root.contains(sc) || !root.contains(ec)) return;
  const r = root.ownerDocument.createRange();
  try {
    r.setStart(sc, so);
    r.setEnd(ec, eo);
    select(root, r);
  } catch {
    /* nodes moved */
  }
}

/** Toggle a bulleted / numbered list over the selected blocks. */
export function toggleList(root: HTMLElement, range: Range, tag: ListTag): void {
  const doc = root.ownerDocument;
  const { startContainer, startOffset, endContainer, endOffset } = stablePoints(range);
  const blocks = selectedBlocks(root, range);
  const items = blocks.filter((b) => b.tagName === "LI");
  const upper = tag.toUpperCase();
  if (items.length === blocks.length && items.every((li) => li.parentElement?.tagName === upper)) {
    // All already in this list: back to paragraphs.
    for (const li of items) liftListItem(root, li);
  } else if (items.length === blocks.length) {
    // In the other kind of list: switch the lists.
    const lists = new Set(items.map((li) => li.parentElement!));
    for (const l of lists) if (l.tagName !== upper) rename(l as HTMLElement, tag);
  } else {
    const list = doc.createElement(tag);
    blocks[0]!.parentNode!.insertBefore(list, blocks[0]!.tagName === "LI" ? closestList(blocks[0]!) : blocks[0]!);
    for (const b of blocks) {
      const li = doc.createElement("li");
      while (b.firstChild) li.appendChild(b.firstChild);
      if (!li.firstChild) li.appendChild(doc.createElement("br"));
      list.appendChild(li);
      const parentList = b.tagName === "LI" ? b.parentElement : null;
      b.remove();
      if (parentList && !parentList.firstElementChild) parentList.remove();
    }
    if (list.parentElement !== root && list.parentElement?.tagName !== "LI" && list.parentElement?.tagName !== "BLOCKQUOTE") root.appendChild(list);
  }
  restore(root, startContainer, startOffset, endContainer, endOffset);
}

function closestList(li: HTMLElement): HTMLElement {
  let l = li.parentElement!;
  while (l.parentElement && l.parentElement.tagName === "LI") l = l.parentElement.parentElement!;
  return l;
}

/** Move a list item out of its list as a paragraph (splitting the list around it). */
function liftListItem(root: HTMLElement, li: HTMLElement): HTMLElement {
  const doc = root.ownerDocument;
  const list = li.parentElement!;
  const after = doc.createElement(list.tagName.toLowerCase());
  while (li.nextSibling) after.appendChild(li.nextSibling);
  const p = doc.createElement("p");
  while (li.firstChild) {
    const c = li.firstChild;
    if (c.nodeType === 1 && ((c as Element).tagName === "UL" || (c as Element).tagName === "OL")) {
      after.insertBefore(c, after.firstChild);
      continue;
    }
    p.appendChild(c);
  }
  if (!p.firstChild) p.appendChild(doc.createElement("br"));
  li.remove();
  const host = list.parentNode!;
  host.insertBefore(p, list.nextSibling);
  if (after.firstChild) host.insertBefore(after, p.nextSibling);
  if (!list.firstElementChild) list.remove();
  // A paragraph cannot sit in a <li>: lift it beside the parent item instead.
  if (host.nodeType === 1 && (host as Element).tagName === "LI") {
    const parentLi = host as HTMLElement;
    const li2 = doc.createElement("li");
    while (p.firstChild) li2.appendChild(p.firstChild);
    p.replaceWith(li2);
    parentLi.parentElement!.insertBefore(li2, parentLi.nextSibling);
    if (after.isConnected && after.parentNode === parentLi) li2.appendChild(after);
    return li2;
  }
  return p;
}

/** Tab in a list: nest the items under their previous sibling. */
export function indentItems(root: HTMLElement, range: Range): boolean {
  const { startContainer, startOffset, endContainer, endOffset } = stablePoints(range);
  const items = selectedBlocks(root, range).filter((b) => b.tagName === "LI");
  if (items.length === 0) return false;
  for (const li of items) {
    const prev = li.previousElementSibling as HTMLElement | null;
    if (!prev || prev.tagName !== "LI") continue;
    const tag = li.parentElement!.tagName.toLowerCase();
    let nested = Array.from(prev.children).find((c) => c.tagName === tag.toUpperCase()) as HTMLElement | undefined;
    if (!nested) {
      nested = root.ownerDocument.createElement(tag);
      prev.appendChild(nested);
    }
    nested.appendChild(li);
  }
  restore(root, startContainer, startOffset, endContainer, endOffset);
  return true;
}

/** Shift+Tab in a list: move items one level out (top-level items become paragraphs). */
export function outdentItems(root: HTMLElement, range: Range): boolean {
  const { startContainer, startOffset, endContainer, endOffset } = stablePoints(range);
  const items = selectedBlocks(root, range).filter((b) => b.tagName === "LI");
  if (items.length === 0) return false;
  for (const li of items.reverse()) {
    const list = li.parentElement!;
    const parentLi = list.parentElement;
    if (parentLi && parentLi.tagName === "LI") {
      // Following siblings become this item's children, as in any outliner.
      const rest = Array.from(list.children).slice(Array.from(list.children).indexOf(li) + 1);
      if (rest.length) {
        const sub = root.ownerDocument.createElement(list.tagName.toLowerCase());
        for (const r of rest) sub.appendChild(r);
        li.appendChild(sub);
      }
      parentLi.parentElement!.insertBefore(li, parentLi.nextSibling);
      if (!list.firstElementChild) list.remove();
    } else liftListItem(root, li);
  }
  restore(root, startContainer, startOffset, endContainer, endOffset);
  return true;
}

export function setAlign(root: HTMLElement, range: Range, align: Align): void {
  const { startContainer, startOffset, endContainer, endOffset } = stablePoints(range);
  for (const b of selectedBlocks(root, range)) {
    if (align === "left") b.style.removeProperty("text-align");
    else b.style.textAlign = align;
    if (!b.getAttribute("style")) b.removeAttribute("style");
  }
  restore(root, startContainer, startOffset, endContainer, endOffset);
}

export function alignAt(root: HTMLElement, range: Range): Align {
  const a = blockOf(root, range.startContainer).style.textAlign;
  return a === "center" || a === "right" || a === "justify" ? a : "left";
}

/** Remove inline formatting (marks, spans, fonts, code) from the range — links stay. */
export function clearFormatting(root: HTMLElement, range: Range): void {
  const segs = textSegments(root, range);
  if (segs.length === 0) return;
  const first = segs[0]!;
  const last = segs[segs.length - 1]!;
  for (const t of segs) {
    let m = closest(root, t, (el) => !!INLINE_FORMATTING[el.tagName]);
    while (m) {
      const inM = segs.filter((s) => m!.contains(s));
      liftOut(m, inM[0]!, inM[inM.length - 1]!);
      m = closest(root, t, (el) => !!INLINE_FORMATTING[el.tagName]);
    }
  }
  tidyMarks(root);
  for (const b of selectedBlocks(root, range)) {
    if (b.tagName !== "LI" && b.tagName !== "P") rename(b, "p");
  }
  if (first.isConnected && last.isConnected) {
    const r = root.ownerDocument.createRange();
    r.setStart(first, 0);
    r.setEnd(last, last.length);
    select(root, r);
  }
}

/** The link at the selection, if any. */
export function linkAt(root: HTMLElement, range: Range): HTMLAnchorElement | null {
  return closest(root, range.startContainer, (el) => el.tagName === "A") as HTMLAnchorElement | null;
}

/** Make the selection (or, at a bare caret, the URL itself) a link; or update the link the caret is in. */
export function applyLink(root: HTMLElement, range: Range, href: string, newTab: boolean): void {
  const doc = root.ownerDocument;
  const existing = linkAt(root, range);
  const set = (a: HTMLAnchorElement) => {
    a.setAttribute("href", href);
    if (newTab) {
      a.setAttribute("target", "_blank");
      a.setAttribute("rel", "noopener noreferrer");
    } else {
      a.removeAttribute("target");
      a.removeAttribute("rel");
    }
  };
  if (existing && (range.collapsed || existing.contains(range.endContainer))) {
    set(existing);
    return;
  }
  const a = doc.createElement("a");
  set(a);
  if (range.collapsed) {
    a.textContent = href;
    range.insertNode(a);
  } else {
    const frag = range.extractContents();
    for (const inner of Array.from(frag.querySelectorAll("a"))) unwrap(inner);
    a.appendChild(frag);
    range.insertNode(a);
  }
  tidyMarks(root);
  if (a.isConnected) {
    const r = doc.createRange();
    r.setStartAfter(a);
    r.collapse(true);
    select(root, r);
  }
}

export function removeLink(root: HTMLElement, range: Range): void {
  const links = new Set<HTMLElement>();
  const at = linkAt(root, range);
  if (at) links.add(at);
  for (const a of Array.from(root.querySelectorAll("a"))) if (range.intersectsNode(a)) links.add(a);
  const { startContainer, startOffset, endContainer, endOffset } = stablePoints(range);
  for (const a of links) unwrap(a);
  restore(root, startContainer, startOffset, endContainer, endOffset);
}

/** Enter: split the block at the caret (a new item in a list; out of the list from an empty item). */
export function splitBlock(root: HTMLElement, range: Range): void {
  const doc = root.ownerDocument;
  if (!range.collapsed) range.deleteContents();
  const block = blockOf(root, range.startContainer);
  if (block === root) return;
  if (block.tagName === "LI" && !block.textContent?.trim() && !block.querySelector("img")) {
    const p = liftListItem(root, block);
    placeCaret(root, p, "start");
    return;
  }
  if (block.tagName === "PRE") {
    const nl = doc.createTextNode("\n");
    range.insertNode(nl);
    // A trailing newline in a <pre> needs a second to show as a line.
    if (!nl.nextSibling || (nl.nextSibling.nodeType === 3 && !(nl.nextSibling as Text).data)) nl.after(doc.createTextNode("\n"));
    const r = doc.createRange();
    r.setStartAfter(nl);
    r.collapse(true);
    select(root, r);
    return;
  }
  const tail = doc.createRange();
  tail.setStart(range.startContainer, range.startOffset);
  tail.setEnd(block, block.childNodes.length);
  const rest = tail.extractContents();
  const atEnd = !rest.textContent && !(rest as DocumentFragment).querySelector?.("img,br + *");
  // Enter at the end of a heading or quote starts a paragraph, as Jodit's does.
  const nextTag = atEnd && /^(H[1-6]|BLOCKQUOTE)$/.test(block.tagName) ? "p" : block.tagName.toLowerCase();
  const next = doc.createElement(nextTag);
  if (nextTag === block.tagName.toLowerCase() && block.style.textAlign) next.style.textAlign = block.style.textAlign;
  next.appendChild(rest);
  stripEmptyInline(next);
  stripEmptyInline(block);
  if (!hasVisible(next)) next.innerHTML = "<br>";
  if (!hasVisible(block)) block.innerHTML = "<br>";
  block.parentNode!.insertBefore(next, block.nextSibling);
  // A nested list stays with the item it belongs to — the second half.
  placeCaret(root, firstLeaf(next), "start");
}

function firstLeaf(el: Node): Node {
  let n = el;
  while (n.firstChild && n.firstChild.nodeName !== "BR" && n.firstChild.nodeName !== "UL" && n.firstChild.nodeName !== "OL") n = n.firstChild;
  return n;
}

const hasVisible = (el: Element) => !!el.textContent || !!el.querySelector("img,br,hr");

function stripEmptyInline(el: Element): void {
  for (const c of Array.from(el.querySelectorAll("strong,em,u,s,sub,sup,a,b,i,span,code"))) if (!c.textContent && !c.querySelector("img,br")) c.remove();
}

/** Shift+Enter: a line break; at a block's end a second <br> holds the new line open. */
export function insertLineBreak(root: HTMLElement, range: Range): void {
  const doc = root.ownerDocument;
  if (!range.collapsed) range.deleteContents();
  const br = doc.createElement("br");
  range.insertNode(br);
  const block = blockOf(root, br);
  let n: Node | null = br.nextSibling;
  while (n && n.nodeType === 3 && !(n as Text).data) n = n.nextSibling;
  if (!n && br.parentNode === block) block.appendChild(doc.createElement("br"));
  const r = doc.createRange();
  r.setStartAfter(br);
  r.collapse(true);
  select(root, r);
}

/** Insert a parsed (already sanitised) fragment at the range: blocks split the current block, inline content goes in place. */
export function insertFragment(root: HTMLElement, range: Range, html: string): void {
  const doc = root.ownerDocument;
  const tpl = doc.createElement("template");
  tpl.innerHTML = html;
  const frag = tpl.content;
  if (!frag.firstChild) return;
  if (!range.collapsed) range.deleteContents();
  const hasBlocks = Array.from(frag.childNodes).some((n) => isBlock(n));
  const lastNode = frag.lastChild!;
  if (!hasBlocks) {
    range.insertNode(frag);
  } else {
    const block = blockOf(root, range.startContainer);
    if (block === root) root.appendChild(frag);
    else {
      const tail = doc.createRange();
      tail.setStart(range.startContainer, range.startOffset);
      tail.setEnd(block, block.childNodes.length);
      const rest = tail.extractContents();
      const after = block.cloneNode(false) as HTMLElement;
      after.appendChild(rest);
      // Inline content heading the paste joins the current block.
      while (frag.firstChild && !isBlock(frag.firstChild)) block.appendChild(frag.firstChild);
      block.parentNode!.insertBefore(frag, block.nextSibling);
      const anchor = lastNode.isConnected ? lastNode : block;
      if (hasVisible(after)) anchor.parentNode!.insertBefore(after, anchor.nextSibling);
      if (!hasVisible(block)) block.remove();
    }
  }
  if (lastNode.isConnected) {
    const r = doc.createRange();
    if (isBlock(lastNode)) {
      r.selectNodeContents(lastNode);
      r.collapse(false);
    } else {
      r.setStartAfter(lastNode);
      r.collapse(true);
    }
    select(root, r);
  }
}

/** Insert a horizontal rule after the caret's block, with a paragraph after it to keep writing in. */
export function insertRule(root: HTMLElement, range: Range): void {
  const doc = root.ownerDocument;
  const block = blockOf(root, range.startContainer);
  const hr = doc.createElement("hr");
  const anchor = block === root ? null : (closestTop(root, block));
  root.insertBefore(hr, anchor ? anchor.nextSibling : null);
  let next = hr.nextElementSibling as HTMLElement | null;
  if (!next) {
    next = doc.createElement("p");
    next.innerHTML = "<br>";
    root.appendChild(next);
  }
  placeCaret(root, next, "start");
}

function closestTop(root: HTMLElement, el: Node): Node {
  let n = el;
  while (n.parentNode && n.parentNode !== root) n = n.parentNode;
  return n;
}

/** Where a selection is, as child-index paths from the root — what an undo snapshot stores. */
export interface SelectionPath {
  start: number[];
  startOffset: number;
  end: number[];
  endOffset: number;
}

const pathOf = (root: Node, node: Node): number[] => {
  const path: number[] = [];
  let n = node;
  while (n !== root && n.parentNode) {
    path.unshift(Array.prototype.indexOf.call(n.parentNode.childNodes, n));
    n = n.parentNode;
  }
  return path;
};
const nodeAt = (root: Node, path: number[]): Node | null => {
  let n: Node | null = root;
  for (const i of path) n = n?.childNodes[i] ?? null;
  return n;
};

export function saveSelection(root: HTMLElement): SelectionPath | null {
  const r = rangeIn(root);
  if (!r) return null;
  return { start: pathOf(root, r.startContainer), startOffset: r.startOffset, end: pathOf(root, r.endContainer), endOffset: r.endOffset };
}

export function restoreSelection(root: HTMLElement, s: SelectionPath | null): void {
  if (!s) return;
  const a = nodeAt(root, s.start);
  const b = nodeAt(root, s.end);
  if (!a || !b) return placeCaret(root, root, "end");
  const r = root.ownerDocument.createRange();
  try {
    r.setStart(a, Math.min(s.startOffset, a.nodeType === 3 ? (a as Text).length : a.childNodes.length));
    r.setEnd(b, Math.min(s.endOffset, b.nodeType === 3 ? (b as Text).length : b.childNodes.length));
    select(root, r);
  } catch {
    placeCaret(root, root, "end");
  }
}

/**
 * The editor's HTML as a value: zero-width characters gone, and the <br> a
 * browser leaves at the end of a block that has text in it dropped (it draws
 * nothing). An empty editor is `<p><br></p>`, as Jodit's value is.
 */
export function serialize(root: HTMLElement): string {
  const clone = root.cloneNode(true) as HTMLElement;
  for (const el of Array.from(clone.querySelectorAll(LEAF_BLOCKS))) {
    const last = el.lastChild;
    if (last && last.nodeName === "BR" && last.previousSibling && last.previousSibling.nodeName !== "BR" && (el.textContent ?? "") !== "") last.remove();
    plainSpaces(el);
  }
  return clone.innerHTML.replace(/\u200B/g, "");
}

/**
 * A no-break space with a printing character on each side, inside one block,
 * becomes a plain space. Chrome types a trailing space as U+00A0 so it shows;
 * when the next character lands in another element (`x␣` then Ctrl+I, `y`),
 * it stays one, and the value carried `x&nbsp;<em>y</em>` where Jodit's
 * carries `x <em>y</em>`. Leading, trailing and doubled ones keep it — there
 * the plain space would collapse. A <br> counts as a line end.
 */
function plainSpaces(block: Element): void {
  const doc = block.ownerDocument;
  const walker = doc.createTreeWalker(block, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  // The block's text with each node's offset in it; a <br> is a "\n".
  const parts: { node: Text; at: number }[] = [];
  let text = "";
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (n.nodeType === 3) {
      parts.push({ node: n as Text, at: text.length });
      text += (n as Text).data;
    } else if ((n as Element).tagName === "BR") text += "\n";
  }
  if (!text.includes("\u00A0")) return;
  const prints = (c: string | undefined) => c !== undefined && !/[\s\u00A0]/.test(c);
  for (const { node, at } of parts) {
    const data = node.data;
    let out = "";
    for (let i = 0; i < data.length; i++) {
      const c = data[i];
      out += c === "\u00A0" && prints(text[at + i - 1]) && prints(text[at + i + 1]) ? " " : c;
    }
    if (out !== data) node.data = out;
  }
}
