/*
 * The DocumentViewer demo's sample files — React's, byte for byte, so the two
 * demos show the same documents. Shared with the component's spec.
 *
 * A real two-page PDF (MediaBox 540x760), inline so the demo needs no network
 * and no fixture file, built with a correct xref table.
 */
export const PDF_BASE64 =
  "JVBERi0xLjQKMSAwIG9iago8PCAvVHlwZSAvQ2F0YWxvZyAvUGFnZXMgMiAwIFIgPj4KZW5kb2JqCjIgMCBvYmoKPDwgL1R5cGUg" +
  "L1BhZ2VzIC9LaWRzIFszIDAgUiA0IDAgUl0gL0NvdW50IDIgPj4KZW5kb2JqCjMgMCBvYmoKPDwgL1R5cGUgL1BhZ2UgL1BhcmVu" +
  "dCAyIDAgUiAvTWVkaWFCb3ggWzAgMCA1NDAgNzYwXSAvUmVzb3VyY2VzIDw8IC9Gb250IDw8IC9GMSA3IDAgUiA+PiA+PiAvQ29u" +
  "dGVudHMgNSAwIFIgPj4KZW5kb2JqCjQgMCBvYmoKPDwgL1R5cGUgL1BhZ2UgL1BhcmVudCAyIDAgUiAvTWVkaWFCb3ggWzAgMCA1" +
  "NDAgNzYwXSAvUmVzb3VyY2VzIDw8IC9Gb250IDw8IC9GMSA3IDAgUiA+PiA+PiAvQ29udGVudHMgNiAwIFIgPj4KZW5kb2JqCjUg" +
  "MCBvYmoKPDwgL0xlbmd0aCAxNjEgPj4Kc3RyZWFtCkJUIC9GMSAyNCBUZiA2MCA3MDAgVGQgKElOVk9JQ0UgODg0MikgVGogRVQK" +
  "QlQgL0YxIDExIFRmIDYwIDY2MCBUZCAoemVuLXVpIERvY3VtZW50Vmlld2VyIHNhbXBsZSAtIHBhZ2UgMSBvZiAyKSBUaiBFVAox" +
  "IHcgNjAgODAgbSA0ODAgODAgbCBTCjYwIDY0MCBtIDQ4MCA2NDAgbCBTCmVuZHN0cmVhbQplbmRvYmoKNiAwIG9iago8PCAvTGVu" +
  "Z3RoIDE2NSA+PgpzdHJlYW0KQlQgL0YxIDI0IFRmIDYwIDcwMCBUZCAoREVMSVZFUlkgQ0hBTExBTikgVGogRVQKQlQgL0YxIDEx" +
  "IFRmIDYwIDY2MCBUZCAoemVuLXVpIERvY3VtZW50Vmlld2VyIHNhbXBsZSAtIHBhZ2UgMiBvZiAyKSBUaiBFVAoxIHcgNjAgODAg" +
  "bSA0ODAgODAgbCBTCjYwIDY0MCBtIDQ4MCA2NDAgbCBTCmVuZHN0cmVhbQplbmRvYmoKNyAwIG9iago8PCAvVHlwZSAvRm9udCAv" +
  "U3VidHlwZSAvVHlwZTEgL0Jhc2VGb250IC9IZWx2ZXRpY2EgPj4KZW5kb2JqCnhyZWYKMCA4CjAwMDAwMDAwMDAgNjU1MzUgZiAK" +
  "MDAwMDAwMDAwOSAwMDAwMCBuIAowMDAwMDAwMDU4IDAwMDAwIG4gCjAwMDAwMDAxMjEgMDAwMDAgbiAKMDAwMDAwMDI0NyAwMDAw" +
  "MCBuIAowMDAwMDAwMzczIDAwMDAwIG4gCjAwMDAwMDA1ODUgMDAwMDAgbiAKMDAwMDAwMDgwMSAwMDAwMCBuIAp0cmFpbGVyCjw8" +
  "IC9TaXplIDggL1Jvb3QgMSAwIFIgPj4Kc3RhcnR4cmVmCjg3MQolJUVPRgo=";

export const SAMPLE_PDF = `data:application/pdf;base64,${PDF_BASE64}`;

/* A stand-in for a scanned page. An SVG so it stays sharp at every zoom the
   toolbar can reach. Built on first use: no top-level calls in a demo module. */
let image: string | undefined;
export const sampleImage = (): string =>
  (image ??=
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="760" height="520" viewBox="0 0 760 520">
      <rect width="760" height="520" fill="#ffffff"/>
      <rect x="1" y="1" width="758" height="518" fill="none" stroke="#d4d4d8"/>
      <text x="48" y="88" font-family="Georgia, serif" font-size="34" fill="#18181b">GOODS RECEIPT NOTE</text>
      <text x="48" y="122" font-family="Helvetica, sans-serif" font-size="15" fill="#71717a">GRN-2026-0431 - gate 3 - 04 Aug 2026</text>
      <line x1="48" y1="146" x2="712" y2="146" stroke="#e4e4e7" stroke-width="2"/>
      <text x="48" y="196" font-family="Helvetica, sans-serif" font-size="16" fill="#3f3f46">Vendor    Rotterdam Freight BV</text>
      <text x="48" y="230" font-family="Helvetica, sans-serif" font-size="16" fill="#3f3f46">Vehicle   MH-04-AB-1182</text>
      <text x="48" y="264" font-family="Helvetica, sans-serif" font-size="16" fill="#3f3f46">Net wt    862 kg</text>
      <line x1="48" y1="330" x2="712" y2="330" stroke="#e4e4e7" stroke-width="2"/>
      <path d="M48 430 c 40 -34 70 22 108 -6 c 30 -22 54 26 92 4" fill="none" stroke="#3f3f46" stroke-width="3"/>
    </svg>`,
    ));
