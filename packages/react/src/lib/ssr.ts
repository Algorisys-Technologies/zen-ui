import * as React from "react";

/**
 * `useLayoutEffect` in the browser, `useEffect` on the server. React 18 logs a
 * warning for every `useLayoutEffect` it meets while rendering to a string,
 * once per server-rendered page; the effect never runs there anyway.
 */
export const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;

const REACT_18 = React.version.startsWith("18.");

/**
 * The `inert` prop for both supported Reacts. React 19 treats `inert` as a
 * boolean and reads `""` as FALSE; React 18 does not know the attribute, warns
 * on `true` and drops it, and writes a string through. So each gets the value
 * it understands, and the attribute is in the server HTML either way.
 */
export function inertProps(on: boolean): { inert?: boolean } {
  if (!on) return {};
  return { inert: (REACT_18 ? "" : true) as unknown as boolean };
}
