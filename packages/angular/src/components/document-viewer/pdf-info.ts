/**
 * What DocumentViewer needs to know about a PDF without rendering it: how many
 * pages it has and how big the first one is. React reads both from pdf.js;
 * this binding hands the drawing to the browser's own PDF viewer, which says
 * nothing to the page that framed it, so the two numbers are read from the
 * file's bytes here.
 *
 * This is NOT a PDF parser. It looks for two things the format guarantees:
 * the page tree's root (`/Type /Pages … /Count n`, the largest count in the
 * file) and a `/MediaBox [x0 y0 x1 y1]` (in points). PDF 1.5+ files may keep
 * those dictionaries inside compressed object streams (`/Type /ObjStm`,
 * `/FlateDecode`), which are inflated with the browser's own
 * `DecompressionStream` — no library. Anything it cannot read (encrypted
 * object streams, another filter) answers "unknown" rather than a guess: the
 * viewer then hides its page buttons, and the native viewer still shows every
 * page.
 */

export interface PdfInfo {
  /** Pages in the document; `null` when the page tree could not be read. */
  pages: number | null;
  /** The first MediaBox, in points; `null` when none was found. */
  size: { width: number; height: number } | null;
}

const latin1 = (bytes: Uint8Array): string => new TextDecoder("latin1").decode(bytes);

/** The dictionary `<< … >>` around `at` and where it ends, or null when `at` is not inside one. */
function dictAround(text: string, at: number): { dict: string; end: number } | null {
  let depth = 0;
  let start = -1;
  for (let i = at; i >= 1; i--) {
    if (text[i] === ">" && text[i - 1] === ">") {
      depth++;
      i--;
    } else if (text[i] === "<" && text[i - 1] === "<") {
      if (depth === 0) {
        start = i - 1;
        break;
      }
      depth--;
      i--;
    }
  }
  if (start < 0) return null;
  depth = 0;
  for (let i = start; i < text.length - 1; i++) {
    if (text[i] === "<" && text[i + 1] === "<") {
      depth++;
      i++;
    } else if (text[i] === ">" && text[i + 1] === ">") {
      depth--;
      i++;
      if (depth === 0) return { dict: text.slice(start, i + 1), end: i + 1 };
    }
  }
  return null;
}

/** The largest `/Count` of any `/Type /Pages` dictionary: the page tree's root. */
function pageCount(text: string): number | null {
  let best: number | null = null;
  for (const m of text.matchAll(/\/Type\s*\/Pages(?![A-Za-z])/g)) {
    const count = /\/Count\s+(\d+)/.exec(dictAround(text, m.index!)?.dict ?? "");
    if (count) best = Math.max(best ?? 0, Number(count[1]));
  }
  return best;
}

function mediaBox(text: string): PdfInfo["size"] {
  const m = /\/MediaBox\s*\[\s*(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)\s*\]/.exec(text);
  if (!m) return null;
  const [x0, y0, x1, y1] = m.slice(1).map(Number) as [number, number, number, number];
  const width = Math.abs(x1 - x0);
  const height = Math.abs(y1 - y0);
  return width > 0 && height > 0 ? { width, height } : null;
}

async function inflate(bytes: Uint8Array): Promise<string | null> {
  if (typeof DecompressionStream === "undefined") return null;
  try {
    const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream("deflate"));
    return latin1(new Uint8Array(await new Response(stream).arrayBuffer()));
  } catch {
    return null;
  }
}

/** The decoded text of every Flate-compressed object stream in the file. */
async function objectStreams(text: string, bytes: Uint8Array): Promise<string[]> {
  const out: string[] = [];
  for (const m of text.matchAll(/\/Type\s*\/ObjStm(?![A-Za-z])/g)) {
    const found = dictAround(text, m.index!);
    if (!found || !/\/Filter\s*\/FlateDecode/.test(found.dict)) continue;
    const { dict } = found;
    const kw = text.indexOf("stream", found.end);
    if (kw < 0) continue;
    let start = kw + "stream".length;
    if (text[start] === "\r") start++;
    if (text[start] === "\n") start++;
    const length = /\/Length\s+(\d+)(?!\s+\d+\s+R)/.exec(dict);
    const end = length ? start + Number(length[1]) : text.indexOf("endstream", start);
    if (end <= start) continue;
    const decoded = await inflate(bytes.subarray(start, end));
    if (decoded) out.push(decoded);
  }
  return out;
}

/** Whether these bytes are a PDF at all: the header is in the first kilobyte. */
export const isPdf = (bytes: Uint8Array): boolean => latin1(bytes.subarray(0, 1024)).includes("%PDF-");

export async function readPdfInfo(bytes: Uint8Array): Promise<PdfInfo> {
  const text = latin1(bytes);
  let pages = pageCount(text);
  let size = mediaBox(text);
  if (pages === null || size === null) {
    for (const extra of await objectStreams(text, bytes)) {
      pages ??= pageCount(extra);
      size ??= mediaBox(extra);
      if (pages !== null && size !== null) break;
    }
  }
  return { pages, size };
}

/** The bytes of a `data:` URL, base64 or percent-encoded. */
export function dataUrlBytes(url: string): Uint8Array | null {
  const comma = url.indexOf(",");
  if (!url.startsWith("data:") || comma < 0) return null;
  const meta = url.slice(5, comma);
  const body = url.slice(comma + 1);
  try {
    const raw = /;base64$/i.test(meta) ? atob(body) : decodeURIComponent(body);
    const out = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i) & 0xff;
    return out;
  } catch {
    return null;
  }
}
