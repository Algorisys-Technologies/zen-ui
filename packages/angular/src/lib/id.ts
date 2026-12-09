let next = 0;
/** A document-unique id prefix for wiring aria-controls / aria-labelledby. */
export function uniqueId(prefix: string): string {
  return `${prefix}-${++next}`;
}
